import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  NavBar, 
  Field, 
  Button, 
  Popup, 
  Picker,
  Uploader,
  Toast,
  Card,
  Dialog,
  DatePicker
} from 'vant'
import { addRecord, AddRecordParams } from '../api/cloudbase'
import dayjs from 'dayjs'

// 科目配置
const SUBJECTS = [
  { text: 'SJ', value: 'SJ', color: '#ee0a24' },
  { text: 'Language', value: 'Language', color: '#07c160' },
  { text: 'Spelling', value: 'Spelling', color: '#1989fa' },
  { text: 'Science', value: 'Science', color: '#7232dd' },
  { text: 'History', value: 'History', color: '#ff976a' },
  { text: 'Arithmetic', value: 'Arithmetic', color: '#00ffff' },
  { text: 'Writing', value: 'Writing', color: '#ff4d6a' }
]

export default function StudentPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [showSubjectPicker, setShowSubjectPicker] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState<string>(dayjs().format('YYYY-MM-DD'))
  const [topic, setTopic] = useState('')
  const [note, setNote] = useState('')
  const [unknownWord, setUnknownWord] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  
  const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')

  const handleLogout = () => {
    Dialog.confirm({
      title: '退出登录',
      message: '确定要退出登录吗？',
      confirmButtonColor: '#1989fa'
    }).then(() => {
      localStorage.removeItem('userInfo')
      navigate('/login', { replace: true })
    }).catch(() => {})
  }

  const handleSubjectConfirm = (value: any) => {
    setSelectedSubject(value[0])
    setShowSubjectPicker(false)
  }

  const handleDateConfirm = (value: Date) => {
    setSelectedDate(dayjs(value).format('YYYY-MM-DD'))
    setShowDatePicker(false)
  }

  const handleSubmit = async () => {
    if (loading) return
    
    if (!selectedDate) {
      Toast.fail('请选择日期')
      return
    }
    if (!selectedSubject) {
      Toast.fail('请选择科目')
      return
    }
    if (!topic.trim()) {
      Toast.fail('请输入课程主题')
      return
    }
    if (!note.trim()) {
      Toast.fail('请输入课堂笔记')
      return
    }

    setLoading(true)
    try {
      const res = await addRecord({
        date: selectedDate,
        subject: selectedSubject,
        topic: topic.trim(),
        note: note.trim(),
        unknown_word: unknownWord.trim(),
        photos: photos
      } as AddRecordParams)
      
      if (res.code === 'SUCCESS') {
        Toast.success('提交成功！')
        setSelectedSubject('')
        setTopic('')
        setNote('')
        setUnknownWord('')
        setPhotos([])
        setSelectedDate(dayjs().format('YYYY-MM-DD'))
      } else {
        Toast.fail(res.message || '提交失败')
      }
    } catch (error: any) {
      Toast.fail(error.message || '网络错误，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const getSubjectColor = (subject: string) => {
    const subjectConfig = SUBJECTS.find(s => s.value === subject)
    return subjectConfig?.color || '#999'
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-6">
      <NavBar
        title={`${userInfo.display_name || '学生'} - 学习录入`}
        leftText="退出"
        onClickLeft={handleLogout}
        className="bg-white shadow-sm"
      />

      <div className="px-3 pt-4">
        <Card className="shadow-sm">
          <div className="space-y-4 px-1">
            {/* 日期选择 */}
            <div>
              <div className="text-sm text-gray-500 mb-1">日期</div>
              <Field
                is-link
                readonly
                clickable
                value={selectedDate}
                placeholder="点击选择日期"
                onClick={() => setShowDatePicker(true)}
              />
            </div>

            {/* 科目选择 */}
            <div>
              <div className="text-sm text-gray-500 mb-1">科目</div>
              <Field
                is-link
                readonly
                clickable
                value={selectedSubject ? SUBJECTS.find(s => s.value === selectedSubject)?.text : ''}
                placeholder="点击选择科目"
                onClick={() => setShowSubjectPicker(true)}
              />
            </div>

            {/* 科目颜色预览 */}
            {selectedSubject && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">科目标签：</span>
                <span 
                  className="px-3 py-1 rounded text-white text-sm font-medium"
                  style={{ backgroundColor: getSubjectColor(selectedSubject) }}
                >
                  {SUBJECTS.find(s => s.value === selectedSubject)?.text}
                </span>
              </div>
            )}

            {/* 课程主题 */}
            <div>
              <div className="text-sm text-gray-500 mb-1">课程主题</div>
              <Field
                rows={2}
                autosize
                value={topic}
                onChange={setTopic}
                placeholder="今天学习的课程主题是什么？"
              />
            </div>

            {/* 课堂笔记 */}
            <div>
              <div className="text-sm text-gray-500 mb-1">课堂笔记</div>
              <Field
                rows={4}
                autosize
                type="textarea"
                maxlength={2000}
                show-word-limit
                value={note}
                onChange={setNote}
                placeholder="记录今天学习的重要内容..."
              />
            </div>

            {/* 生词记录 */}
            <div>
              <div className="text-sm text-gray-500 mb-1">生词记录</div>
              <Field
                rows={3}
                autosize
                type="textarea"
                maxlength={1000}
                show-word-limit
                value={unknownWord}
                onChange={setUnknownWord}
                placeholder="记录今天遇到的新单词或不懂的词汇..."
              />
            </div>

            {/* 图片上传 */}
            <div>
              <div className="text-sm text-gray-500 mb-1">图片附件</div>
              <Uploader
                multiple
                max-count={9}
                accept="image/*"
                onChange={(files: any) => {
                  setPhotos(files.map((f: any) => f.url || f.content || ''))
                }}
              >
                <div className="w-20 h-20 bg-gray-100 rounded flex flex-col items-center justify-center border border-gray-200">
                  <span className="text-2xl text-gray-400">+</span>
                  <span className="text-xs text-gray-400 mt-1">上传图片</span>
                </div>
              </Uploader>
            </div>

            {/* 提交按钮 */}
            <div className="mt-6 px-2">
              <Button
                type="primary"
                block
                round
                loading={loading}
                onClick={handleSubmit}
                className="h-12 text-base font-medium"
              >
                提交学习记录
              </Button>
            </div>
          </div>
        </Card>

        {/* 科目选择器 */}
        <Popup
          show={showSubjectPicker}
          position="bottom"
          round
          onClose={() => setShowSubjectPicker(false)}
        >
          <Picker
            show-toolbar
            title="选择科目"
            columns={SUBJECTS.map(s => ({ text: s.text, value: s.value }))}
            onConfirm={handleSubjectConfirm}
            onCancel={() => setShowSubjectPicker(false)}
          />
        </Popup>

        {/* 日期选择器 */}
        <Popup
          show={showDatePicker}
          position="bottom"
          round
          onClose={() => setShowDatePicker(false)}
        >
          <DatePicker
            show-toolbar
            title="选择日期"
            min-date={dayjs().subtract(30, 'day').toDate()}
            max-date={new Date()}
            onConfirm={handleDateConfirm}
            onCancel={() => setShowDatePicker(false)}
          />
        </Popup>
      </div>

      {/* 底部提示 */}
      <div className="text-center text-gray-400 text-xs mt-6 px-4">
        <p>每日坚持记录，学习进步看得见</p>
      </div>
    </div>
  )
}
