import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import 'vant/lib/index.css'
import '@vant/touch-emulator'
import './styles/index.css'

// 导入会话管理
import { heartbeat, isSessionExpired, clearSession } from './api/cloudbase'

const app = createApp(App)
app.use(router)

// 全局会话心跳 - 每5分钟更新一次活跃时间
let heartbeatInterval: number | null = null

const startHeartbeat = () => {
  if (heartbeatInterval) return
  
  heartbeatInterval = window.setInterval(() => {
    heartbeat()
  }, 5 * 60 * 1000) // 5分钟
  
  // 页面可见性变化时也更新
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      heartbeat()
      
      // 检查会话是否过期
      if (isSessionExpired()) {
        clearSession()
        window.location.href = '/login'
      }
    }
  })
  
  // 页面卸载前更新
  window.addEventListener('beforeunload', () => {
    heartbeat()
  })
}

const stopHeartbeat = () => {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
}

// 路由切换时管理心跳
router.beforeEach((to, from, next) => {
  // 登录页面不启动心跳
  if (to.path === '/login' || to.path === '/register') {
    stopHeartbeat()
  } else {
    startHeartbeat()
  }
  next()
})

app.mount('#app')

// 启动心跳（如果已在首页）
if (router.currentRoute.value.path !== '/login' && router.currentRoute.value.path !== '/register') {
  startHeartbeat()
}
