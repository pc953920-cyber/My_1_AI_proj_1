import { AppData, TaskPreset, TimeLog, ActiveSession, Category, UserSettings } from "../types";

const TOKEN_KEY = "chronos_auth_token";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearAuthToken();
    window.dispatchEvent(new Event("auth_unauthorized"));
    throw new Error("Unauthorized PIN session");
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(errData.error || `HTTP error ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Auth
  getAuthStatus: () => request<{ isPinSet: boolean }>("/api/auth/status"),
  setupPin: (pin: string) => request<{ success: boolean; token: string }>("/api/auth/setup-pin", {
    method: "POST",
    body: JSON.stringify({ pin }),
  }),
  verifyPin: (pin: string) => request<{ success: boolean; token: string }>("/api/auth/verify-pin", {
    method: "POST",
    body: JSON.stringify({ pin }),
  }),
  changePin: (currentPin: string, newPin: string) => request<{ success: boolean; token: string }>("/api/auth/change-pin", {
    method: "POST",
    body: JSON.stringify({ currentPin, newPin }),
  }),

  // App Data
  getData: () => request<AppData>("/api/data"),

  // Timer Sessions
  startSession: (title: string, categoryId: string, tags?: string[], notes?: string) =>
    request<{ activeSession: ActiveSession; logs: TimeLog[] }>("/api/session/start", {
      method: "POST",
      body: JSON.stringify({ title, categoryId, tags, notes }),
    }),

  pauseSession: () =>
    request<{ activeSession: ActiveSession }>("/api/session/pause", {
      method: "POST",
    }),

  resumeSession: () =>
    request<{ activeSession: ActiveSession }>("/api/session/resume", {
      method: "POST",
    }),

  stopSession: (data: { notes?: string; productivityScore?: number; customTitle?: string; customCategoryId?: string }) =>
    request<{ success: boolean; newLog: TimeLog; logs: TimeLog[] }>("/api/session/stop", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  discardSession: () =>
    request<{ success: boolean }>("/api/session/discard", {
      method: "POST",
    }),

  // Logs
  addManualLog: (log: Omit<TimeLog, "id">) =>
    request<{ success: boolean; log: TimeLog; logs: TimeLog[] }>("/api/logs", {
      method: "POST",
      body: JSON.stringify(log),
    }),

  updateLog: (id: string, updates: Partial<TimeLog>) =>
    request<{ success: boolean; log: TimeLog; logs: TimeLog[] }>(`/api/logs/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    }),

  deleteLog: (id: string) =>
    request<{ success: boolean; logs: TimeLog[] }>(`/api/logs/${id}`, {
      method: "DELETE",
    }),

  // Presets
  addPreset: (preset: Omit<TaskPreset, "id">) =>
    request<{ success: boolean; preset: TaskPreset; presets: TaskPreset[] }>("/api/presets", {
      method: "POST",
      body: JSON.stringify(preset),
    }),

  deletePreset: (id: string) =>
    request<{ success: boolean; presets: TaskPreset[] }>(`/api/presets/${id}`, {
      method: "DELETE",
    }),

  // Categories
  addCategory: (category: Omit<Category, "id">) =>
    request<{ success: boolean; category: Category; categories: Category[] }>("/api/categories", {
      method: "POST",
      body: JSON.stringify(category),
    }),

  deleteCategory: (id: string) =>
    request<{ success: boolean; categories: Category[] }>(`/api/categories/${id}`, {
      method: "DELETE",
    }),

  // Settings
  updateSettings: (settings: Partial<UserSettings>) =>
    request<{ success: boolean; settings: UserSettings }>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),

  resetDemoData: () =>
    request<{ success: boolean; message: string }>("/api/reset-demo", {
      method: "POST",
    }),
};
