<template>
  <teleport to="body">
    <transition name="fade">
      <div v-if="modelValue" class="dialog-overlay" @click.self="close">
        <div class="dialog-content" :style="{ width: width, height: height }">
          <button class="close-btn" @click="close"><SquareX /></button>

          <div class="dialog-body">
            <slot></slot>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { SquareX } from 'lucide-vue-next'
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  width: {
    type: String,
    default: '500px',
  },
  height: {
    type: String,
    default: '400px', // 给个默认高度方便观察效果
  },
})

const emit = defineEmits(['update:modelValue'])

const close = () => {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9;
}

.dialog-content {
  background: #fff;
  border-radius: 8px;
  position: relative;
  /* 关键：使用 flex 布局，并限制最大高度 */
  display: flex;
  flex-direction: column;
  max-width: 90vw;
  max-height: 90vh; /* 防止弹窗高度超过屏幕 */
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  overflow: hidden; /* 防止内部溢出破坏圆角 */
}

.close-btn {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10; /* 确保在滚动内容之上 */
  border: none;
  background: rgba(255, 255, 255, 0.8); /* 增加背景防止被内容遮挡 */
  border-radius: 50%;
  width: 28px;
  height: 28px;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333;
  transition: background 0.2s;
}

.close-btn:hover {
  background: #eee;
}

.dialog-body {
  flex: 1; /* 占据父级剩余所有空间 */
  overflow-y: auto; /* 内容超过父级高度时显示滚动条 */
  padding: 50px 20px 20px 20px; /* 顶部留出空间给左上角的 X */
  box-sizing: border-box;
}

/* 动画部分保持不变 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
