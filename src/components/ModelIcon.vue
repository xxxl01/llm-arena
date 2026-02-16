<template>
  <img v-if="matchedIcon" :src="matchedIcon" :alt="modelName" class="model-icon" />
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelName: {
    type: String,
    default: '',
  },
})

const modelIcons = [
  'claude',
  'deepseek',
  'doubao',
  'gemini',
  'glm',
  'grok',
  'kimi',
  'minimax',
  'gpt',
  'qwen',
  'mimo',
  'ernie',
]

const matchedIcon = computed(() => {
  const lowerName = props.modelName.toLowerCase()
  let matched = 'others'
  if (lowerName.includes('moonshot')) {
    matched = 'kimi'
  } else if (lowerName.startsWith('ep-')) {
    matched = 'doubao'
  } else {
    matched = modelIcons.find((icon) => lowerName.includes(icon)) || 'others'
  }
  return new URL(`../assets/svg/${matched}.svg`, import.meta.url).href
})
</script>

<style scoped>
.model-icon {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
</style>
