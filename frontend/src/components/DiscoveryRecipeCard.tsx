import { Link, useNavigate } from "react-router-dom";
import { Clock, Flame, Heart, Utensils } from "lucide-react";
import type { TrendingRecipe } from "../services/api";

/** Shared public fields keep trending and personalized cards consistent. */
export function DiscoveryRecipeCard({ recipe, rank }: { recipe: TrendingRecipe; rank?: number }) {
  const navigate = useNavigate();

  return (
    <Link to={`/recipes/${recipe.id}`} className="recipe-card trending-card group">
      {rank !== undefined && <span className="trending-rank-badge">#{rank}</span>}
      {recipe.image_url ? (
        <div className="overflow-hidden rounded-xl">
          <img
            src={recipe.image_url}
            alt=""
            loading="lazy"
            className="transition-transform duration-300 group-hover:scale-105"
            onError={(event) => {
              // Hide unavailable photos without hiding the recipe's readable title.
              event.currentTarget.hidden = true;
            }}
          />
        </div>
      ) : (
        <span className="trending-placeholder">
          <Utensils className="w-5 h-5 text-orange-600/80" aria-hidden="true" />
          <span>No photo yet</span>
        </span>
      )}
      <h3 className="font-bold text-stone-900 leading-snug">{recipe.title}</h3>
      <p
        className="small muted hover:text-orange-700 transition-colors cursor-pointer inline-flex items-center gap-1"
        title={`View @${recipe.author_username}'s profile`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          navigate(`/users/${encodeURIComponent(recipe.author_username)}`);
        }}
      >
        <span>By {recipe.author_username}</span>
        <span>·</span>
        <Clock className="w-3 h-3 inline text-amber-600" aria-hidden="true" />
        <span>{recipe.cook_time_mins} min cook</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {recipe.cuisine && (
          <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-800 border border-orange-200/70 font-medium">
            {recipe.cuisine}
          </span>
        )}
        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 font-medium capitalize">
          {recipe.difficulty}
        </span>
      </div>
      <p className="small text-stone-600 inline-flex items-center gap-2 mt-auto pt-1">
        <span className="inline-flex items-center gap-1">
          <Heart className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
          {recipe.likes_count} likes
        </span>
        <span>·</span>
        <span className="inline-flex items-center gap-1">
          <Flame className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
          {recipe.completed_count} cooked
        </span>
      </p>
    </Link>
  );
}
