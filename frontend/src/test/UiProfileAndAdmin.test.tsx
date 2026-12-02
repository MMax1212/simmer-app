import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "../context/auth";
import { Admin } from "../pages/Admin";
import { Profile } from "../pages/Profile";
import { CULINARY_PREFS, type User } from "../services/api";
import { user } from "./fixtures";

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const fetchMock = vi.fn<typeof fetch>();

const adminUser: User = {
  ...user,
  id: 2,
  username: "boss",
  email: "boss@example.com",
  role: "admin",
};

beforeEach(() => {
  localStorage.setItem("simmer_token", "admin-token");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("Slice 3 TDD specs: Normalized Preferences & Admin Stats/Audit Dashboard", () => {
  it("normalizes CULINARY_PREFS to consistent Title Case with no duplicates and explains personalization on Profile", () => {
    const lowercased = CULINARY_PREFS.map((p) => p.toLowerCase());
    expect(new Set(lowercased).size).toBe(CULINARY_PREFS.length);
    for (const pref of CULINARY_PREFS) {
      expect(pref[0]).toBe(pref[0].toUpperCase());
    }
    expect(CULINARY_PREFS).toContain("Asian");
    expect(CULINARY_PREFS).toContain("Mediterranean");
    expect(CULINARY_PREFS).toContain("Gluten-Free");

    const auth: AuthState = {
      user,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      setUser: vi.fn(),
    };
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter>
          <Profile />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText(/personalizes your/i)).toBeInTheDocument();
  });

  it("displays system KPI stats, supports role filtering, and renders audit logs on Admin", async () => {
    const sampleStats = {
      total_users: 14,
      active_users: 12,
      deactivated_users: 2,
      admin_users: 3,
      total_recipes: 27,
    };
    const sampleLogs = [
      {
        id: 9,
        admin_id: 2,
        target_id: 1,
        before: { role: "user", is_active: true },
        after: { role: "admin", is_active: true },
        created_at: "2026-12-01T15:00:00Z",
      },
    ];

    fetchMock.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes("/admin/stats")) return respond(sampleStats);
      if (target.includes("/admin/audit-logs")) return respond(sampleLogs);
      if (target.includes("role=admin")) return respond([adminUser]);
      if (target.includes("/admin/users")) return respond([user, adminUser]);
      return respond([]);
    });

    const auth: AuthState = {
      user: adminUser,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      setUser: vi.fn(),
    };

    const actor = userEvent.setup();
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter>
          <Admin />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    // System KPI metrics visible
    expect(await screen.findByText("14")).toBeInTheDocument();
    expect(screen.getByText("27")).toBeInTheDocument();
    expect(screen.getByText("Total Recipes")).toBeInTheDocument();

    // Audit trail visible
    expect(await screen.findByRole("heading", { name: /audit log/i })).toBeInTheDocument();
    expect(screen.getByText(/#2/)).toBeInTheDocument();
    expect(screen.getByText(/#1/)).toBeInTheDocument();

    // Role filtering queries /api/v1/admin/users?role=admin
    await actor.selectOptions(screen.getByLabelText("Filter by role"), "admin");
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/admin/users?role=admin"),
        expect.anything(),
      ),
    );

    // Target ID filter queries /api/v1/admin/audit-logs?target_id=1
    await actor.type(screen.getByLabelText("Filter audit logs by target ID"), "1");
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/admin/audit-logs?target_id=1"),
        expect.anything(),
      ),
    );
  });
});
