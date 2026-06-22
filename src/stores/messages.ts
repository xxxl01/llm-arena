import { defineStore } from 'pinia'
import { ref } from 'vue'

interface Message {
  messageId: string
  role: string
  content: string
  modelName?: string
  asSomeone?: string
  color?: string
  reasoning?: {
    content: string
    isStreaming: boolean
  }
  from?: string
  speakOrder?: number
}

interface Turn {
  messages: Message[]
}

export const useMessagesStore = defineStore('messages', () => {
  const turns = ref<Turn[]>([])
  const streamingTurnIndex = ref(0)
  const viewingTurnIndex = ref(0)

  // asSomeone 到颜色的映射
  const asSomeoneColorMap = ref<Map<string, string>>(new Map())

  // 预设颜色库（20种颜色）
  const colorPalette = [
    '#ef4444',
    '#f97316',
    '#eab308',
    '#84cc16',
    '#22c55e',
    '#06b6d4',
    '#0ea5e9',
    '#3b82f6',
    '#6366f1',
    '#8b5cf6',
    '#a855f7',
    '#d946ef',
    '#ec4899',
    '#f43f5e',
    '#14b8a6',
    '#f59e0b',
    '#8b5a3c',
    '#6366f1',
    '#a78bfa',
    '#f472b6',
  ]

  // 获取或分配颜色
  const getColorForAsSomeone = (asSomeone: string): string => {
    const existingColor = asSomeoneColorMap.value.get(asSomeone)
    if (existingColor) {
      return existingColor
    }

    // 找到第一个未使用的颜色
    const usedColors = Array.from(asSomeoneColorMap.value.values())
    const availableColor = colorPalette.find((color) => !usedColors.includes(color))

    // 如果所有颜色都用完了，随机选择一个
    const selectedColor =
      availableColor || colorPalette[Math.floor(Math.random() * colorPalette.length)]!

    asSomeoneColorMap.value.set(asSomeone, selectedColor)
    return selectedColor
  }

  // 为消息设置颜色
  const setMessageColor = (message: Message) => {
    if (message.asSomeone && message.asSomeone.trim() !== '') {
      message.color = getColorForAsSomeone(message.asSomeone)
    }
  }

  function setTurns(turnsData: Message[][]) {
    turns.value = turnsData.map((messages) => ({
      messages: messages.map((message) => {
        setMessageColor(message)
        return message
      }),
    }))
    const lastIndex = turns.value.length - 1
    setViewingTurnIndex(lastIndex)
    setStreamingTurnIndex(lastIndex)
  }

  function addMessage(message: Message) {
    setMessageColor(message)
    if (turns.value.length === 0) {
      turns.value.push({ messages: [] })
    }
    const lastTurn = turns.value[turns.value.length - 1]
    if (lastTurn) {
      lastTurn.messages.push(message)
    }
  }

  function updateMessage(messageId: string, updates: Partial<Message>) {
    for (const turn of turns.value) {
      const index = turn.messages.findIndex((m) => m.messageId === messageId)
      if (index !== -1) {
        const existing = turn.messages[index]!
        turn.messages[index] = {
          messageId: existing.messageId,
          role: existing.role,
          content: existing.content,
          modelName: updates.modelName ?? existing.modelName,
          asSomeone: updates.asSomeone ?? existing.asSomeone,
          color: updates.color ?? existing.color,
          reasoning: updates.reasoning ?? existing.reasoning,
          from: updates.from ?? existing.from,
          speakOrder: updates.speakOrder ?? existing.speakOrder,
        }
        return
      }
    }
  }

  function removeMessage(messageId: string) {
    for (const turn of turns.value) {
      const index = turn.messages.findIndex((m) => m.messageId === messageId)
      if (index !== -1) {
        turn.messages.splice(index, 1)
        return
      }
    }
  }

  function clearMessages() {
    turns.value = []
    asSomeoneColorMap.value.clear()
  }

  function switchToNewTurn() {
    turns.value.push({ messages: [] })
    streamingTurnIndex.value = turns.value.length - 1
    viewingTurnIndex.value = turns.value.length - 1
  }

  function addMessageToTurn(message: Message, turnIndex?: number) {
    setMessageColor(message)
    const targetIndex = turnIndex ?? streamingTurnIndex.value
    if (turns.value[targetIndex]) {
      turns.value[targetIndex].messages.push(message)
    }
  }

  function getTurnMessagesByIndex(index: number) {
    return turns.value[index]?.messages || []
  }

  function setViewingTurnIndex(index: number) {
    viewingTurnIndex.value = index
  }

  function setStreamingTurnIndex(index: number) {
    streamingTurnIndex.value = index
  }

  return {
    turns,
    streamingTurnIndex,
    viewingTurnIndex,
    asSomeoneColorMap,
    setTurns,
    addMessage,
    updateMessage,
    removeMessage,
    clearMessages,
    switchToNewTurn,
    addMessageToTurn,
    getTurnMessagesByIndex,
    setViewingTurnIndex,
    setStreamingTurnIndex,
  }
})
