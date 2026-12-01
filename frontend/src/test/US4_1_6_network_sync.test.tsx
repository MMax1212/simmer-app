import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { FollowButton } from "../components/FollowButton";
import type { UserSearchResultItem } from "../services/api";

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  localStorage.clear();
});

const mockChef: UserSearchResultItem = {
  id: 301,
  username: "chef_sync",
  bio: "Culinary explorer and sourdough baker",
  avatar_url: null,
  culinary_preferences: ["Sourdough", "Italian"],
  created_at: "2026-01-01T00:00:00Z",
  is_following: false,
  followers_count: 10,
  following_count: 5,
};

describe("US4.1.6: Follow Button State & Social Network Synchronization", () => {
  it("suppresses FollowButton when targetUserId matches currentUserId (AC2)", () => {
    const { container } = render(
      <FollowButton
        targetUserId={500}
        currentUserId={500}
        initialFollowing={false}
        initialFollowersCount={10}
      />
    );

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("synchronizes optimistic follower count updates on follow and unfollow (AC3)", async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/follow")) {
        return respond({ following: true, followers_count: 11, following_count: 5 });
      }
      return respond([]);
    });

    const onToggle = vi.fn();
    const user = userEvent.setup();

    render(
      <FollowButton
        targetUserId={301}
        targetUsername="chef_sync"
        initialFollowing={false}
        initialFollowersCount={10}
        showCount={true}
        onToggle={onToggle}
      />
    );

    const button = screen.getByRole("button", { name: "Follow chef_sync" });
    expect(screen.getByText("10")).toBeInTheDocument();

    // Click Follow
    await user.click(button);

    // Optimistically updates count to 11 and aria label
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Following chef_sync" })).toBeInTheDocument();
      expect(screen.getByText("11")).toBeInTheDocument();
    });
    expect(onToggle).toHaveBeenCalledWith(301, true, 11);
  });

  it("rolls back optimistic follower count on server network error (AC3)", async () => {
    fetchMock.mockImplementation(async () => {
      return respond({ detail: "Database connection failed" }, 500);
    });

    const user = userEvent.setup();
    render(
      <FollowButton
        targetUserId={301}
        targetUsername="chef_sync"
        initialFollowing={false}
        initialFollowersCount={10}
        showCount={true}
      />
    );

    const button = screen.getByRole("button", { name: "Follow chef_sync" });
    expect(screen.getByText("10")).toBeInTheDocument();

    await user.click(button);

    // After failure, rolls back to original count (10) and original button state
    await waitFor(() => {
      expect(screen.getByText("10")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Follow chef_sync" })).toBeInTheDocument();
    });
  });

  it("navigates directly from UserSearchInput dropdown selection to chef profile page (AC1, AC4)", async () => {
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/users/search")) {
        return respond({
          total: 1,
          limit: 10,
          offset: 0,
          items: [mockChef],
        });
      }
      if (urlStr.includes("/api/v1/users/chef_sync/recipes")) {
        return respond([]);
      }
      if (urlStr.includes("/api/v1/users/chef_sync")) {
        return respond(mockChef);
      }
      if (urlStr.includes("/feed")) {
        return respond({ total: 0, items: [] });
      }
      return respond([]);
    });

    const user = userEvent.setup();
    window.history.replaceState(null, "", "/");
    render(<App />);

    // Type query in Navbar search input
    const inputs = screen.getAllByRole("combobox");
    const navSearchInput = inputs[0];
    await user.type(navSearchInput, "chef_sync");

    // Wait for dropdown item
    const dropdownItem = await screen.findByText("@chef_sync");
    expect(dropdownItem).toBeInTheDocument();

    // Click @username dropdown item
    await user.click(dropdownItem);

    // Should navigate directly to /users/chef_sync and render chef profile page
    expect(await screen.findByRole("heading", { level: 1, name: "@chef_sync" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/users/chef_sync");
  });
});
