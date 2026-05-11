import { createRouter, createWebHistory } from 'vue-router'
import LoginPage from '../pages/LoginPage.vue'
import RegisterPage from '../pages/RegisterPage.vue'
import StudentPage from '../pages/StudentPage.vue'
import ParentPage from '../pages/ParentPage.vue'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginPage
  },
  {
    path: '/register',
    name: 'Register',
    component: RegisterPage
  },
  {
    path: '/student',
    name: 'Student',
    component: StudentPage,
    meta: { requiresAuth: true, role: 'student' }
  },
  {
    path: '/parent',
    name: 'Parent',
    component: ParentPage,
    meta: { requiresAuth: true, role: 'parent' }
  },
  {
    path: '/',
    redirect: () => {
      const userInfo = localStorage.getItem('userInfo')
      if (userInfo) {
        const user = JSON.parse(userInfo)
        return user.role === 'student' ? '/student' : '/parent'
      }
      return '/login'
    }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const userInfo = localStorage.getItem('userInfo')
  const user = userInfo ? JSON.parse(userInfo) : null

  // 注册页面允许访问
  if (to.path === '/register') {
    next()
    return
  }

  // 需要登录的页面
  if (to.meta.requiresAuth && (!user || user.role !== to.meta.role)) {
    next('/login')
    return
  }

  // 已登录用户访问登录页，跳转到对应首页
  if (to.path === '/login' && user) {
    next(user.role === 'student' ? '/student' : '/parent')
    return
  }

  next()
})

export default router
