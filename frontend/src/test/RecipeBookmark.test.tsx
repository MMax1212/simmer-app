import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as AuthContext from "../context/auth";
import { Profile } from "../pages/Profile";
import { RecipeDetail } from "../pages/RecipeDetail";
import { api, type Recipe } from "../services/api";

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const fetchMock = vi.fn<typeof fetch>();

const mockRecipe: Recipe = {
  id: 7,
  title: "Miso Glazed Salmon",
  description: "Savory baked salmon.",
  cuisine: "Japanese",
  meal_type: "dinner",
  difficulty: "easy",
  image_url: null,
  prep_time_mins: 10,
  cook_time_mins: 15,
  servings: 2,
  author_id: 2,
  author_username: "chef_kenji",
  tools: [],
  tags: ["#japanese"],
  ingredients: [{ id: 1, name: "salmon", amount: 2, unit: "count" }],
  steps: [{ id: 1, step_number: 1, instruction: "Bake salmon for 15 mins." }],
  created_at: "2026-12-01",
  updated_at: "2026-12-01",
};

describe("RecipeDetail Bookmark & Profile Saved Persistence", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: {
        id: 1,
        username: "chef_ana",
        email: "ana@example.com",
        role: "user",
        is_active: true,
        bio: null,
        avatar_url: null,
        culinary_preferences: [],
        created_at: "2026-10-12",
      },
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });
    vi.spyOn(api, "getRecipe").mockResolvedValue(mockRecipe);
    vi.spyOn(api, "getRecipeComments").mockResolvedValue([]);
  });

  it("renders bookmark button next to recipe title, persists to Profile Saved tab, and unbookmarks via recipe endpoint", async () => {
    const actor = userEvent.setup();
    let isRecipeSaved = false;

    fetchMock.mockImplementation(async (url, init) => {
      const u = String(url);
      if (u.endsWith("/api/v1/recipes/7/bookmark") && (!init?.method || init.method === "GET")) {
        return respond({ bookmarked: isRecipeSaved, bookmark: isRecipeSaved });
      }
      if (u.endsWith("/api/v1/recipes/7/bookmark") && init?.method === "POST") {
        isRecipeSaved = !isRecipeSaved;
        return respond({ bookmarked: isRecipeSaved, bookmark: isRecipeSaved });
      }
      if (u.endsWith("/api/v1/users/me/saved-posts")) {
        return respond(
          isRecipeSaved
            ? [
                {
                  id: 7,
                  author_id: 2,
                  caption: "Miso Glazed Salmon",
                  image_url: null,
                  media_type: "image",
                  recipe_id: 7,
                  is_recipe_bookmark: true,
                  created_at: "2026-12-01",
                },
              ]
            : []
        );
      }
      if (u.includes("/follow-status")) {
        return respond({ following: false, follower_count: 0 });
      }
      return respond({});
    });

    // 1. Open RecipeDetail page and verify bookmark icon sits next to the title
    const { unmount } = render(
      <MemoryRouter initialEntries={["/recipes/7"]}>
        <Routes>
          <Route path="/recipes/:id" element={<RecipeDetail />} />
        </Routes>
      </MemoryRouter>
    );

    const heading = await screen.findByRole("heading", { level: 1, name: "Miso Glazed Salmon" });
    const titleHeaderRow = heading.parentElement!;
    const bookmarkBtn = within(titleHeaderRow).getByRole("button", { name: "Bookmark recipe" });
    expect(bookmarkBtn).toHaveAttribute("aria-pressed", "false");

    // 2. Toggle bookmark ON
    await actor.click(bookmarkBtn);
    await waitFor(() => {
      expect(within(titleHeaderRow).getByRole("button", { name: "Remove bookmark" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
    });
    unmount();

    // 3. Re-mount RecipeDetail to confirm bookmarked state persists on reload
    const secondMount = render(
      <MemoryRouter initialEntries={["/recipes/7"]}>
        <Routes>
          <Route path="/recipes/:id" element={<RecipeDetail />} />
        </Routes>
      </MemoryRouter>
    );
    expect(
      await screen.findByRole("button", { name: "Remove bookmark" })
    ).toHaveAttribute("aria-pressed", "true");
    secondMount.unmount();

    // 4. Open Profile Saved tab and confirm bookmarked recipe sticks there & links to /recipes/7
    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <Routes>
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </MemoryRouter>
    );

    await actor.click(screen.getByRole("button", { name: /saved/i }));

    expect(await screen.findByText("Miso Glazed Salmon")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view recipe/i })).toHaveAttribute("href", "/recipes/7");

    // 5. Unbookmarking from Profile calls /api/v1/recipes/7/bookmark and removes it from Saved tab
    await actor.click(screen.getByRole("button", { name: "Remove bookmark" }));
    await waitFor(() => {
      expect(screen.queryByText("Miso Glazed Salmon")).not.toBeInTheDocument();
    });
    expect(isRecipeSaved).toBe(false);
  });
});
