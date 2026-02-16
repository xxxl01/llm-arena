<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElButton, ElSwitch } from 'element-plus'
import { Save, Trash2, Plus, Loader } from 'lucide-vue-next'
import service from '@/utils/requist'
import MineModelSelecter from './MineModelSelecter.vue'
import {Vue3Lottie} from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import { useUserStore } from '@/stores/user'
const { user } = useUserStore()
const user_id = computed(() => user?.user_id)
const isLoading = ref(false)
const saveLoading = ref(false)
const deleteLoading = ref(false)

// Role state
const roles = ref([])

// Model selector open state
const modelSelectorOpen = ref({})

// Role API calls
async function getRolesByUser() {
  try {
    isLoading.value = true
    const response = await service.get(`/role/user/${user_id.value}`)
    roles.value = Array.isArray(response.data) ? response.data : []
    return response.data
  } catch (error) {
    console.error('Failed to get roles:', error)
    ElMessage.error(error.message)
    throw error
  } finally {
    isLoading.value = false
  }
}

async function deleteRole(roleId) {
  try {
    await service.delete(`/role/${roleId}`)
    ElMessage.success('删除角色成功')
    roles.value = roles.value.filter((r) => r.role_id !== roleId)
  } catch (error) {
    console.error('Failed to delete role:', error)
    ElMessage.error('删除角色失败')
    throw error
  }
}

// Role UI handlers
const newRoleRef = ref(null)

function handleCreateRole() {
  const newRole = {
    role_id: `new-role-${Date.now()}`,
    role_name: '',
    role_design: '',
    enable_thinking: false,
    model_id: 'gpt-4o',
  }
  roles.value.push(newRole)
  setTimeout(() => {
    if (newRoleRef.value) {
      newRoleRef.value.focus()
    }
  }, 100)
}

async function handleSaveRole(roleId, roleName, roleDesign, enableThinking, modelId) {
  try {
    saveLoading.value = true
    if (roleId.toString().startsWith('new-role')) {
      const index = roles.value.findIndex((r) => r.role_id === roleId)
      if (index !== -1) {
        const response = await service.post('/role/', {
          user_id: user_id.value,
          model_id: modelId,
          role_name: roleName,
          role_design: roleDesign,
          enable_thinking: enableThinking,
        })
        roles.value[index].role_id = response.data.role_id
        roles.value[index].role_name = roleName
        roles.value[index].role_design = roleDesign
        roles.value[index].enable_thinking = enableThinking
        roles.value[index].model_id = modelId
      }
    } else {
      await service.put(`/role/${roleId}`, {
        role_name: roleName,
        role_design: roleDesign,
        enable_thinking: enableThinking,
        model_id: modelId,
      })
      const role = roles.value.find((r) => r.role_id === roleId)
      if (role) {
        role.role_name = roleName
        role.role_design = roleDesign
        role.enable_thinking = enableThinking
        role.model_id = modelId
      }
    }
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('Failed to save role:', error)
    ElMessage.error('保存失败')
  } finally {
    saveLoading.value = false
  }
}

async function handleDeleteRole(roleId) {
  try {
    deleteLoading.value = true
    await deleteRole(roleId)
  } catch (error) {
    console.error('Failed to delete role:', error)
  } finally {
    deleteLoading.value = false
  }
}

// 初始化
onMounted(async () => {
  await getRolesByUser()
})
</script>

<template>
  <div class="role-panel">
    <div
      v-if="isLoading"
      style="width: 100%; height: 100%; display: flex; justify-content: center; align-items: center"
    >
      <Vue3Lottie :animationData="loadingAnimation" :loop="true" :speed="3" :height="50" :width="50" />
    </div>
    <div v-else class="role-grid">
      <div v-for="(role, index) in roles" :key="role.role_id" class="role-cell">
        <input
          v-model="role.role_name"
          class="role-input"
          placeholder="角色名称"
          :ref="index === roles.length - 1 ? 'newRoleRef' : null"
        />
        <textarea
          v-model="role.role_design"
          class="role-textarea"
          placeholder="角色设计"
          rows="4"
        />
        <div class="role-switch">
          <span class="switch-label">启用思考</span>
          <el-switch v-model="role.enable_thinking" />
        </div>
        <MineModelSelecter v-model="role.model_id" />
        <div class="cell-actions">
          <el-button
            type="text"
            class="icon-button"
            size="small"
            :loading="saveLoading"
            :disabled="saveLoading"
            @click="
              handleSaveRole(
                role.role_id,
                role.role_name,
                role.role_design,
                role.enable_thinking,
                role.model_id,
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
            @click="handleDeleteRole(role.role_id)"
          >
            <trash2 :size="16" />
          </el-button>
        </div>
      </div>
    </div>
    <el-button class="add-button" size="large" @click="handleCreateRole">
      <plus :size="24" />
    </el-button>
  </div>
</template>

<style scoped>
@import '@/assets/style/button.css';
.role-panel {
  position: relative;
  padding: 16px;
  height: 100%;
  overflow: hidden;
}

.role-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  height: 100%;
  overflow-y: auto;
  align-content: start;
}

.role-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 6px;
}

.role-input {
  width: 100%;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background-color: var(--background);
  color: var(--foreground);
  font-size: 14px;
}

.role-input:focus {
  outline: none;
  border-color: var(--primary);
}

.role-textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background-color: var(--background);
  color: var(--foreground);
  font-size: 14px;
  resize: none;
}

.role-textarea:focus {
  outline: none;
  border-color: var(--primary);
}

.role-switch {
  display: flex;
  align-items: center;
  gap: 8px;
}

.switch-label {
  font-size: 14px;
  color: var(--foreground);
}

.model-selector-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background-color: var(--background);
  color: var(--foreground);
  font-size: 14px;
  cursor: pointer;
}

.model-selector-trigger:hover {
  border-color: var(--primary);
}
</style>
