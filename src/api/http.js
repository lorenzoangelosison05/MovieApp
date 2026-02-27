import axios from "axios";

// If you don't have a .env file yet, this fallback keeps the app working.
// Recommended: create .env with:
// VITE_API_URL=https://movieisapi-pira.onrender.com
const baseURL = import.meta.env.VITE_API_URL || "https://movieisapi-pira.onrender.com";

const http = axios.create({
  baseURL,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token") || (() => {
    try {
      return JSON.parse(localStorage.getItem("user"))?.token;
    } catch {
      return null;
    }
  })();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default http;
