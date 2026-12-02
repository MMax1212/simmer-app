import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { ErrorMessage } from "../components/ErrorMessage";
import { api, errorText, type Recipe } from "../services/api";

const PAGE_SIZE = 20;

// --- US1.5: Personal Recipe Tab (Personal Recipe Library Dashboard) ---
export function MyRecipes() {
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // --- US1.5: Task 5.2 & 5.3: Fetch and Paginate User-Specific Saved Recipes ---
  useEffect(() => {
    let active = true;
    setRecipes(null);
    setError(null);
    api.myRecipes(offset, PAGE_SIZE + 1).then((items) => { if (active) setRecipes(items); })
      .catch((e) => { if (active) setError(errorText(e)); });
    return () => { active = false; };
  }, [offset]);

  if (error) return <ErrorMessage error={error} />;
  if (!recipes) return <p className="muted">Loading…</p>;

  return <section>
    {notice && (
      <div
        role="status"
        className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
      >
        <CheckCircle2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        <span>{notice}</span>
      </div>
    )}
    <div className="row space-between"><h1>My Recipes</h1><Link to="/recipes/new" className="button">+ New recipe</Link></div>
    {recipes.length === 0 ? (
      <div className="flex flex-col items-center gap-4 py-10">
        <BookOpen size={64} aria-hidden="true" />
        <p className="muted">No recipes yet. <Link to="/recipes/new">Add your first one.</Link></p>
      </div>
    ) : <div className="recipe-grid">{recipes.slice(0, PAGE_SIZE).map((recipe) => (
      <Link to={"/recipes/" + recipe.id} key={recipe.id} className="recipe-card">
        <h3>{recipe.title}</h3>{recipe.description && <p className="muted clamp">{recipe.description}</p>}
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="row gap-1 my-1">
            {recipe.tags.map((t) => (
              <span key={t} className="chip on text-xs py-0.5 px-2 font-semibold">
                {t}
              </span>
            ))}
          </div>
        )}
        <p className="small">{recipe.prep_time_mins + recipe.cook_time_mins} min · serves {recipe.servings}</p>
      </Link>
    ))}</div>}
    {(offset > 0 || recipes.length > PAGE_SIZE) && <nav className="row mt-4" aria-label="Recipe pages">
      <button disabled={offset === 0} onClick={() => setOffset(offset - PAGE_SIZE)}>Previous</button>
      <span>Page {offset / PAGE_SIZE + 1}</span>
      <button disabled={recipes.length <= PAGE_SIZE} onClick={() => setOffset(offset + PAGE_SIZE)}>Next</button>
    </nav>}
  </section>;
}
