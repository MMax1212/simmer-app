import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AddToGroceryModal } from "../components/AddToGroceryModal";
import { BookmarkButton } from "../components/BookmarkButton";
import { ErrorMessage } from "../components/ErrorMessage";
import { FollowButton } from "../components/FollowButton";
import { RecipeBadges } from "../components/RecipeBadges";
import { useAuth } from "../context/auth";
import { api, errorText, getRecipeBookmarkStatus, type Recipe, type RecipeComment } from "../services/api";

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

  // --- US1.5: Task 5.4: Fetch Recipe Detail from Backend ---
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
    if (user) {
      getRecipeBookmarkStatus(Number(id))
        .then((res) => { if (active) setIsBookmarked(Boolean(res?.bookmarked ?? res?.bookmark)); })
        .catch(() => {});
    } else {
      setIsBookmarked(false);
    }
    return () => { active = false; };
  }, [id, user]);

  if (error) return <ErrorMessage error={error} />;
  if (!recipe) return <p className="muted">Loading…</p>;

  const canEdit = user && (user.id === recipe.author_id || user.role === "admin");

  async function onDelete() {
    if (!recipe || !confirm(`Delete "${recipe.title}"?`)) return;
    try {
      await api.deleteRecipe(recipe.id);
      navigate("/recipes/my-recipes");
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
    <article className="card">
      <div className="flex items-start justify-between gap-3">
        <h1 style={{ marginBottom: 0 }}>{recipe.title}</h1>
        {user && (
          <BookmarkButton
            recipeId={recipe.id}
            initialBookmarked={isBookmarked}
            onToggle={(_, saved) => setIsBookmarked(saved)}
          />
        )}
      </div>
      <div className="flex items-center gap-3 my-1">
        <p className="muted">
          by{" "}
          <Link
            to={`/users/${encodeURIComponent(recipe.author_username)}`}
            className="font-semibold text-slate-800 hover:text-rose-600 transition-colors"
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
      {recipe.image_url && <img src={recipe.image_url} alt={recipe.title} className="max-h-80 w-full rounded-lg object-cover" />}
      <p className="muted">{[recipe.cuisine, recipe.meal_type, recipe.difficulty].filter(Boolean).join(" · ")}</p>
      {recipe.tags && recipe.tags.length > 0 && (
        <RecipeBadges tags={recipe.tags} className="my-2" ariaLabel="Recipe dietary and occasion tags" />
      )}
      {recipe.description && <p>{recipe.description}</p>}
      <ul className="meta">
        {recipe.prep_time_mins != null && <li>Prep {recipe.prep_time_mins} min</li>}
        {recipe.cook_time_mins != null && <li>Cook {recipe.cook_time_mins} min</li>}
        {recipe.servings != null && <li>Serves {recipe.servings}</li>}
      </ul>
      {recipe.ingredients.length > 0 && (
        <>
          <h2>Ingredients</h2>
          <ul>
            {recipe.ingredients.map((i) => (
              <li key={i.id}><label className="ingredient-check"><input type="checkbox" checked={checked.includes(i.id!)} onChange={(event) => setChecked((current) => event.target.checked ? [...current, i.id!] : current.filter((id) => id !== i.id))} /><span style={{ textDecoration: checked.includes(i.id!) ? "line-through" : "none" }}>{[i.amount, i.unit, i.name].filter((x) => x != null && x !== "").join(" ")}</span></label></li>
            ))}
          </ul>
        </>
      )}
      <details><summary>Required kitchen tools</summary>
        {recipe.tools?.length ? <ul>{recipe.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul> : <p className="muted">No special tools listed.</p>}
      </details>
      <h2>Instructions</h2>
      <ol className="list-decimal pl-6 space-y-3">{recipe.steps.map((step) => <li key={step.id} className="instructions">{step.instruction}</li>)}</ol>

      {logSuccess && (
        <p role="status" className="success">
          Saved to cooking history
        </p>
      )}

      <div className="row" style={{ marginTop: "1rem" }}>
        <button
          type="button"
          className="button secondary"
          onClick={() => setShowGroceryModal(true)}
        >
          + Add to Grocery List
        </button>
        {user && (
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setShowLogModal(true);
              setLogError(null);
            }}
          >
            I Cooked This
          </button>
        )}
        {canEdit && (
          <>
            <Link to={`/recipes/${recipe.id}/edit`} className="button">Edit</Link>
            <button className="danger" onClick={onDelete}>Delete</button>
          </>
        )}
      </div>

      {showLogModal && (
        <div role="dialog" aria-label="I Cooked This" className="modal-backdrop">
          <div className="card modal-content">
            <h2>I Cooked This</h2>
            {logError && <p role="alert" className="error">{logError}</p>}
            <form onSubmit={(e) => { e.preventDefault(); onSaveCookingLog(); }}>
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
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <label key={star}>
                      <input
                        type="radio"
                        name="rating"
                        value={star}
                        checked={rating === star}
                        onChange={() => setRating(star)}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      />
                      {star} star{star > 1 ? "s" : ""}
                    </label>
                  ))}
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
      <section className="mt-8 pt-6 border-t border-slate-200">
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          Comments & Cooking Tips
          <span className="text-sm font-normal text-slate-500">({(comments ?? []).length})</span>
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
              className="w-full p-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 mb-2"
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
          <div className="card text-center py-4 mb-6 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-600">
              <Link to="/login" className="font-semibold text-rose-600 hover:underline">Log in</Link> to share comments or cooking tips.
            </p>
          </div>
        )}

        {/* Comments List */}
        {(!comments || comments.length === 0) ? (
          <p className="text-sm text-slate-400 italic py-4">No comments yet. Be the first to share your cooking experience!</p>
        ) : (
          <div className="space-y-4">
            {(comments || []).map((c) => (
              <div key={c.id} className="p-4 border border-slate-100 rounded-lg bg-slate-50/60 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {c.avatar_url ? (
                    <img src={c.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-xs border border-rose-200 select-none">
                      {c.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-800">
                        @{c.username}
                      </span>
                      <time className="text-xs text-slate-400">
                        {new Date(c.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </time>
                    </div>
                    <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{c.content}</p>
                  </div>
                </div>

                {user && (user.id === c.user_id || user.role === "admin") && (
                  <button
                    type="button"
                    onClick={() => onDeleteComment(c.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 transition-colors p-1"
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
