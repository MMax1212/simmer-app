import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DiscoveryRecipeCard } from "../components/DiscoveryRecipeCard";
import { FeedCard } from "../components/FeedCard";
import { Navbar } from "../components/Navbar";
import { QuickFilterPresets } from "../components/QuickFilterPresets";
import { SuggestedCooksCarousel } from "../components/SuggestedCooksCarousel";
import { TrendingCarousel } from "../components/TrendingCarousel";
import * as AuthContext from "../context/auth";
import { Home } from "../pages/Home";
import { api, type FeedPost } from "../services/api";
import { user } from "./fixtures";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Slice 1 TDD specs: Warm Culinary Theme, Navigation, Calm Alerts & Social Cards", () => {
  it("exposes a New Post link in Navbar and Share a dish CTA on Home for signed-in cooks", async () => {
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user,
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });
    vi.spyOn(api, "getTrendingRecipes").mockResolvedValue([]);
    vi.spyOn(api, "getRecommendedRecipes").mockResolvedValue([]);
    vi.spyOn(api, "getSuggestedCooks").mockResolvedValue([]);
    vi.spyOn(api, "getFeed").mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });

    render(
      <MemoryRouter>
        <Navbar />
        <Home />
      </MemoryRouter>,
    );

    const navPostLink = screen.getByRole("link", { name: "New Post" });
    expect(navPostLink).toHaveAttribute("href", "/posts/new");

    const heroPostLink = await screen.findByRole("link", { name: "Share a dish" });
    expect(heroPostLink).toHaveAttribute("href", "/posts/new");
    expect(heroPostLink.closest("section")?.className).toContain("hero-editorial");
  });

  it("renders DiscoveryRecipeCard with styled placeholder and clear culinary metadata", () => {
    render(
      <MemoryRouter>
        <DiscoveryRecipeCard
          recipe={{
            id: 7,
            title: "Spicy Rigatoni",
            image_url: null,
            cuisine: "Italian",
            difficulty: "medium",
            cook_time_mins: 30,
            author_username: "nonna",
            trending_score: 5,
            likes_count: 12,
            completed_count: 4,
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("No photo yet")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveClass("trending-card");
    expect(screen.getByText(/12 likes/)).toBeInTheDocument();
  });

  it("styles QuickFilterPresets clear button neutrally instead of error red", () => {
    render(
      <QuickFilterPresets
        selectedPresetId="under-30-mins"
        onSelectPreset={vi.fn()}
      />,
    );

    const clearBtn = screen.getByRole("button", { name: "Clear collection filter" });
    expect(clearBtn.className).not.toMatch(/rose-|red-/);
  });

  it("renders calm neutral error states on SuggestedCooksCarousel and TrendingCarousel", async () => {
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: null,
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ detail: "Temporary outage" }), { status: 503 }),
    );
    vi.spyOn(api, "getTrendingRecipes").mockRejectedValue(new Error("Offline"));

    render(
      <MemoryRouter>
        <TrendingCarousel />
        <SuggestedCooksCarousel />
      </MemoryRouter>,
    );

    const suggestedMsg = await screen.findByText(/Could not load suggested cooks/i);
    const suggestedCard = suggestedMsg.closest("div");
    expect(suggestedCard?.className).not.toMatch(/bg-red-|border-red-|text-red-/);

    const suggestedRetry = screen.getByRole("button", { name: "Retry" });
    expect(suggestedRetry.className).not.toMatch(/bg-red-/);

    const trendingAlert = await screen.findByRole("alert");
    expect(trendingAlert.closest("div")?.className).toMatch(/rounded-/);
    expect(trendingAlert.closest("div")?.className).not.toMatch(/bg-red-|text-red-/);
  });

  it("frames FeedCard dish photos without cropping and places social actions right below the image", () => {
    const post: FeedPost = {
      id: 42,
      caption: "Sunday ragu simmering all afternoon",
      image_url: "https://example.com/ragu.jpg",
      media_type: "image",
      created_at: "2026-12-01T12:00:00Z",
      author: { id: 2, username: "nonna", avatar_url: null },
      recipe: null,
    };

    render(
      <MemoryRouter>
        <FeedCard post={post} currentUserId={1} />
      </MemoryRouter>,
    );

    const dishImg = screen.getByAltText("Sunday ragu simmering all afternoon");
    expect(dishImg.className).toContain("object-contain");

    const likeBtn = screen.getByRole("button", { name: /like/i });
    const captionEl = screen.getByText("Sunday ragu simmering all afternoon");
    // Like/Comment/Bookmark bar precedes caption in Instagram-style card order.
    expect(
      likeBtn.compareDocumentPosition(captionEl) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
