<template>
  <div class="container">
    <h3>Login</h3>

    <form class="login" @submit.prevent="login">
      <input type="email" placeholder="Email" v-model="email" required />
      <input type="password" placeholder="Password" v-model="password" required />
      <button type="submit">Login</button>
    </form>

    <p v-if="error" style="margin-top:10px; color:#ffb3b3; font-weight:600;">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import http from "../api/http";
import { auth } from "../store/auth";

const router = useRouter();

const email = ref("");
const password = ref("");
const error = ref("");

async function postWithFallback(paths, payload) {
  let lastErr;
  for (const path of paths) {
    try {
      return await http.post(path, payload);
    } catch (e) {
      lastErr = e;
      // try next
    }
  }
  throw lastErr;
}

async function login() {
  error.value = "";

  try {
    const res = await postWithFallback(
      ["/login", "/auth/login", "/users/login"],
      { email: email.value, password: password.value }
    );

    // Accept multiple backend response shapes
    // 1) { token, user }
    // 2) { access, user }
    // 3) { token, isAdmin }
    const token = res.data?.token || res.data?.access || res.data?.accessToken;
    // normalize user + admin flag (different backends use different fields)
    const rawUser = res.data?.user || res.data?.account || res.data?.data?.user || null;
    const user = rawUser || { email: email.value };

    // ensure isAdmin exists
    if (typeof user.isAdmin === "undefined") {
      user.isAdmin =
        !!res.data?.isAdmin ||
        !!res.data?.admin ||
        user.role === "admin" ||
        user.type === "admin";
    }

    if (!token) {
      error.value = "Login failed: token not found in response.";
      return;
    }

    auth.setSession({ token, user });

    // go to movies
    router.push("/movies");
  } catch (err) {
    console.error(err);
    error.value = err?.response?.data?.message || "Login failed. Check your credentials and API URL.";
  }
}
</script>
