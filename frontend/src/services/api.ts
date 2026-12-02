const API_URL = import.meta.env.VITE_API_URL ?? "";
const TOKEN_KEY = "simmer_token";
export const SESSION_EXPIRED = "simmer:session-expired";

// --- US1.3: User Profile Management (Default Culinary Preference Tags) ---
export const CULINARY_PREFS = [
  "Italian",
  "Mexican",
  "Asian",
  "Mediterranean",
  "Indian",
  "American",
  "French",
  "Vegan",
  "Vegetarian",
  "Pescatarian",
  "Gluten-Free",
  "Dairy-Free",
  "Nut-Free",
  "Low-Carb",
  "Keto",
  "Halal",
  "Kosher",
  "Quick & Easy",
  "Baking",
  "Comfort Food",
  "Meal Prep",
];

// --- US2.1: Recipe Categorization Standard Constants ---
export const CUISINES = [
  "Italian",
  "Mexican",
  "Asian",
  "Japanese",
  "Chinese",
  "Korean",
  "Thai",
  "Vietnamese",
  "Indian",
  "Mediterranean",
  "Greek",
  "Middle Eastern",
  "French",
  "Spanish",
  "American",
  "Caribbean",
  "Latin American",
  "African",
  "other",
] as const;
export const MEAL_TYPES = [
  "breakfast", "lunch", "dinner", "dessert", "snack"
] as const;
export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

// US4.3: Keep the discovery card contract aligned with TrendingRecipeOut.
export interface TrendingRecipe {
  id: number;
  title: string;
  image_url: string | null;
  cuisine: string | null;
  difficulty: string;
  cook_time_mins: number;
  author_username: string;
  trending_score: number;
  likes_count: number;
  completed_count: number;
}

// --- US1.1, US1.2, US1.3: User Profile & Authentication Data Model ---
export interface User {
  id: number;
  username: string;
  email: string;
  role: "user" | "admin";
  is_active: boolean;
  bio: string | null;
  avatar_url: string | null;
  culinary_preferences: string[];
  created_at: string;
}

// --- US-1.2: Admin Dashboard Metrics & Audit Log Contracts ---
export interface AdminStats {
  total_users: number;
  active_users: number;
  deactivated_users: number;
  admin_users: number;
  total_recipes: number;
  total_posts?: number;
}

export interface AdminAuditEntry {
  id: number;
  admin_id: number;
  target_id: number;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  created_at: string;
}

/** Public chef profile payload including follower stats and viewer follow state. */
export interface UserPublic {
  id: number;
  username: string;
  bio: string | null;
  avatar_url: string | null;
  culinary_preferences: string[];
  created_at: string;
  followers_count: number;
  following_count: number;
  is_following: boolean;
}

// --- US1.4: Recipe Creation & Saving (Ingredient Data Structure) ---
// US2.4: Keep these choices aligned with the backend IngredientIn unit contract.
export const STANDARD_UNITS = ["g", "kg", "oz", "lb", "cup", "tbsp", "tsp", "ml", "l", "count", "pinch"] as const;

export interface Ingredient {
  id?: number;
  name: string;
  amount: number | null;
  unit: string | null;
}

// --- US1.4: Recipe Creation & Saving (Recipe Step Data Structure) ---
export interface RecipeStep {
  id?: number;
  step_number: number;
  instruction: string;
}

// --- US1.4: Recipe Creation & Saving (Recipe Input Payload) ---
export interface RecipeInput {
  title: string;
  description: string | null;
  cuisine: string | null;
  meal_type: string | null;
  difficulty: "easy" | "medium" | "hard";
  image_url: string | null;
  prep_time_mins: number;
  cook_time_mins: number;
  servings: number;
  tools: string[];
  ingredients: Ingredient[];
  steps: RecipeStep[];
  tags: string[];
}

// --- US1.5: Personal Recipe Tab (Full Recipe Entity) ---
export interface Recipe extends RecipeInput {
  id: number;
  author_id: number;
  author_username: string;
  created_at: string;
  updated_at: string;
}

// --- US2.3: Cooking History Data Structures ---
export interface CompletedRecipeOut {
  id: number;
  recipe_id: number;
  user_id: number;
  cooked_at: string;
  notes: string | null;
  rating: number | null;
}

export interface CookingHistoryItem {
  id: number;
  recipe_id: number;
  recipe_title: string;
  recipe_image_url: string | null;
  cooked_at: string;
  notes: string | null;
  rating: number | null;
}

export interface RecipeSummary {
  id: number;
  title: string;
  author_username: string;
  cuisine: string | null;
  meal_type: string | null;
  difficulty: "easy" | "medium" | "hard";
  cook_time_mins: number;
  image_url: string | null;
  tags?: string[];
}

export interface RecipeSearchResult {
  total: number;
  limit: number;
  offset: number;
  items: RecipeSummary[];
}

export interface SearchFilters {
  q?: string;
  tag?: string;
  cuisine?: string;
  meal_type?: string;
  difficulty?: string;
  ingredient?: string;
  dietary?: string;
  occasion?: string;
  max_time?: number;
  offset?: number;
  limit?: number;
}

// --- US4.2: Grocery Checklist Interfaces ---
export interface GroceryItem {
  id: number;
  grocery_list_id: number;
  name: string;
  amount: number;
  unit: string;
  department: string;
  is_checked: boolean;
  source_recipe_id?: number | null;
  created_at: string;
}

export interface GroceryList {
  id: number;
  user_id: number;
  title: string;
  items: GroceryItem[];
  created_at: string;
  updated_at: string;
}

export interface GroceryListGeneratePayload {
  recipe_ids: number[];
  title?: string;
  append?: boolean;
}

export interface GroceryItemCreatePayload {
  name: string;
  amount: number;
  unit: string;
  department?: string;
  source_recipe_id?: number | null;
}

export interface GroceryItemUpdatePayload {
  is_checked?: boolean;
  amount?: number;
  name?: string;
}

// --- US3.3: Likes & Comments (Like Toggle Contract) ---
export interface LikeToggleResponse {
  liked: boolean;
  likes_count: number;
}

// --- US3.3: Likes & Comments (Post Comments Contract) ---
export interface Comment {
  id: number;
  post_id: number;
  user_id: number;
  username: string;
  avatar_url?: string | null;
  content: string;
  created_at: string;
}

/** Discussion comment or cooking tip attached to a recipe. */
export interface RecipeComment {
  id: number;
  recipe_id: number;
  user_id: number;
  username: string;
  avatar_url?: string | null;
  content: string;
  created_at: string;
}

// US3.2.3: PUT replaces all editable fields, so callers must retain recipe/media metadata.
export interface PostEditInput {
  caption: string;
  image_url: string;
  media_type: "image" | "video";
  recipe_id: number | null;
}

export interface CommunityPost extends PostEditInput {
  id: number;
  author_id: number;
  author_username: string;
  recipe_title: string | null;
  created_at: string;
  updated_at: string;
}

export interface MediaUploadResponse {
  id: string;
  url: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
}

const UPLOADED_MEDIA_PATH_RE = /^\/api\/v1\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Accepts either an http(s) URL or a verified internal /api/v1/media/{uuid} path. */
export function isValidMediaLocation(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (UPLOADED_MEDIA_PATH_RE.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Resolves relative /api/v1/media/* paths against VITE_API_URL when deployed across domains. */
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (API_URL && url.startsWith("/api/")) return API_URL + url;
  return url;
}

// --- US3.5: Follow Users & Following Feed (Follow Toggle & Feed Contract) ---
export interface FollowToggleResponse {
  following: boolean;
  followers_count: number;
  following_count: number;
}

export interface FeedPostAuthor {
  id: number;
  username: string;
  avatar_url: string | null;
}

export interface FeedPostRecipe {
  id: number;
  title: string;
  cook_time_mins: number;
  difficulty: string;
}

export interface FeedPost {
  id: number;
  caption: string | null;
  image_url: string;
  media_type: string;
  created_at: string;
  author: FeedPostAuthor;
  recipe: FeedPostRecipe | null;
}

export interface FeedResponse {
  total: number;
  limit: number;
  offset: number;
  items: FeedPost[];
}

// --- US4.1: Friend Search & Network (User Search Contract) ---
export interface UserSearchResultItem {
  id: number;
  username: string;
  bio: string | null;
  avatar_url: string | null;
  culinary_preferences: string[];
  created_at: string;
  is_following: boolean;
  followers_count: number;
  following_count: number;
}

export interface UserSearchResponse {
  total: number;
  limit: number;
  offset: number;
  items: UserSearchResultItem[];
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// --- US1.1: User Account Registration & Login (Local Token Persistence) ---
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// --- US3.4: Bookmark / Save Post & Recipe API Client Functions ---
export async function togglePostBookmark(postId: number): Promise<{ bookmarked: boolean; bookmark: boolean }> {
  return request(`/api/v1/posts/${postId}/bookmark`, {
    method: "POST",
  });
}

export async function toggleRecipeBookmark(recipeId: number): Promise<{ bookmarked: boolean; bookmark: boolean }> {
  return request(`/api/v1/recipes/${recipeId}/bookmark`, {
    method: "POST",
  });
}

export async function getRecipeBookmarkStatus(recipeId: number): Promise<{ bookmarked: boolean; bookmark: boolean }> {
  return request(`/api/v1/recipes/${recipeId}/bookmark`);
}

export async function getSavedPosts(): Promise<any[]> {
  return request(`/api/v1/users/me/saved-posts`);
}

// --- US1.1: HTTP Request Interceptor with Bearer Token & Session Handling ---
async function request<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const headers = new Headers(options.headers);
  // Let the browser automatically set multipart/form-data boundaries for FormData file uploads.
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = authenticated ? tokenStore.get() : null;
  if (token) headers.set("Authorization", "Bearer " + token);
  const res = await fetch(API_URL + path, { ...options, headers });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStore.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED));
    }
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map((d: { loc: string[]; msg: string }) => d.loc.at(-1) + ": " + d.msg).join("; ")
      : detail ?? "Request failed (" + res.status + ")";
    throw new ApiError(res.status, message);
  }
  return data as T;
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  // --- US1.1: User Account Registration & Login Endpoints ---
  register: (email: string, username: string, password: string) =>
    request<User>("/api/v1/auth/register", { method: "POST", body: json({ email, username, password }) }, false),
  login: (username_or_email: string, password: string) =>
    request<{ access_token: string; user: User }>("/api/v1/auth/login", {
      method: "POST", body: json({ username_or_email, password }),
    }, false),
  me: () => request<User>("/api/v1/auth/me"),

  // --- US1.3: User Profile Management Endpoint ---
  updateProfile: (changes: Partial<Pick<User, "bio" | "avatar_url" | "culinary_preferences">>) =>
    request<User>("/api/v1/users/me", { method: "PUT", body: json(changes) }),

  // --- US1.5: Personal Recipe Tab & Recipe Detail Endpoints ---
  myRecipes: (offset = 0, limit = 20, includeSaved = false) =>
    request<Recipe[]>("/api/v1/recipes/my-recipes?offset=" + offset + "&limit=" + limit
      + (includeSaved ? "&include_saved=true" : "")),
  getRecipe: (id: number) => request<Recipe>("/api/v1/recipes/" + id),

  // --- US2.1 & US2.2: Search & Filter Recipes Endpoint ---
  searchRecipes: (filters: SearchFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.q?.trim()) params.set("q", filters.q.trim());
    if (filters.tag?.trim()) params.set("tag", filters.tag.trim());
    if (filters.cuisine?.trim()) params.set("cuisine", filters.cuisine.trim());
    if (filters.meal_type?.trim()) params.set("meal_type", filters.meal_type.trim());
    if (filters.difficulty?.trim()) params.set("difficulty", filters.difficulty.trim());
    if (filters.ingredient?.trim()) params.set("ingredient", filters.ingredient.trim());
    if (filters.dietary?.trim()) params.set("dietary", filters.dietary.trim());
    if (filters.occasion?.trim()) params.set("occasion", filters.occasion.trim());
    if (filters.max_time !== undefined && filters.max_time !== null) params.set("max_time", String(filters.max_time));
    if (filters.offset !== undefined) params.set("offset", String(filters.offset));
    if (filters.limit !== undefined) params.set("limit", String(filters.limit));
    const queryString = params.toString();
    return request<RecipeSearchResult>(
      "/api/v1/recipes" + (queryString ? "?" + queryString : ""),
      {},
      false
    );
  },

  // Public discovery must not send a saved token or trigger session-expiry handling.
  getTrendingRecipes: (limit = 5) =>
    request<TrendingRecipe[]>(`/api/v1/recipes/trending?limit=${limit}`, {}, false),

  // Private recommendations use the shared token and session-expiry handling.
  getRecommendedRecipes: (limit = 5) =>
    request<TrendingRecipe[]>(`/api/v1/recipes/recommended?limit=${limit}`),

  // --- US1.4: Recipe Creation & Update Endpoints ---
  createRecipe: (recipe: RecipeInput) =>
    request<Recipe>("/api/v1/recipes", { method: "POST", body: json(recipe) }),
  updateRecipe: (id: number, recipe: RecipeInput) =>
    request<Recipe>("/api/v1/recipes/" + id, { method: "PUT", body: json(recipe) }),

  // Creation uses the same editable fields as updates; the server owns authorship.
  createPost: (body: PostEditInput) =>
    request<CommunityPost>("/api/v1/posts", { method: "POST", body: json(body) }),

  // Upload a compressed photo from device/camera roll into persistent DB storage.
  uploadMedia: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return request<MediaUploadResponse>("/api/v1/media", { method: "POST", body: formData });
  },

  // US3.2.3: Authentication, session expiry and validation errors use the shared client.
  updatePost: (postId: number, body: PostEditInput) =>
    request<CommunityPost>(`/api/v1/posts/${postId}`, { method: "PUT", body: json(body) }),

  // US3.2.2: Use the shared bearer-token/error handling for author-only deletion.
  deletePost: (postId: number) => request<void>(`/api/v1/posts/${postId}`, { method: "DELETE" }),

  // --- US1.5: Recipe Deletion Endpoint ---
  deleteRecipe: (id: number) => request<void>("/api/v1/recipes/" + id, { method: "DELETE" }),

  // --- US2.3: Cooking History Endpoints ---
  completeRecipe: (id: number, data: { notes?: string; rating?: number } = {}) =>
    request<CompletedRecipeOut>(
      "/api/v1/recipes/" + id + "/complete",
      { method: "POST", body: json(data) },
    ),
  getCookingHistory: () =>
    request<CookingHistoryItem[]>("/api/v1/users/me/cooking-history"),

  // --- US1.2: Admin Account & RBAC Endpoints ---
  adminListUsers: (filters: { role?: string; is_active?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (filters.role) params.set("role", filters.role);
    if (filters.is_active !== undefined) params.set("is_active", String(filters.is_active));
    const qs = params.toString();
    return request<User[]>(`/api/v1/admin/users${qs ? `?${qs}` : ""}`);
  },
  adminUpdateUser: (id: number, changes: { is_active?: boolean; role?: string }) =>
    request<User>("/api/v1/admin/users/" + id + "/status", { method: "PATCH", body: json(changes) }),
  adminGetStats: () => request<AdminStats>("/api/v1/admin/stats"),
  adminGetAuditLogs: (targetId?: number, limit = 25) => {
    const params = new URLSearchParams();
    if (targetId !== undefined) params.set("target_id", String(targetId));
    params.set("limit", String(limit));
    return request<AdminAuditEntry[]>(`/api/v1/admin/audit-logs?${params.toString()}`);
  },

  // --- US3.3: Likes & Comments (Post Like Endpoint) ---
  togglePostLike: (postId: number) =>
    request<LikeToggleResponse>("/api/v1/posts/" + postId + "/like", { method: "POST" }),

  // --- US3.3: Likes & Comments (Post Comments Endpoints) ---
  getPostComments: (postId: number) =>
    request<Comment[]>("/api/v1/posts/" + postId + "/comments"),
  createPostComment: (postId: number, content: string) =>
    request<Comment>("/api/v1/posts/" + postId + "/comments", {
      method: "POST",
      body: json({ content }),
    }),

  // --- Recipe Discussion Comments & Tips Endpoints ---
  getRecipeComments: (recipeId: number) =>
    request<RecipeComment[]>("/api/v1/recipes/" + recipeId + "/comments", {}, false),
  createRecipeComment: (recipeId: number, content: string) =>
    request<RecipeComment>("/api/v1/recipes/" + recipeId + "/comments", {
      method: "POST",
      body: json({ content }),
    }),
  deleteRecipeComment: (recipeId: number, commentId: number) =>
    request<void>(`/api/v1/recipes/${recipeId}/comments/${commentId}`, { method: "DELETE" }),

  // --- US3.5: Follow Users & Following Feed Endpoints ---
  toggleFollow: (userId: number) =>
    request<FollowToggleResponse>("/api/v1/users/" + userId + "/follow", { method: "POST" }),
  getFollowStatus: (userId: number) =>
    request<FollowToggleResponse>("/api/v1/users/" + userId + "/follow", {}, true),
  getFeed: (mode: "following" | "global" = "following", offset = 0, limit = 20) =>
    request<FeedResponse>("/api/v1/feed?mode=" + mode + "&offset=" + offset + "&limit=" + limit, {}, mode === "following"),

  // --- Public User Profiles & User Recipes ---
  // Pass auth = true so the backend includes accurate `is_following` status when signed in.
  getUserPublic: (username: string) =>
    request<UserPublic>("/api/v1/users/" + encodeURIComponent(username), {}, true),
  getUserRecipes: (username: string) =>
    request<RecipeSummary[]>("/api/v1/users/" + encodeURIComponent(username) + "/recipes", {}, false),

  // --- US4.1: Friend Search & Network Endpoints ---
  searchUsers: (q = "", limit = 20, offset = 0) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    params.set("limit", String(limit));
    params.set("offset", String(offset));
    return request<UserSearchResponse>("/api/v1/users/search?" + params.toString(), {}, true);
  },
  getSuggestedCooks: (limit = 10) =>
    request<UserSearchResultItem[]>("/api/v1/users/suggested?limit=" + limit, {}, true),

  // --- US4.2: Grocery Checklist Endpoints ---
  generateGroceryList: (payload: GroceryListGeneratePayload) =>
    request<GroceryList>("/api/v1/grocery-list/generate", {
      method: "POST",
      body: json(payload),
    }),
  getGroceryList: () =>
    request<GroceryList>("/api/v1/grocery-list"),
  updateGroceryItem: (id: number, payload: GroceryItemUpdatePayload) =>
    request<GroceryItem>(`/api/v1/grocery-items/${id}`, {
      method: "PATCH",
      body: json(payload),
    }),
  addGroceryItem: (payload: GroceryItemCreatePayload) =>
    request<GroceryItem>("/api/v1/grocery-items", {
      method: "POST",
      body: json(payload),
    }),
  deleteGroceryItem: (id: number) =>
    request<void>(`/api/v1/grocery-items/${id}`, {
      method: "DELETE",
    }),
};

export const togglePostLike = (postId: number) => api.togglePostLike(postId);
export const getPostComments = (postId: number) => api.getPostComments(postId);
export const createPostComment = (postId: number, content: string) => api.createPostComment(postId, content);
export const toggleFollow = (userId: number) => api.toggleFollow(userId);
export const getFollowStatus = (userId: number) => api.getFollowStatus(userId);
export const getFeed = (mode: "following" | "global" = "following", offset = 0, limit = 20) => api.getFeed(mode, offset, limit);
export const searchUsers = (q = "", limit = 20, offset = 0) => api.searchUsers(q, limit, offset);
export const getSuggestedCooks = (limit = 10) => api.getSuggestedCooks(limit);

export const errorText = (e: unknown) => e instanceof Error ? e.message : "Something went wrong";
