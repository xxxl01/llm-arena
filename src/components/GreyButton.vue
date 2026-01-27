<template>
  <!-- v-bind="$attrs" 的意思是：
       把父组件传给当前组件、但当前组件没有在 props 中显式声明的
       “剩余属性”（例如 class、id、data-*、自定义事件监听等），
       原封不动地绑定/透传到这个 button 元素上。
       这样父组件就可以像直接用 <button> 一样，给这个 GreyButton
       传各种属性和事件，而这些属性会自动加到这里的 button 上。 -->
  <button class="grey-button" v-bind="$attrs">
    <slot />
  </button>
</template>

<script setup>
// 可以根据需要在这里定义 props / emits
</script>

<style scoped>
.grey-button {
  padding: 6px 12px;
  font-size: 14px;
  color: #475569;
  background-color: #f1f5f9;
  border-radius: 4px;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  outline: none;
  transition: background-color 0.15s ease, box-shadow 0.15s ease;
}

.grey-button:hover {
  background-color: #e2e8f0;
}

.grey-button:active {
  background-color: #cbd5e1;
}

.grey-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  box-shadow: none;
}
</style>
