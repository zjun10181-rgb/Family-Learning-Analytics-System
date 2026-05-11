<template>
  <div class="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600">
    <van-nav-bar 
      :title="currentStep === 0 ? '创建家庭' : currentStep === 1 ? '添加成员' : '注册成功'" 
      left-text="返回"
      left-arrow
      @click-left="handleBack"
    />
    
    <div class="px-4 pt-6">
      <!-- 步骤指示器 -->
      <van-steps :current="currentStep" class="mb-6">
        <van-step>创建家庭</van-step>
        <van-step>添加成员</van-step>
        <van-step>完成</van-step>
      </van-steps>

      <!-- 步骤1：创建家庭 -->
      <div v-if="currentStep === 0" class="bg-white rounded-lg shadow-lg p-6">
        <div class="text-center mb-6">
          <div class="w-16 h-16 mx-auto bg-orange-500 rounded-full flex items-center justify-center">
            <span class="text-2xl">🏠</span>
          </div>
          <h2 class="text-lg font-bold text-gray-800 mt-4">创建家庭</h2>
          <p class="text-sm text-gray-500 mt-1">为您的家庭创建一个专属空间</p>
        </div>

        <div class="space-y-4">
          <van-field
            v-model="familyName"
            label="家庭名称"
            placeholder="例如：张家、李家、小明家"
            :border="true"
          />
          
          <van-field
            v-model="familyPassword"
            type="password"
            label="家庭密码"
            placeholder="设置家庭管理密码"
            :border="true"
          />

          <van-field
            v-model="confirmPassword"
            type="password"
            label="确认密码"
            placeholder="再次输入密码"
            :border="true"
          />

          <van-button
            type="primary"
            block
            round
            :loading="loading"
            @click="handleCreateFamily"
            class="h-12 text-base font-medium mt-4"
          >
            下一步
          </van-button>
        </div>
      </div>

      <!-- 步骤2：添加家庭成员 -->
      <div v-if="currentStep === 1" class="space-y-4">
        <!-- 已添加的成员列表 -->
        <div v-if="familyMembers.length > 0" class="bg-white rounded-lg shadow-lg p-4 mb-4">
          <div class="text-sm text-gray-500 mb-3">已添加成员 ({{ familyMembers.length }})</div>
          <div class="space-y-2">
            <div 
              v-for="(member, index) in familyMembers" 
              :key="index"
              class="flex items-center justify-between bg-gray-50 rounded-lg p-3"
            >
              <div class="flex items-center gap-3">
                <div 
                  class="w-10 h-10 rounded-full flex items-center justify-center"
                  :class="member.role === 'student' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'"
                >
                  <span>{{ member.role === 'student' ? '👨‍🎓' : '👨‍👩‍👧' }}</span>
                </div>
                <div>
                  <div class="font-medium text-gray-800">{{ member.displayName }}</div>
                  <div class="text-xs text-gray-500">{{ member.role === 'student' ? '学生' : '家长' }}</div>
                </div>
              </div>
              <van-icon name="close" class="text-gray-400" @click="removeMember(index)" />
            </div>
          </div>
        </div>

        <!-- 当前正在添加的成员表单 -->
        <div class="bg-white rounded-lg shadow-lg p-6">
          <div class="text-center mb-4">
            <h2 class="text-lg font-bold text-gray-800">
              {{ familyMembers.length === 0 ? '添加家庭成员' : '继续添加成员' }}
            </h2>
            <p class="text-sm text-gray-500 mt-1">
              {{ familyMembers.length === 0 ? '请至少添加一名学生或家长' : '可继续添加更多成员' }}
            </p>
          </div>

          <div class="space-y-4">
            <!-- 角色选择（放在最上面，更醒目） -->
            <div>
              <div class="text-sm text-gray-500 mb-3">选择您的身份</div>
              <van-radio-group v-model="currentMember.role" direction="horizontal" class="flex gap-2">
                <div 
                  class="flex-1 p-4 border-2 rounded-lg cursor-pointer transition-all"
                  :class="currentMember.role === 'student' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50'"
                  @click="currentMember.role = 'student'"
                >
                  <div class="text-center">
                    <div class="text-2xl mb-1">👨‍🎓</div>
                    <van-radio name="student" icon-size="16px" class="flex justify-center">我是学生</van-radio>
                  </div>
                </div>
                <div 
                  class="flex-1 p-4 border-2 rounded-lg cursor-pointer transition-all"
                  :class="currentMember.role === 'parent' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 bg-gray-50'"
                  @click="currentMember.role = 'parent'"
                >
                  <div class="text-center">
                    <div class="text-2xl mb-1">👨‍👩‍👧</div>
                    <van-radio name="parent" icon-size="16px" class="flex justify-center">我是家长</van-radio>
                  </div>
                </div>
              </van-radio-group>
            </div>

            <van-field
              v-model="currentMember.displayName"
              label="显示名称"
              :placeholder="currentMember.role === 'student' ? '例如：小明' : '例如：妈妈、爸爸'"
              :border="true"
            />

            <van-field
              v-model="currentMember.username"
              label="用户名"
              placeholder="设置登录用户名"
              :border="true"
            />
            
            <van-field
              v-model="currentMember.password"
              type="password"
              label="密码"
              placeholder="设置登录密码"
              :border="true"
            />

            <van-field
              v-model="currentMember.displayName"
              label="显示名称"
              placeholder="例如：小明、妈妈、爸爸"
              :border="true"
            />

            <van-button 
              type="primary" 
              block 
              :loading="loading" 
              @click="handleAddMember"
              class="h-12 text-base"
            >
              {{ familyMembers.length === 0 ? '添加并继续' : '继续添加' }}
            </van-button>

            <div class="flex gap-2 mt-2">
              <van-button 
                v-if="familyMembers.length > 0" 
                type="success" 
                block 
                :loading="loading" 
                @click="handleFinishAdding"
                class="flex-1"
              >
                完成注册
              </van-button>
              <van-button 
                v-if="familyMembers.length > 0" 
                block 
                @click="handleFinishAdding"
                class="flex-1"
              >
                {{ familyMembers.length === 0 ? '上一步' : '暂不添加' }}
              </van-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 步骤3：完成 -->
      <div v-if="currentStep === 2" class="bg-white rounded-lg shadow-lg p-6">
        <div class="text-center mb-6">
          <div class="w-20 h-20 mx-auto bg-green-500 rounded-full flex items-center justify-center">
            <span class="text-4xl">🎉</span>
          </div>
          <h2 class="text-xl font-bold text-gray-800 mt-4">注册成功！</h2>
          <p class="text-sm text-gray-500 mt-2">欢迎加入家庭学习记录系统</p>
        </div>

        <div class="bg-gray-50 rounded-lg p-4 mb-6">
          <div class="text-sm text-gray-500 mb-2">家庭信息</div>
          <div class="text-base font-medium text-gray-800 mb-3">{{ familyName }}</div>
          
          <div class="text-sm text-gray-500 mb-2">已添加成员 ({{ familyMembers.length }})</div>
          <div class="space-y-2">
            <div 
              v-for="(member, index) in familyMembers" 
              :key="index"
              class="flex items-center gap-2 text-sm"
            >
              <span class="text-gray-600">{{ member.displayName }}</span>
              <span class="text-gray-400">-</span>
              <span class="text-gray-500">{{ member.role === 'student' ? '学生' : '家长' }}</span>
            </div>
          </div>
        </div>

        <van-button type="primary" block round @click="goToLogin" class="h-12 text-base">
          立即登录
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { register, RegisterParams } from '../api/cloudbase'

const router = useRouter()
const loading = ref(false)
const currentStep = ref(0)

// 家庭信息
const familyName = ref('')
const familyPassword = ref('')
const confirmPassword = ref('')

// 家庭成员列表
const familyMembers = ref<Array<{
  username: string
  password: string
  role: 'student' | 'parent'
  displayName: string
}>>([])

// 当前正在添加的成员
const currentMember = ref({
  username: '',
  password: '',
  role: 'student' as 'student' | 'parent',
  displayName: ''
})

const handleCreateFamily = () => {
  if (!familyName.value.trim()) {
    showToast('请输入家庭名称')
    return
  }
  if (!familyPassword.value.trim()) {
    showToast('请输入家庭密码')
    return
  }
  if (familyPassword.value !== confirmPassword.value) {
    showToast('两次密码输入不一致')
    return
  }
  if (familyPassword.value.length < 6) {
    showToast('密码至少6位')
    return
  }
  
  currentStep.value = 1
}

const handleAddMember = () => {
  if (!currentMember.value.username.trim()) {
    showToast('请输入用户名')
    return
  }
  if (!currentMember.value.password.trim()) {
    showToast('请输入密码')
    return
  }
  if (!currentMember.value.displayName.trim()) {
    showToast('请输入显示名称')
    return
  }
  if (currentMember.value.password.length < 6) {
    showToast('密码至少6位')
    return
  }

  // 检查用户名是否重复
  if (familyMembers.value.some(m => m.username === currentMember.value.username.trim())) {
    showToast('用户名已存在')
    return
  }

  // 添加到成员列表
  familyMembers.value.push({
    username: currentMember.value.username.trim(),
    password: currentMember.value.password,
    role: currentMember.value.role,
    displayName: currentMember.value.displayName.trim()
  })

  // 清空当前输入
  currentMember.value = {
    username: '',
    password: '',
    role: 'student',
    displayName: ''
  }

  showToast('成员添加成功')
}

const removeMember = (index: number) => {
  familyMembers.value.splice(index, 1)
}

const handleFinishAdding = async () => {
  // 如果有当前正在输入的成员，先添加
  if (currentMember.value.username.trim() || currentMember.value.displayName.trim()) {
    handleAddMember()
    return
  }

  // 至少需要一个成员
  if (familyMembers.value.length === 0) {
    showConfirmDialog({
      title: '提示',
      message: '您还没有添加任何成员，是否跳过并完成注册？',
      confirmButtonText: '完成注册',
      cancelButtonText: '继续添加'
    }).then(() => {
      // 用户确认完成
      performRegistration([])
    }).catch(() => {
      // 用户取消，继续添加
    })
    return
  }

  performRegistration(familyMembers.value)
}

const performRegistration = async (members: typeof familyMembers.value) => {
  loading.value = true
  try {
    // 批量注册所有成员
    for (const member of members) {
      const res = await register({
        familyName: familyName.value.trim(),
        familyPassword: familyPassword.value,
        username: member.username,
        password: member.password,
        role: member.role,
        displayName: member.displayName
      })

      if (res.code !== 'SUCCESS') {
        showToast(`注册失败：${member.displayName} - ${res.message || '未知错误'}`)
        return
      }
    }

    currentStep.value = 2
  } catch (error: any) {
    showToast(error.message || '网络错误，请稍后重试')
  } finally {
    loading.value = false
  }
}

const handleBack = () => {
  if (currentStep.value === 1) {
    showConfirmDialog({
      title: '确认返回',
      message: '返回将清空已添加的成员信息，是否继续？',
      confirmButtonText: '确定返回',
      cancelButtonText: '取消'
    }).then(() => {
      router.back()
    }).catch(() => {
      // 取消返回
    })
  } else {
    router.back()
  }
}

const goToLogin = () => {
  // 预填第一个用户名，方便登录
  if (familyMembers.value.length > 0) {
    localStorage.setItem('lastUsername', familyMembers.value[0].username)
  }
  router.replace('/login')
}
</script>
