import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("Bistro Pop UI Upgrade TDD specs", () => {
  it("uses luminous warm-ivory canvas, juicy paprika accent, and non-bleeding base button selector", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf-8");
    expect(css).toContain("--bg: #fffbf6;");
    expect(css).toContain("--accent: #ff4d29;");
    expect(css).toMatch(/button:where\(:not\(\[class\*="bg-"\]\)/);
  });

  it("renders gradient avatar ring and neutral pill styling on FeedCard Comments button", () => {
    const post: FeedPost = {
      id: 11,
      caption: "Crispy chili oil noodles",
      image_url: "https://example.com/noodles.jpg",
      media_type: "image",
      created_at: "2026-12-01T14:00:00Z",
      author: { id: 4, username: "chef_mei", avatar_url: null },
      recipe: { id: 9, title: "Chili Oil Noodles", cook_time_mins: 15, difficulty: "easy" },
    };

    const { container } = render(
      <MemoryRouter>
        <FeedCard post={post} currentUserId={1} />
      </MemoryRouter>,
    );

    const avatarRing = container.querySelector(".avatar-story-ring");
    expect(avatarRing).not.toBeNull();

    const commentsBtn = screen.getByRole("button", { name: "Open comments" });
    expect(commentsBtn.className).toContain("bg-");

    expect(screen.getByText("Cook this")).toBeInTheDocument();
  });

  it("renders segmented pill tabs, hero eyebrow badge, and branded flame mark", async () => {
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

    const { container } = render(
      <MemoryRouter>
        <Navbar />
        <Home />
      </MemoryRouter>,
    );

    expect(container.querySelector(".brand-flame-badge")).not.toBeNull();
    expect(screen.getByText("Simmer Social Kitchen")).toBeInTheDocument();

    const tablist = await screen.findByRole("tablist", { name: "Home Feed" });
    expect(tablist.className).toContain("rounded-full");
  });

  it("gives QuickFilterPresets distinct category colors and adds rank badges on TrendingCarousel", async () => {
    vi.spyOn(api, "getTrendingRecipes").mockResolvedValue([
      {
        id: 101,
        title: "Birria Tacos",
        image_url: null,
        cuisine: "Mexican",
        difficulty: "medium",
        cook_time_mins: 45,
        author_username: "mateo",
        trending_score: 12,
        likes_count: 24,
        completed_count: 8,
      },
      {
        id: 102,
        title: "Matcha Tiramisu",
        image_url: null,
        cuisine: "Fusion",
        difficulty: "easy",
        cook_time_mins: 25,
        author_username: "hana",
        trending_score: 9,
        likes_count: 18,
        completed_count: 5,
      },
    ]);

    render(
      <MemoryRouter>
        <TrendingCarousel />
        <QuickFilterPresets selectedPresetId={null} onSelectPreset={vi.fn()} />
      </MemoryRouter>,
    );

    expect(await screen.findByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();

    const list = screen.getByRole("list", { name: "Trending recipes" });
    expect(list.querySelectorAll("a")).toHaveLength(2);

    const plantBtn = screen.getByRole("button", { name: /Plant-Based/i });
    const dateBtn = screen.getByRole("button", { name: /Date Night Dinner/i });
    const prepBtn = screen.getByRole("button", { name: /Meal Prep/i });
    expect(plantBtn.innerHTML).toContain("emerald");
    expect(dateBtn.innerHTML).toContain("rose");
    expect(prepBtn.innerHTML).toContain("indigo");
  });

  it("gives SuggestedCooksCarousel arrow controls explicit white background and story rings", async () => {
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: null,
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });
    vi.spyOn(api, "getSuggestedCooks").mockResolvedValue([
      {
        id: 8,
        username: "saffron_sam",
        avatar_url: null,
        bio: "Baking sourdough",
        culinary_preferences: ["Italian"],
        followers_count: 14,
        is_following: false,
      },
    ]);

    const { container } = render(
      <MemoryRouter>
        <SuggestedCooksCarousel />
      </MemoryRouter>,
    );

    const prevBtn = await screen.findByRole("button", { name: "Previous suggested cooks" });
    expect(prevBtn.className).toContain("bg-white");
    expect(container.querySelector(".avatar-story-ring")).not.toBeNull();
  });
});
