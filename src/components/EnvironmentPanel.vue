<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElButton } from 'element-plus'
import { Textarea } from 'tdesign-vue-next'
import { Save, Trash2, Plus, Loader, Users } from 'lucide-vue-next'
import service from '@/utils/requist'
import {Vue3Lottie} from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import { useUserStore } from '@/stores/user'
const emit = defineEmits(['config-group'])

const { user } = useUserStore()
const user_id = computed(() => user?.user_id)
const isLoading = ref(false)
const saveLoading = ref(false)
const deleteLoading = ref(false)

// Environment state
const environments = ref([])
const showEnvironmentDialog = ref(false)
const editingEnvironment = ref(null)

const hasEnvironments = computed(() => environments.value.length > 0)

// Environment API calls
async function createEnvironment(systemPrompt) {
  try {
    isLoading.value = true
    const response = await service.post('/environment/', {
      user_id: user_id.value,
      system_prompt: systemPrompt,
    })
    ElMessage.success('创建环境成功')
    return response.data
  } catch (error) {
    console.error('Failed to create environment:', error)
    ElMessage.error('创建环境失败')
    throw error
  } finally {
    isLoading.value = false
  }
}

// async function getEnvironment(environmentId) {
//   try {
//     const response = await service.get(`/environment/${environmentId}`)
//     return response.data
//   } catch (error) {
//     console.error('Failed to get environment:', error)
//     throw error
//   }
// }

async function getEnvironmentsByUser() {
  try {
    isLoading.value = true
    console.log('Fetching environments for user:', user_id.value)
    const response = await service.get(`/environment/user/${user_id.value}`)
    console.log('API response:', response)
    // response is { code, message, data }
    environments.value = Array.isArray(response.data) ? response.data : []
    console.log('Environments loaded:', environments.value)
    return response.data
  } catch (error) {
    console.error('Failed to get environments:', error)
    ElMessage.error(error.message)
    throw error
  } finally {
    isLoading.value = false
  }
}

async function deleteEnvironment(environmentId) {
  try {
    await service.delete(`/environment/${environmentId}`)
    ElMessage.success('删除环境成功')
    environments.value = environments.value.filter((env) => env.environment_id !== environmentId)
    // if (selectedEnvironment.value?.environment_id === environmentId) {
    //   selectedEnvironment.value = null
    // }
  } catch (error) {
    console.error('Failed to delete environment:', error)
    ElMessage.error('删除环境失败')
    throw error
  }
}

// async function listEnvironments(skip = 0, limit = 100) {
//   try {
//     const response = await service.get(`/environment/?skip=${skip}&limit=${limit}`)
//     return response.data
//   } catch (error) {
//     console.error('Failed to list environments:', error)
//     throw error
//   }
// }

// Environment UI handlers
const newEnvironmentRef = ref(null)

function handleCreateEnvironment() {
  const newEnv = {
    environment_id: `new-env-${Date.now()}`,
    system_prompt: '',
  }
  environments.value.push(newEnv)
  // Focus on the new textarea
  setTimeout(() => {
    if (newEnvironmentRef.value) {
      newEnvironmentRef.value.focus()
    }
  }, 100)
}

async function handleSaveEnvironment(environmentId, systemPrompt) {
  try {
    saveLoading.value = true
    if (environmentId.toString().startsWith('new-env')) {
      const index = environments.value.findIndex((env) => env.environment_id === environmentId)
      if (index !== -1) {
        const response = await service.post('/environment/', {
          user_id: user_id.value,
          system_prompt: systemPrompt,
        })
        environments.value[index].environment_id = response.data.environment_id
        environments.value[index].system_prompt = systemPrompt
      }
    } else {
      await service.put(`/environment/${environmentId}`, {
        system_prompt: systemPrompt,
      })
      const env = environments.value.find((e) => e.environment_id === environmentId)
      if (env) {
        env.system_prompt = systemPrompt
      }
    }
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('Failed to save environment:', error)
    ElMessage.error('保存失败')
  } finally {
    saveLoading.value = false
  }
}

async function handleCreateNewEnvironment() {
  try {
    const newEnv = await createEnvironment(editingEnvironment.value.system_prompt)
    environments.value.push(newEnv)
    showEnvironmentDialog.value = false
    ElMessage.success('创建成功')
  } catch (error) {
    console.error('Failed to create environment:', error)
  }
}

async function handleDeleteEnvironment(environmentId) {
  try {
    deleteLoading.value = true
    await deleteEnvironment(environmentId)
  } catch (error) {
    console.error('Failed to delete environment:', error)
  } finally {
    deleteLoading.value = false
  }
}

function handleConfigureGroups(environment) {
  emit('config-group', environment)
}

// 初始化
onMounted(async () => {
  await getEnvironmentsByUser()
})
</script>

<template>
  <div class="environment-panel">
    <div
      v-if="isLoading"
      style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center"
    >
      <Vue3Lottie :animationData="loadingAnimation" :loop="true" :speed="3" :height="50" :width="50" />
    </div>
    <div v-else class="environment-grid">
      <div v-for="(env, index) in environments" :key="env.environment_id" class="environment-cell">
        <Textarea
          v-model="env.system_prompt"
          class="environment-textarea"
          :autosize="{ minRows: 4, maxRows: 4 }"
          :ref="index === environments.length - 1 ? 'newEnvironmentRef' : null"
        />
        <div class="cell-actions">
          <el-button
            type="text"
            class="icon-button"
            size="small"
            :loading="saveLoading"
            :disabled="saveLoading"
            @click="handleSaveEnvironment(env.environment_id, env.system_prompt)"
          >
            <save :size="16" />
          </el-button>
          <el-button
            type="text"
            class="icon-button"
            size="small"
            @click="handleConfigureGroups(env)"
          >
            <Users :size="16" />
          </el-button>
          <el-button
            type="text"
            class="icon-button delete-button"
            size="small"
            :loading="deleteLoading"
            :disabled="deleteLoading"
            @click="handleDeleteEnvironment(env.environment_id)"
          >
            <trash2 :size="16" />
          </el-button>
        </div>
      </div>
    </div>
    <el-button class="add-button" size="large" @click="handleCreateEnvironment">
      <plus :size="24" />
    </el-button>
  </div>
</template>

<style scoped>
@import '@/assets/style/button.css';
.environment-panel {
  position: relative;
  padding: 16px;
  height: 100%;
  overflow: hidden;
}

.environment-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  height: 100%;
  overflow-y: auto;
  align-content: start;
}

.environment-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 6px;
}

.environment-textarea {
  width: 100%;
  min-height: 120px;
  padding: 8px;
  border-radius: 4px;
  background-color: var(--background);
  color: var(--foreground);
  resize: vertical;
  font-family: inherit;
  font-size: 14px;
}
</style>
