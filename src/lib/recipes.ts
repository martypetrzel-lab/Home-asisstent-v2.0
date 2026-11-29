export const mealCategories = [
  { id: "breakfast", label: "Snídaně", description: "Dobrý začátek dne" },
  { id: "snack", label: "Svačina", description: "Něco malého mezi jídly" },
  { id: "lunch", label: "Oběd", description: "Hlavní jídlo dne" },
  { id: "dinner", label: "Večeře", description: "Na závěr dne" },
  { id: "baking", label: "Pečení", description: "Sladké i slané z trouby" },
] as const;
export type MealCategory = (typeof mealCategories)[number]["id"];
export type RecipeInput = {
  category: MealCategory;
  title: string;
  ingredients: string;
  steps: string;
};
export type RecipeSummary = {
  id: string;
  category: MealCategory;
  title: string;
  updatedAt: number;
  version: number;
};
export type Recipe = RecipeSummary & RecipeInput;
