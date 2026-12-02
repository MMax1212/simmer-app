import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { ImageUploadField } from "../components/ImageUploadField";
import { AuthContext, type AuthState } from "../context/auth";
import { PostCreate } from "../pages/PostCreate";
import { Profile } from "../pages/Profile";
import { RecipeForm } from "../pages/RecipeForm";
import { user } from "./fixtures";

const fetchMock = vi.fn<typeof fetch>();
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("uploads a selected device photo and allows clearing it", async () => {
  localStorage.setItem("simmer_token", "media-token");
  fetchMock.mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        id: "11111111-1111-1111-1111-111111111111",
        url: "/api/v1/media/11111111-1111-1111-1111-111111111111",
        content_type: "image/jpeg",
        size_bytes: 123,
        created_at: new Date().toISOString(),
      }),
      { status: 201 },
    ),
  );
  vi.stubGlobal("fetch", fetchMock);

  const onChange = vi.fn();
  const { rerender } = render(
    <ImageUploadField label="Avatar image URL" value="" onChange={onChange} />,
  );

  const file = new File(["fake-jpeg"], "selfie.jpg", { type: "image/jpeg" });
  // Ensure substring queries like Playwright's getByLabel("Avatar image URL") match ONLY the text input.
  expect(screen.getAllByLabelText(/Avatar image URL/)).toHaveLength(1);
  fireEvent.change(screen.getByLabelText("Choose image file from device"), {
    target: { files: [file] },
  });

  await waitFor(() =>
    expect(onChange).toHaveBeenCalledWith("/api/v1/media/11111111-1111-1111-1111-111111111111"),
  );
  const [url, options] = fetchMock.mock.calls[0];
  expect(String(url)).toContain("/api/v1/media");
  expect(options?.method).toBe("POST");
  expect(options?.body).toBeInstanceOf(FormData);
  expect(new Headers(options?.headers).has("Content-Type")).toBe(false);

  rerender(
    <ImageUploadField
      label="Avatar image URL"
      value="/api/v1/media/11111111-1111-1111-1111-111111111111"
      onChange={onChange}
    />,
  );
  expect(screen.getByAltText("Selected preview")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Clear photo/i }));
  expect(onChange).toHaveBeenCalledWith("");
});

it("displays an error alert if photo upload fails", async () => {
  localStorage.setItem("simmer_token", "media-token");
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify({ detail: "Image must be 2 MB or smaller" }), { status: 413 }),
  );
  vi.stubGlobal("fetch", fetchMock);

  render(<ImageUploadField label="Recipe image URL" value="" onChange={vi.fn()} />);

  const file = new File(["big"], "huge.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("Choose image file from device"), {
    target: { files: [file] },
  });

  expect(await screen.findByRole("alert")).toHaveTextContent("Image must be 2 MB or smaller");
});

it("allows publishing a community post with an uploaded device photo", async () => {
  localStorage.setItem("simmer_token", "post-token");
  fetchMock
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "22222222-2222-2222-2222-222222222222",
          url: "/api/v1/media/22222222-2222-2222-2222-222222222222",
          content_type: "image/png",
          size_bytes: 64,
          created_at: new Date().toISOString(),
        }),
        { status: 201 },
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 99 }), { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);

  const auth: AuthState = {
    user,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    setUser: vi.fn(),
  };

  render(
    <MemoryRouter initialEntries={["/posts/new"]}>
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/posts/new" element={<PostCreate />} />
          <Route path="/" element={<p>Published!</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Homemade ramen" } });
  expect(screen.getAllByLabelText(/Photo or video URL/)).toHaveLength(1);
  const file = new File(["png"], "ramen.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Choose image file from device"), {
    target: { files: [file] },
  });

  await waitFor(() =>
    expect(screen.getByLabelText("Photo or video URL")).toHaveValue(
      "/api/v1/media/22222222-2222-2222-2222-222222222222",
    ),
  );

  fireEvent.click(screen.getByRole("button", { name: "Publish post" }));
  expect(await screen.findByText("Published!")).toBeInTheDocument();
});

it("allows saving a Profile avatar uploaded from device", async () => {
  localStorage.setItem("simmer_token", "profile-token");
  const updatedUser = { ...user, avatar_url: "/api/v1/media/33333333-3333-3333-3333-333333333333" };
  fetchMock
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "33333333-3333-3333-3333-333333333333",
          url: updatedUser.avatar_url,
          content_type: "image/jpeg",
          size_bytes: 42,
          created_at: new Date().toISOString(),
        }),
        { status: 201 },
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify(updatedUser), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  const setUser = vi.fn();
  const auth: AuthState = {
    user,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    setUser,
  };

  render(
    <MemoryRouter>
      <AuthContext.Provider value={auth}>
        <Profile />
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  const file = new File(["jpg"], "avatar.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("Choose image file from device"), {
    target: { files: [file] },
  });

  await waitFor(() =>
    expect(screen.getByLabelText("Avatar image URL")).toHaveValue(updatedUser.avatar_url),
  );

  fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
  expect(await screen.findByText("Profile saved.")).toBeInTheDocument();
  expect(setUser).toHaveBeenCalledWith(updatedUser);
});

it("allows creating a Recipe with an uploaded device photo", async () => {
  localStorage.setItem("simmer_token", "recipe-token");
  const mediaUrl = "/api/v1/media/44444444-4444-4444-4444-444444444444";
  fetchMock
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "44444444-4444-4444-4444-444444444444",
          url: mediaUrl,
          content_type: "image/jpeg",
          size_bytes: 55,
          created_at: new Date().toISOString(),
        }),
        { status: 201 },
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 77 }), { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);

  render(
    <MemoryRouter initialEntries={["/recipes/new"]}>
      <Routes>
        <Route path="/recipes/new" element={<RecipeForm />} />
        <Route path="/recipes/77" element={<p>Recipe Saved!</p>} />
      </Routes>
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Smash Burger" } });
  expect(screen.getAllByLabelText(/Recipe image URL/)).toHaveLength(1);
  fireEvent.change(screen.getByLabelText("Choose image file from device"), {
    target: { files: [new File(["jpg"], "burger.jpg", { type: "image/jpeg" })] },
  });

  await waitFor(() => expect(screen.getByLabelText("Recipe image URL")).toHaveValue(mediaUrl));

  fireEvent.change(screen.getByLabelText("Amount 1"), { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText("Unit 1"), { target: { value: "lb" } });
  fireEvent.change(screen.getByLabelText("Ingredient 1"), { target: { value: "Beef" } });
  fireEvent.change(screen.getByLabelText("Step 1"), { target: { value: "Sear on griddle." } });

  fireEvent.click(screen.getByRole("button", { name: "Save recipe" }));
  expect(await screen.findByText("Recipe Saved!")).toBeInTheDocument();
});
