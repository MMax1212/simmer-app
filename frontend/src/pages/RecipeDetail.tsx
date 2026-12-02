import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, ChefHat, Clock, Flame, ShoppingCart, Star, Users, Wrench } from "lucide-react";
import { AddToGroceryModal } from "../components/AddToGroceryModal";
import { BookmarkButton } from "../components/BookmarkButton";
import { ErrorMessage } from "../components/ErrorMessage";
import { FollowButton } from "../components/FollowButton";
import { RecipeBadges } from "../components/RecipeBadges";
import { useAuth } from "../context/auth";
import { api, errorText, getRecipeBookmarkStatus, resolveMediaUrl, type Recipe, type RecipeComment } from "../services/api";

// --- US1.5: Personal Recipe Tab (Recipe Detail Display & Author Actions) ---
export function RecipeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  // Cooking progress is local UI state, not a change to the saved recipe.
  const [checked, setChecked] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  // --- US4.2 Task 4.2.4: Grocery List Modal State ---
  const [showGroceryModal, setShowGroceryModal] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // --- US2.3 Task 2.3.3: "I Cooked This!" Modal State ---
  const [showLogModal, setShowLogModal] = useState(false);
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [logError, setLogError] = useState<string | null>(null);
  const [logSuccess, setLogSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Recipe Discussion Comments & Cooking Tips State
  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  // --- US1.5: Task 5.4: Fetch Recipe Detail & Comments when route ID changes ---
  useEffect(() => {
    let active = true;
    setRecipe(null);
    setComments([]);
    // Ingredient IDs and progress belong to the recipe currently being viewed.
    setChecked([]);
    setError(null);
    api.getRecipe(Number(id)).then((value) => { if (active) setRecipe(value); })
      .catch((e) => { if (active) setError(errorText(e)); });
    // Load recipe comments independently; ignore non-array or transient errors so the recipe still renders.
    api.getRecipeComments(Number(id))
      .then((items) => { if (active && Array.isArray(items)) setComments(items); })
      .catch(() => {});
    return () => { active = false; };
  }, [id]);

  // Keep bookmark status isolated from recipe loading so auth resolution never resets the view.
  useEffect(() => {
    let active = true;
    if (!user) {
      setIsBookmarked(false);
      return;
    }
    getRecipeBookmarkStatus(Number(id))
      .then((res) => { if (active) setIsBookmarked(Boolean(res?.bookmarked ?? res?.bookmark)); })
      .catch(() => {});
    return () => { active = false; };
  }, [id, user?.id]);

  if (error) return <ErrorMessage error={error} />;
  if (!recipe) return <p className="muted">Loading…</p>;

  const canEdit = user && (user.id === recipe.author_id || user.role === "admin");

  async function onDelete() {
    if (!recipe || !confirm(`Delete "${recipe.title}"?`)) return;
    try {
      await api.deleteRecipe(recipe.id);
      navigate("/recipes/my-recipes", {
        state: { notice: `Recipe deleted: "${recipe.title}"` },
      });
    } catch (e) {
      setError(errorText(e));
    }
  }

  // --- US2.3 Task 2.3.3: Submit Cooking Log Action ---
  async function onSaveCookingLog() {
    if (isSubmittingRef.current || !recipe) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setLogError(null);

    const body: { notes?: string; rating?: number } = {};
    if (notes.trim()) body.notes = notes.trim();
    if (rating !== null) body.rating = rating;

    try {
      await api.completeRecipe(recipe.id, body);
      setShowLogModal(false);
      setLogSuccess(true);
    } catch (e) {
      setLogError(errorText(e));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function onCancelLog() {
    setShowLogModal(false);
    setLogError(null);
  }

  // Append a newly posted comment directly to local state to avoid re-fetching the thread.
  async function onAddComment(e: FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || commentSubmitting || !recipe) return;
    setCommentSubmitting(true);
    setCommentError(null);
    try {
      const newComment = await api.createRecipeComment(recipe.id, commentText.trim());
      setComments((prev) => [...prev, newComment]);
      setCommentText("");
    } catch (err) {
      setCommentError(errorText(err));
    } finally {
      setCommentSubmitting(false);
    }
  }

  // Remove a comment after backend deletion succeeds (allowed for comment owner or admin).
  async function onDeleteComment(commentId: number) {
    if (!recipe) return;
    try {
      await api.deleteRecipeComment(recipe.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      setCommentError(errorText(err));
    }
  }

  return (
    <article className="card !p-6 md:!p-8 space-y-8">
      {/* Top 2-Column Editorial Hero: Uncropped Framed Dish Photo + Metadata & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {recipe.image_url && (
          <div className="md:col-span-5 recipe-hero-media bg-[#f5efe6] border border-[#e2d7c8] rounded-2xl p-2 flex items-center justify-center overflow-hidden shadow-sm">
            <img
              src={resolveMediaUrl(recipe.image_url)}
              alt={recipe.title}
              className="max-h-96 w-full rounded-xl object-contain"
            />
          </div>
        )}

        <div className={recipe.image_url ? "md:col-span-7 flex flex-col gap-3.5" : "md:col-span-12 flex flex-col gap-3.5"}>
          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {recipe.cuisine && (
              <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-800 border border-orange-200/80">
                {recipe.cuisine}
              </span>
            )}
            {recipe.meal_type && (
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 capitalize">
                {recipe.meal_type}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 capitalize">
              {recipe.difficulty}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <h1 className="!mb-0 text-2xl md:text-3xl font-extrabold text-stone-900 tracking-tight">
              {recipe.title}
            </h1>
            {user && (
              <BookmarkButton
                recipeId={recipe.id}
                initialBookmarked={isBookmarked}
                onToggle={(_, saved) => setIsBookmarked(saved)}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="muted text-sm">
              by{" "}
              <Link
                to={`/users/${encodeURIComponent(recipe.author_username)}`}
                className="font-semibold text-stone-800 hover:text-orange-700 transition-colors"
              >
                @{recipe.author_username}
              </Link>
            </p>
            <FollowButton
              targetUserId={recipe.author_id}
              targetUsername={recipe.author_username}
              currentUserId={user?.id}
              size="sm"
            />
          </div>

          {recipe.description && (
            <p className="text-stone-700 leading-relaxed text-[0.98rem]">{recipe.description}</p>
          )}

          {recipe.tags && recipe.tags.length > 0 && (
            <RecipeBadges tags={recipe.tags} className="my-1" ariaLabel="Recipe dietary and occasion tags" />
          )}

          {/* Prep / Cook / Servings Stat Pills */}
          <ul className="meta !gap-3 pt-1">
            {recipe.prep_time_mins != null && (
              <li className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#faf6f0] border border-[#e7ddd0] text-stone-800 font-medium text-sm">
                <Clock className="w-4 h-4 text-orange-600" aria-hidden="true" />
                <span>Prep {recipe.prep_time_mins} min</span>
              </li>
            )}
            {recipe.cook_time_mins != null && (
              <li className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#faf6f0] border border-[#e7ddd0] text-stone-800 font-medium text-sm">
                <Flame className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>Cook {recipe.cook_time_mins} min</span>
              </li>
            )}
            {recipe.servings != null && (
              <li className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#faf6f0] border border-[#e7ddd0] text-stone-800 font-medium text-sm">
                <Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>Serves {recipe.servings}</span>
              </li>
            )}
          </ul>

          {logSuccess && (
            <div
              role="status"
              className="success inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-semibold text-sm"
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>Saved to cooking history</span>
            </div>
          )}

          {/* Primary Action Bar */}
          <div className="row pt-2">
            <button
              type="button"
              className="button secondary inline-flex items-center gap-1.5"
              onClick={() => setShowGroceryModal(true)}
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>+ Add to Grocery List</span>
            </button>
            {user && (
              <button
                type="button"
                className="button secondary inline-flex items-center gap-1.5"
                onClick={() => {
                  setShowLogModal(true);
                  setLogError(null);
                }}
              >
                <ChefHat className="w-4 h-4" aria-hidden="true" />
                <span>I Cooked This</span>
              </button>
            )}
            {canEdit && (
              <>
                <Link to={`/recipes/${recipe.id}/edit`} className="button">Edit</Link>
                <button className="danger" onClick={onDelete}>Delete</button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content 2-Column Split: Ingredients + Tools Left, Instructions Right */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-stone-200/80">
        <div className="md:col-span-5 flex flex-col gap-5">
          {recipe.ingredients.length > 0 && (
            <section className="rounded-2xl bg-[#faf6f0] border border-[#e7ddd0] p-5">
              <h2 className="!mt-0 !mb-3 text-lg font-bold text-stone-900">Ingredients</h2>
              <ul className="!pl-0 list-none space-y-1.5">
                {recipe.ingredients.map((i) => {
                  const isChecked = checked.includes(i.id!);
                  return (
                    <li key={i.id}>
                      <label className="ingredient-check flex flex-row items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(event) =>
                            setChecked((current) =>
                              event.target.checked
                                ? [...current, i.id!]
                                : current.filter((itemId) => itemId !== i.id),
                            )
                          }
                        />
                        <span
                          className={`text-sm ${isChecked ? "line-through text-stone-400" : "text-stone-800"}`}
                        >
                          {[i.amount, i.unit, i.name].filter((x) => x != null && x !== "").join(" ")}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <details className="rounded-2xl bg-[#faf6f0] border border-[#e7ddd0] px-4 py-3">
            <summary className="cursor-pointer font-semibold text-sm text-stone-800 inline-flex items-center gap-2">
              <Wrench className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <span>Required kitchen tools</span>
            </summary>
            <div className="mt-2.5 pl-1">
              {recipe.tools?.length ? (
                <ul className="list-disc pl-5 text-sm text-stone-700 space-y-1">
                  {recipe.tools.map((tool) => (
                    <li key={tool}>{tool}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted text-sm">No special tools listed.</p>
              )}
            </div>
          </details>
        </div>

        <section className="md:col-span-7">
          <h2 className="!mt-0 !mb-4 text-lg font-bold text-stone-900">Instructions</h2>
          <ol className="list-decimal pl-6 space-y-3">
            {recipe.steps.map((step) => (
              <li
                key={step.id}
                className="instructions rounded-xl bg-[#fcfaf7] border border-[#eae3d9] px-4 py-3 text-stone-800 text-[0.96rem] leading-relaxed shadow-xs"
              >
                {step.instruction}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {showLogModal && (
        <div role="dialog" aria-label="I Cooked This" className="modal-backdrop">
          <div className="card modal-content">
            <h2 className="!mt-0">I Cooked This</h2>
            {logError && <p role="alert" className="error">{logError}</p>}
            <form onSubmit={(e) => { e.preventDefault(); onSaveCookingLog(); }} className="flex flex-col gap-3">
              <label htmlFor="notes">
                Notes
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How did it turn out? Any modifications?"
                rows={3}
              />
              <fieldset>
                <legend>Rating</legend>
                <div className="star-rating flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const selected = rating !== null && star <= rating;
                    return (
                      <label
                        key={star}
                        className={`!flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer text-xs font-semibold transition-colors ${
                          selected
                            ? "bg-amber-50 border-amber-400 text-amber-800"
                            : "bg-white border-stone-200 text-stone-600 hover:border-amber-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="rating"
                          value={star}
                          checked={rating === star}
                          onChange={() => setRating(star)}
                          aria-label={`${star} star${star > 1 ? "s" : ""}`}
                          className="sr-only"
                        />
                        <Star
                          className={`w-3.5 h-3.5 ${selected ? "fill-amber-500 text-amber-500" : "text-stone-400"}`}
                          aria-hidden="true"
                        />
                        <span>{star}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <div className="row">
                <button
                  type="submit"
                  disabled={isSubmitting}
                >
                  Save cooking log
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={onCancelLog}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AddToGroceryModal
        isOpen={showGroceryModal}
        onClose={() => setShowGroceryModal(false)}
        initialRecipeId={recipe.id}
        initialRecipeTitle={recipe.title}
      />

      {/* --- Recipe Comments & Cooking Tips Section --- */}
      <section className="mt-4 pt-6 border-t border-stone-200">
        <h2 className="!mt-0 text-xl font-bold text-stone-900 mb-4 flex items-center gap-2">
          Comments & Cooking Tips
          <span className="text-sm font-normal text-stone-500">({(comments ?? []).length})</span>
        </h2>

        {commentError && <ErrorMessage error={commentError} />}

        {/* Comment Submission Form */}
        {user ? (
          <form onSubmit={onAddComment} className="mb-6">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Share your tips, variations, or feedback on this recipe…"
              rows={2}
              className="w-full p-3 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mb-2"
              aria-label="Add a comment"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={commentSubmitting || !commentText.trim()}
                className="button"
              >
                {commentSubmitting ? "Posting…" : "Post Comment"}
              </button>
            </div>
          </form>
        ) : (
          <div className="card text-center py-4 mb-6 bg-[#faf6f0] border border-[#e7ddd0]">
            <p className="text-sm text-stone-600">
              <Link to="/login" className="font-semibold text-orange-700 hover:underline">Log in</Link> to share comments or cooking tips.
            </p>
          </div>
        )}

        {/* Comments List */}
        {(!comments || comments.length === 0) ? (
          <p className="text-sm text-stone-500 italic py-4">No comments yet. Be the first to share your cooking experience!</p>
        ) : (
          <div className="space-y-4">
            {(comments || []).map((c) => (
              <div key={c.id} className="p-4 border border-[#eae3d9] rounded-xl bg-[#fcfaf7] flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {c.avatar_url ? (
                    <img src={resolveMediaUrl(c.avatar_url)} alt="" className="w-8 h-8 rounded-full object-cover border border-stone-200" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-800 font-bold flex items-center justify-center text-xs border border-orange-200 select-none">
                      {c.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-stone-800">
                        @{c.username}
                      </span>
                      <time className="text-xs text-stone-400">
                        {new Date(c.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </time>
                    </div>
                    <p className="text-sm text-stone-700 mt-1 whitespace-pre-wrap">{c.content}</p>
                  </div>
                </div>

                {user && (user.id === c.user_id || user.role === "admin") && (
                  <button
                    type="button"
                    onClick={() => onDeleteComment(c.id)}
                    className="link-button text-xs text-stone-500 hover:text-red-700 transition-colors p-1"
                    title="Delete comment"
                    aria-label={`Delete comment by ${c.username}`}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </article>
  );
}
