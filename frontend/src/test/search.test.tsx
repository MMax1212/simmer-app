import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import type { RecipeSearchResult } from "../services/api";
import userEvent from "@testing-library/user-event";

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
function open(path: string) {
  window.history.replaceState(null, "", path);
  render(<App />);
}
const mockSearchResult: RecipeSearchResult = {
  total: 1,
  limit: 20,
  offset: 0,
  items: [
    {
      id: 1,
      title: "Tomato Pasta",
      author_username: "ana",
      cuisine: "Italian",
      meal_type: "dinner",
      difficulty: "easy",
      cook_time_mins: 20,
      image_url: null,
    },
  ],
};
describe("US2.2: Recipe Search & Discovery", () => {
  // --- US2.2: Task 2.2: Initial Discovery Screen & Recipe Cards ---
  it("renders search input and recipe cards at /recipes", async () => {
    fetchMock.mockResolvedValue(respond(mockSearchResult));
    open("/recipes");
    // Expect the header and search input to exist
    expect(await screen.findByRole("heading", { name: "Explore Recipes" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search recipes by title or ingredient...")).toBeInTheDocument();
    // Expect the recipe card from the search results to be rendered
    expect(await screen.findByText("Tomato Pasta")).toBeInTheDocument();
  });

  // --- US2.2: Task 2.3: Category Pill Filtering ---
  it("filters recipes when clicking a category pill inside Filters drawer", async () => {
    const actor = userEvent.setup();
    fetchMock.mockResolvedValue(respond(mockSearchResult));
    open("/recipes");
    // Open the Filters drawer where Cuisine pills live
    const filtersBtn = await screen.findByRole("button", { name: /filters/i });
    await actor.click(filtersBtn);

    // Expect category filter pills to be present inside the drawer
    const italianPill = await screen.findByRole("button", { name: "Italian" });
    expect(italianPill).toBeInTheDocument();
    // Click the "Italian" category pill
    await actor.click(italianPill);

    // Wait for the 300ms debounce timer to fire the request
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes("cuisine=Italian"))).toBe(true);
    });

    // Clicking "All" resets the cuisine filter
    const allPill = screen.getByRole("button", { name: "All" });
    await actor.click(allPill);

    // Wait for the reset request without cuisine=Italian
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => !String(url).includes("cuisine=Italian"))).toBe(true);
        });
    });
  // --- US2.2: Task 2.4: Empty State & Reset Filters ---
  it("displays empty state when no recipes match and resets on button click", async () => {
    const actor = userEvent.setup();
    // First return 0 results (empty state)
    const emptyResult: RecipeSearchResult = { total: 0, limit: 20, offset: 0, items: [] };
    fetchMock.mockImplementation(async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("q=nonexistent")) return respond(emptyResult);
      return respond(mockSearchResult);
    });
    open("/recipes");
    // Type a query that yields no matches
    const input = screen.getByPlaceholderText("Search recipes by title or ingredient...");
    await actor.type(input, "nonexistent");
    // Expect the empty state message and Reset button to appear
    expect(await screen.findByText("No recipes match your search criteria.")).toBeInTheDocument();
    const resetButton = screen.getByRole("button", { name: "Reset all filters" });
    expect(resetButton).toBeInTheDocument();
    // Click Reset all filters
    await actor.click(resetButton);
    // The search input should be cleared and recipes restored
    expect(input).toHaveValue("");
    expect(await screen.findByText("Tomato Pasta")).toBeInTheDocument();
  });

  it("supports adding custom #hashtag filters, toggling popular tags, and removing tags", async () => {
    const actor = userEvent.setup();
    fetchMock.mockResolvedValue(respond(mockSearchResult));
    open("/recipes");

    const input = await screen.findByPlaceholderText("Search recipes by title or ingredient...");

    // Type #EzMeals and press Enter
    await actor.type(input, "#EzMeals{enter}");

    // Input should clear and active tag pill should appear
    expect(input).toHaveValue("");
    const removeEzMeals = await screen.findByRole("button", { name: "Remove #EzMeals" });
    expect(removeEzMeals).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes("tag=EzMeals"))).toBe(true);
    });

    // Click a popular tag "#quick"
    const quickPill = screen.getByRole("button", { name: "#quick" });
    await actor.click(quickPill);

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes("tag=EzMeals%2Cquick"))
      ).toBe(true);
    });

    // Remove #EzMeals tag
    await actor.click(removeEzMeals);
    expect(screen.queryByRole("button", { name: "Remove #EzMeals" })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("tag=quick"))).toBe(true);
    });
  });

  it("supports multi-selecting cuisines and occasions inside the Filters drawer", async () => {
    const actor = userEvent.setup();
    fetchMock.mockResolvedValue(respond(mockSearchResult));
    open("/recipes");

    const filtersBtn = await screen.findByRole("button", { name: /filters/i });
    await actor.click(filtersBtn);

    // Multi-select cuisines (Japanese + Greek)
    await actor.click(await screen.findByRole("button", { name: "Japanese" }));
    await actor.click(screen.getByRole("button", { name: "Greek" }));

    // Multi-select occasions (Date Night + Comfort Food)
    await actor.click(screen.getByRole("button", { name: "Date Night" }));
    await actor.click(screen.getByRole("button", { name: "Comfort Food" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url]) =>
            String(url).includes("cuisine=Japanese%2CGreek") &&
            String(url).includes("occasion=date-night%2Ccomfort-food")
        )
      ).toBe(true);
    });

    expect(screen.getByRole("button", { name: /filters \(4\)/i })).toBeInTheDocument();
  });

  it("supports Add Tag button without # prefix, deduplicates tags, and clears all tags", async () => {
    const actor = userEvent.setup();
    fetchMock.mockResolvedValue(respond(mockSearchResult));
    open("/recipes");

    const input = await screen.findByPlaceholderText("Search recipes by title or ingredient...");
    const addTagBtn = screen.getByRole("button", { name: /add tag/i });
    expect(addTagBtn).toBeDisabled();

    await actor.type(input, "EzMeals");
    expect(addTagBtn).toBeEnabled();
    await actor.click(addTagBtn);

    expect(await screen.findByRole("button", { name: "Remove #EzMeals" })).toBeInTheDocument();
    expect(input).toHaveValue("");

    // Case-insensitive duplicate should not add a second badge
    await actor.type(input, "#ezmeals{enter}");
    expect(screen.getAllByRole("button", { name: /remove #ezmeals/i })).toHaveLength(1);

    // Clear tags button removes all active custom tags
    await actor.click(screen.getByRole("button", { name: /clear tags/i }));
    expect(screen.queryByRole("button", { name: /remove #ezmeals/i })).not.toBeInTheDocument();
  });
});

