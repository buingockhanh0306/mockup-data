<template>
  <header class="app-header">
    <div class="container header-inner">
      <router-link to="/" class="brand">
        <span class="brand-logo"><i class="bi bi-boxes"></i></span>
        Generate Data
      </router-link>
      <nav class="tabs">
        <router-link
          v-for="route in listRoute"
          :key="route.path"
          :to="route.path"
          class="tab"
          exact-active-class="tab-active"
        >
          <i :class="route.icon"></i>
          {{ route.name }}
        </router-link>
      </nav>
    </div>
  </header>
</template>

<script setup>
const listRoute = [
  {
    name: "Generate Text",
    path: "/",
    icon: "bi bi-fonts",
  },
  {
    name: "Generate Image",
    path: "/generate-image",
    icon: "bi bi-image",
  },
];
</script>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 64px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-weight: 700;
  font-size: 1.0625rem;
  color: var(--text);
  text-decoration: none;
}

.brand-logo {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--primary);
  color: #fff;
}

.tabs {
  display: flex;
  gap: 0.25rem;
  padding: 0.25rem;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow-x: auto;
}

.tab {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.875rem;
  border-radius: 7px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.15s ease, background 0.15s ease;
}

.tab:hover {
  color: var(--text);
}

.tab-active {
  background: var(--surface);
  color: var(--primary);
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.1);
}

@media (max-width: 575px) {
  .header-inner {
    padding-top: 0.75rem;
    padding-bottom: 0.75rem;
  }
  .tabs {
    width: 100%;
  }
  .tab {
    flex: 1;
    justify-content: center;
  }
}
</style>
