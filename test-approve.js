import axios from 'axios'

const API = 'http://localhost:3000/api'

async function test() {
  try {
    // 获取一个 submitted 状态的工单
    const res = await axios.get(`${API}/workorders?status=submitted`)
    console.log('Submitted 工单:', res.data.length)
    
    if (res.data.length === 0) {
      console.log('没有待验收工单，创建一个...')
      // 创建并提交流程
      const defects = await axios.get(`${API}/defects`)
      const defectId = defects.data[0].id
      
      const wo = await axios.post(`${API}/workorders`, {
        defectIds: [defectId],
        assignee: '张三',
        priority: 'high',
        dueDate: new Date().toISOString()
      })
      console.log('创建工单:', wo.data.id)
      
      await axios.post(`${API}/workorders/${wo.data.id}/accept`)
      await axios.post(`${API}/workorders/${wo.data.id}/start`)
      await axios.post(`${API}/workorders/${wo.data.id}/submit`, {
        workerId: 'xxx',
        actualQuantity: { test: '1' },
        materialsUsed: [],
        beforeImages: [],
        afterImages: [],
        description: 'test'
      })
      
      console.log('已提交，现在验收...')
      
      // 验收
      const approveRes = await axios.post(`${API}/workorders/${wo.data.id}/approve`, {
        approvedBy: 'admin-id',
        approved: true,
        notes: '测试验收'
      })
      console.log('验收结果:', approveRes.data)
    } else {
      const wo = res.data[0]
      console.log('测试验收工单:', wo.id)
      
      const approveRes = await axios.post(`${API}/workorders/${wo.id}/approve`, {
        approvedBy: 'admin-id',
        approved: true,
        notes: '测试验收'
      })
      console.log('验收结果:', approveRes.data)
    }
  } catch (err) {
    console.error('错误:', err.message)
    if (err.response?.data) {
      console.error('响应:', err.response.data)
    }
    if (err.stack) {
      console.error(err.stack)
    }
  }
}

test()
