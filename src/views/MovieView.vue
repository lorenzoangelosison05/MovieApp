<template>
  <div class="container">
    <p v-if="error" class="error">
      {{ error }}
    </p>

    <div v-else-if="loading" style="opacity:.85;">Loading movie…</div>

    <div v-else-if="movie">
      <h3>{{ movie.title }}</h3>

      <p><b>Director:</b> {{ movie.director }}</p>
      <p><b>Year:</b> {{ movie.year }}</p>
      <p><b>Genre:</b> {{ movie.genre }}</p>
      <p v-if="movie.description">{{ movie.description }}</p>

      <hr />

      <h4>Comments</h4>

      <div class="comment-row">
        <input v-model="comment" placeholder="Write a comment" />
        <button @click="addComment">Add Comment</button>
      </div>

      <div v-if="movie.comments?.length">
        <div class="comment" v-for="c in movie.comments" :key="c._id || c.id || c.commentId">
          <div class="comment-left">
            <b>{{ displayName(c) }}</b>
            <p>{{ c.text }}</p>
          </div>

          <!-- DELETE BUTTON ON RIGHT -->
          <button
            v-if="canDelete(c)"
            class="delete-btn"
            @click="deleteComment(getCommentId(c))"
          >
            Delete
          </button>
        </div>
      </div>

      <p v-else style="opacity:.8;">No comments yet.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRoute } from "vue-router";
import http from "../api/http";
import { auth } from "../store/auth";

// Use the store computed refs DIRECTLY (important)
const isAdmin = auth.isAdmin;        // computed ref
const isLoggedIn = auth.isLoggedIn;  // computed ref
const currentUser = auth.user;       // computed ref

const route = useRoute();

const movie = ref(null);
const loading = ref(false);
const error = ref("");
const comment = ref("");

function normalizeMovie(data) {
  if (!data) return null;
  if (data.movie) return data.movie;
  return data;
}

function getRouteId() {
  const id = route.params.id;
  return id && String(id).trim() ? String(id).trim() : null;
}

async function loadMovie() {
  error.value = "";
  loading.value = true;

  const id = getRouteId();
  if (!id) {
    loading.value = false;
    error.value = "Movie id is missing (undefined). Go back and open a movie again.";
    return;
  }

  try {
    const res = await http.get(`/movies/${id}`);
    movie.value = normalizeMovie(res.data);
  } catch (err) {
    console.error(err);
    error.value = err?.response?.data?.message || "Failed to load movie.";
  } finally {
    loading.value = false;
  }
}

function pick(obj, keys) {
  for (const k of keys) {
    const v = obj?.[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

function displayName(c) {
  const u = c?.user;

  const fromUserObj =
    pick(u, ["name", "username", "email"]) ||
    [pick(u, ["firstName"]), pick(u, ["lastName"])].filter(Boolean).join(" ");

  if (fromUserObj) return fromUserObj;

  const fromComment =
    pick(c, ["name", "username", "userName", "email", "userEmail"]);

  if (fromComment) return fromComment;

  const id =
    pick(u, ["_id", "id"]) ||
    pick(c, ["userId", "user_id", "user"]) ||
    "";

  if (id) return `User (${id.slice(0, 6)}…)`;

  return "User";
}

function myUserId() {
  const u = currentUser.value;
  return u?._id || u?.id || u?.user?._id || u?.user?.id || null;
}

function myEmail() {
  const u = currentUser.value;
  return u?.email || u?.user?.email || null;
}

function getCommentId(c) {
  return c?._id || c?.id || c?.commentId || c?.comment_id || null;
}

function commentOwnerId(c) {
  const u = c?.user;
  return (
    u?._id ||
    u?.id ||
    c?.userId ||
    c?.user_id ||
    (typeof c?.user === "string" ? c.user : null) ||
    null
  );
}

function commentOwnerEmail(c) {
  return c?.user?.email || c?.email || c?.userEmail || c?.user_email || null;
}

function canDelete(c) {
  // ✅ ADMIN ALWAYS CAN DELETE ANY COMMENT
  if (isAdmin.value) return true;

  // ✅ USER CAN DELETE OWN COMMENT
  const meId = myUserId();
  const ownerId = commentOwnerId(c);
  if (meId && ownerId && String(meId) === String(ownerId)) return true;

  const meEmail = myEmail();
  const ownerEmail = commentOwnerEmail(c);
  if (meEmail && ownerEmail && String(meEmail) === String(ownerEmail)) return true;

  return false;
}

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

async function addComment() {
  error.value = "";

  if (!comment.value.trim()) return;

  if (!isLoggedIn.value) {
    error.value = "Please login first to add a comment.";
    return;
  }

  const id = getRouteId();
  if (!id) {
    error.value = "Movie id is missing.";
    return;
  }

  try {
    await postWithFallback(
      [
        `/movies/${id}/comments`,
        `/movies/${id}/addComment`,
        "/addComment",
      ],
      { text: comment.value }
    );

    comment.value = "";
    await loadMovie();
  } catch (err) {
    console.error(err);
    error.value = err?.response?.data?.message || "Failed to add comment.";
  }
}

async function deleteComment(commentId) {
  error.value = "";

  if (!isLoggedIn.value) {
    error.value = "Please login first.";
    return;
  }

  const id = getRouteId();
  if (!id) {
    error.value = "Movie id is missing.";
    return;
  }

  if (!commentId) {
    error.value = "Comment id is missing.";
    return;
  }

  try {
    // Try many delete formats (admin-friendly)
    try {
      await http.delete(`/movies/${id}/comments/${commentId}`);
      await loadMovie();
      return;
    } catch {}

    try {
      await http.delete(`/movies/${id}/deleteComment/${commentId}`);
      await loadMovie();
      return;
    } catch {}

    try {
      await http.post(`/movies/${id}/deleteComment`, { commentId });
      await loadMovie();
      return;
    } catch {}

    try {
      await http.post(`/deleteComment`, { movieId: id, commentId });
      await loadMovie();
      return;
    } catch {}

    // DELETE with body (some APIs)
    await http.delete(`/deleteComment`, { data: { movieId: id, commentId } });
    await loadMovie();
  } catch (err) {
    console.error(err);
    error.value =
      err?.response?.data?.message ||
      "Failed to delete comment. Backend may still be blocking admin delete.";
  }
}

onMounted(loadMovie);
</script>

<style scoped>
.error {
  color: #ffb3b3;
  font-weight: 600;
  margin-bottom: 10px;
}

.comment-row {
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 10px 0;
}

.comment {
  background: #1f1f1f;
  border: 1px solid #333;
  border-radius: 12px;
  padding: 14px;
  margin-top: 12px;

  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}

.comment-left {
  max-width: 85%;
}

.comment-left p {
  margin: 8px 0 0;
}

.delete-btn {
  height: fit-content;
  margin-left: auto;
}
</style>