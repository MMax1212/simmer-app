import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserProfilePage } from "../pages/UserProfilePage";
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

describe("UserProfilePage Component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads and renders public user profile and their published recipes", async () => {
    vi.spyOn(apiModule.api, "getUserPublic").mockResolvedValue({
      id: 2,
      username: "mario_chef",
      bio: "Handmade pasta and authentic Italian cooking",
      avatar_url: null,
      culinary_preferences: ["Italian", "Mediterranean"],
      created_at: "2026-10-15T12:00:00Z",
      followers_count: 5,
      following_count: 2,
      is_following: false,
    });

    vi.spyOn(apiModule.api, "getUserRecipes").mockResolvedValue([
      {
        id: 101,
        title: "Truffle Tagliatelle",
        author_username: "mario_chef",
        cuisine: "Italian",
        meal_type: "dinner",
        difficulty: "medium",
        cook_time_mins: 25,
        image_url: null,
        tags: ["#pasta", "#dinner"],
      },
    ]);

    render(
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter initialEntries={["/users/mario_chef"]}>
          <Routes>
            <Route path="/users/:username" element={<UserProfilePage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(await screen.findByRole("heading", { level: 1, name: /@mario_chef/i })).toBeInTheDocument();
    expect(screen.getByText("Handmade pasta and authentic Italian cooking")).toBeInTheDocument();
    expect(screen.getByText("Italian")).toBeInTheDocument();
    expect(screen.getByText("Truffle Tagliatelle")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /recipes by @mario_chef/i })).toBeInTheDocument();
  });

  it("renders friendly empty state when user has no recipes", async () => {
    vi.spyOn(apiModule.api, "getUserPublic").mockResolvedValue({
      id: 3,
      username: "newbie_cook",
      bio: "Learning how to cook!",
      avatar_url: null,
      culinary_preferences: [],
      created_at: "2026-11-20T00:00:00Z",
      followers_count: 0,
      following_count: 0,
      is_following: false,
    });

    vi.spyOn(apiModule.api, "getUserRecipes").mockResolvedValue([]);

    render(
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter initialEntries={["/users/newbie_cook"]}>
          <Routes>
            <Route path="/users/:username" element={<UserProfilePage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(await screen.findByText("@newbie_cook")).toBeInTheDocument();
    expect(screen.getByText(/hasn't published any recipes yet/i)).toBeInTheDocument();
  });

  it("displays error state when chef is not found", async () => {
    vi.spyOn(apiModule.api, "getUserPublic").mockRejectedValue(new Error("Chef not found"));

    render(
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter initialEntries={["/users/nonexistent"]}>
          <Routes>
            <Route path="/users/:username" element={<UserProfilePage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(await screen.findByRole("heading", { name: /chef not found/i })).toBeInTheDocument();
  });

  it("updates follow button and follower count when toggled on profile", async () => {
    vi.spyOn(apiModule.api, "getUserPublic").mockResolvedValue({
      id: 2,
      username: "mario_chef",
      bio: "Handmade pasta",
      avatar_url: null,
      culinary_preferences: ["Italian"],
      created_at: "2026-10-15T12:00:00Z",
      followers_count: 4,
      following_count: 1,
      is_following: false,
    });
    vi.spyOn(apiModule.api, "getUserRecipes").mockResolvedValue([]);
    vi.spyOn(apiModule.api, "toggleFollow").mockResolvedValue({
      following: true,
      followers_count: 5,
      following_count: 1,
    });

    const user = userEvent.setup();

    render(
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter initialEntries={["/users/mario_chef"]}>
          <Routes>
            <Route path="/users/:username" element={<UserProfilePage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    const followButton = await screen.findByRole("button", { name: /follow mario_chef/i });
    expect(followButton).toHaveTextContent(/Follow\s*4/);

    await user.click(followButton);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /following mario_chef/i })).toHaveTextContent(
        /Following\s*5/
      );
    });
  });
});
