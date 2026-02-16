<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElButton } from 'element-plus'
import { Save, Trash2, Plus, Loader } from 'lucide-vue-next'
import { Select, Option, Input } from 'tdesign-vue-next'
import service from '@/utils/requist'
import {Vue3Lottie} from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import { useUserStore } from '@/stores/user'
const { user } = useUserStore()
const user_id = computed(() => user?.user_id)
const isLoading = ref(false)
const saveLoading = ref(false)
const deleteLoading = ref(false)

// Platform state
const platforms = ref([])
const selectedPlatformId = ref(null)

// Model state
const models = ref([])

// Platform API calls
async function getPlatformsByUser() {
  try {
    isLoading.value = true
    const response = await service.get(`/api_platform/user/${user_id.value}`)
    platforms.value = Array.isArray(response.data) ? response.data : []
    if (platforms.value.length > 0 && !selectedPlatformId.value) {
      selectedPlatformId.value = platforms.value[0].api_platform_id
    }
    return response.data
  } catch (error) {
    console.error('Failed to get platforms:', error)
    ElMessage.error(error.message)
    throw error
  } finally {
    isLoading.value = false
  }
}

// Model API calls
async function getModelsByPlatform(platformId) {
  try {
    isLoading.value = true
    const response = await service.get(`/model/platform/${platformId}`)
    models.value = Array.isArray(response.data) ? response.data : []
    return response.data
  } catch (error) {
    console.error('Failed to get models:', error)
    ElMessage.error(error.message)
    throw error
  } finally {
    isLoading.value = false
  }
}

async function deleteModel(modelId) {
  try {
    await service.delete(`/model/${modelId}`)
    ElMessage.success('删除模型成功')
    models.value = models.value.filter((m) => m.model_id !== modelId)
  } catch (error) {
    console.error('Failed to delete model:', error)
    ElMessage.error('删除模型失败')
    throw error
  }
}

// Platform selection handler
async function handlePlatformChange(platformId, content) {
  console.log(platformId)

  selectedPlatformId.value = platformId
  isLoading.value = true
  await getModelsByPlatform(platformId)
  isLoading.value = false
}

// Model UI handlers
const newModelRef = ref(null)

function handleCreateModel() {
  if (!selectedPlatformId.value) {
    ElMessage.warning('请先选择平台')
    return
  }
  const newModel = {
    model_id: `new-model-${Date.now()}`,
    model_name: '',
    temperature: 0.7,
    max_retry: 3,
    api_platform_id: selectedPlatformId.value,
  }
  models.value.push(newModel)
  setTimeout(() => {
    if (newModelRef.value) {
      newModelRef.value.focus()
    }
  }, 100)
}

async function handleSaveModel(modelId, modelName, temperature, maxRetry, apiPlatformId) {
  try {
    saveLoading.value = true
    if (modelId.toString().startsWith('new-model')) {
      const index = models.value.findIndex((m) => m.model_id === modelId)
      if (index !== -1) {
        const response = await service.post('/model/', {
          model_name: modelName,
          temperature: temperature,
          max_retry: maxRetry,
          api_platform_id: apiPlatformId,
        })
        models.value[index].model_id = response.data.model_id
        models.value[index].model_name = modelName
        models.value[index].temperature = temperature
        models.value[index].max_retry = maxRetry
        models.value[index].api_platform_id = apiPlatformId
      }
    } else {
      await service.put(`/model/${modelId}`, {
        model_name: modelName,
        temperature: temperature,
        max_retry: maxRetry,
        api_platform_id: apiPlatformId,
      })
      const model = models.value.find((m) => m.model_id === modelId)
      if (model) {
        model.model_name = modelName
        model.temperature = temperature
        model.max_retry = maxRetry
        model.api_platform_id = apiPlatformId
      }
    }
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('Failed to save model:', error)
    ElMessage.error('保存失败')
  } finally {
    saveLoading.value = false
  }
}

async function handleDeleteModel(modelId) {
  try {
    deleteLoading.value = true
    await deleteModel(modelId)
  } catch (error) {
    console.error('Failed to delete model:', error)
  } finally {
    deleteLoading.value = false
  }
}

// 初始化
onMounted(async () => {
  await getPlatformsByUser()
  if (selectedPlatformId.value) {
    await getModelsByPlatform(selectedPlatformId.value)
  }
})
</script>

<template>
  <div class="model-panel">
    <div
      v-if="isLoading"
      style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center"
    >
      <Vue3Lottie :animationData="loadingAnimation" :loop="true" :speed="3" :height="50" :width="50" />
    </div>
    <div v-else>
      <div class="platform-selector">
        <span class="selector-label">选择平台：</span>
        <Select
          v-model="selectedPlatformId"
          placeholder="请选择平台"
          @change="handlePlatformChange"
          class="platform-select"
        >
          <Option
            v-for="platform in platforms"
            :key="platform.api_platform_id"
            :label="platform.platform_name"
            :value="platform.api_platform_id"
          />
        </Select>
      </div>
      <div class="model-grid">
        <div v-for="(model, index) in models" :key="model.model_id" class="model-cell">
          <Input
            v-model="model.model_name"
            class="model-input"
            placeholder="模型名称"
            :ref="index === models.length - 1 ? 'newModelRef' : null"
          />
          <div class="model-field">
            <span class="field-label">温度：</span>
            <Input
              v-model.number="model.temperature"
              type="number"
              step="0.01"
              min="0"
              max="2"
              class="model-number-input"
              placeholder="0.70"
            />
          </div>
          <div class="model-field">
            <span class="field-label">最大重试：</span>
            <Input
              v-model.number="model.max_retry"
              type="number"
              min="0"
              max="10"
              class="model-number-input"
              placeholder="3"
            />
          </div>
          <div class="cell-actions">
            <el-button
              type="text"
              class="icon-button"
              size="small"
              :loading="saveLoading"
              :disabled="saveLoading"
              @click="
                handleSaveModel(
                  model.model_id,
                  model.model_name,
                  model.temperature,
                  model.max_retry,
                  model.api_platform_id,
                )
              "
            >
              <save :size="16" />
            </el-button>
            <el-button
              type="text"
              class="icon-button delete-button"
              size="small"
              :loading="deleteLoading"
              :disabled="deleteLoading"
              @click="handleDeleteModel(model.model_id)"
            >
              <trash2 :size="16" />
            </el-button>
          </div>
        </div>
      </div>
    </div>
    <el-button class="add-button" size="large" @click="handleCreateModel">
      <plus :size="24" />
    </el-button>
  </div>
</template>

<style scoped>
@import '../assets/style/button.css';
.model-panel {
  position: relative;
  padding: 16px;
  height: 100%;
  overflow: hidden;
}

.platform-selector {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  margin-bottom: 12px;
}

.selector-label {
  font-size: 14px;
  color: var(--foreground);
}

.platform-select {
  flex: 1;
}

.model-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  height: calc(100% - 60px);
  overflow-y: auto;
  align-content: start;
}

.model-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 6px;
}

.model-input {
  width: 100%;
  font-size: 14px;
}

.model-input:focus {
  outline: none;
}

.model-field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.field-label {
  font-size: 14px;
  color: var(--foreground);
  white-space: nowrap;
}

.model-number-input {
  flex: 1;
  color: var(--foreground);
  font-size: 14px;
}

.model-number-input:focus {
  outline: none;
  border-color: var(--primary);
}
</style>
