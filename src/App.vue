<template>
  <div class="app-shell">
    <Navbar />
    <main class="app-main container">
      <router-view />
    </main>
    <Footer />
  </div>
</template>
<script setup>
import Navbar from "@/components/Navbar.vue";
import Footer from "@/components/Footer.vue";
</script>
<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.app-main {
  flex: 1;
  padding-top: 2rem;
  padding-bottom: 3rem;
}
</style>
