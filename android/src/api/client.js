import * as SecureStore from "expo-secure-store";

// Expo only exposes env vars prefixed EXPO_PUBLIC_ to client code.
// On a physical device via Expo Go, "localhost" resolves to the PHONE itself,
// not the computer running the backend — so this must be the host machine's
// LAN IP when testing on-device. See .env.example.
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";

const TOKEN_KEY = "aln_token";

// SecureStore is async (Keychain/Keystore backed), unlike localStorage on web.
export async function getToken() {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token) {
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // best-effort; nothing else we can do if secure storage is unavailable
  }
}

// Called by the API layer on 401 so AuthContext can react (no window.location
// equivalent in RN — the navigation redirect is handled by the layout guard
// reading `user`/`token` from AuthContext, so this just clears storage).
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function request(path, { method = "GET", body, isFormData = false, auth = true } = {}) {
  const headers = {};
  if (!isFormData) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    await setToken(null);
    if (onUnauthorized) onUnauthorized();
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

export function signup({ email, password, name }) {
  return request("/auth/signup", { method: "POST", body: { email, password, name }, auth: false });
}

export function login({ email, password }) {
  return request("/auth/login", { method: "POST", body: { email, password }, auth: false });
}

export function listDocuments() {
  return request("/documents");
}

export function getDocument(id) {
  return request(`/documents/${id}`);
}

// `file` is the asset object returned by expo-document-picker:
// { uri, name, mimeType, size, ... }. React Native's FormData does not use
// Blob like the web — it takes a plain object literal with uri/name/type.
export function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", {
    uri: file.uri,
    name: file.name || "upload",
    type: file.mimeType || "application/octet-stream",
  });
  return request("/documents", { method: "POST", body: formData, isFormData: true });
}

export function updateActionPlan(id, actionPlan) {
  return request(`/documents/${id}/plan`, { method: "PATCH", body: { actionPlan } });
}

export function askAgent(id, question) {
  return request(`/documents/${id}/ask`, { method: "POST", body: { question } });
}

export function chatVault(message) {
  return request("/documents/chat", { method: "POST", body: { message, question: message } });
}

export function deleteDocument(id) {
  return request(`/documents/${id}`, { method: "DELETE" });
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

export function deleteMe() {
  return request("/auth/me", { method: "DELETE" });
}
