import { test, expect } from "@playwright/test";

// Real creation must reach both public and follower feeds; a mocked POST alone
// cannot prove that a UI submit persists the correct author or feeds reload it.
test("Profile publishing delivers posts to the global feed and a follower", async ({
  page, request,
}) => {
  const base = "http://127.0.0.1:8001/api/v1";
  await page.goto("/posts/new");
  await expect(page).toHaveURL(/\/login$/);
  const name = `publisher_${Date.now()}`;
  const password = "test-password-123";
  expect((await request.post(`${base}/auth/register`, {
    data: { email: `${name}@example.com`, username: name, password },
  })).ok()).toBe(true);
  await page.getByLabel("Username or email").fill(name);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login$/);
  await page.goto("/profile");
  await page.getByRole("link", { name: "Add post" }).click();
  await page.getByLabel("Caption").fill(`Dinner by ${name}`);
  await page.getByLabel("Photo or video URL").fill("https://example.com/dinner.jpg");
  await page.getByRole("button", { name: "Publish post" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("tab", { name: "Global Community Feed" }))
    .toHaveAttribute("aria-selected", "true");
  await expect(page.getByText(`Dinner by ${name}`, { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Post published");

  const global = await request.get(`${base}/feed?mode=global`);
  expect(global.ok()).toBe(true);
  const post = (await global.json()).items.find((item: { caption: string }) =>
    item.caption === `Dinner by ${name}`
  );
  expect(post.author.username).toBe(name);
  const follower = `follower_${Date.now()}`;
  expect((await request.post(`${base}/auth/register`, {
    data: { email: `${follower}@example.com`, username: follower, password },
  })).ok()).toBe(true);
  const login = await request.post(`${base}/auth/login`, {
    data: { username_or_email: follower, password },
  });
  const { access_token: token } = await login.json();
  const headers = { Authorization: `Bearer ${token}` };
  expect((await request.post(`${base}/users/${post.author.id}/follow`, { headers })).ok())
    .toBe(true);
  const following = await request.get(`${base}/feed?mode=following`, { headers });
  expect(following.ok()).toBe(true);
  expect((await following.json()).items.some((item: { id: number }) => item.id === post.id))
    .toBe(true);
});
