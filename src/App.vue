<template>
  <!-- Use header/nav tags so it matches src/style.css (your "pretty" navbar) -->
  <header>
    <h2 @click="goMovies">movieApp</h2>

    <nav>
      <RouterLink to="/movies">Movies</RouterLink>

      <!-- Admin indicator -->
      <span v-if="isAdmin" class="adminBadge">Admin</span>

      <RouterLink v-if="!isLoggedIn" to="/login">Login</RouterLink>
      <RouterLink v-if="!isLoggedIn" to="/register">Register</RouterLink>

      <button v-if="isLoggedIn" @click="logout">Logout</button>
    </nav>
  </header>

  <RouterView />
</template>

<script setup>
// init
import { useRouter } from "vue-router";
import { auth } from "./store/auth";

const router = useRouter();

// reactive refs from auth store
const isLoggedIn = auth.isLoggedIn;
const isAdmin = auth.isAdmin;

function goMovies() {
  router.push("/movies");
}

function logout() {
  auth.clearSession();
  router.push("/login");
}
</script>
