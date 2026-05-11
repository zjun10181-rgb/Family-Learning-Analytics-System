/**
 * CloudBase 云函数调用封装
 * 支持家庭注册和数据隔离
 * 多设备会话管理
 */

// 判断是否为本地开发模式
const isLocalDev = import.meta.env.VITE_USE_MOCK === 'true' || !import.meta.env.VITE_CLOUDBASE_ENV_ID

// ============ 多设备会话管理 ============

// 生成设备ID
export const getDeviceId = (): string => {
  let deviceId = localStorage.getItem('device_id')
  if (!deviceId) {
    deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11)
    localStorage.setItem('device_id', deviceId)
  }
  return deviceId
}

// 会话信息接口
interface SessionInfo {
  userId: string
  loginTime: number
  deviceId: string
  lastActiveTime: number
}

// 获取当前会话信息
export const getCurrentSession = (): SessionInfo | null => {
  const userInfo = localStorage.getItem('userInfo')
  if (!userInfo) return null
  
  try {
    const user = JSON.parse(userInfo)
    return {
      userId: user._id,
      loginTime: parseInt(localStorage.getItem('login_time') || '0'),
      deviceId: getDeviceId(),
      lastActiveTime: Date.now()
    }
  } catch {
    return null
  }
}

// 更新会话活跃时间
export const updateSessionActivity = (): void => {
  if (localStorage.getItem('userInfo')) {
    localStorage.setItem('session_last_active', Date.now().toString())
  }
}

// 清除会话
export const clearSession = (): void => {
  localStorage.removeItem('userInfo')
  localStorage.removeItem('login_time')
  localStorage.removeItem('session_last_active')
}

// ============ 设备信息检测 ============

export interface DeviceInfo {
  deviceId: string
  deviceType: string
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  os: string
  browser: string
  screenWidth: number
  screenHeight: number
}

// 获取设备详细信息
export const getDeviceInfo = (): DeviceInfo => {
  const ua = navigator.userAgent.toLowerCase()
  const deviceId = getDeviceId()
  
  // 检测操作系统
  let os = 'Unknown'
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
    os = 'iOS'
  } else if (ua.includes('android')) {
    os = 'Android'
  } else if (ua.includes('windows')) {
    os = 'Windows'
  } else if (ua.includes('mac')) {
    os = 'macOS'
  } else if (ua.includes('linux')) {
    os = 'Linux'
  }
  
  // 检测浏览器
  let browser = 'Unknown'
  if (ua.includes('safari') && !ua.includes('chrome')) {
    browser = 'Safari'
  } else if (ua.includes('chrome')) {
    browser = 'Chrome'
  } else if (ua.includes('firefox')) {
    browser = 'Firefox'
  } else if (ua.includes('edge')) {
    browser = 'Edge'
  }
  
  // 检测设备类型
  const screenWidth = window.screen.width
  const screenHeight = window.screen.height
  const isMobile = /iphone|ipod|android|blackberry|windows phone/i.test(ua) || screenWidth < 768
  const isTablet = /ipad|tablet|playbook|silk/i.test(ua) || (screenWidth >= 768 && screenWidth < 1024)
  const isDesktop = !isMobile && !isTablet
  
  // 友好的设备类型名称
  let deviceType = '桌面端'
  if (isMobile) {
    if (os === 'iOS') {
      deviceType = ua.includes('iphone') ? 'iPhone' : 'iPad'
    } else {
      deviceType = '手机'
    }
  } else if (isTablet) {
    deviceType = ua.includes('ipad') ? 'iPad' : '平板'
  }
  
  return {
    deviceId,
    deviceType,
    isMobile,
    isTablet,
    isDesktop,
    os,
    browser,
    screenWidth,
    screenHeight
  }
}

// 获取活跃会话列表
export const getActiveSessions = (): Array<{
  deviceId: string
  deviceType: string
  lastActive: number
  loginTime: number
}> => {
  try {
    const sessions = JSON.parse(localStorage.getItem('multi_device_sessions') || '{}')
    const now = Date.now()
    const activeSessions: Array<{
      deviceId: string
      deviceType: string
      lastActive: number
      loginTime: number
    }> = []
    
    Object.keys(sessions).forEach(deviceId => {
      const session = sessions[deviceId]
      // 只返回最近7天内的活跃会话
      if (now - session.lastActive < 7 * 24 * 60 * 60 * 1000) {
        activeSessions.push({
          deviceId,
          deviceType: session.deviceType || '未知设备',
          lastActive: session.lastActive,
          loginTime: session.loginTime
        })
      }
    })
    
    return activeSessions
  } catch {
    return []
  }
}

// 更新会话活跃时间（用于跨页面心跳）
export const heartbeat = (): void => {
  const userInfo = localStorage.getItem('userInfo')
  if (!userInfo) return
  
  const deviceId = getDeviceId()
  try {
    const sessions = JSON.parse(localStorage.getItem('multi_device_sessions') || '{}')
    if (sessions[deviceId]) {
      sessions[deviceId].lastActive = Date.now()
      localStorage.setItem('multi_device_sessions', JSON.stringify(sessions))
    }
  } catch {
    // 忽略错误
  }
}

// 会话过期检查（24小时无活动视为过期）
export const isSessionExpired = (): boolean => {
  const lastActive = localStorage.getItem('session_last_active')
  if (!lastActive) return true
  
  const expiryTime = 24 * 60 * 60 * 1000 // 24小时
  return Date.now() - parseInt(lastActive) > expiryTime
}

// ============ 接口定义 ============

interface CloudBaseResponse<T = any> {
  code: string
  data: T
  message: string
}

interface RequestOptions {
  functionName: string
  data?: Record<string, any>
}

// Mock 数据存储
interface Family {
  _id: string
  name: string
  password: string
  createdAt: number
}

interface User {
  _id: string
  familyId: string
  familyName: string
  username: string
  password: string
  role: 'student' | 'parent'
  display_name: string
  createdAt: number
}

interface Record {
  _id: string
  familyId: string
  user_id: string
  display_name: string
  date: string
  subject: string
  topic: string
  note: string
  unknown_word: string
  photos: string[]
  create_time: number
}

// 本地存储
// 初始化默认测试数据
const initMockData = () => {
  const existingData = localStorage.getItem('mockUsers')
  if (!existingData) {
    const defaultUsers = [
      {
        _id: 'demo_parent',
        familyId: 'demo_family',
        familyName: '演示家庭',
        username: 'parent01',
        password: '123456',
        role: 'parent',
        display_name: '张爸爸',
        createdAt: Date.now() - 86400000 * 30
      },
      {
        _id: 'demo_student1',
        familyId: 'demo_family',
        familyName: '演示家庭',
        username: 'student01',
        password: '123456',
        role: 'student',
        display_name: '小明',
        createdAt: Date.now() - 86400000 * 25
      },
      {
        _id: 'demo_student2',
        familyId: 'demo_family',
        familyName: '演示家庭',
        username: 'student02',
        password: '123456',
        role: 'student',
        display_name: '小红',
        createdAt: Date.now() - 86400000 * 20
      }
    ]
    localStorage.setItem('mockUsers', JSON.stringify(defaultUsers))
  }
}

// 初始化 Mock 数据
initMockData()

export async function callFunction<T = any>(options: RequestOptions): Promise<CloudBaseResponse<T>> {
  const { functionName, data = {} } = options
  
  // 本地开发模式：使用 mock 数据
  if (isLocalDev) {
    return mockCallFunction(functionName, data)
  }

  const ENV_ID = import.meta.env.VITE_CLOUDBASE_ENV_ID

  // 获取当前登录用户信息
  const userInfo = localStorage.getItem('userInfo')
  const user = userInfo ? JSON.parse(userInfo) : null

  const requestData = {
    ...data,
    user_id: user?._id,
    family_id: user?.familyId,
    role: user?.role
  }

  try {
    const response = await fetch(`https://${ENV_ID}.service.tcloudbase.com/${functionName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData)
    })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('CloudBase function call error:', error)
    throw error
  }
}

// Mock 函数调用
function mockCallFunction(functionName: string, data: any): Promise<CloudBaseResponse<any>> {
  return new Promise((resolve) => {
    setTimeout(() => {
      switch (functionName) {
        case 'register': {
          // 注册：先验证家庭，再创建用户
          const { familyName, familyPassword, username, password, role, displayName } = data
          const mockFamiliesList = JSON.parse(localStorage.getItem('mockFamilies') || '[]')
          const mockUsersList = JSON.parse(localStorage.getItem('mockUsers') || '[]')
          
          // 检查家庭名是否已存在
          let family = mockFamiliesList.find((f: Family) => f.name === familyName)
          
          // 如果家庭不存在，创建新家庭
          if (!family) {
            family = {
              _id: 'family_' + Date.now(),
              name: familyName,
              password: familyPassword,
              createdAt: Date.now()
            }
            mockFamiliesList.push(family)
            localStorage.setItem('mockFamilies', JSON.stringify(mockFamiliesList))
          } else {
            // 验证家庭密码
            if (family.password !== familyPassword) {
              resolve({ code: 'FAIL', data: null, message: '家庭密码错误' })
              return
            }
          }
          
          // 检查用户名是否已存在（同一家庭内）
          if (mockUsersList.some((u: User) => u.familyId === family._id && u.username === username)) {
            resolve({ code: 'FAIL', data: null, message: '该用户名已被注册' })
            return
          }
          
          // 创建用户
          const newUser: User = {
            _id: 'user_' + Date.now(),
            familyId: family._id,
            familyName: family.name,
            username,
            password,
            role,
            display_name: displayName,
            createdAt: Date.now()
          }
          mockUsersList.push(newUser)
          localStorage.setItem('mockUsers', JSON.stringify(mockUsersList))
          
          resolve({
            code: 'SUCCESS',
            data: {
              _id: newUser._id,
              familyId: newUser.familyId,
              familyName: newUser.familyName,
              username: newUser.username,
              role: newUser.role,
              display_name: newUser.display_name
            },
            message: '注册成功'
          })
          break
        }
        
        case 'login': {
          const { username, password } = data
          const mockUsersList = JSON.parse(localStorage.getItem('mockUsers') || '[]')
          let foundUser: User | undefined
          
          for (const u of mockUsersList) {
            if (u.username === username && u.password === password) {
              foundUser = u
              break
            }
          }
          
          if (foundUser) {
            resolve({
              code: 'SUCCESS',
              data: {
                _id: foundUser._id,
                familyId: foundUser.familyId,
                familyName: foundUser.familyName,
                username: foundUser.username,
                role: foundUser.role,
                display_name: foundUser.display_name
              },
              message: '登录成功'
            })
          } else {
            resolve({ code: 'FAIL', data: null, message: '用户名或密码错误' })
          }
          break
        }
          
        case 'addRecord': {
          const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
          // 如果指定了学生ID，使用指定的学生信息；否则使用当前用户信息
          const studentId = data.studentId || userInfo._id
          const studentName = data.studentName || userInfo.display_name
          
          const newRecord: Record = {
            _id: 'record_' + Date.now(),
            familyId: userInfo.familyId,
            user_id: studentId,
            display_name: studentName,
            date: data.date,
            subject: data.subject,
            topic: data.topic,
            note: data.note,
            unknown_word: data.unknown_word || '',
            photos: data.photos || [],
            create_time: Date.now()
          }
          const records = JSON.parse(localStorage.getItem('mockRecords') || '[]')
          records.push(newRecord)
          localStorage.setItem('mockRecords', JSON.stringify(records))
          resolve({ code: 'SUCCESS', data: { _id: newRecord._id, create_time: newRecord.create_time }, message: '提交成功' })
          break
        }
          
        case 'getRecords': {
          const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
          const page = data.page || 1
          const pageSize = data.pageSize || 20
          const start = (page - 1) * pageSize
          
          // 获取或初始化记录
          let records = JSON.parse(localStorage.getItem('mockRecords') || '[]')
          if (records.length === 0) {
            // 初始化默认记录
            records = [
              {
                _id: 'demo_record_001',
                familyId: 'demo_family',
                user_id: 'demo_student1',
                display_name: '小明',
                date: '2026-05-08',
                subject: 'Language',
                topic: '学习英语语法',
                note: '今天学习了英语中的时态变化，包括一般现在时和现在进行时。',
                unknown_word: 'progressive, tense',
                photos: [],
                create_time: Date.now() - 3600000
              },
              {
                _id: 'demo_record_002',
                familyId: 'demo_family',
                user_id: 'demo_student1',
                display_name: '小明',
                date: '2026-05-07',
                subject: 'Math',
                topic: '分数运算',
                note: '学习了分数的加减乘除运算。',
                unknown_word: 'numerator, denominator',
                photos: [],
                create_time: Date.now() - 86400000
              },
              {
                _id: 'demo_record_003',
                familyId: 'demo_family',
                user_id: 'demo_student2',
                display_name: '小红',
                date: '2026-05-06',
                subject: 'Science',
                topic: '植物生长',
                note: '了解了植物的光合作用和生长过程。',
                unknown_word: 'photosynthesis, chlorophyll',
                photos: [],
                create_time: Date.now() - 86400000 * 2
              },
              {
                _id: 'demo_record_004',
                familyId: 'demo_family',
                user_id: 'demo_student2',
                display_name: '小红',
                date: '2026-05-05',
                subject: 'History',
                topic: '古代文明',
                note: '学习了古埃及和古希腊的历史文化。',
                unknown_word: 'pyramid, democracy',
                photos: [],
                create_time: Date.now() - 86400000 * 3
              },
              {
                _id: 'demo_record_005',
                familyId: 'demo_family',
                user_id: 'demo_student1',
                display_name: '小明',
                date: '2026-05-04',
                subject: 'Spelling',
                topic: '拼写练习',
                note: '练习了20个常用单词的拼写。',
                unknown_word: 'necessary, separate',
                photos: [],
                create_time: Date.now() - 86400000 * 4
              }
            ]
            localStorage.setItem('mockRecords', JSON.stringify(records))
          }
          
          // 数据隔离：只获取当前家庭的数据
          const filtered = records.filter((r: Record) => {
            if (r.familyId !== userInfo.familyId) return false
            if (data.studentId && r.user_id !== data.studentId) return false
            if (data.subject && r.subject !== data.subject) return false
            if (data.startDate && r.date < data.startDate) return false
            if (data.endDate && r.date > data.endDate) return false
            return true
          })
          
          resolve({
            code: 'SUCCESS',
            data: {
              records: filtered.slice(start, start + pageSize),
              total: filtered.length,
              page,
              pageSize
            },
            message: '获取成功'
          })
          break
        }
          
        default:
          resolve({ code: 'FAIL', data: null, message: '未知操作' })
      }
    }, 500) // 模拟网络延迟
  })
}

// ============ 导出接口类型 ============

// 注册
export interface RegisterParams {
  familyName: string
  familyPassword: string
  username: string
  password: string
  role: 'student' | 'parent'
  displayName: string
}

export interface RegisterResult {
  _id: string
  familyId: string
  familyName: string
  username: string
  role: 'student' | 'parent'
  display_name: string
}

export async function register(params: RegisterParams) {
  return callFunction<RegisterResult>({
    functionName: 'register',
    data: params
  })
}

// 登录
export interface LoginParams {
  username: string
  password: string
}

export interface LoginResult {
  _id: string
  familyId: string
  familyName: string
  username: string
  role: 'student' | 'parent'
  display_name: string
}

export async function login(params: LoginParams) {
  return callFunction<LoginResult>({
    functionName: 'login',
    data: params
  })
}

// 添加学习记录
export interface AddRecordParams {
  date: string
  subject: string
  topic: string
  note: string
  unknown_word?: string
  photos?: string[]
  studentId?: string  // 指定学生ID（用于家长代填）
  studentName?: string  // 指定学生姓名
}

export interface AddRecordResult {
  _id: string
  create_time: number
}

export async function addRecord(params: AddRecordParams) {
  return callFunction<AddRecordResult>({
    functionName: 'addRecord',
    data: params
  })
}

// 获取学习记录
export interface GetRecordsParams {
  page?: number
  pageSize?: number
  subject?: string
  startDate?: string
  endDate?: string
  studentId?: string  // 学生用户ID，用于筛选特定学生的记录
}

export interface LearningRecord {
  _id: string
  user_id: string
  display_name: string
  date: string
  subject: string
  topic: string
  note: string
  unknown_word: string
  photos: string[]
  create_time: number
}

export interface GetRecordsResult {
  records: LearningRecord[]
  total: number
  page: number
  pageSize: number
}

export async function getRecords(params: GetRecordsParams = {}) {
  return callFunction<GetRecordsResult>({
    functionName: 'getRecords',
    data: params
  })
}
