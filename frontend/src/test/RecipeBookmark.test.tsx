import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as AuthContext from "../context/auth";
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

describe("RecipeDetail Bookmark Button", () => {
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

  it("renders bookmark button on RecipeDetail and toggles bookmark via /api/v1/recipes/:id/bookmark", async () => {
    const actor = userEvent.setup();
    fetchMock.mockImplementation(async (url, init) => {
      const u = String(url);
      if (u.endsWith("/api/v1/recipes/7/bookmark") && (!init?.method || init.method === "GET")) {
        return respond({ bookmarked: false, bookmark: false });
      }
      if (u.endsWith("/api/v1/recipes/7/bookmark") && init?.method === "POST") {
        return respond({ bookmarked: true, bookmark: true });
      }
      if (u.includes("/follow-status")) {
        return respond({ following: false, follower_count: 0 });
      }
      return respond({});
    });

    render(
      <MemoryRouter initialEntries={["/recipes/7"]}>
        <Routes>
          <Route path="/recipes/:id" element={<RecipeDetail />} />
        </Routes>
      </MemoryRouter>
    );

    const bookmarkBtn = await screen.findByRole("button", { name: "Bookmark recipe" });
    expect(bookmarkBtn).toHaveAttribute("aria-pressed", "false");

    await actor.click(bookmarkBtn);

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/api/v1/recipes/7/bookmark") && init?.method === "POST"
        )
      ).toBe(true);
      expect(screen.getByRole("button", { name: "Remove bookmark" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
    });
  });
});
