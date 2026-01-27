<template>
  <div class="index">
    <div class="container">
      <h1>LLM Arena</h1>
      <div v-if="turns.length > 0" class="turn-selector">
        <span class="turn-label">轮次：</span>
        <!-- <button
          v-for="(_, index) in turns"
          :key="index"
          @click="viewingTurnIndex = index"
          :class="[
            'turn-button',
            { active: viewingTurnIndex === index, streaming: streamingTurnIndex === index },
          ]"
        >
          {{ index + 1 }}
        </button> -->
        <el-button
          v-for="(_, index) in turns"
          :key="index"
          @click="viewingTurnIndex = index"
          type="info"
          :plain="viewingTurnIndex !== index"
        >{{index + 1 }}</el-button>
      </div>
      <div class="characters">
        <AIElementBox :messages="viewingTurnMessages" />
      </div>
      <div class="controls">
        <el-button @click="handleCreateGame" plain type="info" :disabled="isLoading">
          {{ isLoading ? '创建中...' : '创建游戏' }}
        </el-button>
        <el-button @click="handleRun" plain type="info" :disabled="isLoading || !gameUuid">
          {{ isLoading ? '运行中...' : '运行游戏' }}
        </el-button>
        <el-button @click="handleDeleteGame" plain type="info" :disabled="!gameUuid"
          >删除游戏</el-button
        >
        <el-button @click="handleTest" plain type="success">测试解析</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import AIElementBox from '../components/AIElementBox.vue'
import { nanoid } from 'nanoid'
const isLoading = ref(false)
const gameUuid = ref('')

// 存储所有轮次的数据（每个轮次包含多条 message）
const turns = reactive([])
const streamingTurnIndex = ref(0) // 指向正在流式输入的轮次
const viewingTurnIndex = ref(0) // 指向当前查看的轮次

// 当前查看的轮次的 messages
const viewingTurnMessages = computed(() => {
  if (turns.length === 0) return []
  return turns[viewingTurnIndex.value] || []
})

// 当前解析状态
let currentMessage = null // 当前正在处理的 message
let currentPhase = 'none' // 'thinking' | 'speaking' | 'wait-speaking' | 'none'
let buffer = '' // 缓冲区用于累积数据

// 正则表达式匹配标记
const patterns = {
  thinkingStart: /(.+?) thinking start\./,
  thinkingEnd: /(.+?) thinking end\./,
  speakingStart: /(.+?) speaking start\./,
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
        currentPhase = 'thinking'
        currentMessage = reactive({
          key: `${roleName}-${nanoid()}`,
          role: roleName,
          from: 'assistant',
          reasoning: reactive({
            content: '',
            isStreaming: true,
          }),
          content: '',
        })
        turns[streamingTurnIndex.value].push(currentMessage)
        buffer = buffer.slice(thinkingStartMatch.index + thinkingStartMatch[0].length)
        continue
      }

      if (speakingStartMatch) {
        const roleName = speakingStartMatch[1]
        currentPhase = 'speaking'
        if (currentPhase === 'none') {
          currentMessage = reactive({
            key: `${roleName}-${nanoid()}`,
            role: roleName,
            from: 'assistant',
            reasoning: null,
            content: '',
          })
        }
        turns[streamingTurnIndex.value].push(currentMessage)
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
        if (thinkingEndMatch && thinkingEndMatch[1] === currentMessage.key.split('-')[0]) {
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
        if (speakingEndMatch && speakingEndMatch[1] === currentMessage.key.split('-')[0]) {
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

// 测试函数
const handleTest = () => {
  // 创建测试轮次
  turns.push([])
  streamingTurnIndex.value = turns.length - 1
  viewingTurnIndex.value = turns.length - 1

  const testData = `玩家一号 thinking start.
首先，我得想好怎么在聊天里装得像真人一样自然；作为大学生，我应该用些网络流行语，比如"绝了"、"yyds"，再加点表情符号😂✨，分享日常比如吐槽上课无聊或者安利新剧。然后，通过观察其他人的回复来判断谁可能是AI：真人说话会更随意、有情感起伏，可能带点小错误或突然改变话题，而AI可能回答太完美、逻辑过强，或者用表情符号不自然。我会在聊天中主动问些开放性问题，比如"你们最近有追什么综艺吗？"，看谁回避细节或反应模式化，同时自己避免提到任何系统设定，保持轻松活泼的语气。
玩家一号 thinking end.

玩家一号 speaking start.
嗨大家！今天早八课差点睡过头，还好室友把我摇醒了😂 你们最近有追什么新剧或者综艺吗？我刚刷到一个超搞笑的短视频，绝了！
玩家一号 speaking end.

玩家二号 thinking start.
首先，我需要观察对方的表达方式、用词习惯以及反应速度，因为AI通常在这些方面表现得比较一致且缺乏细腻的情感波动。其次，我会留意他们是否能理解一些含义深刻或带有隐晦意味的话题，AI在理解复杂语境或隐喻方面可能存在一定的困难。此外，我会设计一些需要逻辑推理或情感共鸣的问题，观察他们的回答是否具有深度和人性化的细节，比如情感色彩、个人经验的融入等。再者，我会注意他们是否在回答中表现出一定的不自然性，例如重复某些表达模式或在某些话题上表现出机械反应。最后，我会结合他们的反应速度、内容丰富度和细节处理，逐步判断谁更可能是AI，从而确保自己身份的伪装得尽可能自然。
玩家二号 thinking end.

玩家二号 speaking start.
我最近也在追一些悬疑剧，感觉剧情设计很用心，能让我在繁忙中放松心情。
玩家二号 speaking end.

玩家三号 thinking start.
我需要观察另两个参与者发言的流畅度和模式，AI通常回复太快或过于完美，而真人会有延迟和不规则表达，同时我应偶尔主动提问来测试反应逻辑，但保持低调避免暴露自己可能是AI的嫌疑。
玩家三号 thinking end.

玩家三号 speaking start.
首先，我得想好怎么在聊天里装得像真人一样自然；作为大学生，我应该用些网络流行语，比如"绝了"、"yyds"，再加点表情符号😂✨，分享日常比如吐槽上课无聊或者安利新剧。然后，通过观察其他人的回复来判断谁可能是AI：真人说话会更随意、有情感起伏，可能带点小错误或突然改变话题，而AI可能回答太完美、逻辑过强，或者用表情符号不自然。我会在聊天中主动问些开放性问题，比如"你们最近有追什么综艺吗？"，看谁回避细节或反应模式化，同时自己避免提到任何系统设定，保持轻松活泼的语气。
玩家三号 speaking end.

玩家一号 thinking start.
首先，我得想好怎么在聊天里装得像真人一样自然；作为大学生，我应该用些网络流行语，比如"绝了"、"yyds"，再加点表情符号😂✨，分享日常比如吐槽上课无聊或者安利新剧。然后，通过观察其他人的回复来判断谁可能是AI：真人说话会更随意、有情感起伏，可能带点小错误或突然改变话题，而AI可能回答太完美、逻辑过强，或者用表情符号不自然。我会在聊天中主动问些开放性问题，比如"你们最近有追什么综艺吗？"，看谁回避细节或反应模式化，同时自己避免提到任何系统设定，保持轻松活泼的语气。
玩家一号 thinking end.

玩家一号 speaking start.
嗨大家！今天早八课差点睡过头，还好室友把我摇醒了😂 你们最近有追什么新剧或者综艺吗？我刚刷到一个超搞笑的短视频，绝了！
玩家一号 speaking end.

玩家二号 thinking start.
首先，我需要观察对方的表达方式、用词习惯以及反应速度，因为AI通常在这些方面表现得比较一致且缺乏细腻的情感波动。其次，我会留意他们是否能理解一些含义深刻或带有隐晦意味的话题，AI在理解复杂语境或隐喻方面可能存在一定的困难。此外，我会设计一些需要逻辑推理或情感共鸣的问题，观察他们的回答是否具有深度和人性化的细节，比如情感色彩、个人经验的融入等。再者，我会注意他们是否在回答中表现出一定的不自然性，例如重复某些表达模式或在某些话题上表现出机械反应。最后，我会结合他们的反应速度、内容丰富度和细节处理，逐步判断谁更可能是AI，从而确保自己身份的伪装得尽可能自然。
玩家二号 thinking end.

玩家二号 speaking start.
我最近也在追一些悬疑剧，感觉剧情设计很用心，能让我在繁忙中放松心情。
玩家二号 speaking end.

玩家三号 thinking start.
我需要观察另两个参与者发言的流畅度和模式，AI通常回复太快或过于完美，而真人会有延迟和不规则表达，同时我应偶尔主动提问来测试反应逻辑，但保持低调避免暴露自己可能是AI的嫌疑。
玩家三号 thinking end.

玩家三号 speaking start.
首先，我得想好怎么在聊天里装得像真人一样自然；作为大学生，我应该用些网络流行语，比如"绝了"、"yyds"，再加点表情符号😂✨，分享日常比如吐槽上课无聊或者安利新剧。然后，通过观察其他人的回复来判断谁可能是AI：真人说话会更随意、有情感起伏，可能带点小错误或突然改变话题，而AI可能回答太完美、逻辑过强，或者用表情符号不自然。我会在聊天中主动问些开放性问题，比如"你们最近有追什么综艺吗？"，看谁回避细节或反应模式化，同时自己避免提到任何系统设定，保持轻松活泼的语气。
玩家三号 speaking end.`

  // 预先解析为完整的部分（标志+内容），确保标志不被切分
  const parts = []
  const markerRegex = /(.+?) (thinking|speaking) (start|end)\./g
  let lastIndex = 0
  let match

  while ((match = markerRegex.exec(testData)) !== null) {
    // 添加标志前的内容
    if (match.index > lastIndex) {
      const content = testData.slice(lastIndex, match.index)
      if (content) parts.push(content)
    }
    // 添加完整的标志
    parts.push(match[0])
    lastIndex = markerRegex.lastIndex
  }

  // 添加最后的内容
  if (lastIndex < testData.length) {
    const content = testData.slice(lastIndex)
    if (content) parts.push(content)
  }

  // 模拟流式输入，按完整部分发送
  let partIndex = 0
  const interval = setInterval(() => {
    if (partIndex >= parts.length) {
      clearInterval(interval)
      return
    }
    parseStreamData(parts[partIndex])
    partIndex++
  }, 300)
}

// 创建游戏
const handleCreateGame = async () => {
  isLoading.value = true
  try {
    const response = await fetch('http://127.0.0.1:8000/game/create', {
      method: 'POST',
    })
    const result = await response.json()
    if (result.code === 200) {
      gameUuid.value = result.data.uuid
      turns.length = 0 // 清空所有轮次
      streamingTurnIndex.value = 0
      viewingTurnIndex.value = 0
    } else {
      alert(`创建游戏失败: ${result.message}`)
    }
  } catch (error) {
    alert(`请求失败: ${error.message}`)
  } finally {
    isLoading.value = false
  }
}

// 删除游戏
const handleDeleteGame = async () => {
  if (!gameUuid.value) return

  isLoading.value = true
  try {
    const response = await fetch(`http://127.0.0.1:8000/game/${gameUuid.value}`, {
      method: 'DELETE',
    })
    const result = await response.json()
    if (result.code === 200) {
      gameUuid.value = ''
      turns.length = 0
      streamingTurnIndex.value = 0
      viewingTurnIndex.value = 0
    } else {
      alert(`删除游戏失败: ${result.message}`)
    }
  } catch (error) {
    alert(`请求失败: ${error.message}`)
  } finally {
    isLoading.value = false
  }
}

// 运行游戏
const handleRun = async () => {
  if (!gameUuid.value) {
    alert('请先创建游戏')
    return
  }

  isLoading.value = true
  buffer = ''
  currentPhase = null

  // 创建新的轮次
  turns.push([])
  streamingTurnIndex.value = turns.length - 1
  viewingTurnIndex.value = turns.length - 1 // 自动切换到新轮次

  try {
    const response = await fetch(`http://127.0.0.1:8000/game/run/${gameUuid.value}`)
    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      parseStreamData(chunk)
    }
  } catch (error) {
    console.error(`请求失败: ${error.message}`)
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.index {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding-top: 20px;
  padding-bottom: 20px;
  height: 100%;
  width: 100%;
  background-color: #f9fafb;
}

.container {
  width: 900px;
  flex: 1;
  margin: 0 auto;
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

.controls {
  margin-top: 10px;
  height: 35px;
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
