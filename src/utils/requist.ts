import axios, { AxiosError } from 'axios'
import type { AxiosInstance, AxiosResponse } from 'axios'
import { useUserStore } from '@/stores/user'
import router from '@/router'
const service: AxiosInstance = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 10000,
})

// 请求拦截器：检查用户是否登录
service.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (
      !userStore.user?.user_id &&
      config.url !== '/user/exist' &&
      config.url !== '/user/login' &&
      config.url !== '/user/register'
    ) {
      router.push('/login')
      return Promise.reject(new Error('未登录'))
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

service.interceptors.response.use(
  (response: AxiosResponse) => {
    if (response.status === 200) {
      const { data } = response
      if (data.code === 200) {
        return data
      }
      throw new Error(data.message || '请求失败')
    }
    throw new Error(response.data?.detail[0].msg || '请求失败')
  },
  (error: AxiosError) => {
    if (error.response) {
      const { data } = error.response as any
      throw new Error(data?.detail[0].msg || '请求失败')
    }
    throw error
  },
)

// Add stream function for handling streaming data using fetch
;(service as any).stream = async (url: string, body?: any) => {
  const response = await fetch(`${service.defaults.baseURL}${url}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }

  const reader = response.body?.getReader()
  const decoder = new TextDecoder()

  if (!reader) {
    throw new Error('Response body is not readable')
  }

  return {
    reader,
    decoder,
    async *[Symbol.asyncIterator]() {
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          yield chunk
        }
      } finally {
        reader.releaseLock()
      }
    },
  }
}

export default service
