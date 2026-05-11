import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field, Toast, NavBar } from 'vant'
import { login, LoginParams } from '../api/cloudbase'

export default function LoginPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async () => {
    if (loading) return
    
    if (!username.trim()) {
      Toast.fail('请输入用户名')
      return
    }
    if (!password.trim()) {
      Toast.fail('请输入密码')
      return
    }
    
    setLoading(true)
    try {
      const res = await login({ username, password } as LoginParams)
      
      if (res.code === 'SUCCESS') {
        localStorage.setItem('userInfo', JSON.stringify(res.data))
        Toast.success('登录成功')
        
        // 根据角色跳转
        if (res.data.role === 'student') {
          navigate('/student', { replace: true })
        } else {
          navigate('/parent', { replace: true })
        }
      } else {
        Toast.fail(res.message || '登录失败')
      }
    } catch (error: any) {
      Toast.fail(error.message || '网络错误，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('userInfo')
    setUsername('')
    setPassword('')
  }

  // 检查是否已登录
  const userInfo = localStorage.getItem('userInfo')

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600">
      <NavBar
        title="家庭学习记录系统"
        leftText=""
        leftArrow={false}
      />
      
      <div className="flex items-center justify-center px-4 pt-10">
        <Card className="w-full max-w-sm shadow-lg">
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto mb-4 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-3xl text-white">📚</span>
            </div>
            <h1 className="text-xl font-bold text-gray-800">家庭学习记录</h1>
            <p className="text-sm text-gray-500 mt-1">记录每一天的学习成长</p>
          </div>

          <div className="px-2 space-y-4">
            <Field
              label="用户名"
              placeholder="请输入用户名"
              value={username}
              onChange={(val: string) => setUsername(val)}
            />
            
            <Field
              type="password"
              label="密码"
              placeholder="请输入密码"
              value={password}
              onChange={(val: string) => setPassword(val)}
            />

            <Button
              type="primary"
              block
              round
              loading={loading}
              onClick={handleSubmit}
              className="h-11 text-base font-medium"
            >
              登 录
            </Button>
          </div>

          {userInfo && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 text-center mb-2">当前已登录</p>
              <Button size="small" plain block onClick={handleLogout}>
                切换账号
              </Button>
            </div>
          )}
        </Card>
      </div>

      <div className="text-center mt-8 text-white text-xs opacity-70">
        <p>使用说明：</p>
        <p className="mt-1">学生账号登录后进入录入页面</p>
        <p className="mt-1">家长账号登录后进入看板页面</p>
      </div>
    </div>
  )
}
