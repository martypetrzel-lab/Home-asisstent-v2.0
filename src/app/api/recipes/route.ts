import {
  dashboardAccess,
  jsonResponse,
  readJson,
  sameOrigin,
} from "@/lib/server-auth";
import { RecipeError, recipeStore } from "@/lib/recipe-store";
export const runtime = "nodejs";

function denied(request: Request, write = false) {
  if (!dashboardAccess(request))
    return jsonResponse({ error: "Přihlaste se v Nastavení." }, 401);
  if (write && !sameOrigin(request))
    return jsonResponse({ error: "Nepovolený původ požadavku." }, 403);
}
function failure(error: unknown) {
  return error instanceof RecipeError
    ? jsonResponse({ error: error.message }, error.status)
    : jsonResponse(
        { error: "Recepty se nepodařilo načíst nebo uložit. Zkuste to znovu." },
        503,
      );
}
export function GET(request: Request) {
  const rejected = denied(request);
  if (rejected) return rejected;
  try {
    const id = new URL(request.url).searchParams.get("id");
    return jsonResponse(
      id
        ? { recipe: recipeStore().get(id) }
        : { recipes: recipeStore().list() },
    );
  } catch (error) {
    return failure(error);
  }
}
async function write(request: Request) {
  const rejected = denied(request, true);
  if (rejected) return rejected;
  let input: Record<string, unknown>;
  try {
    const value = await readJson(request, 128000);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    input = value as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Neplatný nebo příliš velký recept." }, 400);
  }
  try {
    if (request.method === "POST")
      return jsonResponse({ recipe: recipeStore().create(input) }, 201);
    if (
      typeof input.id !== "string" ||
      input.id.length > 64 ||
      !Number.isSafeInteger(input.version) ||
      Number(input.version) < 1
    )
      throw new RecipeError("Chybí identita nebo verze receptu.");
    if (request.method === "PATCH")
      return jsonResponse({
        recipe: recipeStore().update(input.id, Number(input.version), input),
      });
    recipeStore().archive(input.id, Number(input.version));
    return jsonResponse({ archived: true });
  } catch (error) {
    return failure(error);
  }
}
export const POST = write;
export const PATCH = write;
export const DELETE = write;
