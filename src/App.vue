<template>
  <div id="app" :class="{ 'keyboard-visible': keyboardVisible }">
    <router-view v-slot="{ Component, route }">
      <transition name="fade" mode="out-in">
        <component :is="Component" :key="route.path" />
      </transition>
    </router-view>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const keyboardVisible = ref(false)

const handleResize = () => {
  // 检测虚拟键盘（通过窗口高度变化）
  const visualHeight = window.visualViewport?.height || window.innerHeight
  const keyboardThreshold = window.outerHeight * 0.6
  keyboardVisible.value = visualHeight < keyboardThreshold
}

onMounted(() => {
  window.visualViewport?.addEventListener('resize', handleResize)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.visualViewport?.removeEventListener('resize', handleResize)
  window.removeEventListener('resize', handleResize)
})
</script>

<style>
#app {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  overscroll-behavior: none;
}

#app.keyboard-visible {
  position: fixed;
  width: 100%;
  height: 100%;
}

/* 页面切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
