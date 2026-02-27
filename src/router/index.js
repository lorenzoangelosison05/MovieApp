import { createRouter, createWebHistory } from "vue-router";

import Login from "../views/Login.vue";
import Register from "../views/Register.vue";
import Movies from "../views/Movies.vue";
import MovieView from "../views/MovieView.vue";
import Admin from "../views/Admin.vue";
import { auth } from "../store/auth";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/movies" },

    { path: "/login", component: Login },
    { path: "/register", component: Register },

    { path: "/movies", component: Movies },
    { path: "/movies/:id", component: MovieView },

    // optional admin page (for visibility). Movies page already has Add Movie.
    { path: "/admin", component: Admin },

    { path: "/:pathMatch(.*)*", redirect: "/movies" },
  ],
});

router.beforeEach((to) => {
  // keep auth store in sync if localStorage changed
  auth.refresh();

  const loggedIn = auth.isLoggedIn.value;
  const admin = auth.isAdmin.value;

  const authPages = ["/login", "/register"];
  const needsLogin = ["/movies", "/admin"].some((p) => to.path.startsWith(p));

  if (needsLogin && !loggedIn) return "/login";
  if (to.path === "/admin" && loggedIn && !admin) return "/movies";
  if (authPages.includes(to.path) && loggedIn) return "/movies";
});

export default router;
