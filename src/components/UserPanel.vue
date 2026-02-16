<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElDialog, ElButton } from 'element-plus'
import { Input, Form, FormItem, Select, Option, Button, Dialog } from 'tdesign-vue-next'
import { LogOut, Key, User as UserIcon } from 'lucide-vue-next'
import service from '@/utils/requist'
import { useUserStore } from '@/stores/user'
import router from '@/router'

const { user, setUser, clearUser } = useUserStore()

const isLoading = ref(false)
const isEditing = ref(false)
const showPasswordDialog = ref(false)

// User form data
const formData = ref({
  username: '',
  email: '',
  theme: 'light',
  created_at: '',
})

// Password change form
const passwordForm = ref({
  old_password: '',
  new_password: '',
  confirm_password: '',
})

const passwordLoading = ref(false)

// Load user info
async function loadUserInfo() {
  try {
    isLoading.value = true
    const response = await service.get(`/user/${user.user_id}`)
    formData.value = {
      username: response.data.username || '',
      email: response.data.email || '',
      theme: response.data.theme || 'light',
      created_at: response.data.created_at || '',
    }
  } catch (error) {
    console.error('Failed to load user info:', error)
    ElMessage.error(error.message || '加载用户信息失败')
  } finally {
    isLoading.value = false
  }
}

// Update user info
async function handleUpdate() {
  try {
    isLoading.value = true
    await service.put(`/user/${user.user_id}`, {
      username: formData.value.username,
      email: formData.value.email,
      theme: formData.value.theme,
    })
    ElMessage.success('资料更新成功')
    isEditing.value = false
    // Update store
    setUser({
      ...user,
      username: formData.value.username,
      email: formData.value.email,
      theme: formData.value.theme,
    })
  } catch (error) {
    console.error('Failed to update user info:', error)
    ElMessage.error(error.message || '更新失败')
  } finally {
    isLoading.value = false
  }
}

// Cancel edit
function handleCancel() {
  loadUserInfo()
  isEditing.value = false
}

// Open password dialog
function openPasswordDialog() {
  passwordForm.value = {
    old_password: '',
    new_password: '',
    confirm_password: '',
  }
  showPasswordDialog.value = true
}

// Change password
async function handleChangePassword() {
  if (!passwordForm.value.old_password || !passwordForm.value.new_password) {
    ElMessage.error('请填写完整密码信息')
    return
  }
  if (passwordForm.value.new_password !== passwordForm.value.confirm_password) {
    ElMessage.error('两次输入的新密码不一致')
    return
  }
  if (passwordForm.value.new_password.length < 6) {
    ElMessage.error('新密码长度至少6位')
    return
  }

  try {
    passwordLoading.value = true
    await service.post(`/user/${user.user_id}/change-password`, {
      old_password: passwordForm.value.old_password,
      new_password: passwordForm.value.new_password,
    })
    ElMessage.success('密码修改成功')
    showPasswordDialog.value = false
  } catch (error) {
    console.error('Failed to change password:', error)
    ElMessage.error(error.message || '密码修改失败')
  } finally {
    passwordLoading.value = false
  }
}

// Logout
async function handleLogout() {
  try {
    clearUser()
    router.push('/login')
    ElMessage.success('已退出登录')
  } catch (error) {
    console.error('Failed to logout:', error)
    ElMessage.error(error.message || '退出登录失败')
  }
}

// Format date
function formatDate(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onMounted(() => {
  loadUserInfo()
})
</script>

<template>
  <div class="user-panel">
    <div class="panel-header">
      <div class="header-icon">
        <UserIcon :size="24" />
      </div>
      <h2 class="header-title">个人信息</h2>
    </div>

    <div v-if="isLoading" class="loading-container">
      <div class="loading-spinner"></div>
    </div>

    <div v-else class="panel-content">
      <Form :data="formData" label-width="100px" class="user-form">
        <FormItem label="用户名" name="username">
          <Input
            v-model="formData.username"
            :disabled="!isEditing"
            placeholder="请输入用户名"
            class="form-input"
          />
        </FormItem>

        <FormItem label="邮箱" name="email">
          <Input
            v-model="formData.email"
            :disabled="!isEditing"
            placeholder="请输入邮箱"
            class="form-input"
          />
        </FormItem>

        <FormItem label="主题" name="theme">
          <Select
            v-model="formData.theme"
            :disabled="!isEditing"
            placeholder="请选择主题"
            class="form-input"
          >
            <Option value="light">浅色</Option>
            <Option value="dark">深色</Option>
          </Select>
        </FormItem>

        <FormItem label="注册时间" name="created_at">
          <Input :value="formatDate(formData.created_at)" disabled class="form-input" />
        </FormItem>
      </Form>

      <div class="form-actions">
        <template v-if="!isEditing">
          <Button theme="default" @click="isEditing = true"> 编辑资料 </Button>
          <Button theme="default" variant="outline" @click="openPasswordDialog">
            <Key :size="16" style="margin-right: 4px" />
            修改密码
          </Button>
          <Button theme="danger" variant="outline" @click="handleLogout">
            <LogOut :size="16" style="margin-right: 4px" />
            退出登录
          </Button>
        </template>
        <template v-else>
          <Button theme="primary" :loading="isLoading" @click="handleUpdate"> 保存 </Button>
          <Button theme="default" @click="handleCancel"> 取消 </Button>
        </template>
      </div>
    </div>

    <!-- Password Change Dialog -->
    <Dialog
      v-model:visible="showPasswordDialog"
      header="修改密码"
      width="400px"
      :confirm-btn="{
        content: '确认',
        theme: 'primary',
        loading: passwordLoading,
      }"
      :cancel-btn="{ content: '取消' }"
      @confirm="handleChangePassword"
      @cancel="showPasswordDialog = false"
    >
      <Form :data="passwordForm" label-width="80px">
        <FormItem label="旧密码" name="old_password">
          <Input
            v-model="passwordForm.old_password"
            type="password"
            placeholder="请输入旧密码"
            clearable
          />
        </FormItem>
        <FormItem label="新密码" name="new_password">
          <Input
            v-model="passwordForm.new_password"
            type="password"
            placeholder="请输入新密码（至少6位）"
            clearable
          />
        </FormItem>
        <FormItem label="确认密码" name="confirm_password">
          <Input
            v-model="passwordForm.confirm_password"
            type="password"
            placeholder="请再次输入新密码"
            clearable
          />
        </FormItem>
      </Form>
    </Dialog>
  </div>
</template>

<style scoped>
.user-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #ffffff;
  color: #000000;
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e5e5;
}

.header-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background-color: #f5f5f5;
  color: #000000;
}

.header-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #000000;
}

.loading-container {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 2px solid #e5e5e5;
  border-top-color: #000000;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.panel-content {
  display: flex;
  flex-direction: column;
  padding: 24px;
  gap: 24px;
  overflow-y: auto;
}

.user-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-input {
  width: 100%;
}

.form-input :deep(.t-input) {
  background-color: #ffffff;
  border-color: #d9d9d9;
  color: #000000;
}

.form-input :deep(.t-input:hover) {
  border-color: #000000;
}

.form-input :deep(.t-input:focus) {
  border-color: #000000;
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.1);
}

.form-input :deep(.t-input[disabled]) {
  background-color: #f5f5f5;
  color: #999999;
  cursor: not-allowed;
}

.form-actions {
  display: flex;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid #e5e5e5;
}

.form-actions :deep(.t-button) {
  border-color: #d9d9d9;
  color: #000000;
}

.form-actions :deep(.t-button:hover) {
  border-color: #000000;
  background-color: #f5f5f5;
}

.form-actions :deep(.t-button--primary) {
  background-color: #000000;
  border-color: #000000;
  color: #ffffff;
}

.form-actions :deep(.t-button--primary:hover) {
  background-color: #333333;
  border-color: #333333;
}

.form-actions :deep(.t-button--danger) {
  background-color: #ffffff;
  border-color: #ff4d4f;
  color: #ff4d4f;
}

.form-actions :deep(.t-button--danger:hover) {
  background-color: #fff1f0;
  border-color: #ff4d4f;
}
</style>
