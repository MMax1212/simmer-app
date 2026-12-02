// Keep library retrieval separate from publishing so failures cannot erase a draft.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { PostCreate } from "../pages/PostCreate";
import { api } from "../services/api";
import { recipe } from "./fixtures";

afterEach(() => vi.restoreAllMocks());
function open() { render(<MemoryRouter><PostCreate /></MemoryRouter>); }

it("loads created and saved recipes on demand and publishes the selected ID", async () => {
  const library = vi.spyOn(api, "myRecipes").mockResolvedValue([recipe]);
  const create = vi.spyOn(api, "createPost").mockResolvedValue({
    id: 9, caption: "Dinner", image_url: "https://example.com/dish.jpg", media_type: "image",
    recipe_id: recipe.id, author_id: 1, author_username: "ana", recipe_title: recipe.title,
    created_at: "2026-12-01", updated_at: "2026-12-01",
  });
  open();
  expect(library).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Attach a recipe" }));
  await screen.findByRole("option", { name: /Tomato Pasta/ });
  expect(library).toHaveBeenCalledWith(0, 21, true);
  fireEvent.change(screen.getByLabelText("Recipe to attach"), {
    target: { value: String(recipe.id) },
  });
  fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Dinner" } });
  fireEvent.change(screen.getByLabelText("Photo or video URL"), {
    target: { value: "https://example.com/dish.jpg" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Publish post" }));
  await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({
    recipe_id: recipe.id,
  })));
});

// Libraries can exceed one page; inaccessible older recipes would silently exclude saved work.
it("loads another page without losing the selected recipe and can remove attachment", async () => {
  vi.spyOn(api, "myRecipes").mockResolvedValueOnce(
    Array.from({ length: 21 }, (_, i) => ({ ...recipe, id: i + 1, title: `Recipe ${i + 1}` })),
  ).mockResolvedValueOnce([{ ...recipe, id: 21, title: "Older saved recipe" }]);
  open();
  fireEvent.click(screen.getByRole("button", { name: "Attach a recipe" }));
  await screen.findByRole("option", { name: /Recipe 1 by/ });
  fireEvent.change(screen.getByLabelText("Recipe to attach"), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: "Load more recipes" }));
  await screen.findByRole("option", { name: /Older saved recipe/ });
  expect(screen.getByLabelText("Recipe to attach")).toHaveValue("1");
  expect(api.myRecipes).toHaveBeenLastCalledWith(20, 21, true);
  fireEvent.change(screen.getByLabelText("Recipe to attach"), { target: { value: "" } });
  expect(screen.getByLabelText("Recipe to attach")).toHaveValue("");
});

// Retry is optional: a library outage should not prevent a post without an attachment.
it("offers retry after library failure and retains the caption", async () => {
  vi.spyOn(api, "myRecipes").mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce([]);
  open();
  fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Keep this draft" } });
  fireEvent.click(screen.getByRole("button", { name: "Attach a recipe" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Offline");
  fireEvent.click(screen.getByRole("button", { name: "Retry loading recipes" }));
  expect(await screen.findByText("No created or saved recipes yet.")).toBeInTheDocument();
  expect(screen.getByLabelText("Caption")).toHaveValue("Keep this draft");
  expect(screen.getByRole("button", { name: "Publish post" })).toBeEnabled();
});
