import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText, type Recipe } from "../services/api";

const PAGE_SIZE = 20;
interface Props {
  value: number | null;
  onChange: (id: number | null) => void;
  disabled: boolean;
}

/** Optional lazy library browsing must not block publishing an unattached post. */
export function RecipeAttachmentPicker({ value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    // One extra row identifies another page without downloading the entire library.
    api.myRecipes(offset, PAGE_SIZE + 1, true)
      .then((items) => {
        if (!active) return;
        setHasMore(items.length > PAGE_SIZE);
        // Stable IDs prevent duplicates if the library changes between page requests.
        setRecipes((previous) => [...new Map(
          [...previous, ...items.slice(0, PAGE_SIZE)].map((recipe) => [recipe.id, recipe]),
        ).values()]);
      })
      .catch((failure) => { if (active) setError(errorText(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, offset, attempt]);

  if (!open) return (
    <button type="button" className="secondary" disabled={disabled} onClick={() => setOpen(true)}>
      Attach a recipe
    </button>
  );
  return (
    <fieldset>
      <legend>Recipe attachment (optional)</legend>
      <p className="small muted">Choose from recipes you created or saved.</p>
      <label>Recipe to attach
        <select value={value ?? ""} disabled={disabled || loading}
          onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}>
          <option value="">No recipe attached</option>
          {recipes.map((recipe) => (
            <option key={recipe.id} value={recipe.id}>
              {recipe.title} by {recipe.author_username}
            </option>
          ))}
        </select>
      </label>
      {loading && <p role="status">Loading your recipe library…</p>}
      {error && <div>
        <p role="alert">Could not load recipes: {error}</p>
        <button type="button" disabled={disabled || loading}
          onClick={() => setAttempt((previous) => previous + 1)}>Retry loading recipes</button>
      </div>}
      {!loading && !error && recipes.length === 0 && <p>No created or saved recipes yet.</p>}
      {hasMore && !error && <button type="button" disabled={disabled || loading}
        onClick={() => setOffset(offset + PAGE_SIZE)}>Load more recipes</button>}
      {value !== null && <Link to={`/recipes/${value}`} target="_blank" rel="noreferrer">
        Preview attached recipe (opens a new tab)
      </Link>}
    </fieldset>
  );
}
