import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorMessage } from "../components/ErrorMessage";
import { BookmarkButton } from "../components/BookmarkButton";
import { ImageUploadField } from "../components/ImageUploadField";
import { useAuth } from "../context/auth";
import { api, CULINARY_PREFS, errorText, isValidMediaLocation, resolveMediaUrl, type CookingHistoryItem, getSavedPosts } from "../services/api";

// --- US1.3 & US2.3: User Profile & Cooking History Tab Interface ---
export function Profile() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState<"profile" | "history" | "saved">("profile");

  // Profile Form State
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? "");
  const [prefs, setPrefs] = useState<string[]>(user?.culinary_preferences ?? []);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // --- US2.3 Task 2.3.4: Cooking History Tab State ---
  const [history, setHistory] = useState<CookingHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // --- US3.4 Task 3.4.4: Saved Posts Tab State ---
  const [savedPosts, setSavedPosts] = useState<any[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedError, setSavedError] = useState<string | null>(null);

  useEffect(() => {
  if (tab === "saved") {
    let active = true;
    setSavedLoading(true);
    setSavedError(null);
    getSavedPosts()
      .then((items) => {
        if (active) setSavedPosts(items);
      })
      .catch((err) => {
        if (active) setSavedError(errorText(err));
      })
      .finally(() => {
        if (active) setSavedLoading(false);
      });
    return () => {
      active = false;
    };
  }
}, [tab]);

  useEffect(() => {
    if (tab === "history") {
      let active = true;
      setHistoryLoading(true);
      setHistoryError(null);
      api.getCookingHistory()
        .then((items) => {
          if (active) setHistory(items);
        })
        .catch((err) => {
          if (active) setHistoryError(errorText(err));
        })
        .finally(() => {
          if (active) setHistoryLoading(false);
        });
      return () => {
        active = false;
      };
    }
  }, [tab]);

  if (!user) return null;

  const toggle = (p: string) => setPrefs(prefs.includes(p) ? prefs.filter((x) => x !== p) : [...prefs, p]);

  // --- US1.3: Task 3.3: Submit Profile Updates to Backend ---
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const trimmedAvatar = avatarUrl.trim();
    if (trimmedAvatar && !isValidMediaLocation(trimmedAvatar)) {
      setError("Enter a valid http or https avatar URL, or upload a photo from your device.");
      return;
    }
    try {
      setUser(await api.updateProfile({ bio: bio || null, avatar_url: trimmedAvatar || null, culinary_preferences: prefs }));
      setSaved(true);
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <div className="card max-w-2xl mx-auto !p-6 md:!p-8">
      <div className="profile-header pb-4 border-b border-stone-200/80 justify-between flex-wrap">
        <div className="flex items-center gap-4">
          {avatarUrl ? <img src={resolveMediaUrl(avatarUrl)} alt="" className="avatar border-2 border-orange-200" /> : <div className="avatar placeholder">{user.username[0].toUpperCase()}</div>}
          <div>
            <h1 className="!mb-0">{user.username}</h1>
            <p className="muted text-sm">{user.email}</p>
          </div>
        </div>
        {/* Posting is separate from profile settings and recipe creation. */}
        <Link to="/posts/new" className="button">Add post</Link>
      </div>

      {/* --- US2.3 Task 2.3.4: Navigation Tabs --- */}
      <div className="tab-bar flex gap-6 border-b border-stone-200 mb-4">
        <button
          type="button"
          className={`link-button pb-2.5 text-sm font-semibold transition-colors ${tab === "profile" ? "text-orange-700 border-b-2 border-orange-600 font-bold" : "text-stone-500 hover:text-stone-900"}`}
          onClick={() => setTab("profile")}
        >
          Profile Settings
        </button>
        <button
          type="button"
          className={`link-button pb-2.5 text-sm font-semibold transition-colors ${tab === "history" ? "text-orange-700 border-b-2 border-orange-600 font-bold" : "text-stone-500 hover:text-stone-900"}`}
          onClick={() => setTab("history")}
        >
          Cooking History
        </button>
        <button
          type="button"
          className={`link-button pb-2.5 text-sm font-semibold transition-colors ${tab === "saved" ? "text-orange-700 border-b-2 border-orange-600 font-bold" : "text-stone-500 hover:text-stone-900"}`}
          onClick={() => setTab("saved")}
        >
          Saved Posts
        </button>
      </div>

      {tab === "profile" && (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label>Bio<textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} rows={3} placeholder="Tell the community what you love to cook" /></label>
          <ImageUploadField
            label="Avatar image URL"
            value={avatarUrl}
            onChange={setAvatarUrl}
            maxLength={255}
            placeholder="https://…"
            helpText="Upload a profile photo from your device or paste an image link."
          />
          <fieldset className="bg-[#faf6f0] !border-[#e7ddd0]">
            <legend>Culinary preferences</legend>
            <p className="small muted mb-2">
              Selecting preferences personalizes your Recommended for You feed on the Home page.
            </p>
            <div className="chips">
              {Array.from(new Set([...CULINARY_PREFS, ...prefs])).map((p) => (
                <label key={p} className={`chip ${prefs.includes(p) ? "on" : ""}`}>
                  <input type="checkbox" checked={prefs.includes(p)} onChange={() => toggle(p)} />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>
          <ErrorMessage error={error} />
          {saved && <p className="success">Profile saved.</p>}
          <button type="submit">Save profile</button>
        </form>
      )}
      {tab === "history" && (
        /* --- US2.3 Task 2.3.4: Cooking History Tab View --- */
        <div className="cooking-history">
          <h2>Cooking History</h2>
          {historyLoading && <p className="muted">Loading cooking history…</p>}
          {historyError && <ErrorMessage error={historyError} />}
          {!historyLoading && !historyError && history.length === 0 && (
            <p className="muted">No cooking history yet. Cook a recipe and click "I Cooked This!" to track it here.</p>
          )}
          {!historyLoading && !historyError && history.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
              {history.map((item) => (
                <article key={item.id} className="card" style={{ padding: "1rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    {item.recipe_image_url && (
                      <img
                        src={item.recipe_image_url}
                        alt={item.recipe_title}
                        style={{ width: "64px", height: "64px", objectFit: "cover", borderRadius: "8px" }}
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: 0 }}>
                        <Link to={`/recipes/${item.recipe_id}`}>{item.recipe_title}</Link>
                      </h3>
                      <p className="muted" style={{ margin: "0.25rem 0" }}>
                        Cooked on {new Date(item.cooked_at).toLocaleDateString(undefined, {
                          year: "numeric", month: "short", day: "numeric"
                        })}
                      </p>
                      {item.rating && (
                        <div className="rating" aria-label={`${item.rating} out of 5 stars`}>
                          {"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}
                          <span className="muted" style={{ marginLeft: "0.5rem" }}>({item.rating}/5)</span>
                        </div>
                      )}
                      {item.notes && (
                        <p style={{ marginTop: "0.5rem", fontStyle: "italic" }}>
                          "{item.notes}"
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    {/* --- US3.4 Task 3.4.4: Saved Posts Tab View --- */}
	{tab === "saved" && (
  	<div className="saved-posts">
    	<h2>Saved Posts</h2>
    	{savedLoading && <p className="muted">Loading saved posts…</p>}
    	{savedError && <ErrorMessage error={savedError} />}
    	{!savedLoading && !savedError && savedPosts.length === 0 && (
      	<p className="muted">No saved posts yet. Bookmark dishes from the community to revisit later!</p>
	)}
	{!savedLoading && !savedError && savedPosts.length > 0 && (
	<div className="recipe-grid" style={{ marginTop: "1rem" }}>
	{savedPosts.map((post) => {
          const recipePath = post.recipe_id ? `/recipes/${post.recipe_id}` : null;
          const itemKey = `${post.is_recipe_bookmark ? "recipe" : "post"}-${post.id}`;
          return (
		<article key={itemKey} className="card" style={{ padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {post.image_url && (
              recipePath ? (
                <Link to={recipePath} style={{ display: "block" }}>
                  <img
                    src={post.image_url}
                    alt={post.caption}
                    style={{ width: "100%", height: "160px", objectFit: "cover", borderRadius: "8px" }}
                  />
                </Link>
              ) : (
                <img
                  src={post.image_url}
                  alt={post.caption}
                  style={{ width: "100%", height: "160px", objectFit: "cover", borderRadius: "8px" }}
                />
              )
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
              {recipePath ? (
                <Link
                  to={recipePath}
                  style={{ margin: 0, fontWeight: 500, flex: 1, color: "inherit", textDecoration: "none" }}
                  className="clamp"
                >
                  {post.caption}
                </Link>
              ) : (
                <p style={{ margin: 0, fontWeight: 500, flex: 1 }} className="clamp">
                  {post.caption}
                </p>
              )}
              <BookmarkButton
                postId={!post.is_recipe_bookmark ? post.id : undefined}
                recipeId={post.is_recipe_bookmark ? post.recipe_id : undefined}
                initialBookmarked={true}
                onToggle={(_: number, isSaved: boolean) => {
                  if (!isSaved) {
                    setSavedPosts((prev) =>
                      prev.filter(
                        (p) =>
                          !(p.id === post.id && Boolean(p.is_recipe_bookmark) === Boolean(post.is_recipe_bookmark))
                      )
                    );
                  }
                }}
              />
            </div>
            {recipePath && (
              <Link to={recipePath} className="small" style={{ fontWeight: 600 }}>
                View Recipe →
              </Link>
            )}
          </article>
          );
        })}
      </div>
    )}
  </div>
)}
</div>
  );
}
