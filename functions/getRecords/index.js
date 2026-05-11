/**
 * getRecords 云函数 - 获取学习记录
 * 集合: learning_records, users
 * - 家长(role=parent): 查看所有学生的学习记录
 * - 学生(role=student): 只查看自己的记录
 */
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command
const $ = db.command.aggregate

exports.main = async (event, context) => {
  const { 
    page = 1, 
    pageSize = 20, 
    subject, 
    startDate, 
    endDate 
  } = event

  // 获取用户信息
  const user_id = event.user_id
  const user_role = event.role // 'student' 或 'parent'

  if (!user_id || !user_role) {
    return {
      code: 'NOT_LOGIN',
      message: '请先登录',
      data: null
    }
  }

  try {
    // 构建查询条件
    let queryConditions = {}
    
    // 学生只能查看自己的记录
    if (user_role === 'student') {
      queryConditions.user_id = user_id
    }
    
    // 科目筛选
    if (subject) {
      queryConditions.subject = subject
    }
    
    // 日期范围筛选
    if (startDate || endDate) {
      queryConditions.date = {}
      if (startDate) {
        queryConditions.date.$gte = new Date(startDate)
      }
      if (endDate) {
        queryConditions.date.$lte = new Date(endDate + 'T23:59:59')
      }
    }

    // 计算总数
    const countResult = await db.collection('learning_records')
      .where(queryConditions)
      .count()

    const total = countResult.total

    // 分页查询
    const skip = (page - 1) * pageSize
    const recordsResult = await db.collection('learning_records')
      .aggregate()
      .match(queryConditions)
      .sort({
        create_time: -1
      })
      .skip(skip)
      .limit(pageSize)
      .lookup({
        from: 'users',
        localField: 'user_id',
        foreignField: '_id',
        as: 'user_info'
      })
      .project({
        user_id: 1,
        date: 1,
        subject: 1,
        topic: 1,
        note: 1,
        unknown_word: 1,
        photos: 1,
        create_time: 1,
        display_name: $.arrayElemAt(['$user_info.display_name', 0])
      })
      .end()

    // 处理记录
    const records = recordsResult.list.map(record => ({
      _id: record._id,
      user_id: record.user_id,
      display_name: record.display_name || '未知',
      date: record.date,
      subject: record.subject,
      topic: record.topic,
      note: record.note,
      unknown_word: record.unknown_word,
      photos: record.photos || [],
      create_time: record.create_time
    }))

    return {
      code: 'SUCCESS',
      message: '查询成功',
      data: {
        records: records,
        total: total,
        page: page,
        pageSize: pageSize
      }
    }
  } catch (error) {
    console.error('Get records error:', error)
    return {
      code: 'SERVER_ERROR',
      message: '服务器错误，请稍后重试',
      data: null
    }
  }
}
