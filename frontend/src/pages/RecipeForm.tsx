import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ErrorMessage } from "../components/ErrorMessage";
import { ImageUploadField } from "../components/ImageUploadField";
import { api, errorText, isValidMediaLocation, STANDARD_UNITS, CUISINES, MEAL_TYPES, type Ingredient, type RecipeInput } from "../services/api";

const emptyRecipe = (): RecipeInput => ({
  title: "", description: "", cuisine: "", meal_type: "", difficulty: "medium", image_url: "",
  prep_time_mins: 0, cook_time_mins: 0, servings: 1,
  tools: [],
  ingredients: [{ name: "", amount: null, unit: "" }],
  steps: [{ step_number: 1, instruction: "" }],
  tags: [],
});

// --- US1.4: Recipe Creation & Saving (Recipe Authoring & Editing Form) ---
export function RecipeForm() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<RecipeInput>(emptyRecipe);
  const [toolInput, setToolInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);

  function addTag(raw: string) {
    let tag = raw.trim();
    if (!tag) return;
    if (!tag.startsWith("#")) tag = `#${tag}`;
    tag = tag.toLowerCase().replace(/\s+/g, ""); // No spaces in hashtags
    if (!recipe.tags.includes(tag)) {
      set("tags", [...recipe.tags, tag]);
    }
    setTagInput("");
  }

  useEffect(() => {
    let active = true;
    setRecipe(emptyRecipe());
    // A different recipe must not inherit an unfinished tool from the previous form.
    setToolInput("");
    setError(null);
    setLoading(editing);
    setBusy(false);
    if (editing) {
      api.getRecipe(Number(id)).then((r) => {
        if (active) setRecipe({
          title: r.title, description: r.description, cuisine: r.cuisine, meal_type: r.meal_type,
          difficulty: r.difficulty, image_url: r.image_url, prep_time_mins: r.prep_time_mins,
          cook_time_mins: r.cook_time_mins, servings: r.servings,
          tools: r.tools ?? [],
          tags: r.tags ?? [],
          ingredients: r.ingredients.length ? r.ingredients : emptyRecipe().ingredients,
          steps: r.steps.length ? r.steps : emptyRecipe().steps,
        });
      }).catch((e) => { if (active) setError(errorText(e)); })
        .finally(() => { if (active) setLoading(false); });
    }
    return () => { active = false; };
  }, [editing, id]);

  const set = <K extends keyof RecipeInput>(key: K, value: RecipeInput[K]) =>
    setRecipe((current) => ({ ...current, [key]: value }));
  const setIngredient = (index: number, changes: Partial<Ingredient>) =>
    setRecipe((current) => ({ ...current, ingredients: current.ingredients.map((item, i) => i === index ? { ...item, ...changes } : item) }));

  // Share parsing between Enter/comma and Save so unfinished input is saved too.
  // Preserve the input on validation failure, letting the author correct it.
  function collectTools(): string[] | null {
    const tools = [...recipe.tools];
    for (const raw of toolInput.split(",")) {
      const name = raw.trim();
      if (name && !tools.some((tool) => tool.toLowerCase() === name.toLowerCase())) tools.push(name);
    }
    if (tools.length > 50 || tools.some((tool) => tool.length > 80)) {
      setError("Use at most 50 tools with names of up to 80 characters.");
      return null;
    }
    return tools;
  }

  function collectTags(): string[] {
    const tags = [...recipe.tags];
    for (const raw of tagInput.split(/[\s,]+/)) {
      let t = raw.trim().toLowerCase().replace(/\s+/g, "");
      if (!t) continue;
      if (!t.startsWith("#")) t = `#${t}`;
      if (!tags.includes(t)) tags.push(t);
    }
    return tags;
  }

  // --- US1.4: Task 4.4 & 4.5: Validate Recipe Inputs and Persist to Backend ---
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!recipe.ingredients.length || !recipe.steps.length) {
      setError("Add at least one ingredient and one step.");
      return;
    }
    if (recipe.title.trim().length < 3 || recipe.ingredients.some((i) => !i.name.trim() || !STANDARD_UNITS.includes(i.unit as typeof STANDARD_UNITS[number]) || (!Number.isFinite(i.amount) || !(Number(i.amount) > 0))) ||
        recipe.steps.some((step) => step.instruction.trim().length < 3)) {
      setError("Enter a title, complete ingredients with positive amounts, and instructions of at least 3 characters.");
      return;
    }
    if (recipe.image_url?.trim() && !isValidMediaLocation(recipe.image_url)) {
      setError("Enter a valid http or https recipe image URL, or upload a photo from your device.");
      return;
    }
    const tools = collectTools();
    if (!tools) return;
    const tags = collectTags();
    setBusy(true);
    setError(null);
    const body: RecipeInput = {
      ...recipe, tools, tags, title: recipe.title.trim(), description: recipe.description || null,
      cuisine: recipe.cuisine || null, meal_type: recipe.meal_type || null, image_url: recipe.image_url || null,
      ingredients: recipe.ingredients.map(({ name, amount, unit }) => ({ name: name.trim(), amount, unit: unit!.trim() })),
      steps: recipe.steps.map((step, index) => ({ step_number: index + 1, instruction: step.instruction.trim() })),
    };
    try {
      const saved = editing ? await api.updateRecipe(Number(id), body) : await api.createRecipe(body);
      navigate("/recipes/" + saved.id);
    } catch (err) { setError(errorText(err)); setBusy(false); }
  }

  if (loading) return <p className="muted">Loading recipe…</p>;

  return (
    <form className="card" onSubmit={onSubmit}>
      <h1>{editing ? "Edit recipe" : "New recipe"}</h1>
      <label>Title<input value={recipe.title} onChange={(e) => set("title", e.target.value)} required minLength={3} maxLength={150} /></label>
      <label>Description<textarea value={recipe.description ?? ""} onChange={(e) => set("description", e.target.value)} maxLength={2000} rows={2} /></label>
      {/* --- US2.1: Category Badge Selectors --- */}
      <fieldset>
        <legend>Categories</legend>
        
        {/* Cuisine Selector & Badges */}
        <div>
          <label>
            Cuisine
            <input
              value={recipe.cuisine ?? ""}
              onChange={(e) => set("cuisine", e.target.value)}
              maxLength={50}
              placeholder="e.g. Italian, Mexican, Asian"
            />
          </label>
          <div className="chips" style={{ marginTop: "0.25rem" }}>
            {CUISINES.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip ${recipe.cuisine?.toLowerCase() === c.toLowerCase() ? "on" : ""}`}
                onClick={() => set("cuisine", recipe.cuisine?.toLowerCase() === c.toLowerCase() ? "" : c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        {/* Meal Type Selector & Badges */}
        <div style={{ marginTop: "0.5rem" }}>
          <label>
            Meal type
            <input
              value={recipe.meal_type ?? ""}
              onChange={(e) => set("meal_type", e.target.value)}
              maxLength={50}
              placeholder="e.g. Breakfast, Lunch, Dinner"
            />
          </label>
          <div className="chips" style={{ marginTop: "0.25rem" }}>
            {MEAL_TYPES.map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${recipe.meal_type?.toLowerCase() === m.toLowerCase() ? "on" : ""}`}
                onClick={() => set("meal_type", recipe.meal_type?.toLowerCase() === m.toLowerCase() ? "" : m)}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {/* Difficulty Selector */}
        <div style={{ marginTop: "0.5rem" }}>
          <label>
            Difficulty
            <select
              value={recipe.difficulty}
              onChange={(e) => set("difficulty", e.target.value as RecipeInput["difficulty"])}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
      </fieldset>
      {/* --- US2.1: Dynamic Tag Pills --- */}
      <fieldset>
        <legend>Hashtag Tags</legend>
        <label>Add Tag</label>
        <div className="flex gap-2 items-center">
          <input
            value={tagInput}
            maxLength={50}
            placeholder="e.g. #japanese, #quick, #comfortfood (press Enter or Add)"
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag(tagInput);
              }
            }}
          />
          <button
            type="button"
            className="secondary"
            style={{ width: "auto", whiteSpace: "nowrap" }}
            onClick={() => addTag(tagInput)}
          >
            + Add
          </button>
        </div>
        
        {recipe.tags.length > 0 && (
          <div className="chips" style={{ marginTop: "0.5rem" }}>
            {recipe.tags.map((tag, index) => (
              <span className="chip on" key={index}>
                {tag}
                <button
                  type="button"
                  className="link-button"
                  aria-label={"Remove tag " + tag}
                  onClick={() => set("tags", recipe.tags.filter((_, i) => i !== index))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </fieldset>
      <ImageUploadField
        label="Recipe image URL"
        value={recipe.image_url ?? ""}
        onChange={(value) => set("image_url", value)}
        maxLength={255}
        disabled={busy}
        placeholder="https://…"
        helpText="Upload a dish photo from your device/camera roll or paste an image link."
      />
      <div className="grid-3">
        <label>Prep (min)<input type="number" min={0} max={10000} value={recipe.prep_time_mins} onChange={(e) => set("prep_time_mins", Number(e.target.value))} required /></label>
        <label>Cook (min)<input type="number" min={0} max={10000} value={recipe.cook_time_mins} onChange={(e) => set("cook_time_mins", Number(e.target.value))} required /></label>
        <label>Servings<input type="number" min={1} max={100} value={recipe.servings} onChange={(e) => set("servings", Number(e.target.value))} required /></label>
      </div>
      <fieldset>
        <legend>Ingredients</legend>
        {recipe.ingredients.map((ingredient, index) => (
          <div className="ingredient-row" key={index}>
            <input aria-label={"Amount " + (index + 1)} type="number" min={0.01} step="any" placeholder="Amount" required value={ingredient.amount ?? ""} onChange={(e) => setIngredient(index, { amount: e.target.value === "" ? null : Number(e.target.value) })} />
            <select aria-label={"Unit " + (index + 1)} required value={ingredient.unit ?? ""} onChange={(e) => setIngredient(index, { unit: e.target.value })}>
              <option value="">Choose unit</option>
              {/* Show unknown legacy units without allowing them on a new save. */}
              {ingredient.unit && !STANDARD_UNITS.includes(ingredient.unit as typeof STANDARD_UNITS[number]) && <option value={ingredient.unit} disabled>{ingredient.unit} (choose a supported unit)</option>}
              {STANDARD_UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
            </select>
            <input aria-label={"Ingredient " + (index + 1)} placeholder="Ingredient" required maxLength={100} value={ingredient.name} onChange={(e) => setIngredient(index, { name: e.target.value })} />
            <button type="button" className="secondary" disabled={recipe.ingredients.length === 1} aria-label={"Remove ingredient " + (index + 1)} onClick={() => set("ingredients", recipe.ingredients.filter((_, i) => i !== index))}>×</button>
          </div>
        ))}
        <button type="button" className="secondary" onClick={() => set("ingredients", [...recipe.ingredients, { name: "", amount: null, unit: "" }])}>+ Add ingredient</button>
      </fieldset>
      <fieldset>
        <legend>Required kitchen tools</legend>
        <label>Add tool<input value={toolInput} maxLength={80} placeholder="e.g. Large pot" onChange={(e) => setToolInput(e.target.value)} onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            // Let input-method composition finish before interpreting Enter as Add.
            if (e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (recipe.image_url?.trim() && !isValidMediaLocation(recipe.image_url)) {
      setError("Enter a valid http or https recipe image URL, or upload a photo from your device.");
      return;
    }
    const tools = collectTools();
            if (tools) {
              set("tools", tools);
              setToolInput("");
              setError(null);
            }
          }
        }} /></label>
        <p className="muted">Press Enter or comma to add a tool. Tools are optional.</p>
        <ul>{recipe.tools.map((tool) => <li key={tool}>{tool} <button type="button" className="secondary" aria-label={"Remove tool " + tool} onClick={() => set("tools", recipe.tools.filter((name) => name !== tool))}>×</button></li>)}</ul>
      </fieldset>
      <fieldset>
        <legend>Instructions</legend>
        {recipe.steps.map((step, index) => (
          <div className="flex items-start gap-2" key={index}>
            <label className="flex-1">Step {index + 1}<textarea value={step.instruction} required minLength={3} maxLength={10000} rows={3} onChange={(e) => set("steps", recipe.steps.map((s, i) => i === index ? { ...s, instruction: e.target.value } : s))} /></label>
            <button type="button" className="secondary" aria-label={"Remove step " + (index + 1)} onClick={() => set("steps", recipe.steps.filter((_, i) => i !== index))}>×</button>
          </div>
        ))}
        <button type="button" className="secondary" onClick={() => set("steps", [...recipe.steps, { step_number: recipe.steps.length + 1, instruction: "" }])}>+ Add step</button>
      </fieldset>
      <ErrorMessage error={error} />
      <div className="row">
        <button type="submit" disabled={busy}>{busy ? "Saving…" : "Save recipe"}</button>
        <button type="button" className="secondary" onClick={() => navigate(-1)}>Cancel</button>
      </div>
    </form>
  );
}
