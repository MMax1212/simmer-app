// Form tests focus on user-visible behavior and request safety. The browser test
// covers real publishing/feed delivery; mocks here isolate validation and retries.
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "../context/auth";
import { Profile } from "../pages/Profile";
import { PostCreate } from "../pages/PostCreate";
import { user } from "./fixtures";

const fetchMock = vi.fn<typeof fetch>();
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function FeedDestination() {
  return <p>Feed: {useLocation().state?.feedMode}</p>;
}
function open(path = "/posts/new") {
  localStorage.setItem("simmer_token", "test-token");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  const auth: AuthState = {
    user, loading: false, login: vi.fn(), logout: vi.fn(), register: vi.fn(), setUser: vi.fn(),
  };
  render(<MemoryRouter initialEntries={[path]}><AuthContext.Provider value={auth}>
    <Routes>
      <Route path="/profile" element={<Profile />} />
      <Route path="/posts/new" element={<PostCreate />} />
      <Route path="/" element={<FeedDestination />} />
    </Routes>
  </AuthContext.Provider></MemoryRouter>);
}
function fill() {
  fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Fresh pasta!" } });
  fireEvent.change(screen.getByLabelText("Photo or video URL"), {
    target: { value: "https://example.com/pasta.jpg" },
  });
}

// Verify the entry point too: a correct form is useless if Profile never links to it.
it("opens the post form from Profile", async () => {
  open("/profile");
  fireEvent.click(screen.getByRole("link", { name: "Add post" }));
  expect(await screen.findByRole("heading", { name: "Create a post" })).toBeInTheDocument();
});

// Submit directly to exercise validation even when native browser validation is bypassed.
it("rejects whitespace-only content without making a request", () => {
  open();
  fill();
  fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "   " } });
  fireEvent.submit(screen.getByRole("button", { name: "Publish post" }).closest("form")!);
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a caption");
  expect(fetchMock).not.toHaveBeenCalled();
});

// A full authenticated write must omit author IDs and then open the public feed;
// the default Following feed would not normally include the author's own new post.
it("publishes with authentication and opens the global feed", async () => {
  open();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 8 }), { status: 201 }));
  fill();
  fireEvent.change(screen.getByLabelText("Media type"), { target: { value: "video" } });
  fireEvent.click(screen.getByRole("button", { name: "Publish post" }));
  expect(await screen.findByText("Feed: global")).toBeInTheDocument();
  const [url, options] = fetchMock.mock.calls[0];
  expect(String(url)).toContain("/api/v1/posts");
  expect(options?.method).toBe("POST");
  expect(new Headers(options?.headers).get("Authorization")).toBe("Bearer test-token");
  expect(JSON.parse(options?.body as string)).toEqual({
    caption: "Fresh pasta!", image_url: "https://example.com/pasta.jpg",
    media_type: "video", recipe_id: null,
  });
});

// Failed writes must retain the draft so a transient outage does not erase someone's post.
it("preserves the draft after failure and allows retry", async () => {
  open();
  fetchMock.mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 8 }), { status: 201 }));
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Publish post" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Offline");
  expect(screen.getByLabelText("Caption")).toHaveValue("Fresh pasta!");
  fireEvent.click(screen.getByRole("button", { name: "Publish post" }));
  expect(await screen.findByText("Feed: global")).toBeInTheDocument();
});

// Deferred completion exposes double-click races that an instantly resolved mock misses.
it("prevents duplicate submissions while publishing", () => {
  open();
  fetchMock.mockReturnValue(new Promise(() => {}));
  fill();
  const button = screen.getByRole("button", { name: "Publish post" });
  fireEvent.submit(button.closest("form")!);
  fireEvent.submit(button.closest("form")!);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("status")).toHaveTextContent("Publishing");
});

it("cancels without sending a request", async () => {
  open();
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(await screen.findByRole("heading", { name: user.username })).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

// The creation UI promises a web-media link, so reject unsafe/non-web schemes even
// if a scripted submit bypasses native input validation. Nothing should be published.
it.each(["javascript:alert(1)", "ftp://example.com/file.jpg", "not a URL"])(
  "rejects invalid media URL %s before posting", (url) => {
    open();
    fill();
    fireEvent.change(screen.getByLabelText("Photo or video URL"), { target: { value: url } });
    fireEvent.submit(screen.getByRole("button", { name: "Publish post" }).closest("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent("valid http or https");
    expect(fetchMock).not.toHaveBeenCalled();
  },
);
