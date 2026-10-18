import App from "./App.vue";
import { createApp } from "vue";
import { createBootstrap } from "bootstrap-vue-next";
import router from "./router";

import "bootstrap/dist/css/bootstrap.css";
import "bootstrap-vue-next/dist/bootstrap-vue-next.css";
import "bootstrap-icons/font/bootstrap-icons.css";
// Loaded after Bootstrap so the app theme overrides its defaults.
import "../assets/css/index.css";

const app = createApp(App);
app.config.devtools = true;
app.use(router).use(createBootstrap()); // Important
app.mount("#app");
