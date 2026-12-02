import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecipeForm } from "../pages/RecipeForm";
import { api } from "../services/api";

describe("RecipeForm UX: Suggested Prep/Cook Times & Step Reordering", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders empty placeholder for 0 prep/cook mins and sets values via suggested chips", async () => {
    const actor = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/recipes/new"]}>
        <Routes>
          <Route path="/recipes/new" element={<RecipeForm />} />
        </Routes>
      </MemoryRouter>
    );

    const prepInput = screen.getByLabelText("Prep (min)") as HTMLInputElement;
    const cookInput = screen.getByLabelText("Cook (min)") as HTMLInputElement;

    // Blank display when 0 so user doesn't have to backspace "0"
    expect(prepInput.value).toBe("");
    expect(cookInput.value).toBe("");

    const prepGroup = screen.getByLabelText("Suggested prep times");
    await actor.click(within(prepGroup).getByRole("button", { name: "15m" }));
    expect(prepInput.value).toBe("15");

    const cookGroup = screen.getByLabelText("Suggested cook times");
    await actor.click(within(cookGroup).getByRole("button", { name: "30m" }));
    expect(cookInput.value).toBe("30");
  });

  it("reorders instruction steps via drag-and-drop and arrow buttons and submits in new order", async () => {
    const actor = userEvent.setup();
    const createSpy = vi.spyOn(api, "createRecipe").mockResolvedValue({
      id: 99,
      title: "Test Soup",
      description: null,
      cuisine: null,
      meal_type: null,
      difficulty: "medium",
      image_url: null,
      prep_time_mins: 10,
      cook_time_mins: 20,
      servings: 1,
      author_id: 1,
      author_username: "chef",
      tools: [],
      tags: [],
      ingredients: [{ id: 1, name: "water", amount: 1, unit: "cup" }],
      steps: [
        { id: 1, step_number: 1, instruction: "Boil water" },
        { id: 2, step_number: 2, instruction: "Add noodles" },
      ],
      created_at: "2026-12-01",
      updated_at: "2026-12-01",
    });

    render(
      <MemoryRouter initialEntries={["/recipes/new"]}>
        <Routes>
          <Route path="/recipes/new" element={<RecipeForm />} />
          <Route path="/recipes/:id" element={<div>Saved!</div>} />
        </Routes>
      </MemoryRouter>
    );

    await actor.type(screen.getByLabelText("Title"), "Test Soup");
    await actor.type(screen.getByLabelText("Amount 1"), "1");
    await actor.selectOptions(screen.getByLabelText("Unit 1"), "cup");
    await actor.type(screen.getByLabelText("Ingredient 1"), "water");

    await actor.type(screen.getByLabelText("Step 1"), "Add noodles");
    await actor.click(screen.getByRole("button", { name: "+ Add step" }));
    await actor.type(screen.getByLabelText("Step 2"), "Boil water");

    // Reorder via Move step 2 up button
    await actor.click(screen.getByRole("button", { name: "Move step 2 up" }));
    expect(screen.getByLabelText("Step 1")).toHaveValue("Boil water");
    expect(screen.getByLabelText("Step 2")).toHaveValue("Add noodles");

    // Also verify HTML5 drag-and-drop swaps them back
    const step1Card = screen.getByLabelText("Step 1").closest("[draggable='true']")!;
    const step2Card = screen.getByLabelText("Step 2").closest("[draggable='true']")!;
    const dataTransfer = {
      effectAllowed: "",
      setData: vi.fn(),
      getData: () => "0",
    };
    fireEvent.dragStart(step1Card, { dataTransfer });
    fireEvent.dragOver(step2Card, { dataTransfer });
    fireEvent.drop(step2Card, { dataTransfer });

    expect(screen.getByLabelText("Step 1")).toHaveValue("Add noodles");
    expect(screen.getByLabelText("Step 2")).toHaveValue("Boil water");

    // Move Boil water back to Step 1 before saving
    await actor.click(screen.getByRole("button", { name: "Move step 2 up" }));
    await actor.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        steps: [
          { step_number: 1, instruction: "Boil water" },
          { step_number: 2, instruction: "Add noodles" },
        ],
      })
    );
  });
});
