import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "../context/auth";
import { MyRecipes } from "../pages/MyRecipes";
import { RecipeDetail } from "../pages/RecipeDetail";
import { api, type Recipe } from "../services/api";
import { user } from "./fixtures";

const sampleRecipe: Recipe = {
  id: 1,
  title: "Classic Smash Burger",
  description: "Warning! Extremely easy and delicious",
  cuisine: "American",
  meal_type: "dinner",
  difficulty: "medium",
  prep_time_mins: 3,
  cook_time_mins: 5,
  servings: 1,
  image_url: "/api/v1/media/11111111-1111-1111-1111-111111111111",
  author_id: user.id,
  author_username: user.username,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  ingredients: [
    { id: 10, name: "80/20 ground beef", amount: 3, unit: "oz" },
    { id: 11, name: "American cheese slice", amount: 1, unit: "count" },
  ],
  steps: [
    { id: 20, step_number: 1, instruction: "Mold the beef into rounded balls." },
    { id: 21, step_number: 2, instruction: "Sear on a very hot griddle until crispy." },
  ],
  tools: ["Cast iron skillet"],
  tags: ["#bussing"],
};

const authValue: AuthState = {
  user,
  loading: false,
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
  setUser: vi.fn(),
};

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Slice 2 TDD specs: RecipeDetail uncropped hero, aligned ingredients, and delete confirmation", () => {
  it("frames the dish photo with object-contain inside a warm hero container so photos never zoom-crop", async () => {
    vi.spyOn(api, "getRecipe").mockResolvedValue(sampleRecipe);
    vi.spyOn(api, "getRecipeComments").mockResolvedValue([]);
    vi.spyOn(api, "getFollowStatus").mockResolvedValue({
      following: false,
      followers_count: 2,
      following_count: 1,
    });

    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={["/recipes/1"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    const img = await screen.findByAltText("Classic Smash Burger");
    expect(img.className).toContain("object-contain");
    expect(img.className).not.toContain("object-cover");
    expect(img.closest("div")?.className).toContain("recipe-hero-media");
  });

  it("renders ingredient rows horizontally left-aligned instead of stacking checkboxes on top", async () => {
    vi.spyOn(api, "getRecipe").mockResolvedValue(sampleRecipe);
    vi.spyOn(api, "getRecipeComments").mockResolvedValue([]);

    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={["/recipes/1"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    const checkbox = await screen.findByRole("checkbox", { name: "3 oz 80/20 ground beef" });
    const label = checkbox.closest("label");
    expect(label?.className).toContain("flex-row");
  });

  it("displays a confirmation banner on MyRecipes after deleting a recipe", async () => {
    const actor = userEvent.setup();
    vi.spyOn(api, "getRecipe").mockResolvedValue(sampleRecipe);
    vi.spyOn(api, "getRecipeComments").mockResolvedValue([]);
    vi.spyOn(api, "deleteRecipe").mockResolvedValue(undefined);
    vi.spyOn(api, "myRecipes").mockResolvedValue([]);
    vi.stubGlobal("confirm", () => true);

    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={["/recipes/1"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
            <Route path="/recipes/my-recipes" element={<MyRecipes />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    const deleteBtn = await screen.findByRole("button", { name: "Delete" });
    await actor.click(deleteBtn);

    await waitFor(() => expect(api.deleteRecipe).toHaveBeenCalledWith(1));
    expect(await screen.findByRole("status")).toHaveTextContent(/recipe deleted/i);
  });

  it("does not reset loaded recipe back to Loading when auth user finishes resolving", async () => {
    const getRecipeSpy = vi.spyOn(api, "getRecipe").mockResolvedValue(sampleRecipe);
    vi.spyOn(api, "getRecipeComments").mockResolvedValue([]);

    const { rerender } = render(
      <AuthContext.Provider value={{ ...authValue, user: null, loading: true }}>
        <MemoryRouter initialEntries={["/recipes/1"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(await screen.findByRole("heading", { name: "Classic Smash Burger" })).toBeInTheDocument();

    // Simulate /api/v1/auth/me resolving right after initial render.
    rerender(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={["/recipes/1"]}>
          <Routes>
            <Route path="/recipes/:id" element={<RecipeDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /i cooked this/i })).toBeInTheDocument();
    expect(getRecipeSpy).toHaveBeenCalledTimes(1);
  });
});
