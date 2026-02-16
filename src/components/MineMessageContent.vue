<script setup>
import { MessageContent, MessageResponse } from '@/components/ai-elements/message'
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@/components/ai-elements/reasoning'
import ModelIcon from '@/components/ModelIcon.vue'
import { Shimmer } from '@/components/ai-elements/shimmer'
import { Tag } from 'tdesign-vue-next'
defineProps({
  /*
{
    key，
    from，
    reasoning:
    is-streaming:true/false
    content:
}
*/
  message: {
    type: Object,
    required: true,
  },
})
</script>

<template>
  <div class="message-container">
    <div class="role-message-container">
      <model-icon :model-name="message.modelName"></model-icon>
      <div class="message-key">{{ message.role }}</div>
      <!-- <div
        v-if="message.asSomeone && message.asSomeone.trim() !== ''"
        class="as-someone-tag"
        :style="{ backgroundColor: message.color }"
      >
        {{ message.asSomeone }}
      </div> -->
      <Tag
        v-if="message.asSomeone && message.asSomeone.trim() !== ''"
        :color="message.color"
        variant="light-outline"
        size="small"
      >
        {{ message.asSomeone }}
      </Tag>
    </div>
    <Reasoning
      v-if="message.from === 'assistant' && message.reasoning"
      :is-streaming="message.reasoning.isStreaming"
    >
      <ReasoningTrigger></ReasoningTrigger>
      <ReasoningContent :content="message.reasoning.content" class="mine-reason-content" />
    </Reasoning>

    <MessageContent
      v-if="!message.reasoning || !message.reasoning.isStreaming"
      class="content-margin"
    >
      <template v-if="message.from === 'user'">
        {{ message.content }}
      </template>
      <MessageResponse
        v-else-if="message.from === 'assistant' && message.content !== ''"
        :content="message.content"
      />
      <Shimmer v-else>Generating your response...</Shimmer>
    </MessageContent>
  </div>
</template>

<style scoped>
.message-container {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: flex-start;
}

.role-message-container {
  height: 32px;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  gap: 8px;
}

.role {
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: #0f172a;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 4px 10px;
}

.message-key {
  font-size: 14px;
  line-height: 20px;
  color: #64748b;
  font-family:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
    monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 520px;
}

.content-margin {
  margin-bottom: 1rem;
}

.mine-reason-content :deep(*) {
  color: #737373 !important;
}
</style>
