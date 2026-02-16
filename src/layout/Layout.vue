<script setup>
import { ref } from 'vue'
import SystemPanel from '@/components/SystemPanel.vue'
</script>

<template>
  <div class="container">
    <el-container>
      <el-aside width="250px"><system-panel></system-panel></el-aside>
      <el-main class="main-container"><router-view></router-view></el-main>
    </el-container>
  </div>
</template>

<style scoped>
.container {
  flex: 1;
  height: 100%;
  width: 100%;
  padding: 0 !important;
  margin: 0 !important;
}

:deep(.el-container) {
  height: 100vh;
  width: 100vw;
  padding: 0 !important;
  margin: 0 !important;
}

:deep(.el-main) {
  padding: 0 !important;
}
</style>
