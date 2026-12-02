import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { api, errorText, type FeedResponse } from "../services/api";
import { ErrorMessage } from "../components/ErrorMessage";
import { RecommendedRecipes } from "../components/RecommendedRecipes";
import { TrendingCarousel } from "../components/TrendingCarousel";
import { SuggestedCooksCarousel } from "../components/SuggestedCooksCarousel";
import { FeedCard } from "../components/FeedCard";
import {
  QuickFilterPresets,
  type QuickFilterPreset,
} from "../components/QuickFilterPresets";

export function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const destination = useLocation().state as {
    notice?: string;
    noticeType?: "success";
    feedMode?: "global";
  } | null;
  const notice = destination?.notice;
  const requestedFeedMode = destination?.feedMode;

  // --- US3.5 Task 3.5.5: Feed Mode State ("following" vs "global") ---
  const [feedMode, setFeedMode] = useState<"following" | "global">(() =>
    requestedFeedMode ?? (user ? "following" : "global")
  );
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [feedLoading, setFeedLoading] = useState<boolean>(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Sync feedMode when user auth changes
  useEffect(() => {
    setFeedMode(requestedFeedMode ?? (user ? "following" : "global"));
  }, [user, requestedFeedMode]);

  // Fetch timeline feed based on mode
  useEffect(() => {
    if (!user && feedMode === "following") {
      setFeed(null);
      setFeedLoading(false);
      return;
    }

    let active = true;
    setFeedLoading(true);
    setFeedError(null);

    api
      .getFeed(feedMode)
      .then((res) => {
        if (active) setFeed(res);
      })
      .catch((e) => {
        if (active) setFeedError(errorText(e));
      })
      .finally(() => {
        if (active) setFeedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [feedMode, user]);

  const handleSelectPreset = (preset: QuickFilterPreset | null) => {
    if (!preset) return;
    const params = new URLSearchParams();
    if (preset.filters.dietary) params.set("dietary", preset.filters.dietary);
    if (preset.filters.occasion) params.set("occasion", preset.filters.occasion);
    if (preset.filters.max_time !== undefined) {
      params.set("max_time", String(preset.filters.max_time));
    }
    const qs = params.toString();
    navigate(`/recipes${qs ? `?${qs}` : ""}`);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Hero Banner */}
      <section className="hero hero-editorial">
        {notice && <p role={destination?.noticeType === "success" ? "status" : "alert"}
          className={destination?.noticeType === "success" ? "success" : "error"}>{notice}</p>}
        <span className="hero-eyebrow">Simmer Social Kitchen</span>
        <h1>{user ? `Welcome back, ${user.username}` : "Cook, share, and simmer together."}</h1>
        <p className="muted">Discover delicious recipes or share your culinary creations.</p>
        <div className="row">
          {user ? (
            <>
              <Link to="/recipes/new" className="button">Add a recipe</Link>
              <Link to="/posts/new" className="button secondary">Share a dish</Link>
              <Link to="/recipes/my-recipes" className="button secondary">My Recipes</Link>
            </>
          ) : (
            <>
              <Link to="/register" className="button">Create an account</Link>
              <Link to="/login" className="button secondary">Log in</Link>
            </>
          )}
        </div>
      </section>

      {/* Discovery loads independently so a failure cannot block the timeline. */}
      <TrendingCarousel />

      {/* --- US4.4.5: Quick-Filter Preset Cards positioned upfront for instant mood browsing --- */}
      <QuickFilterPresets
        selectedPresetId={null}
        onSelectPreset={handleSelectPreset}
      />

      <RecommendedRecipes />
      <SuggestedCooksCarousel />

      {/* --- US3.5 Task 3.5.5: Tabbed Feed Navigation --- */}
      <section className="feed-section">
        <div
          role="tablist"
          aria-label="Home Feed"
          className="inline-flex items-center gap-1.5 p-1.5 bg-stone-100/90 border border-[#efe2d4] rounded-full mb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === "following"}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
              feedMode === "following"
                ? "bg-gradient-to-r from-[#ff4d29] to-[#ff8a1f] text-white shadow-sm"
                : "bg-transparent text-stone-600 hover:text-stone-900 hover:bg-white/70"
            }`}
            onClick={() => setFeedMode("following")}
          >
            Following Feed
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === "global"}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
              feedMode === "global"
                ? "bg-gradient-to-r from-[#ff4d29] to-[#ff8a1f] text-white shadow-sm"
                : "bg-transparent text-stone-600 hover:text-stone-900 hover:bg-white/70"
            }`}
            onClick={() => setFeedMode("global")}
          >
            Global Community Feed
          </button>
        </div>

        {/* Unauthenticated Prompt for Following Feed */}
        {!user && feedMode === "following" && (
          <div className="card text-center py-12 flex flex-col items-center gap-3">
            <h3 className="text-lg font-semibold text-slate-800">
              Sign in to see posts from creators you follow!
            </h3>
            <p className="text-slate-500 max-w-md">
              Follow cooks and creators across the Simmer community to personalize your culinary feed.
            </p>
            <Link to="/login" className="button mt-2">
              Log in
            </Link>
          </div>
        )}

        {/* Feed Error Display */}
        {feedError && <ErrorMessage error={feedError} />}

        {/* Loading Indicator */}
        {feedLoading && !feed && <p className="muted py-6">Loading feed…</p>}

        {/* Empty State for Following Feed */}
        {user && feedMode === "following" && !feedLoading && feed && feed.items.length === 0 && (
          <div className="card text-center py-12 flex flex-col items-center gap-3">
            <h3 className="text-lg font-semibold text-slate-800">
              Your following feed is empty!
            </h3>
            <p className="text-slate-500 max-w-md">
              Follow other home cooks and creators to see their recipes and posts appear here.
            </p>
            <button
              type="button"
              className="button secondary mt-2"
              onClick={() => setFeedMode("global")}
            >
              Explore Global Community
            </button>
          </div>
        )}

        {/* Feed Post List */}
        {feed && feed.items.length > 0 && (
          <div className="feed-stream max-w-2xl mx-auto w-full">
            {feed.items.map((post) => (
              <FeedCard
                key={post.id}
                post={post}
                currentUserId={user?.id}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
