import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  NavBar, 
  Card, 
  Tag, 
  PullRefresh, 
  Empty,
  Dialog,
  Picker,
  Button,
  Popup,
  Calendar,
  Row, 
  Col,
  Badge
} from 'vant'
import { getRecords, GetRecordsParams, LearningRecord } from '../api/cloudbase'
import dayjs from 'dayjs'

// 科目配置
const SUBJECTS = [
  { text: '全部科目', value: '' },
  { text: 'SJ', value: 'SJ', color: '#ee0a24' },
  { text: 'Language', value: 'Language', color: '#07c160' },
  { text: 'Spelling', value: 'Spelling', color: '#1989fa' },
  { text: 'Science', value: 'Science', color: '#7232dd' },
  { text: 'History', value: 'History', color: '#ff976a' },
  { text: 'Arithmetic', value: 'Arithmetic', color: '#00ffff' },
  { text: 'Writing', value: 'Writing', color: '#ff4d6a' }
]

const PAGE_SIZE = 20

export default function ParentPage() {
  const navigate = useNavigate()
  const [records, setRecords] = useState<LearningRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  
  // 筛选条件
  const [filterSubject, setFilterSubject] = useState('')
  const [filterDateRange, setFilterDateRange] = useState<[string, string] | null>(null)
  
  // 弹窗状态
  const [showFilterPopup, setShowFilterPopup] = useState(false)
  const [showDateRangePopup, setShowDateRangePopup] = useState(false)
  const [showDetailPopup, setShowDetailPopup] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<LearningRecord | null>(null)
  
  const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')

  // 加载数据
  const loadData = async (resetPage = false) => {
    const currentPage = resetPage ? 1 : page
    
    setLoading(true)
    try {
      const params: GetRecordsParams = {
        page: currentPage,
        pageSize: PAGE_SIZE,
        subject: filterSubject || undefined,
        startDate: filterDateRange?.[0],
        endDate: filterDateRange?.[1]
      }
      
      const res = await getRecords(params)
      
      if (res.code === 'SUCCESS') {
        if (resetPage) {
          setRecords(res.data.records)
        } else {
          setRecords(prev => [...prev, ...res.data.records])
        }
        setTotal(res.data.total)
        setHasMore(res.data.records.length === PAGE_SIZE)
        setPage(currentPage + 1)
      }
    } catch (error) {
      console.error('Load records error:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // 初始化加载
  useEffect(() => {
    loadData(true)
  }, [filterSubject, filterDateRange])

  // 下拉刷新
  const onRefresh = () => {
    setRefreshing(true)
    loadData(true)
  }

  // 加载更多
  const onLoadMore = () => {
    if (!loading && hasMore) {
      loadData(false)
    }
  }

  // 退出登录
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

  // 选择日期范围
  const handleDateRangeConfirm = (range: [Date, Date]) => {
    setFilterDateRange([
      dayjs(range[0]).format('YYYY-MM-DD'),
      dayjs(range[1]).format('YYYY-MM-DD')
    ])
    setShowDateRangePopup(false)
  }

  // 查看详情
  const showRecordDetail = (record: LearningRecord) => {
    setSelectedRecord(record)
    setShowDetailPopup(true)
  }

  // 获取科目颜色
  const getSubjectColor = (subject: string) => {
    const subjectConfig = SUBJECTS.find(s => s.value === subject)
    return subjectConfig?.color || '#999'
  }

  // 获取科目名称
  const getSubjectName = (subject: string) => {
    return SUBJECTS.find(s => s.value === subject)?.text || subject
  }

  // 清除筛选
  const clearFilters = () => {
    setFilterSubject('')
    setFilterDateRange(null)
    setShowFilterPopup(false)
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-4">
      <NavBar
        title={`${userInfo.display_name || '家长'} - 学习看板`}
        leftText="退出"
        rightText="筛选"
        onClickLeft={handleLogout}
        onClickRight={() => setShowFilterPopup(true)}
        className="bg-white shadow-sm"
      />

      {/* 筛选条件显示 */}
      {(filterSubject || filterDateRange) && (
        <div className="bg-white px-3 py-2 flex items-center gap-2 flex-wrap">
          {filterSubject && (
            <Tag type="primary" closable onClose={() => { setFilterSubject(''); loadData(true) }}>
              {getSubjectName(filterSubject)}
            </Tag>
          )}
          {filterDateRange && (
            <Tag type="primary" closable onClose={() => { setFilterDateRange(null); loadData(true) }}>
              {filterDateRange[0]} ~ {filterDateRange[1]}
            </Tag>
          )}
          <Button size="small" plain hairline className="ml-auto" onClick={clearFilters}>
            清除筛选
          </Button>
        </div>
      )}

      {/* 统计信息 */}
      <div className="bg-white mx-3 mt-3 p-4 rounded-lg shadow-sm">
        <Row gutter={16}>
          <Col span="8">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-500">{total}</div>
              <div className="text-xs text-gray-500 mt-1">总记录数</div>
            </div>
          </Col>
          <Col span="8">
            <div className="text-center border-l border-gray-200">
              <div className="text-2xl font-bold text-green-500">{records.length}</div>
              <div className="text-xs text-gray-500 mt-1">当前显示</div>
            </div>
          </Col>
          <Col span="8">
            <div className="text-center border-l border-gray-200">
              <Badge content={filterSubject ? '已筛选' : '全部'} color={filterSubject ? '#07c160' : '#1989fa'}>
                <div className="w-8 h-8 bg-gray-100 rounded"></div>
              </Badge>
              <div className="text-xs text-gray-500 mt-1">筛选状态</div>
            </div>
          </Col>
        </Row>
      </div>

      {/* 记录列表 - Excel 风格 */}
      <div className="px-3 mt-3">
        {/* 表头 */}
        <div className="bg-gray-200 rounded-t-lg overflow-hidden">
          <Row className="py-2 px-2 font-medium text-xs">
            <Col span="6">日期</Col>
            <Col span="4">科目</Col>
            <Col span="6">课程主题</Col>
            <Col span="8">笔记摘要</Col>
          </Row>
        </div>

        {/* 数据列表 */}
        <PullRefresh
          refreshing={refreshing}
          onRefresh={onRefresh}
        >
          {records.length === 0 && !loading ? (
            <Empty description="暂无学习记录" className="bg-white py-10" />
          ) : (
            <div className="bg-white rounded-b-lg overflow-hidden">
              {records.map((record, index) => (
                <div 
                  key={record._id}
                  onClick={() => showRecordDetail(record)}
                  className={`py-3 px-2 cursor-pointer hover:bg-gray-50 ${index < records.length - 1 ? 'border-b border-gray-100' : ''}`}
                >
                  <Row className="items-center text-sm">
                    <Col span="6">
                      <div className="text-gray-600">
                        {dayjs(record.create_time).format('MM-DD')}
                      </div>
                      <div className="text-xs text-gray-400">
                        {dayjs(record.create_time).format('HH:mm')}
                      </div>
                    </Col>
                    <Col span="4">
                      <Tag 
                        color={getSubjectColor(record.subject)}
                        plain
                        className="text-xs"
                      >
                        {record.subject}
                      </Tag>
                    </Col>
                    <Col span="6">
                      <div className="text-gray-800 truncate" title={record.topic}>
                        {record.topic}
                      </div>
                    </Col>
                    <Col span="8">
                      <div className="text-gray-500 text-xs truncate" title={record.note}>
                        {record.note}
                      </div>
                    </Col>
                  </Row>
                  {record.unknown_word && (
                    <div className="mt-1 text-xs text-orange-500">
                      生词: {record.unknown_word.slice(0, 30)}...
                    </div>
                  )}
                </div>
              ))}

              {/* 加载更多 */}
              {hasMore && (
                <div className="text-center py-3">
                  <Button 
                    size="small" 
                    loading={loading}
                    onClick={onLoadMore}
                    plain
                  >
                    加载更多
                  </Button>
                </div>
              )}

              {!hasMore && records.length > 0 && (
                <div className="text-center py-3 text-gray-400 text-sm">
                  已加载全部 {total} 条记录
                </div>
              )}
            </div>
          )}
        </PullRefresh>
      </div>

      {/* 筛选弹窗 */}
      <Popup
        show={showFilterPopup}
        position="right"
        onClose={() => setShowFilterPopup(false)}
        style={{ height: '60%' }}
      >
        <div className="p-4">
          <div className="font-bold mb-4">筛选条件</div>
          
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500 mb-2">科目筛选</div>
              <Picker
                columns={SUBJECTS.map(s => ({ text: s.text, value: s.value }))}
                value={[filterSubject]}
                onChange={(value) => setFilterSubject(value[0] as string)}
              />
            </div>

            <div>
              <div className="text-sm text-gray-500 mb-2">日期范围</div>
              <Button 
                block 
                onClick={() => {
                  setShowFilterPopup(false)
                  setShowDateRangePopup(true)
                }}
              >
                {filterDateRange ? `${filterDateRange[0]} ~ ${filterDateRange[1]}` : '选择日期范围'}
              </Button>
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <Button block onClick={clearFilters}>清除</Button>
            <Button 
              type="primary" 
              block 
              onClick={() => setShowFilterPopup(false)}
            >
              确定
            </Button>
          </div>
        </div>
      </Popup>

      {/* 日期范围选择 */}
      <Popup
        show={showDateRangePopup}
        position="bottom"
        round
        onClose={() => setShowDateRangePopup(false)}
      >
        <Calendar
          type="range"
          onConfirm={handleDateRangeConfirm}
          minDate={dayjs().subtract(365, 'day').toDate()}
          maxDate={new Date()}
        />
      </Popup>

      {/* 记录详情弹窗 */}
      <Popup
        show={showDetailPopup}
        position="bottom"
        round
        onClose={() => setShowDetailPopup(false)}
        style={{ height: '80%' }}
      >
        {selectedRecord && (
          <div className="p-4 h-full overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="font-bold text-lg">学习记录详情</div>
              <Tag color={getSubjectColor(selectedRecord.subject)}>
                {selectedRecord.subject}
              </Tag>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-sm text-gray-500">日期</div>
                <div className="text-base">
                  {dayjs(selectedRecord.create_time).format('YYYY-MM-DD HH:mm')}
                </div>
              </div>

              <div>
                <div className="text-sm text-gray-500">学生姓名</div>
                <div className="text-base">{selectedRecord.display_name}</div>
              </div>

              <div>
                <div className="text-sm text-gray-500">课程主题</div>
                <div className="text-base">{selectedRecord.topic}</div>
              </div>

              <div>
                <div className="text-sm text-gray-500">课堂笔记</div>
                <div className="text-base bg-gray-50 p-3 rounded whitespace-pre-wrap">
                  {selectedRecord.note}
                </div>
              </div>

              {selectedRecord.unknown_word && (
                <div>
                  <div className="text-sm text-gray-500">生词记录</div>
                  <div className="text-base bg-orange-50 p-3 rounded whitespace-pre-wrap">
                    {selectedRecord.unknown_word}
                  </div>
                </div>
              )}

              {selectedRecord.photos && selectedRecord.photos.length > 0 && (
                <div>
                  <div className="text-sm text-gray-500">图片附件</div>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {selectedRecord.photos.map((photo, index) => (
                      <img 
                        key={index}
                        src={photo}
                        alt={`附件 ${index + 1}`}
                        className="w-full aspect-square object-cover rounded"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Button 
              type="primary" 
              block 
              className="mt-6"
              onClick={() => setShowDetailPopup(false)}
            >
              关闭
            </Button>
          </div>
        )}
      </Popup>
    </div>
  )
}
