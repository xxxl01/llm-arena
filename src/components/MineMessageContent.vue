<script setup>
import { MessageContent, MessageResponse } from '@/components/ai-elements/message'
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@/components/ai-elements/reasoning'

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
      <img src="@/assets/svg/deepseek.svg" style="height: 14px; width: 14px;" />
      <div class="message-key">{{ message.role }}</div>
    </div>
    <Reasoning
      v-if="message.from === 'assistant' && message.reasoning"
      :is-streaming="message.reasoning.isStreaming"
    >
      <ReasoningTrigger></ReasoningTrigger>
      <ReasoningContent :content="message.reasoning.content" class="mine-reason-content" />
    </Reasoning>

    <MessageContent class="content-margin">
      <MessageResponse v-if="message.from === 'assistant'" :content="message.content" />
      <template v-else>
        {{ message.content }}
      </template>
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
  margin-left: 4px;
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
