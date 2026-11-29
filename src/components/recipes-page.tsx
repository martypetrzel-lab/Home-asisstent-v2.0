"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  BookOpen,
  CakeSlice,
  Coffee,
  Cookie,
  Moon,
  Pencil,
  Plus,
  Save,
  Soup,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/pages";
import { LiveAccess } from "@/components/live-access";
import {
  mealCategories,
  type MealCategory,
  type Recipe,
  type RecipeInput,
  type RecipeSummary,
} from "@/lib/recipes";

const icons = [Coffee, Cookie, Soup, Moon, CakeSlice];
function recipeCount(count: number) {
  return `${count} ${count === 1 ? "recept" : count >= 2 && count <= 4 ? "recepty" : "receptů"}`;
}
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || "Recepty nejsou dostupné.");
  return value;
}
export function RecipesPage() {
  const client = useQueryClient();
  const [category, setCategory] = useState<MealCategory | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<
    (RecipeInput & { id?: string; version?: number }) | null
  >(null);
  const [original, setOriginal] = useState("");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const dirty = draft !== null && JSON.stringify(draft) !== original;
  const list = useQuery({
    queryKey: ["recipes"],
    queryFn: () => request<{ recipes: RecipeSummary[] }>("/api/recipes"),
    refetchInterval: 10000,
    retry: false,
  });
  const detail = useQuery({
    queryKey: ["recipe", selected],
    queryFn: () =>
      request<{ recipe: Recipe }>(
        `/api/recipes?id=${encodeURIComponent(selected!)}`,
      ),
    enabled: !!selected,
    refetchInterval: 10000,
    retry: false,
  });
  useEffect(() => {
    if (!dirty) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", prevent);
    // Protect drafts when navigating with the application menu as well.
    const click = (event: MouseEvent) => {
      if (
        (event.target as Element).closest("a[href]") &&
        !window.confirm("Opustit rozepsaný recept bez uložení?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", prevent);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  function leaveDraft() {
    return (
      !pending && (!dirty || window.confirm("Zahodit neuložené změny receptu?"))
    );
  }
  function chooseCategory(next: MealCategory | null) {
    if (!leaveDraft()) return;
    setCategory(next);
    setSelected(null);
    setDraft(null);
    setSearch("");
    setMessage("");
  }
  function edit(recipe?: Recipe) {
    if (!leaveDraft()) return;
    const value = recipe
      ? {
          id: recipe.id,
          version: recipe.version,
          category: recipe.category,
          title: recipe.title,
          ingredients: recipe.ingredients,
          steps: recipe.steps,
        }
      : { category: category!, title: "", ingredients: "", steps: "" };
    if (!recipe) setSelected(null);
    setDraft(value);
    setOriginal(JSON.stringify(value));
    setMessage("");
  }
  async function save() {
    if (!draft || pending) return;
    setPending(true);
    setMessage("");
    try {
      const result = await request<{ recipe: Recipe }>("/api/recipes", {
        method: draft.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      client.setQueryData(["recipe", result.recipe.id], result);
      setSelected(result.recipe.id);
      setCategory(result.recipe.category);
      setDraft(null);
      setMessage(
        "Recept je uložený. Na ostatních zařízeních se objeví automaticky.",
      );
      await client.invalidateQueries({ queryKey: ["recipes"] });
    } catch (error) {
      setMessage(
        error instanceof Error && error.name === "Error"
          ? error.message
          : "Uložení se nepodařilo potvrdit. Zkontrolujte spojení; rozepsaný recept zůstává otevřený.",
      );
    } finally {
      setPending(false);
    }
  }
  async function remove() {
    if (!detail.data || pending) return;
    setPending(true);
    setMessage("");
    try {
      await request("/api/recipes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: detail.data.recipe.id,
          version: detail.data.recipe.version,
        }),
      });
      setSelected(null);
      setDeleteOpen(false);
      setMessage("Recept byl odebraný ze seznamu.");
      await client.invalidateQueries({ queryKey: ["recipes"] });
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Recept se nepodařilo odebrat.",
      );
    } finally {
      setPending(false);
    }
  }
  const recipe = detail.data?.recipe;
  const recipes = (list.data?.recipes || []).filter(
    (item) =>
      item.category === category &&
      item.title
        .toLocaleLowerCase("cs")
        .includes(search.toLocaleLowerCase("cs")),
  );
  return (
    <div className={`recipes-page ${category ? "recipe-category-open" : ""}`}>
      <PageIntro
        eyebrow="VAŠE KUCHAŘKA"
        title="Recepty"
        description="Vaše oblíbená jídla. Napište je na počítači, otevřete při vaření v tabletu."
      />
      <div className="recipe-categories" aria-label="Kategorie receptů">
        {mealCategories.map((item, index) => {
          const Icon = icons[index];
          return (
            <button
              key={item.id}
              className={`recipe-category ${category === item.id ? "active" : ""}`}
              aria-pressed={category === item.id}
              onClick={() => chooseCategory(item.id)}
              disabled={pending}
            >
              <Icon size={25} />
              <strong>{item.label}</strong>
              <span>{item.description}</span>
              <small>
                {list.data
                  ? recipeCount(
                      list.data.recipes.filter((r) => r.category === item.id)
                        .length,
                    )
                  : "—"}
              </small>
            </button>
          );
        })}
      </div>
      {list.isPending && (
        <p role="status" className="note">
          Načítání receptů…
        </p>
      )}
      {list.isError && (
        <div className="recipe-error" role="alert">
          <p>{list.error.message}</p>
          <Button variant="outline" onClick={() => void list.refetch()}>
            Zkusit znovu
          </Button>
          <LiveAccess />
        </div>
      )}
      {message && (
        <p className="recipe-message" role="status">
          {message}
        </p>
      )}
      {!category ? (
        <div className="recipe-welcome">
          <BookOpen size={38} />
          <h2>Co si dnes připravíte?</h2>
          <p>
            Vyberte jídlo dne. V každé kategorii můžete mít libovolné vlastní
            recepty.
          </p>
        </div>
      ) : (
        <>
          <div className="recipe-toolbar">
            <Button
              variant="ghost"
              onClick={() => chooseCategory(null)}
              disabled={pending}
            >
              <ArrowLeft size={18} /> Všechny kategorie
            </Button>
            <Button
              onClick={() => edit()}
              disabled={pending || list.isError || list.isPending}
            >
              <Plus size={18} /> Nový recept
            </Button>
          </div>
          <div className="recipe-workspace">
            <aside className="recipe-list" aria-label="Seznam receptů">
              <label className="field-label">
                Najít recept
                <input
                  type="search"
                  placeholder="Název receptu…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              {recipes.length === 0 && (
                <p className="note">
                  {search
                    ? "Takový recept tu zatím není."
                    : "Zatím žádný recept. Přidejte první tlačítkem Nový recept."}
                </p>
              )}
              {recipes.map((item) => (
                <button
                  key={item.id}
                  aria-pressed={selected === item.id}
                  className={`recipe-list-item ${selected === item.id ? "active" : ""}`}
                  disabled={pending}
                  onClick={() => {
                    if (!leaveDraft()) return;
                    setSelected(item.id);
                    setDraft(null);
                    setMessage("");
                  }}
                >
                  <BookOpen size={18} />
                  <span>{item.title}</span>
                </button>
              ))}
              <small className="note">
                Uložené recepty se obnovují každých 10 sekund.
              </small>
            </aside>
            <section
              className="recipe-content"
              aria-label={draft ? "Úprava receptu" : "Detail receptu"}
            >
              {draft ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save();
                  }}
                  className="recipe-form"
                >
                  <h2>{draft.id ? "Upravit recept" : "Nový recept"}</h2>
                  <label className="field-label">
                    Název receptu
                    <input
                      autoFocus
                      required
                      maxLength={120}
                      value={draft.title}
                      disabled={pending}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                      placeholder="Například ovesná kaše s jablky"
                    />
                  </label>
                  <label className="field-label">
                    Kategorie
                    <select
                      value={draft.category}
                      disabled={pending}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          category: e.target.value as MealCategory,
                        })
                      }
                    >
                      {mealCategories.map((item) => (
                        <option value={item.id} key={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Suroviny
                    <textarea
                      rows={6}
                      maxLength={10000}
                      value={draft.ingredients}
                      disabled={pending}
                      onChange={(e) =>
                        setDraft({ ...draft, ingredients: e.target.value })
                      }
                      placeholder={
                        "Každou surovinu můžete napsat na nový řádek."
                      }
                    />
                  </label>
                  <label className="field-label">
                    Postup
                    <textarea
                      rows={9}
                      maxLength={20000}
                      value={draft.steps}
                      disabled={pending}
                      onChange={(e) =>
                        setDraft({ ...draft, steps: e.target.value })
                      }
                      placeholder="Jak jídlo připravit…"
                    />
                  </label>
                  <div className="actions">
                    <Button
                      type="submit"
                      disabled={pending || !draft.title.trim()}
                    >
                      <Save size={18} />
                      {pending ? "Ukládám…" : "Uložit recept"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending}
                      onClick={() => {
                        if (leaveDraft()) {
                          setDraft(null);
                          setMessage("");
                        }
                      }}
                    >
                      Zrušit úpravy
                    </Button>
                  </div>
                  <p className="note">
                    Změny se odešlou až po stisknutí Uložit recept.
                  </p>
                </form>
              ) : selected ? (
                detail.isError ? (
                  <div role="alert">
                    <p>{detail.error.message}</p>
                    <Button
                      variant="outline"
                      onClick={() => void detail.refetch()}
                    >
                      Obnovit recept
                    </Button>
                  </div>
                ) : detail.isPending ? (
                  <p role="status">Načítání receptu…</p>
                ) : (
                  recipe && (
                    <article className="recipe-article">
                      <div className="recipe-title">
                        <div>
                          <span className="eyebrow">
                            {
                              mealCategories.find(
                                (item) => item.id === recipe.category,
                              )?.label
                            }
                          </span>
                          <h2>{recipe.title}</h2>
                        </div>
                        <div className="actions">
                          <Button
                            variant="outline"
                            onClick={() => edit(recipe)}
                          >
                            <Pencil size={17} /> Upravit
                          </Button>
                          <Button
                            variant="ghost"
                            aria-label="Odebrat recept"
                            onClick={() => setDeleteOpen(true)}
                          >
                            <Trash2 size={18} />
                          </Button>
                        </div>
                      </div>
                      <h3>Suroviny</h3>
                      <p className="recipe-text">
                        {recipe.ingredients ||
                          "Suroviny zatím nejsou vyplněné."}
                      </p>
                      <h3>Postup</h3>
                      <p className="recipe-text">
                        {recipe.steps || "Postup zatím není vyplněný."}
                      </p>
                      <small className="note">
                        Upraveno{" "}
                        {new Date(recipe.updatedAt).toLocaleString("cs-CZ", {
                          timeZone: "Europe/Prague",
                        })}
                      </small>
                    </article>
                  )
                )
              ) : (
                <div className="recipe-welcome">
                  <BookOpen size={32} />
                  <h2>Vaše recepty na jednom místě</h2>
                  <p>Otevřete recept ze seznamu nebo přidejte nový.</p>
                </div>
              )}
            </section>
          </div>
        </>
      )}
      <Dialog.Root
        open={deleteOpen}
        onOpenChange={(value) => {
          if (!pending) setDeleteOpen(value);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <Dialog.Title>Odebrat recept?</Dialog.Title>
            <Dialog.Description>
              Recept „{recipe?.title}“ zmizí ze seznamu na počítači i v tabletu.
            </Dialog.Description>
            <div className="actions">
              <Button
                variant="outline"
                disabled={pending}
                onClick={() => setDeleteOpen(false)}
              >
                Ponechat recept
              </Button>
              <Button disabled={pending} onClick={() => void remove()}>
                {pending ? "Odebírám…" : "Odebrat recept"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
