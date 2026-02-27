<template>
  <div>
    <h3>Admin Panel</h3>

    <div style="margin-top:20px; max-width:400px;">
      <input v-model="title" placeholder="Title" />
      <br /><br />
      <input v-model="director" placeholder="Director" />
      <br /><br />
      <input v-model="year" placeholder="Year" />
      <br /><br />
      <input v-model="genre" placeholder="Genre" />
      <br /><br />
      <textarea
        v-model="description"
        placeholder="Description"
        style="width:100%; padding:10px;"
      ></textarea>
      <br /><br />

      <button class="btn btnPrimary" @click="addMovie">
        Add Movie
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue"
import http from "../api/http"

const title = ref("")
const director = ref("")
const year = ref("")
const genre = ref("")
const description = ref("")

async function addMovie() {
  try {
    await http.post("/movies", {
      title: title.value,
      director: director.value,
      year: year.value,
      genre: genre.value,
      description: description.value
    })

    alert("Movie added successfully")

    title.value = ""
    director.value = ""
    year.value = ""
    genre.value = ""
    description.value = ""
  } catch (err) {
    console.error(err)
    alert("Failed to add movie")
  }
}
</script>