<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElButton } from 'element-plus'
import { Save, Trash2, Plus, Loader, Play } from 'lucide-vue-next'
import { Select, Option, Input, Row, Col } from 'tdesign-vue-next'
import service from '@/utils/requist'
import { Vue3Lottie } from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import { useUserStore } from '@/stores/user'
import { useRoleGroupViewStore } from '@/stores/roleGroupView'
const props = defineProps({
  environment: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['session-created'])
const { user } = useUserStore()
const roleGroupViewStore = useRoleGroupViewStore()
const user_id = computed(() => user?.user_id)
const isLoading = ref(false)
const saveLoading = ref(false)
const deleteLoading = ref(false)
const runLoading = ref({})

// Group state
const groups = ref([])
const roles = ref([])

// Computed system prompt from environment
const systemPrompt = computed(() => {
  return props.environment?.system_prompt || ''
})

// Group API calls
async function getGroupsByEnvironment(environmentId) {
  try {
    isLoading.value = true
    const response = await service.get(`/group/environment/${environmentId}`)
    // groups.value = Array.isArray(response.data) ? response.data : []
    const tempGroups = response.data.map((group) => {
      const selected_roles = []
      group.roles.forEach((role) => {
        selected_roles.push(role.role_id)
      })
      group.selected_roles = selected_roles
      return group
    })
    groups.value = tempGroups
    return groups.value
  } catch (error) {
    console.error('Failed to get groups:', error)
    ElMessage.error(error.message)
    throw error
  } finally {
    isLoading.value = false
  }
}

async function deleteGroup(groupId) {
  try {
    await service.delete(`/group/${groupId}`)
    ElMessage.success('删除群组成功')
    groups.value = groups.value.filter((g) => g.group_id !== groupId)
  } catch (error) {
    console.error('Failed to delete group:', error)
    ElMessage.error('删除群组失败')
    throw error
  }
}

// Role API calls
async function getRolesByUser() {
  try {
    const response = await service.get(`/role/user/${user_id.value}`)
    roles.value = Array.isArray(response.data) ? response.data : []
    return response.data
  } catch (error) {
    console.error('Failed to get roles:', error)
    ElMessage.error(error.message)
    throw error
  }
}

// Group UI handlers
const newGroupRef = ref(null)

function handleRoleSelectionChange(group) {
  // Sync selected_roles with roles array
  const selectedRoleIds = group.selected_roles || []
  const existingRoles = group.roles || []

  // Remove roles that are no longer selected
  group.roles = existingRoles.filter((role) => selectedRoleIds.includes(role.role_id))

  // Add newly selected roles
  for (const roleId of selectedRoleIds) {
    if (!group.roles.find((r) => r.role_id === roleId)) {
      const roleInfo = roles.value.find((r) => r.role_id === roleId)
      if (roleInfo) {
        group.roles.push({
          role_id: roleId,
          role_name: roleInfo.role_name,
          speak_order: null,
          as_someone: null,
          target: null,
        })
      }
    }
  }
}

function handleCreateGroup() {
  const newGroup = {
    group_id: `new-group-${Date.now()}`,
    group_name: '',
    environment_id: null,
    roles: [],
    system_prompt: '',
  }
  groups.value.push(newGroup)
  setTimeout(() => {
    if (newGroupRef.value) {
      newGroupRef.value.focus()
    }
  }, 100)
}

async function handleSaveGroup(groupId, groupName, environmentId, roles) {
  try {
    saveLoading.value = true
    const payload = {
      user_id: user_id.value,
      environment_id: environmentId,
      system_prompt: props.environment?.system_prompt || '',
      group_id: groupId.toString().startsWith('new-group') ? null : groupId,
      group_name: groupName,
      roles: roles,
    }

    await service.post('/group/role-group/update', payload)

    // Update local state
    const group = groups.value.find((g) => g.group_id === groupId)
    if (group) {
      if (groupId.toString().startsWith('new-group')) {
        // For new groups, we need to get the actual group_id from response
        // Assuming the API returns the created group info
        if (payload.group_id === null) {
          // If API doesn't return group_id, we might need to refetch
          await getGroupsByEnvironment(environmentId)
        }
      }
      group.group_name = groupName
      group.environment_id = environmentId
      group.roles = roles
    }
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('Failed to save group:', error)
    ElMessage.error('保存失败')
  } finally {
    saveLoading.value = false
  }
}

async function handleDeleteGroup(groupId) {
  try {
    deleteLoading.value = true
    await deleteGroup(groupId)
  } catch (error) {
    console.error('Failed to delete group:', error)
  } finally {
    deleteLoading.value = false
  }
}

async function handleRunGroup(group) {
  try {
    runLoading.value[group.group_id] = true
    const session = {
      session_title: new Date().toISOString(),
      group_id: group.group_id,
      is_active: true,
      user_id: user_id.value,
    }

    const response = await service.post('/session/', session)

    session.session_id = response.data

    const roleGroupViewResponse = await service.get(`/session/group-view/${session.session_id}`)

    // Store roleGroupView data to store
    roleGroupViewStore.setData(roleGroupViewResponse.data)

    const sessionData = {
      session: session,
    }

    emit('session-created', sessionData)
    ElMessage.success('会话创建成功')
  } catch (error) {
    console.error('Failed to create session:', error)
    ElMessage.error('创建会话失败')
  } finally {
    runLoading.value[group.group_id] = false
  }
}

// Watch environment changes
watch(
  () => props.environment?.environment_id,
  async (newEnvironmentId) => {
    if (newEnvironmentId) {
      await getGroupsByEnvironment(newEnvironmentId)
    } else {
      groups.value = []
    }
  },
  { immediate: true },
)

// 初始化
onMounted(async () => {
  await getRolesByUser()
})
</script>

<template>
  <div class="group-panel">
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
    <div v-else class="group-content">
      <div class="system-prompt-header">
        <span class="header-title">环境提示词</span>
      </div>
      <div class="system-prompt-content">
        {{ systemPrompt || '暂无提示词' }}
      </div>
      <div class="group-grid">
        <div v-for="(group, index) in groups" :key="group.group_id" class="group-cell">
          <div class="group-cell-left">
            <Input
              v-model="group.group_name"
              class="group-input"
              placeholder="群组名称"
              :ref="index === groups.length - 1 ? 'newGroupRef' : null"
            />
            <div class="role-selector">
              <span class="selector-label">选择角色：</span>
              <Select
                v-model="group.selected_roles"
                placeholder="请选择角色"
                multiple
                filterable
                class="role-select"
                @change="handleRoleSelectionChange(group)"
              >
                <Option
                  v-for="role in roles"
                  :key="role.role_id"
                  :label="role.role_name"
                  :value="role.role_id"
                />
              </Select>
            </div>
            <div class="cell-actions">
              <el-button
                type="text"
                class="icon-button"
                size="small"
                :loading="saveLoading"
                :disabled="saveLoading"
                @click="
                  handleSaveGroup(
                    group.group_id,
                    group.group_name,
                    props.environment?.environment_id,
                    group.roles,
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
                @click="handleDeleteGroup(group.group_id)"
              >
                <trash2 :size="16" />
              </el-button>
              <el-button
                type="text"
                class="icon-button play-button"
                size="small"
                :loading="runLoading[group.group_id]"
                :disabled="runLoading[group.group_id]"
                @click="handleRunGroup(group)"
              >
                <play :size="16" />
              </el-button>
            </div>
          </div>
          <div class="group-cell-right">
            <div v-if="group.roles.length === 0" class="no-roles">请先选择角色</div>
            <div v-else class="roles-config">
              <Row v-for="role in group.roles" :key="role.role_id" :gutter="2">
                <Col :span="2">
                  <span class="role-name">{{ role.role_name }}</span>
                </Col>
                <Col :span="1">
                  <Input
                    v-model="role.speak_order"
                    class="config-input"
                    placeholder="发言顺序"
                    size="small"
                  />
                </Col>
                <Col :span="3">
                  <Input
                    v-model="role.as_someone"
                    class="config-input"
                    placeholder="扮演角色"
                    size="small"
                  />
                </Col>
                <Col :span="6">
                  <Input
                    v-model="role.target"
                    class="config-input"
                    placeholder="目标"
                    size="small"
                  />
                </Col>
              </Row>
            </div>
          </div>
        </div>
      </div>
      <el-button class="add-button" size="large" @click="handleCreateGroup">
        <plus :size="24" />
      </el-button>
    </div>
  </div>
</template>

<style scoped>
@import '@/assets/style/button.css';
.group-panel {
  position: relative;
  padding: 16px;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.group-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 12px;
}

.system-prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--foreground);
}

.system-prompt-content {
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background-color: var(--background);
  color: var(--foreground);
  font-size: 14px;
  min-height: 80px;
  max-height: 200px;
  overflow-y: auto;
  word-wrap: break-word;
}

.group-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  overflow-y: auto;
  align-content: start;
}

.group-cell {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: 6px;
  min-height: 200px;
}

.group-cell-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 0 0 220px;
}

.group-cell-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.no-roles {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--foreground);
  opacity: 0.5;
  font-size: 14px;
}

.roles-config {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.role-name {
  font-size: 14px;
  color: var(--foreground);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 8px 0;
}

.config-input {
  font-size: 13px;
}

.group-input {
  width: 100%;
  color: var(--foreground);
  font-size: 14px;
}

.group-input:focus {
  outline: none;
  border-color: var(--primary);
}

.role-selector {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.selector-label {
  font-size: 14px;
  color: var(--foreground);
}

.role-select {
  width: 100%;
  color: var(--foreground);
  font-size: 14px;
}

.role-select:focus {
  outline: none;
  border-color: var(--primary);
}
</style>
