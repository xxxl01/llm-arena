<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElButton } from 'element-plus'
import { Save, Trash2, Plus, Loader } from 'lucide-vue-next'
import { Input } from 'tdesign-vue-next'
import service from '@/utils/requist'
import { Vue3Lottie } from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import { useUserStore } from '@/stores/user'

const { user } = useUserStore()
const user_id = computed(() => user?.user_id)
const isLoading = ref(false)
const saveLoading = ref(false)
const deleteLoading = ref(false)

// API Platform state
const platforms = ref([])

// API Platform API calls
async function getPlatformsByUser(userId) {
  try {
    isLoading.value = true
    const response = await service.get(`/api_platform/user/${userId}`)
    platforms.value = Array.isArray(response.data) ? response.data : []
    return response.data
  } catch (error) {
    console.error('Failed to get platforms:', error)
    ElMessage.error(error.message)
    throw error
  } finally {
    isLoading.value = false
  }
}

async function deletePlatform(platformId) {
  try {
    await service.delete(`/api_platform/${platformId}`)
    ElMessage.success('删除平台成功')
    platforms.value = platforms.value.filter((p) => p.api_platform_id !== platformId)
  } catch (error) {
    console.error('Failed to delete platform:', error)
    ElMessage.error('删除平台失败')
    throw error
  }
}

// Platform UI handlers
const newPlatformRef = ref(null)

function handleCreatePlatform() {
  const newPlatform = {
    api_platform_id: `new-platform-${Date.now()}`,
    platform_name: '',
    base_url: '',
    api_key: '',
  }
  platforms.value.push(newPlatform)
  setTimeout(() => {
    if (newPlatformRef.value) {
      newPlatformRef.value.focus()
    }
  }, 100)
}

async function handleSavePlatform(platformId, platformName, baseUrl, apiKey) {
  try {
    saveLoading.value = true
    if (platformId.toString().startsWith('new-platform')) {
      const index = platforms.value.findIndex((p) => p.api_platform_id === platformId)
      if (index !== -1) {
        const response = await service.post('/api_platform/', {
          user_id: user_id.value,
          platform_name: platformName,
          base_url: baseUrl,
          api_key: apiKey,
        })
        platforms.value[index].api_platform_id = response.data.api_platform_id
        platforms.value[index].platform_name = platformName
        platforms.value[index].base_url = baseUrl
        platforms.value[index].api_key = apiKey
      }
    } else {
      await service.put(`/api_platform/${platformId}`, {
        platform_name: platformName,
        base_url: baseUrl,
        api_key: apiKey,
      })
      const platform = platforms.value.find((p) => p.api_platform_id === platformId)
      if (platform) {
        platform.platform_name = platformName
        platform.base_url = baseUrl
        platform.api_key = apiKey
      }
    }
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('Failed to save platform:', error)
    ElMessage.error('保存失败')
  } finally {
    saveLoading.value = false
  }
}

async function handleDeletePlatform(platformId) {
  try {
    deleteLoading.value = true
    await deletePlatform(platformId)
  } catch (error) {
    console.error('Failed to delete platform:', error)
  } finally {
    deleteLoading.value = false
  }
}

// 初始化
onMounted(async () => {
  await getPlatformsByUser(user_id.value)
})
</script>

<template>
  <div class="api-platform-panel">
    <div
      v-if="isLoading"
      style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center"
    >
      <Vue3Lottie
        :animationData="loadingAnimation"
        :loop="true"
        :speed="3"
        :height="50"
        :width="50"
      />
    </div>
    <div v-else class="platform-grid">
      <div
        v-for="(platform, index) in platforms"
        :key="platform.api_platform_id"
        class="platform-cell"
      >
        <Input
          v-model="platform.platform_name"
          class="platform-input"
          placeholder="平台名称"
          :ref="index === platforms.length - 1 ? 'newPlatformRef' : null"
        />
        <Input v-model="platform.base_url" class="platform-input" placeholder="Base URL" />
        <Input
          v-model="platform.api_key"
          class="platform-input"
          placeholder="API Key"
          type="password"
        />
        <div class="cell-actions">
          <el-button
            type="text"
            class="icon-button"
            size="small"
            :loading="saveLoading"
            :disabled="saveLoading"
            @click="
              handleSavePlatform(
                platform.api_platform_id,
                platform.platform_name,
                platform.base_url,
                platform.api_key,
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
            @click="handleDeletePlatform(platform.api_platform_id)"
          >
            <trash2 :size="16" />
          </el-button>
        </div>
      </div>
    </div>
    <el-button class="add-button" size="large" @click="handleCreatePlatform">
      <plus :size="24" />
    </el-button>
  </div>
</template>

<style scoped>
@import '../assets/style/button.css';
.api-platform-panel {
  position: relative;
  padding: 16px;
  height: 100%;
  overflow: hidden;
}

.platform-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  height: 100%;
  overflow-y: auto;
  align-content: start;
}

.platform-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 6px;
}

.platform-input {
  width: 100%;
  color: var(--foreground);
  font-size: 14px;
}

.platform-input:focus {
  outline: none;
  border-color: var(--primary);
}
</style>
