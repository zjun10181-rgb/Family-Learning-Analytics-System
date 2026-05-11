/**
 * login 云函数 - 用户登录验证
 * 集合: users
 */
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { username, password } = event

  // 参数验证
  if (!username || !password) {
    return {
      code: 'PARAM_ERROR',
      message: '用户名和密码不能为空',
      data: null
    }
  }

  try {
    // 查询用户
    const res = await db.collection('users').where({
      username: username,
      password: password
    }).get()

    if (res.data && res.data.length > 0) {
      const user = res.data[0]
      return {
        code: 'SUCCESS',
        message: '登录成功',
        data: {
          _id: user._id,
          username: user.username,
          role: user.role,
          display_name: user.display_name
        }
      }
    } else {
      return {
        code: 'USER_NOT_FOUND',
        message: '用户名或密码错误',
        data: null
      }
    }
  } catch (error) {
    console.error('Login error:', error)
    return {
      code: 'SERVER_ERROR',
      message: '服务器错误，请稍后重试',
      data: null
    }
  }
}
