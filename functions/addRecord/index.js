/**
 * addRecord 云函数 - 添加学习记录
 * 集合: learning_records
 */
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { date, subject, topic, note, unknown_word, photos } = event

  // 从上下文获取用户信息（需要前端传递或通过登录态获取）
  // 暂时从请求中获取 user_id
  const user_id = event.user_id || event.$url.query?.user_id

  // 参数验证
  if (!date || !subject || !topic || !note) {
    return {
      code: 'PARAM_ERROR',
      message: '日期、科目、课程主题和课堂笔记不能为空',
      data: null
    }
  }

  if (!user_id) {
    return {
      code: 'NOT_LOGIN',
      message: '请先登录',
      data: null
    }
  }

  try {
    // 创建学习记录
    const create_time = Date.now()
    const record = {
      user_id: user_id,
      date: new Date(date),
      subject: subject,
      topic: topic,
      note: note,
      unknown_word: unknown_word || '',
      photos: photos || [],
      create_time: create_time
    }

    const res = await db.collection('learning_records').add({
      data: record
    })

    return {
      code: 'SUCCESS',
      message: '提交成功',
      data: {
        _id: res._id,
        create_time: create_time
      }
    }
  } catch (error) {
    console.error('Add record error:', error)
    return {
      code: 'SERVER_ERROR',
      message: '服务器错误，请稍后重试',
      data: null
    }
  }
}
