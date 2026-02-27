<template>
  <div class="container">
    <h3>Movies</h3>

    <!-- Admin only -->
    <div v-if="isAdmin" style="margin: 10px 0 20px;">
      <button class="logout" @click="showAdd = !showAdd">
        {{ showAdd ? "Close" : "Add Movie" }}
      </button>

      <div v-if="showAdd" style="margin-top: 12px;">
        <form class="login" @submit.prevent="addMovie">
          <input v-model="form.title" placeholder="Title" required />
          <input v-model="form.director" placeholder="Director" required />
          <input v-model.number="form.year" placeholder="Year" type="number" required />
          <input v-model="form.genre" placeholder="Genre" required />

          <!-- ✅ backend requires description -->
          <input v-model="form.description" placeholder="Description" required />

          <button type="submit">Save Movie</button>
        </form>

        <p v-if="addError" style="margin-top:10px; color:#ffb3b3; font-weight:600;">
          {{ addError }}
        </p>
      </div>
    </div>

    <p v-if="loading" style="opacity:.85;">Loading movies…</p>

    <div class="cards" v-else>
      <div class="card" v-for="m in movies" :key="movieKey(m)">
        <h4>{{ m.title }}</h4>
        <p>{{ m.genre }}</p>

        <button @click="viewMovie(m)">View Movie</button>

        <button
          v-if="isAdmin"
          style="margin-top:8px; background:#8b0000;"
          @click="deleteMovie(m)"
        >
          Delete
        </button>
      </div>
    </div>

    <p v-if="loadError" style="margin-top:10px; color:#ffb3b3; font-weight:600;">
      {{ loadError }}
    </p>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import http from "../api/http";
import { auth } from "../store/auth";

const router = useRouter();

const movies = ref([]);
const loading = ref(false);
const loadError = ref("");

const showAdd = ref(false);
const addError = ref("");

const form = ref({
  title: "",
  director: "",
  year: "",
  genre: "",
  description: "",
});

const isAdmin = computed(() => auth.isAdmin.value);

function normalizeMovies(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.movies)) return data.movies; 
  return [];
}

function getMovieId(m) {
  return m?._id || m?.id || m?.movieId || m?.movie_id || null;
}

function movieKey(m) {
  return getMovieId(m) || `${m?.title || "movie"}-${Math.random()}`;
}

async function load() {
  loadError.value = "";
  loading.value = true;

  try {
    const res = await http.get("/movies");
    movies.value = normalizeMovies(res.data);
  } catch (err) {
    console.error(err);
    loadError.value = err?.response?.data?.error || "Failed to load movies.";
  } finally {
    loading.value = false;
  }
}

async function addMovie() {
  addError.value = "";

  try {
    const payload = {
      title: form.value.title,
      director: form.value.director,
      year: form.value.year,
      genre: form.value.genre,
      description: form.value.description,
    };

    
    await http.post("/movies", payload);

    form.value = { title: "", director: "", year: "", genre: "", description: "" };
    showAdd.value = false;

    await load();
  } catch (err) {
    console.error(err);
    addError.value =
      err?.response?.data?.error ||
      err?.response?.data?.message ||
      "Failed to add movie.";
  }
}

async function deleteMovie(m) {
  loadError.value = "";

  const id = getMovieId(m);
  if (!id) {
    loadError.value = "Movie ID missing.";
    return;
  }

  const ok = confirm("Delete this movie?");
  if (!ok) return;

  try {
    
    await http.delete(`/movies/${id}`);
    await load();
  } catch (err) {
    console.error(err);
    loadError.value =
      err?.response?.data?.error ||
      err?.response?.data?.message ||
      "Failed to delete movie.";
  }
}

function viewMovie(m) {
  const id = getMovieId(m);
  if (!id) {
    loadError.value = "This movie has no id from the API, so it cannot be opened.";
    return;
  }
  router.push("/movies/" + id);
}

onMounted(load);
</script>