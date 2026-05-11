<template>
  <div 
    class="min-h-screen min-h-[100dvh] bg-gray-50 pb-safe"
    :class="{ 'keyboard-visible': isKeyboardVisible }"
  >
    <!-- 顶部导航栏 -->
    <van-nav-bar
      :title="`${userInfo?.familyName || ''} - ${userInfo?.display_name || '学生'} - 学习录入`"
      left-text="退出"
      @click-left="handleLogout"
      class="bg-white shadow-sm"
      safe-area-inset-top
    />

    <!-- 主内容区域 - 响应式布局 -->
    <div class="px-3 sm:px-4 pt-3 sm:pt-4">
      <div class="bg-white rounded-lg sm:rounded-xl shadow-sm p-4 sm:p-6">
        <div class="space-y-4 sm:space-y-5">
          <!-- 学生姓名选择（家庭有多个学生时显示） -->
          <div v-if="familyStudents.length > 1" class="form-field">
            <div class="text-sm text-gray-500 mb-1 sm:mb-2">学生姓名 <span class="text-red-500">*</span></div>
            <van-field
              is-link
              readonly
              clickable
              :model-value="selectedStudentName"
              placeholder="请选择学生"
              @click="showStudentPicker = true"
              size="large"
              class="touch-target form-input"
            />
          </div>

          <!-- 日期选择 -->
          <div class="form-field">
            <div class="text-sm text-gray-500 mb-1 sm:mb-2">日期</div>
            <van-field
              is-link
              readonly
              clickable
              :model-value="selectedDate"
              placeholder="点击选择日期"
              @click="showDatePicker = true"
              size="large"
              class="touch-target form-input"
            />
          </div>

          <!-- 科目选择 -->
          <div class="form-field">
            <div class="text-sm text-gray-500 mb-1 sm:mb-2">科目</div>
            <van-field
              is-link
              readonly
              clickable
              :model-value="selectedSubjectName"
              placeholder="点击选择科目"
              @click="showSubjectPicker = true"
              size="large"
              class="touch-target form-input"
            />
          </div>

          <!-- 科目颜色预览 -->
          <div v-if="selectedSubject" class="mt-2">
            <van-tag :color="getSubjectColor(selectedSubject)" plain>
              {{ selectedSubjectName }}
            </van-tag>
          </div>

          <!-- 课程主题 -->
          <div class="form-field">
            <div class="text-sm text-gray-500 mb-1 sm:mb-2">课程主题</div>
            <van-field
              v-model="topic"
              rows="2"
              autosize
              type="textarea"
              placeholder="今天学习的课程主题是什么？"
              maxlength="200"
              show-word-limit
              size="large"
              @focus="handleInputFocus"
              @blur="handleInputBlur"
              class="form-input"
            />
          </div>

          <!-- 课堂笔记 -->
          <div class="form-field">
            <div class="text-sm text-gray-500 mb-1 sm:mb-2">课堂笔记</div>
            <van-field
              v-model="note"
              rows="3 sm:rows-4"
              autosize
              type="textarea"
              maxlength="2000"
              show-word-limit
              placeholder="记录今天学习的重要内容..."
              size="large"
              @focus="handleInputFocus"
              @blur="handleInputBlur"
              class="form-input"
            />
          </div>

          <!-- 生词记录 -->
          <div class="form-field">
            <div class="text-sm text-gray-500 mb-1 sm:mb-2">生词记录</div>
            <van-field
              v-model="unknownWord"
              rows="2 sm:rows-3"
              autosize
              type="textarea"
              maxlength="1000"
              show-word-limit
              placeholder="记录今天遇到的新单词或不懂的词汇..."
              size="large"
              @focus="handleInputFocus"
              @blur="handleInputBlur"
              class="form-input"
            />
          </div>

          <!-- 提交按钮 -->
          <div class="mt-5 sm:mt-6 px-0 sm:px-2">
            <van-button
              type="primary"
              block
              round
              :loading="loading"
              @click="handleSubmit"
              class="submit-btn text-base sm:text-lg"
            >
              提交学习记录
            </van-button>
          </div>
        </div>
      </div>

      <!-- 科目选择器 -->
      <van-popup v-model:show="showSubjectPicker" position="bottom" round>
        <van-picker
          show-toolbar
          title="选择科目"
          :columns="subjectColumns"
          @confirm="handleSubjectConfirm"
          @cancel="showSubjectPicker = false"
        />
      </van-popup>

      <!-- 学生选择器 -->
      <van-popup v-model:show="showStudentPicker" position="bottom" round>
        <van-picker
          show-toolbar
          title="选择学生"
          :columns="studentColumns"
          @confirm="handleStudentConfirm"
          @cancel="showStudentPicker = false"
        />
      </van-popup>

      <!-- 日期选择器 -->
      <van-popup v-model:show="showDatePicker" position="bottom" round>
        <van-date-picker
          show-toolbar
          title="选择日期"
          :min-date="minDate"
          :max-date="maxDate"
          v-model="currentDate"
          @confirm="handleDateConfirm"
          @cancel="showDatePicker = false"
        />
      </van-popup>
    </div>

    <!-- 底部提示 -->
    <div 
      class="text-center text-gray-400 text-xs mt-4 sm:mt-6 px-4 transition-opacity duration-200"
      :class="{ 'opacity-0': isKeyboardVisible }"
    >
      <p>每日坚持记录，学习进步看得见</p>
    </div>

    <!-- 多端登录状态提示（桌面端显示） -->
    <div class="hidden sm:block fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-3 text-xs text-gray-500">
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 bg-green-500 rounded-full"></span>
        <span>{{ deviceType }} 已登录</span>
      </div>
      <div class="mt-1 text-gray-400">{{ activeDevices }} 个设备在线</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { addRecord, AddRecordParams, getDeviceInfo } from '../api/cloudbase'
import dayjs from 'dayjs'

const router = useRouter()

// 科目配置
const subjects = [
  { text: 'SJ', value: 'SJ', color: '#ee0a24' },
  { text: 'Language', value: 'Language', color: '#07c160' },
  { text: 'Spelling', value: 'Spelling', color: '#1989fa' },
  { text: 'Science', value: 'Science', color: '#7232dd' },
  { text: 'History', value: 'History', color: '#ff976a' },
  { text: 'Arithmetic', value: 'Arithmetic', color: '#00ffff' },
  { text: 'Writing', value: 'Writing', color: '#ff4d6a' }
]

const subjectColumns = subjects.map(s => ({ text: s.text, value: s.value }))

const loading = ref(false)
const showSubjectPicker = ref(false)
const showDatePicker = ref(false)
const showStudentPicker = ref(false)
const selectedSubject = ref('')
const selectedStudentId = ref('')
const selectedDate = ref(dayjs().format('YYYY-MM-DD'))
const currentDate = ref([dayjs().format('YYYY'), dayjs().format('MM'), dayjs().format('DD')])
const topic = ref('')
const note = ref('')
const unknownWord = ref('')

// 屏幕状态
const isKeyboardVisible = ref(false)
const deviceType = ref('桌面端')
const activeDevices = ref(1)

// 家庭学生列表
const familyStudents = ref<Array<{ _id: string, display_name: string }>>([])

// 学生选择器列
const studentColumns = computed(() => {
  return familyStudents.value.map(s => ({ text: s.display_name, value: s._id }))
})

const selectedStudentName = computed(() => {
  const student = familyStudents.value.find(s => s._id === selectedStudentId.value)
  return student?.display_name || ''
})

const minDate = new Date(dayjs().subtract(30, 'day').toDate())
const maxDate = new Date()

const userInfo = ref<any>(null)

// 键盘状态处理
const handleInputFocus = () => {
  isKeyboardVisible.value = true
}

const handleInputBlur = () => {
  setTimeout(() => {
    isKeyboardVisible.value = false
  }, 150)
}

// 更新活跃设备数
const updateActiveDevices = () => {
  try {
    const sessions = JSON.parse(localStorage.getItem('multi_device_sessions') || '{}')
    const now = Date.now()
    // 只计算最近10分钟内有活动的会话
    activeDevices.value = Object.values(sessions).filter(
      (s: any) => now - s.lastActive < 10 * 60 * 1000
    ).length || 1
  } catch {
    activeDevices.value = 1
  }
}

onMounted(() => {
  userInfo.value = JSON.parse(localStorage.getItem('userInfo') || '{}')
  
  // 获取设备类型
  const deviceInfo = getDeviceInfo()
  deviceType.value = deviceInfo.deviceType
  
  loadFamilyStudents()
  updateActiveDevices()
  
  // 每分钟更新一次活跃设备数
  const interval = setInterval(updateActiveDevices, 60000)
  onUnmounted(() => clearInterval(interval))
})

// 获取家庭学生列表
const loadFamilyStudents = () => {
  const mockUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]')
  const userInfoData = userInfo.value
  
  // 筛选同一家庭的所有学生
  const students = mockUsers.filter((u: any) => 
    u.familyId === userInfoData.familyId && u.role === 'student'
  )
  
  familyStudents.value = students.map((s: any) => ({
    _id: s._id,
    display_name: s.display_name
  }))
  
  // 默认选中当前用户（如果是学生）或第一个学生（如果是家长）
  if (userInfoData.role === 'student') {
    selectedStudentId.value = userInfoData._id
  } else if (students.length > 0) {
    selectedStudentId.value = students[0]._id
  }
}

const selectedSubjectName = computed(() => {
  const subject = subjects.find(s => s.value === selectedSubject.value)
  return subject?.text || ''
})

const getSubjectColor = (subject: string) => {
  const subjectConfig = subjects.find(s => s.value === subject)
  return subjectConfig?.color || '#999'
}

const handleLogout = () => {
  showConfirmDialog({
    title: '退出登录',
    message: '确定要退出登录吗？',
    confirmButtonColor: '#1989fa'
  }).then(() => {
    localStorage.removeItem('userInfo')
    router.replace('/login')
  }).catch(() => {})
}

const handleSubjectConfirm = ({ selectedOptions }: any) => {
  selectedSubject.value = selectedOptions[0].value
  showSubjectPicker.value = false
}

const handleStudentConfirm = ({ selectedOptions }: any) => {
  selectedStudentId.value = selectedOptions[0].value
  showStudentPicker.value = false
}

const handleDateConfirm = ({ selectedValues }: any) => {
  selectedDate.value = selectedValues.join('-')
  showDatePicker.value = false
}

const handleSubmit = async () => {
  if (loading.value) return
  
  // 如果有多个学生，必须选择
  if (familyStudents.value.length > 1 && !selectedStudentId.value) {
    showToast('请选择学生')
    return
  }
  if (!selectedDate.value) {
    showToast('请选择日期')
    return
  }
  if (!selectedSubject.value) {
    showToast('请选择科目')
    return
  }
  if (!topic.value.trim()) {
    showToast('请输入课程主题')
    return
  }
  if (!note.value.trim()) {
    showToast('请输入课堂笔记')
    return
  }

  loading.value = true
  try {
    // 获取选中的学生信息
    const selectedStudent = familyStudents.value.find(s => s._id === selectedStudentId.value)
    
    const res = await addRecord({
      date: selectedDate.value,
      subject: selectedSubject.value,
      topic: topic.value.trim(),
      note: note.value.trim(),
      unknown_word: unknownWord.value.trim(),
      photos: [],
      studentId: selectedStudentId.value,
      studentName: selectedStudent?.display_name || userInfo.value?.display_name
    } as AddRecordParams)
    
    if (res.code === 'SUCCESS') {
      showToast('提交成功！')
      selectedSubject.value = ''
      topic.value = ''
      note.value = ''
      unknownWord.value = ''
      currentDate.value = [dayjs().format('YYYY'), dayjs().format('MM'), dayjs().format('DD')]
      selectedDate.value = dayjs().format('YYYY-MM-DD')
    } else {
      showToast(res.message || '提交失败')
    }
  } catch (error: any) {
    showToast(error.message || '网络错误，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* 响应式基础 */
.min-h-screen {
  overflow-x: hidden;
}

/* 表单字段样式 */
.form-field {
  @apply sm:space-y-1;
}

/* 输入框增强 - 移动端友好 */
.form-input {
  @apply rounded-lg;
  min-height: 44px;
}

.form-input :deep(.van-field__control) {
  @apply text-base;
  padding: 10px 12px;
}

.form-input :deep(.van-field__control::placeholder) {
  @apply text-gray-400;
}

/* 触摸目标放大 */
.touch-target {
  min-height: 48px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: rgba(25, 137, 250, 0.05);
}

.touch-target:active {
  @apply bg-gray-50;
}

/* 提交按钮 - 触摸友好 */
.submit-btn {
  @apply font-semibold;
  min-height: 50px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.submit-btn:active:not(.van-button--loading) {
  transform: scale(0.98);
  opacity: 0.9;
}

/* 键盘弹起时的布局调整 */
.keyboard-visible {
  padding-bottom: 0;
}

.keyboard-visible .submit-btn {
  @apply fixed bottom-0 left-0 right-0 rounded-none;
  z-index: 100;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
}

/* 暗色模式支持 */
@media (prefers-color-scheme: dark) {
  .bg-white.rounded-lg,
  .bg-white.rounded-xl {
    background-color: #262626;
  }
  
  .text-gray-500,
  .text-gray-400 {
    color: #a3a3a3;
  }
  
  .form-input :deep(.van-field__control) {
    color: white;
  }
  
  .form-input {
    background-color: #3f3f46;
  }
  
  .touch-target:active {
    background-color: #52525b;
  }
}

/* 平板及以上屏幕 */
@media (min-width: 768px) {
  .keyboard-visible .submit-btn {
    @apply relative static;
    box-shadow: none;
  }
}
</style>
