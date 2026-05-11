<template>
  <div 
    class="min-h-screen min-h-[100dvh] bg-gray-100 pb-safe"
    :class="{ 'keyboard-visible': isKeyboardVisible }"
  >
    <van-nav-bar
      :title="`${userInfo?.familyName || ''} - ${userInfo?.display_name || '家长'} - 学习看板`"
      left-text="退出"
      right-text="筛选"
      @click-left="handleLogout"
      @click-right="showFilterPopup = true"
      class="bg-white shadow-sm"
      safe-area-inset-top
    />

    <!-- 筛选条件显示 -->
    <div v-if="filterSubject || filterDateRange || filterStudentId" class="bg-white px-3 py-2 flex items-center gap-2 flex-wrap">
      <van-tag v-if="filterStudentId" type="primary" closable @close="clearStudentFilter">
        {{ getStudentName(filterStudentId) }}
      </van-tag>
      <van-tag v-if="filterSubject" type="primary" closable @close="clearSubjectFilter">
        {{ getSubjectName(filterSubject) }}
      </van-tag>
      <van-tag v-if="filterDateRange" type="primary" closable @close="clearDateFilter">
        {{ filterDateRange[0] }} ~ {{ filterDateRange[1] }}
      </van-tag>
      <van-button size="small" plain hairline class="ml-auto" @click="clearFilters">
        清除筛选
      </van-button>
    </div>

    <!-- 统计信息 - 响应式 -->
    <div class="bg-white mx-3 mt-3 p-4 rounded-lg shadow-sm">
      <van-row :gutter="16">
        <van-col :span="8">
          <div class="text-center">
            <div class="stat-number text-2xl font-bold text-blue-500">{{ total }}</div>
            <div class="text-xs text-gray-500 mt-1">总记录数</div>
          </div>
        </van-col>
        <van-col :span="8">
          <div class="text-center border-l border-gray-200">
            <div class="stat-number text-2xl font-bold text-green-500">{{ records.length }}</div>
            <div class="text-xs text-gray-500 mt-1">当前显示</div>
          </div>
        </van-col>
        <van-col :span="8">
          <div class="text-center border-l border-gray-200">
            <van-badge :content="filterSubject ? '已筛选' : '全部'" :color="filterSubject ? '#07c160' : '#1989fa'">
              <div class="w-8 h-8 bg-gray-100 rounded"></div>
            </van-badge>
            <div class="text-xs text-gray-500 mt-1">筛选状态</div>
          </div>
        </van-col>
      </van-row>
    </div>

    <!-- 记录列表 -->
    <div class="px-3 mt-3">
      <!-- 移动端卡片视图 -->
      <div v-if="isSmallScreen" class="space-y-2">
        <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
          <div v-if="records.length === 0 && !loading" class="bg-white py-10 text-center rounded-lg">
            <van-empty description="暂无学习记录" />
          </div>
          <div v-else>
            <div
              v-for="record in records"
              :key="record._id"
              @click="showRecordDetail(record)"
              class="record-card bg-white rounded-lg p-3 shadow-sm mb-2 cursor-pointer active:bg-gray-50"
            >
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-2">
                  <span class="text-gray-600 text-sm">
                    {{ record.date ? dayjs(record.date).format('MM-DD') : dayjs(record.create_time).format('MM-DD') }}
                  </span>
                  <span class="text-xs text-gray-400">
                    {{ dayjs(record.create_time).format('HH:mm') }}
                  </span>
                </div>
                <van-tag :color="getSubjectColor(record.subject)" plain size="small">
                  {{ record.subject }}
                </van-tag>
              </div>
              <div class="flex items-center gap-2 mb-1">
                <span class="text-blue-600 text-xs font-medium">{{ record.display_name }}</span>
              </div>
              <div class="text-gray-800 text-sm font-medium truncate">{{ record.topic }}</div>
              <div class="text-gray-500 text-xs mt-1 truncate">{{ record.note }}</div>
              <div v-if="record.unknown_word" class="text-orange-500 text-xs mt-1">
                生词: {{ record.unknown_word.slice(0, 20) }}...
              </div>
            </div>
          </div>
          
          <!-- 加载更多 -->
          <div v-if="hasMore" class="text-center py-3">
            <van-button size="small" :loading="loading" @click="onLoadMore" plain>
              加载更多
            </van-button>
          </div>
          <div v-else-if="records.length > 0" class="text-center py-3 text-gray-400 text-sm">
            已加载全部 {{ total }} 条记录
          </div>
        </van-pull-refresh>
      </div>

      <!-- 平板/桌面端表格视图 -->
      <div v-else class="bg-white rounded-lg shadow-sm overflow-hidden">
        <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
          <!-- 表头 -->
          <div class="bg-gray-100 rounded-t-lg">
            <van-row class="py-3 px-3 font-medium text-sm bg-gray-100">
              <van-col span="5">日期</van-col>
              <van-col span="4">学生</van-col>
              <van-col span="3">科目</van-col>
              <van-col span="6">课程主题</van-col>
              <van-col span="6">笔记摘要</van-col>
            </van-row>
          </div>
          
          <div v-if="records.length === 0 && !loading" class="py-10 text-center">
            <van-empty description="暂无学习记录" />
          </div>
          
          <div
            v-for="(record, index) in records"
            :key="record._id"
            @click="showRecordDetail(record)"
            class="record-list-item border-b border-gray-100 py-3 px-3 cursor-pointer hover:bg-gray-50 active:bg-gray-100"
          >
            <van-row class="items-center text-sm">
              <van-col span="5">
                <div class="text-gray-600">
                  {{ record.date ? dayjs(record.date).format('MM-DD') : dayjs(record.create_time).format('MM-DD') }}
                </div>
                <div class="text-xs text-gray-400">
                  {{ dayjs(record.create_time).format('HH:mm') }}
                </div>
              </van-col>
              <van-col span="4">
                <div class="text-blue-600 text-xs font-medium truncate">
                  {{ record.display_name }}
                </div>
              </van-col>
              <van-col span="3">
                <van-tag :color="getSubjectColor(record.subject)" plain class="text-xs">
                  {{ record.subject }}
                </van-tag>
              </van-col>
              <van-col span="6">
                <div class="text-gray-800 truncate" :title="record.topic">
                  {{ record.topic }}
                </div>
              </van-col>
              <van-col span="6">
                <div class="text-gray-500 text-xs truncate" :title="record.note">
                  {{ record.note }}
                </div>
              </van-col>
            </van-row>
            <div v-if="record.unknown_word" class="mt-1 text-xs text-orange-500">
              生词: {{ record.unknown_word.slice(0, 30) }}...
            </div>
          </div>

          <!-- 加载更多 -->
          <div v-if="hasMore" class="text-center py-3">
            <van-button size="small" :loading="loading" @click="onLoadMore" plain>
              加载更多
            </van-button>
          </div>
          <div v-else-if="records.length > 0" class="text-center py-3 text-gray-400 text-sm">
            已加载全部 {{ total }} 条记录
          </div>
        </van-pull-refresh>
      </div>
    </div>

    <!-- 筛选弹窗 -->
    <van-popup v-model:show="showFilterPopup" position="bottom" round :style="{ height: '70%' }">
      <div class="p-4 flex flex-col h-full">
        <div class="flex items-center justify-between mb-4">
          <div class="font-bold text-lg">筛选条件</div>
          <van-icon name="cross" size="20" @click="showFilterPopup = false" />
        </div>
        
        <div class="flex-1 space-y-4 overflow-auto">
          <!-- 学生姓名筛选（多个学生时显示） -->
          <div v-if="familyStudents.length > 1">
            <div class="text-sm text-gray-500 mb-2">学生姓名</div>
            <van-picker
              :columns="studentColumns"
              :model-value="filterStudentId ? [filterStudentId] : ['']"
              @change="onStudentChange"
            />
          </div>

          <div>
            <div class="text-sm text-gray-500 mb-2">科目筛选</div>
            <van-picker
              :columns="subjectColumns"
              :model-value="[filterSubject]"
              @change="onSubjectChange"
            />
          </div>

          <div>
            <div class="text-sm text-gray-500 mb-3">日期范围</div>
            <div class="flex gap-2 items-center">
              <van-field
                v-model="startDateText"
                readonly
                clickable
                placeholder="开始日期"
                @click="showStartDatePicker = true"
                class="flex-1"
                input-align="center"
              />
              <span class="text-gray-400 px-2">至</span>
              <van-field
                v-model="endDateText"
                readonly
                clickable
                placeholder="结束日期"
                @click="showEndDatePicker = true"
                class="flex-1"
                input-align="center"
              />
            </div>
          </div>
        </div>

        <div class="flex gap-3 pt-4 border-t border-gray-200">
          <van-button block @click="clearFilters" class="flex-1">清除</van-button>
          <van-button type="primary" block @click="showFilterPopup = false" class="flex-1">确定</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 开始日期选择 -->
    <van-popup v-model:show="showStartDatePicker" position="bottom" round>
      <van-date-picker
        show-toolbar
        title="选择开始日期"
        v-model="currentStartDate"
        :min-date="minDate"
        :max-date="maxDate"
        @confirm="handleStartDateConfirm"
        @cancel="showStartDatePicker = false"
      />
    </van-popup>

    <!-- 结束日期选择 -->
    <van-popup v-model:show="showEndDatePicker" position="bottom" round>
      <van-date-picker
        show-toolbar
        title="选择结束日期"
        v-model="currentEndDate"
        :min-date="minDate"
        :max-date="maxDate"
        @confirm="handleEndDateConfirm"
        @cancel="showEndDatePicker = false"
      />
    </van-popup>

    <!-- 记录详情弹窗 -->
    <van-popup v-model:show="showDetailPopup" position="bottom" round :style="{ height: '80%' }">
      <div v-if="selectedRecord" class="p-4 h-full overflow-auto">
        <div class="flex items-center justify-between mb-4">
          <div class="font-bold text-lg">学习记录详情</div>
          <van-tag :color="getSubjectColor(selectedRecord.subject)">
            {{ selectedRecord.subject }}
          </van-tag>
        </div>

        <div class="space-y-4">
          <div>
            <div class="text-sm text-gray-500">日期</div>
            <div class="text-base">
              {{ selectedRecord.date ? dayjs(selectedRecord.date).format('YYYY-MM-DD') : dayjs(selectedRecord.create_time).format('YYYY-MM-DD HH:mm') }}
            </div>
          </div>

          <div>
            <div class="text-sm text-gray-500">学生姓名</div>
            <div class="text-base">{{ selectedRecord.display_name }}</div>
          </div>

          <div>
            <div class="text-sm text-gray-500">课程主题</div>
            <div class="text-base">{{ selectedRecord.topic }}</div>
          </div>

          <div>
            <div class="text-sm text-gray-500">课堂笔记</div>
            <div class="text-base bg-gray-50 p-3 rounded whitespace-pre-wrap">
              {{ selectedRecord.note }}
            </div>
          </div>

          <div v-if="selectedRecord.unknown_word">
            <div class="text-sm text-gray-500">生词记录</div>
            <div class="text-base bg-orange-50 p-3 rounded whitespace-pre-wrap">
              {{ selectedRecord.unknown_word }}
            </div>
          </div>
        </div>

        <van-button type="primary" block class="mt-6" @click="showDetailPopup = false">
          关闭
        </van-button>
      </div>
    </van-popup>

    <!-- 桌面端设备信息 -->
    <div class="hidden sm:block fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-3 text-xs text-gray-500 z-50">
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 bg-green-500 rounded-full"></span>
        <span>{{ deviceType }} 已登录</span>
      </div>
      <div class="mt-1 text-gray-400">{{ activeDevices }} 个设备在线</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog } from 'vant'
import { getRecords, GetRecordsParams, LearningRecord, getDeviceInfo } from '../api/cloudbase'
import dayjs from 'dayjs'

const router = useRouter()

// 屏幕尺寸和键盘状态检测
const isSmallScreen = ref(false)
const isKeyboardVisible = ref(false)
const deviceType = ref('桌面端')
const activeDevices = ref(1)

const checkScreenSize = () => {
  isSmallScreen.value = window.innerWidth < 640
}

const checkKeyboard = () => {
  const visualHeight = window.visualViewport?.height || window.innerHeight
  isKeyboardVisible.value = window.innerHeight - visualHeight > 150
}

// 更新活跃设备数
const updateActiveDevices = () => {
  try {
    const sessions = JSON.parse(localStorage.getItem('multi_device_sessions') || '{}')
    const now = Date.now()
    activeDevices.value = Object.values(sessions).filter(
      (s: any) => now - s.lastActive < 10 * 60 * 1000
    ).length || 1
  } catch {
    activeDevices.value = 1
  }
}

// 科目配置
const subjects = [
  { text: '全部科目', value: '' },
  { text: 'SJ', value: 'SJ', color: '#ee0a24' },
  { text: 'Language', value: 'Language', color: '#07c160' },
  { text: 'Spelling', value: 'Spelling', color: '#1989fa' },
  { text: 'Science', value: 'Science', color: '#7232dd' },
  { text: 'History', value: 'History', color: '#ff976a' },
  { text: 'Arithmetic', value: 'Arithmetic', color: '#00ffff' },
  { text: 'Writing', value: 'Writing', color: '#ff4d6a' }
]

const subjectColumns = subjects.map(s => ({ text: s.text, value: s.value }))

const PAGE_SIZE = 20

const records = ref<LearningRecord[]>([])
const loading = ref(false)
const refreshing = ref(false)
const total = ref(0)
const page = ref(1)
const hasMore = ref(true)

// 学生筛选
const familyStudents = ref<Array<{ _id: string, display_name: string }>>([])
const filterStudentId = ref('')
const filterSubject = ref('')
const filterDateRange = ref<[string, string] | null>(null)

// 学生选择器列
const studentColumns = computed(() => {
  return [
    { text: '全部学生', value: '' },
    ...familyStudents.value.map(s => ({ text: s.display_name, value: s._id }))
  ]
})

const showFilterPopup = ref(false)
const showStartDatePicker = ref(false)
const showEndDatePicker = ref(false)
const showDetailPopup = ref(false)
const selectedRecord = ref<LearningRecord | null>(null)

const minDate = new Date(dayjs().subtract(365, 'day').toDate())
const maxDate = new Date()

const startDateText = ref('')
const endDateText = ref('')
const currentStartDate = ref([dayjs().format('YYYY'), dayjs().format('MM'), dayjs().format('DD')])
const currentEndDate = ref([dayjs().format('YYYY'), dayjs().format('MM'), dayjs().format('DD')])

const userInfo = ref<any>(null)

// 设备信息更新定时器
let deviceUpdateTimer: number | null = null

onMounted(() => {
  // 获取设备信息
  const deviceInfoData = getDeviceInfo()
  deviceType.value = deviceInfoData.deviceType
  
  // 初始化屏幕和键盘检测
  checkScreenSize()
  checkKeyboard()
  window.addEventListener('resize', checkScreenSize)
  window.addEventListener('resize', checkKeyboard)
  window.visualViewport?.addEventListener('resize', checkKeyboard)
  
  // 更新活跃设备
  updateActiveDevices()
  deviceUpdateTimer = window.setInterval(updateActiveDevices, 60000)
  
  // 加载用户数据
  userInfo.value = JSON.parse(localStorage.getItem('userInfo') || '{}')
  loadStudents()
  loadData(true)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkScreenSize)
  window.removeEventListener('resize', checkKeyboard)
  window.visualViewport?.removeEventListener('resize', checkKeyboard)
  if (deviceUpdateTimer) {
    clearInterval(deviceUpdateTimer)
  }
})

// 获取家庭学生列表
const loadStudents = () => {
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
}

const loadData = async (resetPage = false) => {
  const currentPage = resetPage ? 1 : page.value
  
  loading.value = true
  try {
    const params: GetRecordsParams = {
      page: currentPage,
      pageSize: PAGE_SIZE,
      subject: filterSubject.value || undefined,
      startDate: filterDateRange.value?.[0],
      endDate: filterDateRange.value?.[1],
      studentId: filterStudentId.value || undefined
    }
    
    const res = await getRecords(params)
    
    if (res.code === 'SUCCESS') {
      if (resetPage) {
        records.value = res.data.records
      } else {
        records.value = [...records.value, ...res.data.records]
      }
      total.value = res.data.total
      hasMore.value = res.data.records.length === PAGE_SIZE
      page.value = currentPage + 1
    }
  } catch (error) {
    console.error('Load records error:', error)
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

const onRefresh = () => {
  refreshing.value = true
  loadData(true)
}

const onLoadMore = () => {
  if (!loading.value && hasMore.value) {
    loadData(false)
  }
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

const getSubjectColor = (subject: string) => {
  const subjectConfig = subjects.find(s => s.value === subject)
  return subjectConfig?.color || '#999'
}

const getSubjectName = (subject: string) => {
  return subjects.find(s => s.value === subject)?.text || subject
}

const getStudentName = (studentId: string) => {
  const student = familyStudents.value.find(s => s._id === studentId)
  return student?.display_name || studentId
}

const showRecordDetail = (record: LearningRecord) => {
  selectedRecord.value = record
  showDetailPopup.value = true
}

const onStudentChange = ({ selectedOptions }: any) => {
  filterStudentId.value = selectedOptions[0].value
}

const onSubjectChange = ({ selectedOptions }: any) => {
  filterSubject.value = selectedOptions[0].value
}

const handleStartDateConfirm = ({ selectedValues }: any) => {
  startDateText.value = selectedValues.join('-')
  showStartDatePicker.value = false
  updateDateRange()
}

const handleEndDateConfirm = ({ selectedValues }: any) => {
  endDateText.value = selectedValues.join('-')
  showEndDatePicker.value = false
  updateDateRange()
}

const updateDateRange = () => {
  if (startDateText.value && endDateText.value) {
    filterDateRange.value = [startDateText.value, endDateText.value]
    loadData(true)
  }
}

const clearSubjectFilter = () => {
  filterSubject.value = ''
  loadData(true)
}

const clearStudentFilter = () => {
  filterStudentId.value = ''
  loadData(true)
}

const clearDateFilter = () => {
  filterDateRange.value = null
  startDateText.value = ''
  endDateText.value = ''
  loadData(true)
}

const clearFilters = () => {
  filterStudentId.value = ''
  filterSubject.value = ''
  filterDateRange.value = null
  startDateText.value = ''
  endDateText.value = ''
  showFilterPopup.value = false
  loadData(true)
}

watch([filterStudentId, filterSubject, filterDateRange], () => {
  loadData(true)
})
</script>

<style scoped>
/* 键盘弹起时的布局调整 */
.keyboard-visible {
  padding-bottom: 0;
}

/* 记录卡片触摸优化 */
.record-card {
  min-height: 44px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0.05);
}

/* 表格行触摸优化 */
.record-list-item {
  min-height: 48px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0.05);
}

/* 暗色模式支持 */
@media (prefers-color-scheme: dark) {
  .bg-white {
    background-color: #262626;
  }
  
  .bg-gray-50,
  .bg-gray-100 {
    background-color: #3f3f46;
  }
  
  .text-gray-500,
  .text-gray-400,
  .text-gray-600 {
    color: #a3a3a3;
  }
  
  .text-gray-800 {
    color: #e5e5e5;
  }
  
  .border-gray-100,
  .border-gray-200 {
    border-color: #52525b;
  }
}
</style>
