<script setup>
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation'
import { Message } from '@/components/ai-elements/message'
import MineMessageContent from './MineMessageContent.vue'
import { ref } from 'vue'
import logoImage from '@/assets/img/logo.jpg'

defineProps({
  messages: {
    type: Array,
    required: true,
    default: () => [],
  },
})

const liked = ref({})
const disliked = ref({})

function handleCopy(content) {
  navigator.clipboard.writeText(content)
}

function handleRetry() {
  console.log('Retrying...')
}

function toggleLike(key) {
  liked.value = {
    ...liked.value,
    [key]: !liked.value[key],
  }
}

function toggleDislike(key) {
  disliked.value = {
    ...disliked.value,
    [key]: !disliked.value[key],
  }
}

function hasMultipleVersions(message) {
  return message.versions && message.versions.length > 1
}

function handleBranchChange(index) {
  console.log('Branch changed to:', index)
}
</script>

<template>
  <div class="ai-element-container">
    <Conversation>
      <ConversationContent>
        <ConversationEmptyState
          v-if="messages.length === 0"
          title="No messages"
          description="Messages will appear here as the conversation progresses."
        >
          <img :src="logoImage" alt="logo" style="width: 330px; height: 330px" />
        </ConversationEmptyState>

        <template v-else>
          <Message v-for="message in messages" :key="message.key" :from="message.from">
            <MineMessageContent :message="message" />
          </Message>
        </template>
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  </div>
</template>

<style scoped>
.ai-element-container {
  height: 100%;
}
</style>
