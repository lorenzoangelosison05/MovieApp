import { ref, computed } from "vue";

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseJwt(token) {
  try {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function loadUser() {
  const raw = localStorage.getItem("user");
  return raw ? safeJsonParse(raw) : null;
}

function loadToken() {
  const t = localStorage.getItem("token");
  if (t) return t;

  const u = loadUser();
  return u?.token || null;
}

const userRef = ref(loadUser());
const tokenRef = ref(loadToken());

function notifyAuthChanged() {
  window.dispatchEvent(new Event("auth-changed"));
}

function refresh() {
  userRef.value = loadUser();
  tokenRef.value = loadToken();
}

function setSession({ token, user }) {
  if (token) localStorage.setItem("token", token);
  if (user) localStorage.setItem("user", JSON.stringify(user));
  refresh();
  notifyAuthChanged();
}

function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  refresh();
  notifyAuthChanged();
}

function isAdminFromAnything(u, token) {
  // 1) from stored user object (if present)
  if (u?.isAdmin === true || u?.isAdmin === "true") return true;

  const role = (u?.role || u?.type || u?.userType || "").toString().toLowerCase();
  if (role === "admin") return true;

  // 2) from JWT payload (your backend includes isAdmin)
  const payload = parseJwt(token);
  if (payload?.isAdmin === true || payload?.isAdmin === "true") return true;

  return false;
}

function userFromTokenFallback(u, token) {
  // if user exists already, keep it
  if (u) return u;

  // if no user saved, build one from token payload
  const payload = parseJwt(token);
  if (!payload) return null;

  return {
    id: payload.id,
    _id: payload.id,
    name: payload.name,
    email: payload.email,
    isAdmin: payload.isAdmin,
  };
}

export const auth = {
  user: computed(() => userFromTokenFallback(userRef.value, tokenRef.value)),
  token: computed(() => tokenRef.value),
  isLoggedIn: computed(() => !!tokenRef.value),

  // ✅ This is the important one:
  isAdmin: computed(() => isAdminFromAnything(userRef.value, tokenRef.value)),

  refresh,
  setSession,
  clearSession,
  notifyAuthChanged,
};