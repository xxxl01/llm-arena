<template>
  <div class="speaking-box">
    <div class="role-tag">{{ roleName }}</div>

    <div v-if="thinking" class="thinking-section">
      <div class="section-header" @click="toggleThinking">
        <span class="label">思考</span>
        <svg
          class="chevron"
          :class="{ collapsed: isThinkingCollapsed }"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
      <transition name="collapse">
        <div v-show="!isThinkingCollapsed" class="thinking-content-wrapper">
          <div class="thinking-content">
            <v-md-preview :text="thinking" />
          </div>
          <div class="collapse-footer" @click="toggleThinking">
            <span class="collapse-text">收起</span>
            <svg
              class="chevron"
              :class="{ collapsed: isThinkingCollapsed }"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </div>
      </transition>
    </div>

    <div v-if="thinking && speaking" class="divider"></div>

    <div v-if="speaking" class="speaking-section">
      <div class="speaking-content">
        <v-md-preview :text="speaking" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import VMdPreview from '@kangc/v-md-editor/lib/preview'
import '@kangc/v-md-editor/lib/style/preview.css'
import githubTheme from '@kangc/v-md-editor/lib/theme/github.js'
import '@kangc/v-md-editor/lib/theme/style/github.css'
import hljs from 'highlight.js'

VMdPreview.use(githubTheme, {
  Hljs: hljs,
})

const props = defineProps({
  roleName: {
    type: String,
    required: true,
  },
  modelName: {
    type: String,
    required: true,
  },
  thinking: {
    type: String,
    default: '',
  },
  speaking: {
    type: String,
    default: '',
  },
})

const isSpeaking = computed(() => props.speaking && props.speaking.length > 0)
const isThinkingCollapsed = ref(false)

const toggleThinking = () => {
  isThinkingCollapsed.value = !isThinkingCollapsed.value
}
</script>

<style scoped>
.speaking-box {
  background: white;
  border-radius: 6px;
  padding: 12px;
  margin: 8px 0;
  border: 1px solid #e5e7eb;
}

.role-tag {
  display: inline-block;
  padding: 3px 10px;
  background-color: #f3f4f6;
  color: #374151;
  font-size: 12px;
  font-weight: 500;
  border-radius: 3px;
  margin-bottom: 8px;
}

.thinking-section {
  margin-bottom: 8px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 6px 0;
  font-size: 12px;
  color: #6b7280;
}

.section-header:hover {
  color: #374151;
}

.label {
  font-weight: 500;
}

.chevron {
  margin-left: auto;
  transition: transform 0.2s ease;
}

.chevron.collapsed {
  transform: rotate(-90deg);
}

.collapse-enter-active,
.collapse-leave-active {
  transition: all 0.2s ease;
  overflow: hidden;
}

.collapse-enter-from,
.collapse-leave-to {
  max-height: 0;
  opacity: 0;
}

.collapse-enter-to,
.collapse-leave-from {
  max-height: 500px;
  opacity: 1;
}

.thinking-content,
.thinking-content-wrapper {
  position: relative;
}

.thinking-content {
  font-size: 13px;
  line-height: 1.5;
  color: #6b7280;
}

.collapse-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 0;
  cursor: pointer;
  color: #9ca3af;
  font-size: 12px;
  transition: color 0.2s ease;
}

.collapse-footer:hover {
  color: #6b7280;
}

.collapse-text {
  font-size: 12px;
}

.divider {
  height: 1px;
  background-color: #e5e7eb;
  margin: 8px 0;
}

::v-deep(.github-markdown-body) {
  padding: 0;
}

.thinking-content :deep(.v-md-preview),
.speaking-content :deep(.v-md-preview) {
  color: #374151;
}

.thinking-content :deep(.v-md-preview h1),
.thinking-content :deep(.v-md-preview h2),
.thinking-content :deep(.v-md-preview h3),
.speaking-content :deep(.v-md-preview h1),
.speaking-content :deep(.v-md-preview h2),
.thinking-content :deep(.v-md-preview) {
  color: #6b7280;
}

.thinking-content :deep(.v-md-preview h1),
.thinking-content :deep(.v-md-preview h2),
.thinking-content :deep(.v-md-preview h3) {
  color: #4b5563;
  border-color: #e5e7eb;
}

.thinking-content :deep(.v-md-preview p) {
  color: #6b7280;
}

.thinking-content :deep(.v-md-preview code) {
  background-color: #f3f4f6;
  color: #dc2626;
  padding: 2px 4px;
  border-radius: 3px;
}

.thinking-content :deep(.v-md-preview pre) {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  /* padding: 10px; */
}

.thinking-content :deep(.v-md-preview ul),
.thinking-content :deep(.v-md-preview ol) {
  color: #6b7280;
}

.thinking-content :deep(.v-md-preview li) {
  color: #6b7280;
}

.thinking-content :deep(.v-md-preview blockquote) {
  border-left-color: #d1d5db;
  color: #9ca3af;
}

.thinking-content :deep(.v-md-preview a) {
  color: #3b82f6;
}

.thinking-content :deep(.v-md-preview a:hover) {
  color: #2563eb;
}

.thinking-content :deep(.v-md-preview blockquote),
.speaking-content :deep(.v-md-preview blockquote) {
  border-left-color: #d1d5db;
}

.speaking-content {
  font-size: 13px;
  line-height: 1.5;
  color: #374151;
}

.speaking-content :deep(.v-md-preview h1),
.speaking-content :deep(.v-md-preview h2),
.speaking-content :deep(.v-md-preview h3) {
  color: #111827;
  border-color: #e5e7eb;
}

.speaking-content :deep(.v-md-preview p) {
  color: #374151;
}

.speaking-content :deep(.v-md-preview code) {
  background-color: #f3f4f6;
  color: #dc2626;
  padding: 2px 4px;
  border-radius: 3px;
}

.speaking-content :deep(.v-md-preview pre) {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 10px;
}

.speaking-content :deep(.v-md-preview ul),
.speaking-content :deep(.v-md-preview ol) {
  color: #374151;
}

.speaking-content :deep(.v-md-preview li) {
  color: #374151;
}

.speaking-content :deep(.v-md-preview blockquote) {
  border-left-color: #d1d5db;
  color: #6b7280;
}

.thinking-content :deep(.v-md-preview a),
.speaking-content :deep(.v-md-preview a) {
  color: #2563eb;
}

.thinking-content :deep(.v-md-preview a:hover),
.speaking-content :deep(.v-md-preview a:hover) {
  color: #1d4ed8;
}
</style>
