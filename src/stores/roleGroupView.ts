import { defineStore } from 'pinia'
import { ref } from 'vue'

interface Role {
  role_id: string
  role_name: string
  role_design: string
  enable_thinking: boolean
  model_id: string
  speak_order: number | null
  as_someone: string | null
  target: string | null
}

interface GroupViewEnvironment {
  user_id: number
  environment_id: number
  system_prompt?: string
  group_id?: number
  group_name: string
  model_id?: number
  roles?: Role[]
}

export const useRoleGroupViewStore = defineStore(
  'roleGroupView',
  () => {
    const data = ref<GroupViewEnvironment>({
      user_id: 0,
      environment_id: 0,
      group_name: '',
    })

    const setData = (newData: GroupViewEnvironment) => {
      data.value = { ...newData }
    }

    return {
      data,
      setData,
    }
  },
  { persist: true },
)
