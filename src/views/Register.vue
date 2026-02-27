<template>
  <div class="container">
    <h3>Register</h3>

    <form class="login" @submit.prevent="register">
      <input type="email" placeholder="Email" v-model="email" required />
      <input type="password" placeholder="Password" v-model="password" required />
      <button type="submit">Register</button>
    </form>

    <p v-if="error" style="margin-top:10px; color:#ffb3b3; font-weight:600;">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import http from "../api/http";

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
    }
  }
  throw lastErr;
}

async function register() {
  error.value = "";

  try {
    await postWithFallback(
      ["/register", "/auth/register", "/users/register"],
      { email: email.value, password: password.value }
    );

    router.push("/login");
  } catch (err) {
    console.error(err);
    error.value = err?.response?.data?.message || "Register failed. Check your API URL.";
  }
}
</script>
