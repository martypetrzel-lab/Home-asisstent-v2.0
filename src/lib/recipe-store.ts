import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import {
  mealCategories,
  type Recipe,
  type RecipeInput,
  type RecipeSummary,
} from "./recipes";

export class RecipeError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function parseRecipe(input: unknown): RecipeInput {
  if (!input || typeof input !== "object")
    throw new RecipeError("Neplatný recept.");
  const value = input as Record<string, unknown>;
  if (!mealCategories.some((category) => category.id === value.category))
    throw new RecipeError("Vyberte kategorii jídla.");
  for (const [key, limit] of [
    ["title", 120],
    ["ingredients", 10000],
    ["steps", 20000],
  ] as const) {
    if (
      typeof value[key] !== "string" ||
      value[key].length > limit ||
      value[key].includes("\0")
    )
      throw new RecipeError(
        `Pole ${key === "title" ? "Název" : key === "ingredients" ? "Suroviny" : "Postup"} je neplatné nebo příliš dlouhé.`,
      );
  }
  if (!(value.title as string).trim())
    throw new RecipeError("Doplňte název receptu.");
  return {
    category: value.category as RecipeInput["category"],
    title: (value.title as string).trim(),
    ingredients: (value.ingredients as string).trim(),
    steps: (value.steps as string).trim(),
  };
}
export class RecipeStore {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
      CREATE TABLE IF NOT EXISTS recipes (
        id TEXT PRIMARY KEY, category TEXT NOT NULL, title TEXT NOT NULL,
        ingredients TEXT NOT NULL, steps TEXT NOT NULL, updatedAt INTEGER NOT NULL,
        version INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0
      );`);
  }
  close() {
    this.db.close();
  }
  list(): RecipeSummary[] {
    return this.db
      .prepare(
        "SELECT id,category,title,updatedAt,version FROM recipes WHERE archived=0 ORDER BY updatedAt DESC,id",
      )
      .all() as RecipeSummary[];
  }
  get(id: string): Recipe {
    const recipe = this.db
      .prepare(
        "SELECT id,category,title,ingredients,steps,updatedAt,version FROM recipes WHERE id=? AND archived=0",
      )
      .get(id) as Recipe | undefined;
    if (!recipe)
      throw new RecipeError("Recept už není dostupný. Obnovte seznam.", 404);
    return recipe;
  }
  create(input: unknown) {
    const value = parseRecipe(input),
      id = randomUUID();
    this.db
      .prepare(
        "INSERT INTO recipes(id,category,title,ingredients,steps,updatedAt) VALUES(?,?,?,?,?,?)",
      )
      .run(
        id,
        value.category,
        value.title,
        value.ingredients,
        value.steps,
        Date.now(),
      );
    return this.get(id);
  }
  update(id: string, version: number, input: unknown) {
    const value = parseRecipe(input);
    const result = this.db
      .prepare(
        "UPDATE recipes SET category=?,title=?,ingredients=?,steps=?,updatedAt=?,version=version+1 WHERE id=? AND version=? AND archived=0",
      )
      .run(
        value.category,
        value.title,
        value.ingredients,
        value.steps,
        Date.now(),
        id,
        version,
      );
    if (!result.changes) this.conflict(id);
    return this.get(id);
  }
  archive(id: string, version: number) {
    const result = this.db
      .prepare(
        "UPDATE recipes SET archived=1,version=version+1,updatedAt=? WHERE id=? AND version=? AND archived=0",
      )
      .run(Date.now(), id, version);
    if (!result.changes) this.conflict(id);
  }
  private conflict(id: string): never {
    this.get(id);
    throw new RecipeError(
      "Recept mezitím někdo změnil na jiném zařízení. Zkopírujte si rozepsaný text, zrušte úpravy a otevřete aktuální verzi.",
      409,
    );
  }
}
let singleton: RecipeStore | undefined;
export function recipeStore() {
  singleton ??= new RecipeStore(
    resolve(process.env.CLOUD_DATA_DIR || ".data", "recipes.sqlite"),
  );
  return singleton;
}
