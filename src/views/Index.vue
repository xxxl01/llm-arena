<template>
  <div class="index">
    <div
      v-if="loadingStore.isLoading"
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
    <div v-else class="container">
      <h1>LLM ARENA</h1>
      <div v-if="turns && turns.length > 0" class="turn-selector">
        <span class="turn-label">轮次：</span>
        <el-button
          v-for="(_, index) in turns"
          :key="index"
          @click="handleViewingTurn(index)"
          type="info"
          :plain="viewingTurnIndex !== index"
          >{{ index + 1 }}</el-button
        >
      </div>
      <div class="characters">
        <AIElementBox :messages="viewingTurnMessages" />
      </div>
      <div class="input-area">
        <Textarea
          v-model="inputText"
          placeholder="请输入内容..."
          :rows="3"
          class="input-textarea"
        />
        <Select
          v-model="selectedRoles"
          placeholder="请选择角色"
          multiple
          filterable
          class="role-select"
        >
          <Option
            v-for="role in roleOptions"
            :key="role.value"
            :label="role.label"
            :value="role.value"
          />
        </Select>
      </div>
      <div class="controls">
        <el-button
          @click="handleModeSwitch('at')"
          :type="selectionMode === 'at' ? 'primary' : 'default'"
          plain
        >
          <AtSign :size="16" />
        </el-button>
        <el-button
          @click="handleModeSwitch('venetian')"
          :type="selectionMode === 'venetian' ? 'primary' : 'default'"
          plain
        >
          <HatGlasses :size="16" />
        </el-button>
        <el-button plain>
          <Drama :size="16" />
        </el-button>
        <el-button plain @click="messagesStore.switchToNewTurn()">
          <MessageSquarePlus :size="16" />
        </el-button>
        <el-button plain>
          <EyeClosed :size="16" />
        </el-button>
        <el-button plain>
          <Replace :size="16" />
        </el-button>
        <el-button plain>
          <Toolbox :size="16" />
        </el-button>
        <el-button @click="handleRun" plain type="info" v-if="!isLoading">
          <FastForward :size="16" />
        </el-button>
        <el-button @click="handleStop" plain type="info" v-else>
          <Square :size="16" />
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import AIElementBox from '../components/AIElementBox.vue'
import { nanoid } from 'nanoid'
import service from '@/utils/requist'
import {
  FastForward,
  Square,
  AtSign,
  VenetianMask,
  MessageSquarePlus,
  Drama,
  HatGlasses,
  EyeClosed,
  Replace,
  Toolbox,
} from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { Textarea, Select, Option } from 'tdesign-vue-next'
import { useMessagesStore } from '@/stores/messages'
import { useLoadingStore } from '@/stores/loading'
import { useSessionStore } from '@/stores/session'
import { useRoleGroupViewStore } from '@/stores/roleGroupView'
import { Vue3Lottie } from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'

const messagesStore = useMessagesStore()
const loadingStore = useLoadingStore()
const sessionStore = useSessionStore()
const roleGroupViewStore = useRoleGroupViewStore()
const turns = computed(() => messagesStore.turns)
const viewingTurnIndex = computed(() => messagesStore.viewingTurnIndex)
const isLoading = ref(false)
const activeSessionId = computed(() => sessionStore.activatedSessionId)

// Input and selection state
const inputText = ref('')
const selectedRoles = ref([])
const selectionMode = ref(null) // 'at', 'venetian', or null (none selected)

// Use roles from roleGroupView store
const roles = computed(() => roleGroupViewStore.data.roles || [])

// Venetian mode map for deduplication
const asSomeoneMap = ref(new Map())

// 当前解析状态
let currentMessage = null // 当前正在处理的 message
let currentPhase = 'none' // 'thinking' | 'speaking' | 'wait-speaking' | 'none'
let buffer = '' // 缓冲区用于累积数据

// 当前查看的轮次的 messages
const viewingTurnMessages = computed(() =>
  messagesStore.getTurnMessagesByIndex(viewingTurnIndex.value),
)

const handleViewingTurn = (index) => {
  messagesStore.setViewingTurnIndex(index)
}

// Computed role options based on selection mode
const roleOptions = computed(() => {
  if (!selectionMode.value) {
    // No mode selected - return empty array
    return []
  }

  if (selectionMode.value === 'at') {
    // At mode: show role_name directly
    return roles.value.map((role) => ({
      value: role.role_id,
      label: role.role_name,
    }))
  } else if (selectionMode.value === 'venetian') {
    // Venetian mode: show as_someone, deduplicate and map
    asSomeoneMap.value.clear()
    roles.value.forEach((role) => {
      const key = role.as_someone || role.role_name
      if (!asSomeoneMap.value.has(key)) {
        asSomeoneMap.value.set(key, {
          value: key,
          label: key,
          originalRoles: [role.role_id],
        })
      } else {
        asSomeoneMap.value.get(key).originalRoles.push(role.role_id)
      }
    })
    return Array.from(asSomeoneMap.value.values())
  }

  return []
})

// Handle mode switching - toggle behavior (can select one, or deselect both)
const handleModeSwitch = (mode) => {
  // If clicking the same mode that's already selected, deselect it
  if (selectionMode.value === mode) {
    selectionMode.value = null
    selectedRoles.value = []
  } else {
    // Switch to new mode, clear selections
    selectedRoles.value = []
    selectionMode.value = mode
  }
}

// 正则表达式匹配标记
const patterns = {
  thinkingStart: /(.+?) thinking start\. (.+?)(?: <as_someone>(.+?))?(?:\n|$)/,
  thinkingEnd: /(.+?) thinking end\./,
  speakingStart: /(.+?) speaking start\. (.+?)(?: <as_someone>(.+?))?(?:\n|$)/,
  speakingEnd: /(.+?) speaking end\./,
}

// 解析流式数据
const parseStreamData = (chunk) => {
  buffer += chunk

  while (true) {
    if (currentPhase !== 'thinking' && currentPhase !== 'speaking') {
      // 不在任何阶段，查找 start 标记
      const thinkingStartMatch = buffer.match(patterns.thinkingStart)
      const speakingStartMatch = buffer.match(patterns.speakingStart)

      if (thinkingStartMatch) {
        const roleName = thinkingStartMatch[1]
        const modelName = thinkingStartMatch[2]
        const asSomeone = thinkingStartMatch[3] || ''
        currentPhase = 'thinking'
        currentMessage = reactive({
          messageId: `${roleName}-${nanoid()}`,
          role: roleName,
          modelName: modelName,
          asSomeone: asSomeone,
          from: 'assistant',
          reasoning: reactive({
            content: '',
            isStreaming: true,
          }),
          content: '',
        })
        messagesStore.addMessageToTurn(currentMessage)
        buffer = buffer.slice(thinkingStartMatch.index + thinkingStartMatch[0].length)
        continue
      }

      if (speakingStartMatch) {
        const roleName = speakingStartMatch[1]
        const modelName = speakingStartMatch[2]
        const asSomeone = speakingStartMatch[3] || ''
        if (currentPhase === 'none') {
          currentPhase = 'speaking'
          currentMessage = reactive({
            messageId: `${roleName}-${nanoid()}`,
            role: roleName,
            modelName: modelName,
            asSomeone: asSomeone,
            from: 'assistant',
            reasoning: null,
            content: '',
          })
          messagesStore.addMessageToTurn(currentMessage)
        } else if (currentPhase === 'wait-speaking') {
          currentPhase = 'speaking'
        }
        buffer = buffer.slice(speakingStartMatch.index + speakingStartMatch[0].length)
        continue
      }

      // 没有找到 start 标记，清空 buffer
      buffer = ''
      break
    } else {
      // 在某个阶段中，查找对应的 end 标记
      if (currentPhase === 'thinking') {
        const thinkingEndMatch = buffer.match(patterns.thinkingEnd)
        if (thinkingEndMatch && thinkingEndMatch[1] === currentMessage.messageId.split('-')[0]) {
          currentMessage.reasoning.content += buffer.slice(0, thinkingEndMatch.index)
          currentMessage.reasoning.isStreaming = false
          buffer = buffer.slice(thinkingEndMatch.index + thinkingEndMatch[0].length)
          currentPhase = 'wait-speaking'
          continue
        }
        // 没有找到 end 标记，将所有内容追加到 reasoning
        currentMessage.reasoning.content += buffer
        buffer = ''
        break
      } else if (currentPhase === 'speaking') {
        const speakingEndMatch = buffer.match(patterns.speakingEnd)
        if (speakingEndMatch && speakingEndMatch[1] === currentMessage.messageId.split('-')[0]) {
          currentMessage.content += buffer.slice(0, speakingEndMatch.index)
          buffer = buffer.slice(speakingEndMatch.index + speakingEndMatch[0].length)
          currentPhase = 'none'
          currentMessage = null
          continue
        }
        // 没有找到 end 标记，将所有内容追加到 content
        currentMessage.content += buffer
        buffer = ''
        break
      }
    }
  }
}

// 运行游戏
const handleRun = async () => {
  if (!activeSessionId.value || activeSessionId.value === '') {
    ElMessage.error('请先创建会话')
    return
  }

  isLoading.value = true
  buffer = ''
  currentPhase = 'none'
  currentMessage = null

  // 准备请求数据
  const requestData = {
    session_id: activeSessionId.value,
    turn_count: messagesStore.turns.length,
  }

  // 检查输入框是否为空，不是空就要把内容发送到后端
  if (inputText.value && inputText.value.trim()) {
    requestData.user_input = inputText.value.trim()
  }

  // 根据 selectionMode 处理 role_ids_of_speakers
  if (selectionMode.value === 'at') {
    // at 模式：直接使用选中的角色 id
    requestData.role_ids_of_speakers = selectedRoles.value
  } else if (selectionMode.value === 'venetian') {
    // venetian 模式：将选中的 assomeone 映射成 id 列表
    requestData.role_ids_of_speakers = selectedRoles.value
      .map((key) => {
        const roleData = asSomeoneMap.value.get(key)
        return roleData ? roleData.originalRoles : []
      })
      .flat()
  }

  try {
    const stream = await service.stream(`/session/run-by-session-id`, requestData)
    for await (const chunk of stream) {
      parseStreamData(chunk)
    }
  } catch (error) {
    console.error(`请求失败: ${error.message}`)
    ElMessage.error('请求失败')
  } finally {
    isLoading.value = false
  }
}

const handleStop = () => {
  console.log('开发中')
}
</script>

<style scoped>
.index {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 0;
  height: 100%;
  width: 100%;
  background-color: #f5f5f5;
}

.container {
  width: 100%;
  flex: 1;
  padding: 20px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

h1 {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #111827;
}

h3 {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 12px;
  color: #374151;
}

.turn-selector {
  height: 60px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background-color: white;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
}

.turn-label {
  font-size: 13px;
  color: #6b7280;
  font-weight: 500;
}

.output {
  margin-bottom: 20px;
}

.output pre {
  background-color: white;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
  white-space: pre-wrap;
  word-wrap: break-word;
  max-height: 400px;
  overflow-y: auto;
  font-size: 13px;
  color: #374151;
}

.characters {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.input-area {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.input-textarea {
  width: 100%;
}

.role-select {
  width: 100%;
}

.controls {
  margin-top: 10px;
  height: 35px;
  display: flex;
  gap: 8px;
}

@media (max-width: 768px) {
  .container {
    padding: 16px;
  }

  h1 {
    font-size: 20px;
  }
}
</style>
