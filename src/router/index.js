// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import GenerateText from "@/pages/GenerateText.vue";
import GenerateImage from "@/pages/GenerateImage.vue";

const routes = [
  {
    path: "/",
    name: "GenerateText",
    component: GenerateText,
  },
  {
    path: "/generate-image",
    name: "GenerateImage",
    component: GenerateImage,
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
