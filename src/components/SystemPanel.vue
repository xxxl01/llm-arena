<script setup>
import {
  Queue,
  QueueItem,
  QueueItemAction,
  QueueItemActions,
  QueueItemContent,
  QueueList,
  QueueSection,
  QueueSectionContent,
  QueueSectionLabel,
  QueueSectionTrigger,
} from '@/components/ai-elements/queue'
import {
  Trash2,
  MessageSquareQuote,
  ChevronsLeftRightEllipsis,
  BookUser,
  Brain,
  Users,
  Settings,
  User,
} from 'lucide-vue-next'
import { computed, ref, onMounted } from 'vue'
import { ElDialog, ElButton, ElInput, ElMessage } from 'element-plus'
import { Tabs, TabPanel } from 'tdesign-vue-next'
import service from '@/utils/requist'
import EnvironmentPanel from './EnvironmentPanel.vue'
import MineDialog from './MineDialog.vue'
import ApiPlatformPanel from './ApiPlatformPanel.vue'
import RolePanel from './RolePanel.vue'
import ModelPanel from './ModelPanel.vue'
import GroupPanel from './GroupPanel.vue'
import UserPanel from './UserPanel.vue'
import { useMessagesStore } from '@/stores/messages'
import { useSessionStore } from '@/stores/session'
import { useLoadingStore } from '@/stores/loading'
import { useRoleGroupViewStore } from '@/stores/roleGroupView'
import { Vue3Lottie } from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import { useUserStore } from '@/stores/user'

const messagesStore = useMessagesStore()
const sessionStore = useSessionStore()
const loadingStore = useLoadingStore()
const roleGroupViewStore = useRoleGroupViewStore()
const sessions = ref([])
const activatedSessionId = computed(() => sessionStore.activatedSessionId)
const roleGroupView = computed(() => roleGroupViewStore.data)
const tabsValue = ref('environment-panel')
// Environment tabs state
const environmentTabs = ref([])
const systemPanelLoading = ref(false)

const { user } = useUserStore()
const user_id = computed(() => user?.user_id)

async function loadSessionDetail(sessionId) {
  try {
    loadingStore.setLoading(true)
    sessionStore.setActivatedSessionId(sessionId)
    const detailRes = await service.get(`/session/role-group-and-message/${sessionId}`)
    roleGroupViewStore.setData(detailRes.data.group_view)
    messagesStore.setTurns(detailRes.data.message_list)
  } catch (error) {
    console.error('Failed to load session detail:', error)
    ElMessage.error(error.message || '加载会话详情失败')
  } finally {
    loadingStore.setLoading(false)
  }
}

function handlerChange(value) {
  tabsValue.value = value
}

function handleSessionCreated(sessionData) {
  sessions.value = [sessionData.session, ...sessions.value]
  sessionStore.setActivatedSessionId(sessionData.session.session_id)
  showSettingDialog.value = false
}

function handleRemoveGame(id) {
  sessions.value = sessions.value.filter((game) => game.id !== id)
}

const hasRoles = computed(() => roleGroupView.value?.roles?.length > 0)
const hasSessions = computed(() => sessions.value.length > 0)
const hasContent = computed(() => hasRoles.value || hasSessions.value)

// 编辑状态
const showSettingDialog = ref(false)
const editingPrompt = ref('')

function openPromptDialog() {
  editingPrompt.value = roleGroupView.value?.system_prompt || ''
  showSettingDialog.value = true
}

function handleAddEnvironmentTab() {
  // This would open a dialog to add a new environment
  // For now, just show a message
  ElMessage.info('开发中')
}

function handleRemoveEnvironmentTab({ value, index }) {
  if (environmentTabs.value.length === 1) {
    environmentTabs.value = environmentTabs.value.filter((tab) => tab.environmentId !== value)
    tabsValue.value = 'environment-panel'
    return
  } else {
    if (tabsValue.value === value) {
      const currentIndex = environmentTabs.value.findIndex((tab) => tab.environmentId === value)
      if (currentIndex === 0) {
        tabsValue.value = environmentTabs.value[1]?.value || 'environment-panel'
      } else {
        tabsValue.value = environmentTabs.value[currentIndex - 1]?.value || 'environment-panel'
      }
      environmentTabs.value = environmentTabs.value.filter((tab) => tab.environmentId !== value)
    }
  }
}

function handleConfigureGroups(environment) {
  // Check if tab already exists for this environment
  const existingTab = environmentTabs.value.find(
    (tab) => tab.environmentId === environment.environment_id,
  )

  if (existingTab) {
    // Switch to existing tab
    tabsValue.value = existingTab.value
  } else {
    // Create new tab
    const newTab = {
      value: environment.environment_id,
      label: environment.environment_name || `环境 ${environment.environment_id}`,
      environmentId: environment.environment_id,
      environment: environment,
      removable: true,
    }
    environmentTabs.value.push(newTab)
    tabsValue.value = newTab.value
  }
}

async function handleSessionClick(sessionId) {
  await loadSessionDetail(sessionId)
}

// 初始化
onMounted(async () => {
  try {
    systemPanelLoading.value = true
    const response = await service.get(`/session/user/${user_id.value}`)
    sessions.value = Array.isArray(response.data) ? response.data : []

    if (
      activatedSessionId.value &&
      sessions.value.some((session) => session.session_id === activatedSessionId.value)
    ) {
      systemPanelLoading.value = false
      await loadSessionDetail(activatedSessionId.value)
    }
  } catch (error) {
    console.error('Failed to load sessions or role group:', error)
    ElMessage.error(error.message || '加载会话失败')
  } finally {
    systemPanelLoading.value = false
  }
})
</script>

<template>
  <div v-if="systemPanelLoading" style="padding-top: 100px">
    <Vue3Lottie :animationData="loadingAnimation" :height="50" :width="50" />
  </div>
  <div v-else class="system-panel">
    <!-- System Prompt Section -->
    <div class="system-prompt-section">
      <div class="system-prompt-header">
        <span class="section-title">System Prompt</span>
        <ElButton class="edit-prompt-btn" size="small" plain @click="openPromptDialog">
          <Settings :size="14" />
        </ElButton>
      </div>
      <div class="system-prompt-content">
        {{ roleGroupView?.system_prompt || '暂无提示词' }}
      </div>
    </div>

    <Queue v-if="hasContent" class="queue-section">
      <QueueSection v-if="hasRoles">
        <QueueSectionTrigger>
          <QueueSectionLabel :count="roleGroupView?.roles?.length" label="Roles" />
        </QueueSectionTrigger>

        <QueueSectionContent>
          <QueueList>
            <QueueItem v-for="role in roleGroupView?.roles" :key="role.role_id">
              <div class="flex items-center gap-2">
                <!-- <QueueItemIndicator /> -->
                <QueueItemContent>
                  {{ role.role_name }}
                </QueueItemContent>

                <QueueItemActions>
                  <!-- <QueueItemAction
                    aria-label="Edit role"
                    title="Edit role"
                    @click.stop="openRoleDialog(role)"
                  >
                    <Edit :size="12" />
                  </QueueItemAction> -->
                  <!-- <QueueItemAction
                    aria-label="Remove role"
                    title="Remove role"
                    @click.stop="handleRemoveRole(role.role_id)"
                  >
                    <Trash2 :size="12" />
                  </QueueItemAction> -->
                </QueueItemActions>
              </div>

              <!-- <QueueItemDescription v-if="role.description">
                {{ role.description }}
              </QueueItemDescription> -->
            </QueueItem>
          </QueueList>
        </QueueSectionContent>
      </QueueSection>

      <QueueSection v-if="hasSessions">
        <QueueSectionTrigger>
          <QueueSectionLabel :count="sessions.length" label="Sessions" />
        </QueueSectionTrigger>

        <QueueSectionContent>
          <QueueList>
            <QueueItem v-for="session in sessions" :key="session.id">
              <div class="flex items-center gap-2">
                <QueueItemContent @click="handleSessionClick(session.session_id)">
                  {{ session.session_title }}
                </QueueItemContent>

                <QueueItemActions>
                  <QueueItemAction aria-label="Remove game" @click="handleRemoveGame(session.id)">
                    <Trash2 :size="12" />
                  </QueueItemAction>
                </QueueItemActions>
              </div>

              <!-- <QueueItemDescription
                v-if="session.description"
                :completed="session.status === 'completed'"
              >
                {{ session.description }}
              </QueueItemDescription> -->
            </QueueItem>
          </QueueList>
        </QueueSectionContent>
      </QueueSection>
    </Queue>

    <!-- Empty State -->
    <div v-else class="empty-state">
      <p>No sessions configured</p>
    </div>

    <MineDialog v-model="showSettingDialog" :width="'80%'" :height="'80%'">
      <div class="dialog-content">
        <Tabs
          v-model="tabsValue"
          @change="handlerChange"
          :addable="true"
          @add="handleAddEnvironmentTab"
        >
          <TabPanel value="environment-panel">
            <template #label> <MessageSquareQuote :size="20" />&nbsp;&nbsp;环境提示词</template>
            <div class="panel-wrapper scrollable">
              <EnvironmentPanel @config-group="handleConfigureGroups" />
            </div>
          </TabPanel>
          <!-- Dynamic environment tabs -->
          <TabPanel
            v-for="tab in environmentTabs"
            :key="tab.environmentId"
            :value="tab.environmentId"
            :label="tab.label"
            :removable="tab.removable"
            @remove="handleRemoveEnvironmentTab"
          >
            <template #label> <Users :size="20" />&nbsp;&nbsp;{{ tab.label }}角色组</template>
            <div class="panel-wrapper scrollable">
              <GroupPanel :environment="tab.environment" @session-created="handleSessionCreated" />
            </div>
          </TabPanel>
          <TabPanel value="apiP-platform-panel">
            <template #label> <ChevronsLeftRightEllipsis :size="20" />&nbsp;&nbsp;API</template>
            <div class="panel-wrapper scrollable">
              <ApiPlatformPanel />
            </div>
          </TabPanel>
          <TabPanel value="model">
            <template #label> <Brain :size="20" />&nbsp;&nbsp;模型配置</template>
            <div class="panel-wrapper scrollable">
              <ModelPanel />
            </div>
          </TabPanel>
          <TabPanel value="role">
            <template #label> <BookUser :size="20" />&nbsp;&nbsp;角色库</template>
            <div class="panel-wrapper scrollable">
              <RolePanel />
            </div>
          </TabPanel>
          <TabPanel value="user">
            <template #label> <User :size="20" />&nbsp;&nbsp;个人信息</template>
            <div class="panel-wrapper scrollable">
              <UserPanel />
            </div>
          </TabPanel>
        </Tabs>
      </div>
    </MineDialog>
  </div>
</template>

<style scoped>
.system-panel {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 16px;
  height: 100%;
}

.queue-section {
  flex: 1;
}

.system-prompt-section {
  max-height: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  position: relative;
}

.system-prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.button-area {
  display: flex;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.action-btn {
  padding: 4px 8px;
}

.edit-prompt-btn {
  padding: 4px 8px;
}

.section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--foreground);
}

.panel-wrapper {
  position: relative;
  height: 100%;
  width: 100%;
}

.dialog-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.dialog-content :deep(.t-tabs) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.dialog-content :deep(.t-tabs__nav) {
  flex-shrink: 0;
}

.dialog-content :deep(.t-tabs__content) {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.dialog-content :deep(.t-tab-panel) {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.scrollable {
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}

.system-prompt-content {
  padding: 12px;
  background-color: var(--muted);
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--foreground);
  max-height: 300px;
  overflow-y: auto;
  white-space: pre-wrap;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  color: var(--muted-foreground);
  font-size: 14px;
}
</style>
