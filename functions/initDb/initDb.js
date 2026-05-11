/**
 * 数据库初始化脚本
 * 使用 CloudBase CLI 执行: tcb fn invoke initDb
 * 
 * 初始化内容:
 * 1. 创建 users 集合（如果不存在）
 * 2. 创建 learning_records 集合（如果不存在）
 * 3. 插入测试数据
 */

const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 测试用户数据
const testUsers = [
  {
    username: 'student1',
    password: '123456',
    role: 'student',
    display_name: '小明'
  },
  {
    username: 'student2',
    password: '123456',
    role: 'student',
    display_name: '小红'
  },
  {
    username: 'parent1',
    password: '123456',
    role: 'parent',
    display_name: '家长张'
  }
]

exports.main = async (event, context) => {
  try {
    console.log('开始初始化数据库...')

    // 1. 确保 users 集合存在并插入测试用户
    console.log('创建 users 集合...')
    
    // 清空现有用户（可选，保留历史数据时删除此步）
    // await db.collection('users').get().then(async (res) => {
    //   for (const user of res.data) {
    //     await db.collection('users').doc(user._id).remove()
    //   }
    // })
    
    // 检查是否已有用户
    const existingUsers = await db.collection('users').count()
    if (existingUsers.total === 0) {
      // 批量插入测试用户
      for (const user of testUsers) {
        await db.collection('users').add({
          data: user
        })
        console.log(`创建用户: ${user.username} (${user.role})`)
      }
    } else {
      console.log('users 集合已有数据，跳过创建')
    }

    // 2. 创建 learning_records 集合索引（用于查询优化）
    console.log('创建 learning_records 集合索引...')
    try {
      await db.collection('learning_records').indexes().create({
        name: 'idx_user_date',
        fields: [
          { fieldName: 'user_id', order: 'asc' },
          { fieldName: 'create_time', order: 'desc' }
        ]
      })
      console.log('索引创建成功')
    } catch (indexError) {
      // 索引可能已存在，忽略错误
      console.log('索引已存在或创建失败:', indexError.message)
    }

    console.log('数据库初始化完成！')
    
    return {
      code: 'SUCCESS',
      message: '数据库初始化成功',
      data: {
        usersCreated: testUsers.length,
        collections: ['users', 'learning_records']
      }
    }
  } catch (error) {
    console.error('初始化失败:', error)
    return {
      code: 'ERROR',
      message: error.message || '初始化失败',
      data: null
    }
  }
}
