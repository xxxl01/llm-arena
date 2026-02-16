<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Check } from 'lucide-vue-next'
import ModelIcon from './ModelIcon.vue'
import service from '@/utils/requist'
import {
  ModelSelector,
  ModelSelectorContent,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorInput,
  ModelSelectorItem,
  ModelSelectorList,
  ModelSelectorName,
  ModelSelectorTrigger,
} from '@/components/ai-elements/model-selector'
import { useUserStore } from '@/stores/user'
const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue'])

const { user } = useUserStore()
const user_id = computed(() => user?.user_id)
const models = ref([])
const open = ref(false)
const chefs = computed(() => {
  const chefSet = new Set(models.value.map((m) => m.platform_name))
  return Array.from(chefSet)
})

// Fetch models by user
async function getModelsByUser() {
  try {
    const response = await service.get(`/model/user/${user_id.value}`)
    models.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.error('Failed to get models:', error)
  }
}

// Handle model selection
function handleSelectModel(modelId) {
  emit('update:modelValue', modelId)
}

// Initialize
onMounted(async () => {
  await getModelsByUser()
})
</script>

<template>
  <ModelSelector v-model:open="open">
    <ModelSelectorTrigger>
      <div class="model-selector-trigger">
        <ModelIcon :modelName="models.find((m) => m.model_id === modelValue)?.model_name || ''" />
        <ModelSelectorName>{{
          models.find((m) => m.model_id === modelValue)?.model_name || '选择模型'
        }}</ModelSelectorName>
      </div>
    </ModelSelectorTrigger>
    <ModelSelectorContent>
      <ModelSelectorInput placeholder="搜索模型..." />
      <ModelSelectorList>
        <ModelSelectorEmpty v-if="models.length === 0">暂无模型</ModelSelectorEmpty>
        <ModelSelectorGroup v-for="chef in chefs" :key="chef" :heading="chef">
          <ModelSelectorItem
            v-for="model in models.filter((m) => m.platform_name === chef)"
            :key="model.model_id"
            :value="model.model_id"
            @select="handleSelectModel(model.model_id)"
          >
            <ModelIcon :modelName="model.model_name" />
            <div class="model-info">
              <ModelSelectorName>{{ model.model_name }}</ModelSelectorName>
              <!-- <div class="model-details">
                <span class="platform-name">{{ model.platform_name }}</span>
                <span class="base-url">{{ model.base_url }}</span>
              </div> -->
            </div>
            <Check v-if="modelValue === model.model_id" class="ml-auto size-4" />
            <div v-else class="ml-auto size-4" />
          </ModelSelectorItem>
        </ModelSelectorGroup>
      </ModelSelectorList>
    </ModelSelectorContent>
  </ModelSelector>
</template>

<style scoped>
.model-selector-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.model-selector-trigger:hover {
  background-color: var(--accent);
}

.model-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.model-details {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: var(--foreground);
  opacity: 0.7;
}

.platform-name {
  font-weight: 500;
}

.base-url {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
