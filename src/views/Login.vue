<template>
  <div class="login-container">
    <div class="login-box">
      <img src="@/assets/img/logo.jpg" alt="Logo" class="logo" />
      <h1 class="title">登录或注册</h1>

      <div v-if="step === 1" class="form-section">
        <div v-if="isLoading" class="loading-container">
          <Vue3Lottie
            :animationData="loadingAnimation"
            :loop="true"
            :speed="1.5"
            :height="50"
            :width="50"
          />
        </div>
        <template v-else>
          <div class="input-group">
            <input v-model="email" type="email" placeholder="请输入邮箱" class="input-field" />
          </div>
          <button @click="handleCheckEmail" class="confirm-btn">确认</button>
        </template>
      </div>

      <div v-if="step === 2" class="form-section">
        <div v-if="isLoading" class="loading-container">
          <Vue3Lottie
            :animationData="loadingAnimation"
            :loop="true"
            :speed="1.5"
            :height="50"
            :width="50"
          />
        </div>
        <template v-else>
          <div v-if="isLogin" class="input-group">
            <input
              v-model="password"
              type="password"
              placeholder="请输入密码"
              class="input-field"
            />
          </div>
          <div v-else class="input-group">
            <input
              v-model="password"
              type="password"
              placeholder="请输入密码"
              class="input-field"
            />
            <input
              v-model="confirmPassword"
              type="password"
              placeholder="请确认密码"
              class="input-field"
            />
          </div>
          <button @click="handleSubmit" class="confirm-btn">{{ isLogin ? '登录' : '注册' }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Vue3Lottie } from 'vue3-lottie'
import loadingAnimation from '@/assets/lottie/loading.json'
import service from '@/utils/requist'
import { useUserStore, type User } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const step = ref(1)
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const isLogin = ref(false)
const isLoading = ref(false)
const requestStartTime = ref(0)
const requestEndTime = ref(0)

const setLoading = () => {
  requestStartTime.value = Date.now()
  isLoading.value = true
}

const completeLoading = async () => {
  requestEndTime.value = Date.now()
  const executionTime = requestEndTime.value - requestStartTime.value

  if (executionTime >= 2000) {
    isLoading.value = false
  } else {
    const delay = 2000 - executionTime
    await new Promise((resolve) => {
      setTimeout(() => {
        isLoading.value = false
        resolve(undefined)
      }, delay)
    })
  }
}

const handleCheckEmail = async () => {
  if (!email.value) {
    alert('请输入邮箱')
    return
  }

  try {
    setLoading()
    const response = await service.get('/user/exist', {
      params: { email: email.value },
    })
    await completeLoading()
    isLogin.value = response.data.exists
    step.value = 2
  } catch (error: any) {
    await completeLoading()
    alert(error.message || '检查邮箱失败')
  }
}

const handleSubmit = async () => {
  if (!password.value) {
    alert('请输入密码')
    return
  }

  if (!isLogin.value && password.value !== confirmPassword.value) {
    alert('两次密码不一致')
    return
  }

  try {
    setLoading()
    let userData: User

    if (isLogin.value) {
      // 登录
      const response = await service.post('/user/login', {
        email: email.value,
        password: password.value,
      })
      userData = response.data
    } else {
      // 注册
      const response = await service.post('/user/register', {
        username: email.value.split('@')[0],
        email: email.value,
        password: password.value,
      })
      const userId = response.data
      // 获取用户信息
      const userInfoResponse = await service.get('/user/login-info', {
        params: { user_id: userId },
      })
      userData = userInfoResponse.data
    }
    await completeLoading()
    // 存储用户信息
    userStore.setUser(userData)

    // 跳转到首页
    router.push('/index')
  } catch (error: any) {
    await completeLoading()
    alert(error.message || '操作失败')
  }
}
</script>

<style scoped>
.login-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.login-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  border-radius: 8px;
  width: 400px;
}

.logo {
  width: 380px;
  height: 380px;
  object-fit: contain;
  margin-bottom: 24px;
}

.title {
  font-size: 24px;
  font-weight: 500;
  color: #333333;
  margin: 0 0 40px 0;
}

.form-section {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.input-field {
  width: 100%;
  padding: 12px 16px;
  font-size: 14px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  outline: none;
  transition: border-color 0.2s;
}

.input-field:focus {
  border-color: #333333;
}

.confirm-btn {
  width: 100%;
  padding: 12px;
  font-size: 16px;
  font-weight: 500;
  color: #ffffff;
  background-color: #333333;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.confirm-btn:hover {
  background-color: #000000;
}

.confirm-btn:active {
  background-color: #555555;
}

.loading-container {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 0;
}
</style>
