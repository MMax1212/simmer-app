import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecipeDetail } from "../pages/RecipeDetail";
import { AuthContext, type AuthState } from "../context/auth";
import * as apiModule from "../services/api";

const mockAuth: AuthState = {
  user: {
    id: 1,
    username: "alice",
    email: "alice@example.com",
    role: "user",
    is_active: true,
    bio: null,
    avatar_url: null,
    culinary_preferences: [],
    created_at: "2026-11-01T00:00:00Z",
  },
  loading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  setUser: vi.fn(),
};

const sampleRecipe: apiModule.Recipe = {
  id: 10,
  title: "Classic Margherita Pizza",
  description: "Crispy dough with fresh basil.",
  cuisine: "Italian",
  meal_type: "dinner",
  difficulty: "easy",
  prep_time_mins: 15,
  cook_time_mins: 12,
  servings: 2,
  image_url: null,
  author_id: 2,
  author_username: "mario_chef",
  created_at: "2026-11-10T00:00:00Z",
  updated_at: "2026-11-10T00:00:00Z",
  ingredients: [{ id: 1, name: "Flour", amount: 300, unit: "g" }],
  steps: [{ id: 1, step_number: 1, instruction: "Bake until golden." }],
  tools: ["Oven"],
  tags: ["#italian"],
};

describe("Recipe Comments & Tips on RecipeDetail", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(apiModule.api, "getRecipe").mockResolvedValue(sampleRecipe);
    vi.spyOn(apiModule.api, "getFollowStatus").mockResolvedValue({
      following: false,
      followers_count: 5,
      following_count: 2,
    });
  });

  it("renders existing comments and allows deleting own comment", async () => {
    vi.spyOn(apiModule.api, "getRecipeComments").mockResolvedValue([
      {
        id: 101,
        recipe_id: 10,
        user_id: 1,
        username: "alice",
        avatar_url: null,
        content: "My family loved this dough recipe!",
        created_at: "2026-11-11T10:00:00Z",
      },
    ]);
    const deleteSpy = vi.spyOn(apiModule.api, "deleteRecipeComment").mockResolvedValue(undefined);

    render(
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter initialEntries={["/recipes/10"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(await screen.findByText("My family loved this dough recipe!")).toBeInTheDocument();
    expect(screen.getByText("@alice")).toBeInTheDocument();

    const deleteButton = screen.getByRole("button", { name: /delete comment by alice/i });
    const user = userEvent.setup();
    await user.click(deleteButton);

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(10, 101);
      expect(screen.queryByText("My family loved this dough recipe!")).not.toBeInTheDocument();
    });
  });

  it("submits a new comment and appends it to the thread", async () => {
    vi.spyOn(apiModule.api, "getRecipeComments").mockResolvedValue([]);
    const createSpy = vi.spyOn(apiModule.api, "createRecipeComment").mockResolvedValue({
      id: 202,
      recipe_id: 10,
      user_id: 1,
      username: "alice",
      avatar_url: null,
      content: "Tip: preheat your baking stone for 30 mins!",
      created_at: "2026-11-12T10:00:00Z",
    });

    render(
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter initialEntries={["/recipes/10"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    const textarea = await screen.findByLabelText("Add a comment");
    const user = userEvent.setup();
    await user.type(textarea, "Tip: preheat your baking stone for 30 mins!");

    const postButton = screen.getByRole("button", { name: /post comment/i });
    await user.click(postButton);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(10, "Tip: preheat your baking stone for 30 mins!");
      expect(screen.getByText("Tip: preheat your baking stone for 30 mins!")).toBeInTheDocument();
    });
    expect(textarea).toHaveValue("");
  });
});
