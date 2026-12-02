import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Utensils } from "lucide-react";
import type { RecipeSummary } from "../services/api";
import { RecipeBadges } from "./RecipeBadges";
import { AddToGroceryModal } from "./AddToGroceryModal";

export interface RecipeCardProps {
  recipe: RecipeSummary;
  className?: string;
}

export function RecipeCard({ recipe, className }: RecipeCardProps) {
  const navigate = useNavigate();
  const [showGroceryModal, setShowGroceryModal] = useState(false);
  const [imgError, setImgError] = useState(false);

  return (
    <>
      <div className={`recipe-card-wrapper relative group ${className || ""}`.trim()}>
        <Link
          to={`/recipes/${recipe.id}`}
          className="recipe-card block"
        >
          {recipe.image_url && !imgError ? (
            <div className="overflow-hidden rounded-[10px] w-full h-[150px]">
              <img
                src={recipe.image_url}
                alt={recipe.title}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          ) : (
            <div
              className="w-full h-[150px] rounded-[10px] flex flex-col items-center justify-center gap-1 text-orange-700/80"
              style={{ background: "linear-gradient(135deg, #fff0e5 0%, #ffe0cc 55%, #ffd2b8 100%)" }}
            >
              <Utensils className="w-6 h-6" aria-hidden="true" />
            </div>
          )}
          <h3 className="font-bold text-stone-900 mt-1">{recipe.title}</h3>
          {recipe.cuisine && <span className="small muted">Cuisine: {recipe.cuisine}</span>}
          {/* Navigate to the author's public profile without triggering the outer recipe card Link. */}
          <p
            className="small muted hover:text-orange-700 transition-colors cursor-pointer"
            title={`View @${recipe.author_username}'s profile`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/users/${encodeURIComponent(recipe.author_username)}`);
            }}
          >
            By {recipe.author_username} · {recipe.cook_time_mins} min · {recipe.difficulty}
          </p>
          {recipe.tags && recipe.tags.length > 0 && (
            <RecipeBadges tags={recipe.tags} ariaLabel={`Badges for ${recipe.title}`} />
          )}
        </Link>

        {/* Quick action: Add to Grocery List */}
        <button
          type="button"
          aria-label={`Add ${recipe.title} to grocery list`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowGroceryModal(true);
          }}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-white/95 hover:bg-orange-50 text-stone-700 hover:text-orange-600 shadow-sm border border-stone-200 transition-colors"
          title="Add to Grocery List"
        >
          <ShoppingCart className="w-4 h-4" />
        </button>
      </div>

      {showGroceryModal && (
        <AddToGroceryModal
          isOpen={showGroceryModal}
          onClose={() => setShowGroceryModal(false)}
          initialRecipeId={recipe.id}
          initialRecipeTitle={recipe.title}
        />
      )}
    </>
  );
}
