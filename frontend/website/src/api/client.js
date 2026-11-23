const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const TOKEN_KEY = "aln_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function clearTokenAndRedirect() {
  setToken(null);
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

async function request(path, { method = "GET", body, isFormData = false, auth = true } = {}) {
  const headers = {};
  if (!isFormData) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    clearTokenAndRedirect();
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok && res.status !== 202) {
    const err = new Error(data?.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function signup({ email, password, name }) {
  const data = await request("/auth/signup", {
    method: "POST",
    body: { email, password, name },
    auth: false,
  });
  return data;
}

export async function login({ email, password }) {
  const data = await request("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  return data;
}

export function listDocuments() {
  return request("/documents");
}

export function getDocument(id) {
  return request(`/documents/${id}`);
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/documents", { method: "POST", body: formData, isFormData: true });
}

export function updateActionPlan(id, actionPlan) {
  return request(`/documents/${id}/plan`, { method: "PATCH", body: { actionPlan } });
}

export function askAgent(id, question, windowId) {
  return request(`/documents/${id}/ask`, { method: "POST", body: { question, windowId } });
}

export function getTokenStatus(windowId) {
  return request(`/documents/token-status${windowId ? `?windowId=${encodeURIComponent(windowId)}` : ""}`);
}

export function requestLimit(note) {
  return request("/documents/request-limit", { method: "POST", body: { note } });
}

export function deleteDocument(id) {
  return request(`/documents/${id}`, { method: "DELETE" });
}

export function retryDocument(id) {
  return request(`/documents/${id}/retry`, { method: "POST" });
}

export function renameDocument(id, title) {
  return request(`/documents/${id}`, { method: "PATCH", body: { title } });
}

export function getMe() {
  return request("/auth/me");
}

export function updateMe({ name }) {
  return request("/auth/me", { method: "PATCH", body: { name } });
}

export function changePassword({ currentPassword, newPassword }) {
  return request("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
}

export function requestPasswordReset(email) {
  return request("/auth/forgot-password", { method: "POST", body: { email }, auth: false });
}

export function resetPassword({ email, token, newPassword }) {
  return request("/auth/reset-password", { method: "POST", body: { email, token, newPassword }, auth: false });
}

export function deleteMe() {
  return request("/auth/me", { method: "DELETE" });
}
