<template>
  <div 
    class="login-page min-h-screen min-h-[100dvh] bg-gradient-to-b from-blue-400 to-blue-600 flex flex-col"
    :class="{ 'keyboard-visible': isKeyboardVisible }"
  >
    <!-- 顶部导航栏 -->
    <van-nav-bar 
      title="家庭学习记录系统" 
      :left-arrow="false"
      safe-area-inset-top
      class="login-nav-bar"
    />
    
    <!-- 主内容区域 -->
    <div 
      class="flex-1 flex items-center justify-center px-4 py-4 sm:py-6"
      :class="{ 'items-start pt-4': isKeyboardVisible }"
    >
      <div class="login-card bg-white rounded-2xl shadow-xl p-5 sm:p-6 w-full max-w-[380px] sm:max-w-[420px]">
        <!-- Logo -->
        <div class="text-center mb-5 sm:mb-6">
          <div 
            class="login-logo mx-auto bg-blue-500 rounded-full flex items-center justify-center shadow-lg"
            :class="isSmallScreen ? 'w-16 h-16' : 'w-20 h-20'"
          >
            <span :class="isSmallScreen ? 'text-3xl' : 'text-4xl'">📚</span>
          </div>
          <h1 class="login-title text-lg sm:text-xl font-bold text-gray-800 mt-3 sm:mt-4">家庭学习记录</h1>
          <p class="login-subtitle text-xs sm:text-sm text-gray-500 mt-1">记录每一天的学习成长</p>
        </div>

        <!-- 登录表单 -->
        <div class="space-y-4">
          <!-- 用户名输入 -->
          <div class="login-input-wrapper">
            <van-field
              v-model="username"
              label=""
              placeholder="请输入用户名"
              :border="false"
              :size="isSmallScreen ? 'large' : 'large'"
              autocomplete="username"
              @focus="handleInputFocus"
              @blur="handleInputBlur"
              @keyup.enter="handleSubmit"
              class="login-input"
            />
          </div>
          
          <!-- 密码输入 -->
          <div class="login-input-wrapper">
            <van-field
              v-model="password"
              type="password"
              label=""
              placeholder="请输入密码"
              :border="false"
              :size="isSmallScreen ? 'large' : 'large'"
              autocomplete="current-password"
              @focus="handleInputFocus"
              @blur="handleInputBlur"
              @keyup.enter="handleSubmit"
              class="login-input"
            />
          </div>

          <!-- 登录按钮 -->
          <van-button
            type="primary"
            block
            round
            :loading="loading"
            @click="handleSubmit"
            class="login-btn mt-5 sm:mt-6"
            :class="isSmallScreen ? 'h-12 text-base' : 'h-12 sm:h-14 text-base sm:text-lg'"
          >
            {{ loading ? '' : '登 录' }}
          </van-button>

          <!-- 注册链接 -->
          <div class="text-center mt-4 sm:mt-5">
            <span class="text-gray-500 text-sm">还没有账号？</span>
            <span 
              class="text-blue-500 text-sm ml-1 cursor-pointer hover:text-blue-600 active:text-blue-700"
              @click="router.push('/register')"
            >
              立即注册
            </span>
          </div>
        </div>

        <!-- 设备信息提示 -->
        <div v-if="deviceInfo" class="mt-4 pt-3 border-t border-gray-100">
          <div class="flex items-center justify-center gap-2 text-xs text-gray-400">
            <span>{{ deviceInfo.deviceType }}</span>
            <span class="text-gray-300">|</span>
            <span>设备ID: {{ deviceInfo.shortDeviceId }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 使用说明 - 桌面端隐藏 -->
    <div 
      class="login-instructions text-center text-white text-xs opacity-70 px-4 pb-4 sm:pb-6 safe-area-bottom transition-opacity duration-200"
      :class="{ 'opacity-0': isKeyboardVisible }"
    >
      <p class="font-medium">使用说明</p>
      <p class="mt-1 hidden sm:block">每个家庭创建独立账号</p>
      <p class="mt-1 hidden sm:block">学生录入学习记录，家长查看统计</p>
      <p class="mt-1 sm:hidden">学生录入，家长查看</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { 
  login, 
  LoginParams, 
  isSessionExpired, 
  updateSessionActivity, 
  getDeviceId, 
  getCurrentSession,
  getDeviceInfo 
} from '../api/cloudbase'

const router = useRouter()
const loading = ref(false)
const username = ref('')
const password = ref('')

// 屏幕尺寸检测
const isSmallScreen = ref(false)
const isKeyboardVisible = ref(false)

// 设备信息
const deviceInfo = ref<{ deviceType: string; shortDeviceId: string } | null>(null)

// 初始化设备信息
const initDeviceInfo = () => {
  const info = getDeviceInfo()
  deviceInfo.value = info
}

// 屏幕尺寸检测
const checkScreenSize = () => {
  isSmallScreen.value = window.innerWidth < 640
}

// 检测虚拟键盘（通过视口高度变化）
const checkKeyboard = () => {
  const visualHeight = window.visualViewport?.height || window.innerHeight
  const keyboardVisible = window.innerHeight - visualHeight > 150
  isKeyboardVisible.value = keyboardVisible
}

// 处理输入框聚焦
const handleInputFocus = () => {
  isKeyboardVisible.value = true
}

// 处理输入框失焦
const handleInputBlur = () => {
  setTimeout(() => {
    isKeyboardVisible.value = false
  }, 100)
}

onMounted(() => {
  // 检查是否有有效的登录会话
  const userInfo = localStorage.getItem('userInfo')
  if (userInfo && !isSessionExpired()) {
    // 会话有效，自动跳转
    const user = JSON.parse(userInfo)
    if (user.role === 'student') {
      router.replace('/student')
    } else {
      router.replace('/parent')
    }
    return
  } else if (userInfo) {
    // 会话过期，清除
    localStorage.removeItem('userInfo')
  }
  
  // 预填上次登录的用户名
  const lastUsername = localStorage.getItem('lastUsername')
  if (lastUsername) {
    username.value = lastUsername
  }
  
  // 生成/获取设备ID并初始化
  getDeviceId()
  initDeviceInfo()
  
  // 初始化屏幕尺寸
  checkScreenSize()
  
  // 添加事件监听
  window.addEventListener('resize', checkScreenSize)
  window.addEventListener('resize', checkKeyboard)
  window.visualViewport?.addEventListener('resize', checkKeyboard)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkScreenSize)
  window.removeEventListener('resize', checkKeyboard)
  window.visualViewport?.removeEventListener('resize', checkKeyboard)
})

const handleSubmit = async () => {
  if (loading.value) return
  
  if (!username.value.trim()) {
    showToast('请输入用户名')
    return
  }
  if (!password.value.trim()) {
    showToast('请输入密码')
    return
  }
  
  loading.value = true
  try {
    const res = await login({ username: username.value, password: password.value } as LoginParams)
    
    if (res.code === 'SUCCESS') {
      // 保存登录信息
      localStorage.setItem('userInfo', JSON.stringify(res.data))
      localStorage.setItem('login_time', Date.now().toString())
      localStorage.setItem('session_last_active', Date.now().toString())
      localStorage.setItem('lastUsername', username.value)
      
      // 保存设备信息
      const deviceData = getDeviceInfo()
      localStorage.setItem('device_info', JSON.stringify({
        deviceId: deviceData.deviceId,
        deviceType: deviceData.deviceType,
        lastLogin: Date.now()
      }))
      
      // 记录多端登录会话
      recordMultiDeviceSession(res.data)
      
      showToast('登录成功')
      
      if (res.data.role === 'student') {
        router.replace('/student')
      } else {
        router.replace('/parent')
      }
    } else {
      showToast(res.message || '登录失败')
    }
  } catch (error: any) {
    showToast(error.message || '网络错误，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 记录多端登录会话
const recordMultiDeviceSession = (userData: any) => {
  const sessions = JSON.parse(localStorage.getItem('multi_device_sessions') || '{}')
  const deviceId = getDeviceId()
  
  // 更新当前设备的会话
  sessions[deviceId] = {
    userId: userData._id,
    role: userData.role,
    lastActive: Date.now(),
    loginTime: Date.now()
  }
  
  // 清理过期会话（超过7天的）
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  Object.keys(sessions).forEach(key => {
    if (sessions[key].lastActive < sevenDaysAgo) {
      delete sessions[key]
    }
  })
  
  localStorage.setItem('multi_device_sessions', JSON.stringify(sessions))
}
</script>

<style scoped>
/* 响应式容器 */
.login-page {
  overflow-x: hidden;
}

/* 导航栏响应式 */
.login-nav-bar {
  @apply bg-white/95 backdrop-blur-sm;
}

/* 输入框容器 */
.login-input-wrapper {
  @apply bg-gray-50 rounded-xl px-2 py-1;
  border: 1px solid #e5e7eb;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.login-input-wrapper:focus-within {
  border-color: #1989fa;
  box-shadow: 0 0 0 2px rgba(25, 137, 250, 0.1);
}

/* 深度选择器覆盖 vant 默认样式 */
.login-input :deep(.van-field__control) {
  @apply text-base sm:text-lg;
  padding: 12px 8px;
  min-height: 44px;
}

.login-input :deep(.van-field__body) {
  @apply items-center;
}

/* 登录卡片 */
.login-card {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

/* 键盘弹起时优化 */
.login-page.keyboard-visible .login-card {
  transform: scale(0.98);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.keyboard-visible .login-instructions {
  opacity: 0 !important;
}

/* 按钮样式增强 - 触摸友好 */
.login-btn {
  @apply font-semibold;
  min-height: 48px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.login-btn:active {
  transform: scale(0.98);
}

/* 链接触摸效果 */
span.cursor-pointer {
  touch-action: manipulation;
  -webkit-tap-highlight-color: rgba(25, 137, 250, 0.1);
}

/* 响应式字体大小 */
.login-title {
  font-size: clamp(1.125rem, 4vw, 1.25rem);
}

/* 暗色模式支持 */
@media (prefers-color-scheme: dark) {
  .login-card {
    background-color: #262626;
  }
  
  .login-title {
    color: white;
  }
  
  .login-subtitle {
    color: #a3a3a3;
  }
  
  .login-input-wrapper {
    background-color: #3f3f46;
    border-color: #4b5563;
  }
  
  .login-input-wrapper:focus-within {
    border-color: #60a5fa;
  }
  
  .login-input :deep(.van-field__control) {
    color: white;
  }
  
  .login-input :deep(.van-field__control)::placeholder {
    color: #a3a3a3;
  }
}
</style>
