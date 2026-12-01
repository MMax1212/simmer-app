import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "../pages/Profile";
import * as AuthContext from "../context/auth";
import * as apiModule from "../services/api";

describe("US3.4 / Profile Saved Bookmarks Redirect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: {
        id: 1,
        username: "chef_ana",
        email: "ana@example.com",
        role: "user",
        is_active: true,
        bio: "Home cook",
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
  });

  it("links bookmarked posts with a recipe_id directly to /recipes/:id and omits link when null", async () => {
    const actor = userEvent.setup();
    vi.spyOn(apiModule, "getSavedPosts").mockResolvedValue([
      {
        id: 10,
        author_id: 2,
        caption: "Spicy Miso Ramen",
        image_url: "https://example.com/ramen.jpg",
        media_type: "image",
        recipe_id: 42,
        created_at: "2026-11-29",
      },
      {
        id: 11,
        author_id: 3,
        caption: "Kitchen Prep Photo",
        image_url: null,
        media_type: "image",
        recipe_id: null,
        created_at: "2026-11-29",
      },
    ]);

    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    );

    const savedTab = screen.getByRole("button", { name: /saved/i });
    await actor.click(savedTab);

    await waitFor(() => {
      expect(screen.getByText("Spicy Miso Ramen")).toBeInTheDocument();
      expect(screen.getByText("Kitchen Prep Photo")).toBeInTheDocument();
    });

    const viewRecipeLinks = screen.getAllByRole("link", { name: /view recipe/i });
    expect(viewRecipeLinks).toHaveLength(1);
    expect(viewRecipeLinks[0]).toHaveAttribute("href", "/recipes/42");

    const ramenLinks = screen.getAllByRole("link", { name: "Spicy Miso Ramen" });
    expect(ramenLinks).toHaveLength(2);
    ramenLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/recipes/42");
    });
  });
});
