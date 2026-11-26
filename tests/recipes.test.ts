import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  RecipeStore,
  RecipeError,
  parseRecipe,
  recipeStore,
} from "../src/lib/recipe-store";
import { GET, POST, PATCH, DELETE } from "../src/app/api/recipes/route";
import { GET as session } from "../src/app/api/session/route";
import {
  GET as gatewayGet,
  POST as gatewayPost,
} from "../src/app/api/esp32/[...path]/route";
import { POST as deviceSync } from "../src/app/api/device/sync/route";
import { GET as householdGet } from "../src/app/api/household/route";
import { GET as weatherGet } from "../src/app/api/weather/route";
import { householdStore } from "../src/lib/household-store";

const input = {
  title: "Jablečná kaše",
  category: "breakfast",
  ingredients: "50 g vloček\n1 jablko",
  steps: "Povařit.\nPřidat jablko.",
};
test("recipes persist, move categories and reject stale writes from a second device", () => {
  const directory = mkdtempSync(join(tmpdir(), "recipes-store-"));
  const path = join(directory, "recipes.sqlite");
  let first = new RecipeStore(path);
  const second = new RecipeStore(path);
  try {
    const saved = first.create(input);
    assert.equal(second.get(saved.id).steps, input.steps);
    const changed = second.update(saved.id, saved.version, {
      ...input,
      category: "dinner",
    });
    assert.equal(changed.version, 2);
    assert.throws(
      () => first.update(saved.id, 1, { ...input, title: "Old edit" }),
      (e) => e instanceof RecipeError && e.status === 409,
    );
    assert.throws(
      () => first.archive(saved.id, 1),
      (e) => e instanceof RecipeError && e.status === 409,
    );
    first.close();
    first = new RecipeStore(path);
    assert.equal(first.list()[0].category, "dinner");
    first.archive(saved.id, 2);
    assert.equal(second.list().length, 0);
    assert.throws(
      () => second.get(saved.id),
      (e) => e instanceof RecipeError && e.status === 404,
    );
    for (const bad of [
      { ...input, category: "other" },
      { ...input, title: " " },
      { ...input, steps: "x".repeat(20001) },
      { ...input, ingredients: null },
    ])
      assert.throws(() => parseRecipe(bad), RecipeError);
  } finally {
    first.close();
    second.close();
    rmSync(directory, { recursive: true });
  }
});
test("password-free API shares recipes, checks origins, and retains device token authentication", async () => {
  const previous = { ...process.env },
    originalFetch = global.fetch;
  const directory = mkdtempSync(join(tmpdir(), "recipes-api-"));
  process.env.CLOUD_DATA_DIR = directory;
  process.env.DASHBOARD_ORIGIN = "http://localhost:3000";
  process.env.ESP32_TRANSPORT = "local";
  delete process.env.DASHBOARD_ACCESS;
  const url = "http://localhost:3000/api/recipes";
  const req = (
    method: string,
    body: unknown,
    origin = "http://localhost:3000",
  ) =>
    new Request(url, {
      method,
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  try {
    const status = await (await session(new Request(url))).json();
    assert.equal(status.publicAccess, true);
    assert.equal(status.authenticated, true);
    assert.equal(
      (await householdGet(new Request("http://localhost:3000/api/household")))
        .status,
      200,
    );
    assert.equal(
      (
        await weatherGet(
          new Request(
            "http://localhost:3000/api/weather?location=https://example.com",
          ),
        )
      ).status,
      400,
    );
    assert.equal(
      (await POST(req("POST", input, "http://evil.example"))).status,
      403,
    );
    assert.equal(
      (await POST(req("POST", { ...input, title: "" }))).status,
      400,
    );
    const created = await POST(req("POST", input));
    assert.equal(created.status, 201);
    const { recipe } = await created.json();
    const list = GET(new Request(url));
    assert.equal(list.headers.get("Cache-Control"), "no-store");
    assert.equal((await list.json()).recipes.length, 1);
    assert.equal(
      (await GET(new Request(`${url}?id=${recipe.id}`)).json()).recipe.title,
      input.title,
    );
    assert.equal(
      (await PATCH(req("PATCH", { ...recipe, title: "Nový název" }))).status,
      200,
    );
    assert.equal((await PATCH(req("PATCH", recipe))).status, 409);
    assert.equal(
      (await DELETE(req("DELETE", { id: recipe.id, version: 2 }))).status,
      200,
    );
    assert.equal((await GET(new Request(url)).json()).recipes.length, 0);
    process.env.ESP32_API_URL = "http://esp32.local/api";
    process.env.ESP32_API_TOKEN = "test-device-token-long-enough-32-characters";
    global.fetch = async (_url, options) => {
      assert.equal(
        new Headers(options?.headers).get("Authorization"),
        `Bearer ${process.env.ESP32_API_TOKEN}`,
      );
      return Response.json({ ok: true });
    };
    assert.equal(
      (
        await gatewayGet(new Request(url), {
          params: Promise.resolve({ path: ["state"] }),
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await gatewayPost(req("POST", { state: true }), {
          params: Promise.resolve({ path: ["relays", "1"] }),
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await gatewayPost(req("POST", { state: true }, "http://evil.example"), {
          params: Promise.resolve({ path: ["relays", "1"] }),
        })
      ).status,
      403,
    );
    process.env.ESP32_TRANSPORT = "cloud";
    process.env.DEVICE_TOKEN =
      "test-cloud-device-token-long-enough-32-characters";
    assert.equal((await deviceSync(req("POST", {}))).status, 401);
    process.env.DASHBOARD_ACCESS = "private";
    assert.equal((await householdGet(new Request(url))).status, 401);
    assert.equal((await weatherGet(new Request(url))).status, 401);
    assert.equal(GET(new Request(url)).status, 401);
    assert.equal((await POST(req("POST", input))).status, 401);
    assert.equal(
      (
        await gatewayGet(new Request(url), {
          params: Promise.resolve({ path: ["state"] }),
        })
      ).status,
      401,
    );
  } finally {
    global.fetch = originalFetch;
    recipeStore().close();
    householdStore().close();
    rmSync(directory, { recursive: true });
    process.env = previous;
  }
});
