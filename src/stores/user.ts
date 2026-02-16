import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface User {
  user_id: number
  username: string
  email: string
  theme?: string
  created_at: string
  updated_at: string
}

export const useUserStore = defineStore(
  'user',
  () => {
    const user = ref<User | null>(null)
    const isLoggedIn = ref(false)

    const setUser = (userData: User) => {
      user.value = userData
      isLoggedIn.value = true
    }

    const clearUser = () => {
      user.value = null
      isLoggedIn.value = false
    }

    return {
      user,
      isLoggedIn,
      setUser,
      clearUser,
    }
  },
  { persist: true },
)
