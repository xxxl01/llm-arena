import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSessionStore = defineStore(
  'session',
  () => {
    const activatedSessionId = ref<number | null>(null)

    const setActivatedSessionId = (id: number | null) => {
      activatedSessionId.value = id
    }

    return {
      activatedSessionId,
      setActivatedSessionId,
    }
  },
  {
    persist: true,
  },
)
