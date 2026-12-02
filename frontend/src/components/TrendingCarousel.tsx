import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { DiscoveryEmptyState } from "./DiscoveryEmptyState";
import { DiscoveryRecipeCard } from "./DiscoveryRecipeCard";
import { api, errorText, type TrendingRecipe } from "../services/api";

const TRENDING_CARD_LIMIT = 5;

/** A native scroll list supports touch, keyboard and buttons without auto-rotation. */
export function TrendingCarousel() {
  const [recipes, setRecipes] = useState<TrendingRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // Ignore stale completions after unmount or retry; StrictMode may run effects twice.
    let active = true;
    setLoading(true);
    setError(null);
    api.getTrendingRecipes(TRENDING_CARD_LIMIT)
      .then((items) => { if (active) setRecipes(items); })
      .catch((reason) => { if (active) setError(errorText(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  // The API includes only positive scores in active rankings; an all-zero nonempty
  // result therefore identifies its global cold-start fallback without changing the DTO.
  // Do not infer cold start from page size: active pages can legitimately be short.
  const isColdStart = recipes.length > 0 && recipes.every((recipe) => recipe.trending_score === 0);

  function scrollPage(direction: number) {
    const element = list.current;
    // No timed or smooth motion: scrolling remains under the reader's control.
    element?.scrollBy({ left: direction * element.clientWidth, behavior: "auto" });
  }

  return (
    <section aria-labelledby="trending-title" className="trending-section my-2">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-600" aria-hidden="true" />
          <h2 id="trending-title" className="!m-0 text-xl font-bold text-stone-900">
            Trending Recipes This Week
          </h2>
        </div>
        {!loading && !error && recipes.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous trending recipes"
              onClick={() => scrollPage(-1)}
              className="secondary !p-1.5 !rounded-full shadow-sm"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next trending recipes"
              onClick={() => scrollPage(1)}
              className="secondary !p-1.5 !rounded-full shadow-sm"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {loading && <p role="status" className="muted py-4">Loading trending recipes…</p>}
      {!loading && error && (
        <div className="p-5 bg-white border border-stone-200 rounded-2xl text-center text-sm text-stone-600 shadow-sm flex flex-col items-center gap-2.5">
          <p role="alert">Could not load trending recipes: {error}</p>
          <button
            type="button"
            className="secondary small"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Retry trending recipes
          </button>
        </div>
      )}
      {!loading && !error && recipes.length === 0 && (
        <DiscoveryEmptyState message="No recipes to discover yet." />
      )}
      {!loading && !error && recipes.length > 0 && (
        <>
          {isColdStart && (
            <div className="discovery-guidance rounded-xl flex items-center gap-2.5 text-sm">
              <span className="chip on">Fresh picks</span>
              <p>Not enough community activity yet. Here are fresh recipes to try.</p>
            </div>
          )}
          {/* Preserve server ranking, including its cold-start fallback ordering. */}
          <ul ref={list} className="trending-list" aria-label="Trending recipes" tabIndex={0}>
            {recipes.map((recipe, index) => (
              <li key={recipe.id} className="trending-item">
                <DiscoveryRecipeCard recipe={recipe} rank={index + 1} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
