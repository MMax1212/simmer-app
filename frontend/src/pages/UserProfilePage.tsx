import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Utensils, Calendar, AlertCircle } from "lucide-react";
import { FollowButton } from "../components/FollowButton";
import { RecipeCard } from "../components/RecipeCard";
import { useAuth } from "../context/auth";
import {
  api,
  errorText,
  type RecipeSummary,
  type UserPublic,
} from "../services/api";

/**
 * Public chef profile page (`/users/:username`).
 * Loads public profile metadata (avatar, bio, culinary preferences, follower stats)
 * and the chef's published recipes concurrently.
 */
export function UserProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<UserPublic | null>(null);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      api.getUserPublic(username),
      // Graceful fallback so a recipe-list error doesn't hide the profile card itself.
      api.getUserRecipes(username).catch(() => []),
    ])
      .then(([userProfile, userRecipes]) => {
        if (active) {
          setProfile(userProfile);
          setRecipes(userRecipes);
        }
      })
      .catch((err) => {
        if (active) setError(errorText(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username]);

  if (loading) {
    return <p className="muted py-12 text-center">Loading chef profile…</p>;
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center">
        <div className="card text-rose-600 bg-rose-50 border border-rose-200 p-6 flex flex-col items-center gap-3">
          <AlertCircle className="w-8 h-8 flex-shrink-0" />
          <h2 className="text-lg font-semibold text-slate-800">Chef Not Found</h2>
          <p className="text-slate-500 text-sm">
            {error || `We couldn't find a user profile for "@${username}".`}
          </p>
          <Link to="/" className="button secondary mt-2">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const memberSince = new Date(profile.created_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Profile Header Card */}
      <div className="card p-6 mb-8 border border-slate-200 rounded-xl bg-white shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.username}
                className="w-20 h-20 rounded-full object-cover border-2 border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-2xl border-2 border-rose-200 select-none">
                {profile.username.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-slate-900 leading-tight">
                @{profile.username}
              </h1>
              <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Joined {memberSince}
                </span>
                <span>·</span>
                <span>
                  <strong className="text-slate-700">{profile.followers_count}</strong>{" "}
                  {profile.followers_count === 1 ? "follower" : "followers"}
                </span>
                <span>
                  <strong className="text-slate-700">{profile.following_count}</strong> following
                </span>
              </div>
            </div>
          </div>

          <FollowButton
            targetUserId={profile.id}
            targetUsername={profile.username}
            initialFollowing={profile.is_following}
            initialFollowersCount={profile.followers_count}
            currentUserId={currentUser?.id}
            showCount
            size="md"
            onToggle={(_targetId, nextFollowing, nextCount) => {
              setProfile((prev) =>
                prev
                  ? {
                      ...prev,
                      is_following: nextFollowing,
                      followers_count: nextCount ?? prev.followers_count,
                    }
                  : prev
              );
            }}
          />
        </div>

        {profile.bio && (
          <p className="text-slate-700 text-sm mt-4 leading-relaxed whitespace-pre-wrap">
            {profile.bio}
          </p>
        )}

        {profile.culinary_preferences && profile.culinary_preferences.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Culinary Preferences
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.culinary_preferences.map((pref) => (
                <span
                  key={pref}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/60"
                >
                  {pref}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* User's Published Recipes Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-rose-500" />
            Recipes by @{profile.username}
            <span className="text-sm font-normal text-slate-500">({recipes.length})</span>
          </h2>
        </div>

        {recipes.length === 0 ? (
          <div className="card text-center py-12 border border-slate-200 rounded-xl bg-slate-50/50">
            <p className="text-slate-500 text-sm">
              @{profile.username} hasn&apos;t published any recipes yet.
            </p>
          </div>
        ) : (
          <div className="recipe-grid">
            {recipes.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
