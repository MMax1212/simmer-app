import { test, expect } from "@playwright/test";

// Use real saved-recipe records so a picker mocked with arbitrary public recipes
// cannot hide a missing bookmark query or a recipe_id lost during publishing.
test("posts can link an owned or saved recipe and display the linked recipe", async ({
  page, request,
}) => {
  const base = "http://127.0.0.1:8001/api/v1";
  const password = "test-password-123";
  const suffix = Date.now();
  const users = [];
  for (const username of [`attach_${suffix}`, `author_${suffix}`]) {
    expect((await request.post(`${base}/auth/register`, { data: {
      username, email: `${username}@example.com`, password,
    } })).ok()).toBe(true);
    const login = await request.post(`${base}/auth/login`, {
      data: { username_or_email: username, password },
    });
    const { access_token: token } = await login.json();
    users.push({ username, token, headers: { Authorization: `Bearer ${token}` } });
  }
  const ids = [];
  for (const [index, user] of users.entries()) {
    const created = await request.post(`${base}/recipes`, { headers: user.headers, data: {
      title: `Attachment recipe ${index} ${suffix}`,
      ingredients: [{ name: "Rice", amount: 1, unit: "cup" }],
      steps: [{ step_number: 1, instruction: "Cook rice" }],
    } });
    expect(created.ok()).toBe(true);
    ids.push((await created.json()).id);
  }
  expect((await request.post(`${base}/recipes/${ids[1]}/bookmark`, {
    headers: users[0].headers,
  })).ok()).toBe(true);
  await page.goto("/");
  await page.evaluate((token) => localStorage.setItem("simmer_token", token), users[0].token);
  await page.goto("/posts/new");
  await page.getByRole("button", { name: "Attach a recipe" }).click();
  const picker = page.getByLabel("Recipe to attach");
  await expect(picker.getByRole("option", { name: new RegExp(`Attachment recipe 0 ${suffix}`) }))
    .toBeAttached();
  await picker.selectOption(String(ids[1]));
  await page.getByLabel("Caption").fill(`Sharing a saved dish ${suffix}`);
  await page.getByLabel("Photo or video URL").fill("https://example.com/dish.jpg");
  await page.getByRole("button", { name: "Publish post" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("tab", { name: "Global Community Feed" }))
    .toHaveAttribute("aria-selected", "true");
  await expect(page.getByText(`Sharing a saved dish ${suffix}`, { exact: true })).toBeVisible();
  const feed = await request.get(`${base}/feed?mode=global`);
  expect(feed.ok()).toBe(true);
  const post = (await feed.json()).items.find((item: { caption: string }) =>
    item.caption === `Sharing a saved dish ${suffix}`
  );
  expect(post).toBeDefined();
  expect(post.recipe.id).toBe(ids[1]);
  const attachedLink = page.getByRole("link", {
    name: new RegExp(`Attachment recipe 1 ${suffix}`),
  }).first();
  await expect(attachedLink)
    .toHaveAttribute("href", `/recipes/${ids[1]}`);
});
