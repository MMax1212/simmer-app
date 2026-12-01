import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, SlidersHorizontal, X } from "lucide-react";
import { DietaryFilterDrawer } from "../components/DietaryFilterDrawer";
import { ErrorMessage } from "../components/ErrorMessage";
import { RecipeCard } from "../components/RecipeCard";
import { api, errorText, type RecipeSummary } from "../services/api";

const POPULAR_TAGS = [
  "#quick",
  "#easy",
  "#healthy",
  "#dinner",
  "#mealprep",
  "#vegetarian",
  "#onepot",
  "#comfortfood",
];

function normalizeTag(raw: string): string {
  const cleaned = raw.trim().replace(/^#+/, "");
  return cleaned ? `#${cleaned}` : "";
}

export function RecipesPage() {
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [selectedTags, setSelectedTags] = useState<string[]>(() => {
    const t = searchParams.get("tag");
    return t ? t.split(",").map((s) => normalizeTag(s)).filter(Boolean) : [];
  });
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>(() => {
    const c = searchParams.get("cuisine");
    return c ? c.split(",").map((s) => s.trim()).filter(Boolean) : [];
  });
  const [selectedDietary, setSelectedDietary] = useState<string[]>(() => {
    const d = searchParams.get("dietary");
    return d ? d.split(",").map((s) => (s.startsWith("#") ? s : `#${s.trim()}`)) : [];
  });
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(() => {
    const o = searchParams.get("occasion");
    return o ? o.split(",").map((s) => (s.trim().startsWith("#") ? s.trim() : `#${s.trim()}`)).filter(Boolean) : [];
  });
  const [selectedMaxTime, setSelectedMaxTime] = useState<number | null>(() => {
    const m = searchParams.get("max_time");
    return m ? Number(m) : null;
  });
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // US2.2 & US4.4: 300ms Debounce & live multi-facet search dispatch
  useEffect(() => {
    let active = true;
    setLoading(true);

    const timer = setTimeout(() => {
      const tagParam =
        selectedTags.length > 0
          ? selectedTags.map((t) => t.replace(/^#/, "")).join(",")
          : undefined;
      const cuisineParam =
        selectedCuisines.length > 0 ? selectedCuisines.join(",") : undefined;
      const dietaryParam =
        selectedDietary.length > 0
          ? selectedDietary.map((t) => t.replace(/^#/, "")).join(",")
          : undefined;
      const occasionParam =
        selectedOccasions.length > 0
          ? selectedOccasions.map((t) => t.replace(/^#/, "")).join(",")
          : undefined;
      const effectiveQuery = query.trim().startsWith("#") ? "" : query;

      api.searchRecipes({
        q: effectiveQuery,
        tag: tagParam,
        cuisine: cuisineParam,
        dietary: dietaryParam,
        occasion: occasionParam,
        max_time: selectedMaxTime ?? undefined,
      })
        .then((res) => {
          if (active) {
            setRecipes(res.items);
            setLoading(false);
          }
        })
        .catch((e) => {
          if (active) {
            setError(errorText(e));
            setLoading(false);
          }
        });
    }, 300); // 300ms debounce

    return () => {
      active = false;
      clearTimeout(timer); // Cancel timer if user types another letter within 300ms
    };
  }, [query, selectedTags, selectedCuisines, selectedDietary, selectedOccasions, selectedMaxTime]);

  const addTag = (raw: string) => {
    const tag = normalizeTag(raw);
    if (!tag) return;
    setSelectedTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      return exists ? prev : [...prev, tag];
    });
  };

  const removeTag = (tag: string) => {
    setSelectedTags((prev) => prev.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
  };

  const toggleTag = (tag: string) => {
    const norm = normalizeTag(tag);
    if (!norm) return;
    setSelectedTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === norm.toLowerCase());
      return exists
        ? prev.filter((t) => t.toLowerCase() !== norm.toLowerCase())
        : [...prev, norm];
    });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim().startsWith("#")) {
      e.preventDefault();
      addTag(query);
      setQuery("");
    }
  };

  const handleAddTagClick = () => {
    if (!query.trim()) return;
    addTag(query);
    setQuery("");
  };

  // Handler to clear search, category, custom tags, and dietary filters
  const handleResetFilters = () => {
    setQuery("");
    setSelectedTags([]);
    setSelectedCuisines([]);
    setSelectedDietary([]);
    setSelectedOccasions([]);
    setSelectedMaxTime(null);
  };

  const activeFiltersCount =
    selectedCuisines.length +
    selectedDietary.length +
    selectedOccasions.length +
    (selectedMaxTime !== null ? 1 : 0);

  return (
    <section>
      <h1>Explore Recipes</h1>
      <p className="muted" style={{ marginBottom: "1rem" }}>
        Discover recipes by title, ingredients, cuisine, or custom hashtags (e.g. #EzMeals).
      </p>

      {/* Search Input, Add Tag & Filter Button */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
        <input
          type="search"
          placeholder="Search recipes by title or ingredient..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleSearchKeyDown}
          style={{ flex: 1 }}
        />
        <button
          type="button"
          onClick={handleAddTagClick}
          disabled={!query.trim()}
          className="secondary"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.3rem",
            whiteSpace: "nowrap",
          }}
        >
          <Plus size={16} />
          <span>Add Tag</span>
        </button>
        <button
          type="button"
          onClick={() => setIsFilterDrawerOpen(true)}
          className={`chip ${activeFiltersCount > 0 ? "on" : ""}`}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", whiteSpace: "nowrap" }}
        >
          <SlidersHorizontal size={16} />
          <span>Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}</span>
        </button>
      </div>

      {/* Active Custom Tag Badges */}
      {selectedTags.length > 0 && (
        <div
          className="chips"
          style={{ marginBottom: "0.75rem", alignItems: "center" }}
          role="group"
          aria-label="Active tag filters"
        >
          <span className="small muted" style={{ fontWeight: 600 }}>
            Active Tags:
          </span>
          {selectedTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => removeTag(tag)}
              className="chip on"
              aria-label={`Remove ${tag}`}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <span>{tag}</span>
              <X size={13} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedTags([])}
            className="link-button small"
            style={{ marginLeft: "0.25rem" }}
          >
            Clear tags
          </button>
        </div>
      )}

      {/* Popular / Common Tag Suggestions */}
      <div
        className="chips"
        style={{ marginBottom: "1.5rem", alignItems: "center" }}
        role="group"
        aria-label="Popular tag filters"
      >
        <span className="small muted" style={{ fontWeight: 600 }}>
          Popular Tags:
        </span>
        {POPULAR_TAGS.map((tag) => {
          const isActive = selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase());
          return (
            <button
              type="button"
              key={tag}
              className={`chip ${isActive ? "on" : ""}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {/* Cuisine, Dietary & Occasion Filter Drawer */}
      <DietaryFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        selectedCuisines={selectedCuisines}
        onCuisinesChange={setSelectedCuisines}
        selectedDietary={selectedDietary}
        onDietaryChange={setSelectedDietary}
        selectedOccasions={selectedOccasions}
        onOccasionsChange={setSelectedOccasions}
        selectedMaxTime={selectedMaxTime}
        onMaxTimeChange={setSelectedMaxTime}
        onClearAll={handleResetFilters}
        matchingCount={recipes ? recipes.length : undefined}
      />

      {error && <ErrorMessage error={error} />}
      {loading && !recipes && <p className="muted">Loading recipes…</p>}

      {/* Empty State (Task 2.4) */}
      {!loading && recipes && recipes.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: "2.5rem 1rem" }}>
          <p style={{ fontWeight: 600, fontSize: "1.1rem", marginBottom: "0.5rem" }}>
            No recipes match your search criteria.
          </p>
          <p className="muted" style={{ marginBottom: "1.2rem" }}>
            Try adjusting your search keywords or resetting filters.
          </p>
          <div>
            <button type="button" onClick={handleResetFilters}>
              Reset all filters
            </button>
          </div>
        </div>
      )}

      {/* Search Results Grid */}
      {recipes && recipes.length > 0 && (
        <div className="recipe-grid">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </section>
  );
}