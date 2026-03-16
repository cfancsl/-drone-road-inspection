import axios from 'axios'

const API = 'http://localhost:3000/api'

// 测试数据
const testData = {
  defectId: null,
  workOrderId: null,
  constructionRecordId: null,
  adminId: 'c8d3c7a9-88d0-465e-9740-83c045c84e5a',
  workerId: '89846fe0-c307-41f5-898e-e1b97c556d5e' // 张三
}

async function test(msg, fn) {
  try {
    console.log(`\n📝 ${msg}...`)
    await fn()
    console.log('✅ 通过')
  } catch (err) {
    console.error(`❌ 失败：${err.message}`)
    if (err.response?.data) {
      console.error('   响应:', JSON.stringify(err.response.data, null, 2))
    }
    throw err
  }
}

async function main() {
  console.log('🚀 开始测试完整工单流程\n')
  console.log('=' .repeat(50))

  // 1. 健康检查
  await test('1. 健康检查', async () => {
    const res = await axios.get(`${API}/health`)
    console.log('   状态:', res.data.status)
    console.log('   数据库:', res.data.database)
  })

  // 2. 获取用户列表
  let users = []
  await test('2. 获取用户列表', async () => {
    const res = await axios.get(`${API}/users`)
    users = res.data
    console.log('   用户数:', users.length)
    users.forEach(u => console.log(`   - ${u.real_name} (${u.role})`))
  })

  // 3. 获取病害列表
  let defects = []
  await test('3. 获取病害列表', async () => {
    const res = await axios.get(`${API}/defects`)
    defects = res.data
    console.log('   病害数:', defects.length)
    // 选择一个 pending 状态的病害
    const pendingDefect = defects.find(d => d.status === 'pending') || defects[0]
    testData.defectId = pendingDefect.id
    console.log('   选用病害:', pendingDefect.type, pendingDefect.id.slice(0, 8))
  })

  // 4. 创建工单（派单）
  await test('4. 创建工单（派单）', async () => {
    const res = await axios.post(`${API}/workorders`, {
      defectIds: [testData.defectId],
      assignee: '张三',
      dispatcher: '系统管理员',
      priority: 'high',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      notes: '测试工单 - 紧急处理'
    })
    testData.workOrderId = res.data.id
    console.log('   工单 ID:', res.data.id.slice(0, 8))
    console.log('   状态:', res.data.status)
    console.log('   接单人:', res.data.assignee)
    console.log('   派单时间:', res.data.dispatchedAt)
  })

  // 5. 查询工单列表
  await test('5. 查询工单列表', async () => {
    const res = await axios.get(`${API}/workorders`)
    console.log('   工单总数:', res.data.length)
    const targetWo = res.data.find(w => w.id === testData.workOrderId)
    if (targetWo) {
      console.log('   目标工单状态:', targetWo.status)
    }
  })

  // 6. 接收任务
  await test('6. 接收任务', async () => {
    const res = await axios.post(`${API}/workorders/${testData.workOrderId}/accept`, {
      workerId: testData.workerId
    })
    console.log('   消息:', res.data.message)
    console.log('   新状态:', res.data.workOrder.status)
    console.log('   接收时间:', res.data.workOrder.accepted_at)
  })

  // 7. 开始施工
  await test('7. 开始施工', async () => {
    const res = await axios.post(`${API}/workorders/${testData.workOrderId}/start`)
    console.log('   消息:', res.data.message)
    console.log('   新状态:', res.data.workOrder.status)
    console.log('   开始时间:', res.data.workOrder.started_at)
  })

  // 8. 提交施工记录
  await test('8. 提交施工记录', async () => {
    const res = await axios.post(`${API}/workorders/${testData.workOrderId}/submit`, {
      workerId: testData.workerId,
      actualQuantity: {
        '裂缝修复': '5 米',
        '沥青用量': '20kg',
        '人工': '2 工日'
      },
      materialsUsed: ['沥青', '填补材料', '密封胶'],
      beforeImages: [
        'https://example.com/before1.jpg',
        'https://example.com/before2.jpg'
      ],
      afterImages: [
        'https://example.com/after1.jpg',
        'https://example.com/after2.jpg'
      ],
      description: '已完成裂缝修复，使用热拌沥青混合料填补，路面平整度良好',
      latitude: 31.2304,
      longitude: 121.4737
    })
    testData.constructionRecordId = res.data.record.id
    console.log('   消息:', res.data.message)
    console.log('   记录 ID:', res.data.record.id.slice(0, 8))
    console.log('   提交时间:', res.data.record.submitted_at)
  })

  // 9. 查询工单详情（含施工记录）
  await test('9. 查询工单详情', async () => {
    const res = await axios.get(`${API}/workorders/${testData.workOrderId}`)
    console.log('   工单状态:', res.data.status)
    console.log('   施工记录:', res.data.constructionRecord ? '有' : '无')
    if (res.data.constructionRecord) {
      console.log('   验收状态:', res.data.constructionRecord.approvalStatus)
      console.log('   工程量:', JSON.stringify(res.data.constructionRecord.actualQuantity))
      console.log('   前照片数:', res.data.constructionRecord.beforeImages?.length || 0)
      console.log('   后照片数:', res.data.constructionRecord.afterImages?.length || 0)
    }
  })

  // 10. 查询施工记录列表
  await test('10. 查询施工记录列表', async () => {
    const res = await axios.get(`${API}/construction-records`, {
      params: { workOrderId: testData.workOrderId }
    })
    console.log('   记录数:', res.data.length)
    if (res.data.length > 0) {
      console.log('   第一条记录状态:', res.data[0].approvalStatus)
    }
  })

  // 11. 验收工单（通过）
  await test('11. 验收工单（通过）', async () => {
    const res = await axios.post(`${API}/workorders/${testData.workOrderId}/approve`, {
      approvedBy: testData.adminId,
      approved: true,
      notes: '验收通过，施工质量合格'
    })
    console.log('   消息:', res.data.message)
    console.log('   工单状态:', res.data.workOrder.status)
    console.log('   完成时间:', res.data.workOrder.completed_at)
  })

  // 12. 验证病害状态已更新为 completed
  await test('12. 验证病害状态', async () => {
    const res = await axios.get(`${API}/defects/${testData.defectId}`)
    console.log('   病害 ID:', res.data.id.slice(0, 8))
    console.log('   病害状态:', res.data.status)
    console.log('   完成时间:', res.data.completedAt)
  })

  // 13. 创建新工单并测试驳回流程
  console.log('\n' + '='.repeat(50))
  console.log('🔄 测试驳回流程')
  console.log('=' .repeat(50))

  let rejectWorkOrderId = null

  await test('13. 创建测试工单（驳回用）', async () => {
    const res = await axios.post(`${API}/workorders`, {
      defectIds: [testData.defectId],
      assignee: '李四',
      priority: 'medium',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    })
    rejectWorkOrderId = res.data.id
    console.log('   工单 ID:', res.data.id.slice(0, 8))
  })

  await test('14. 接收→开始→提交（驳回用）', async () => {
    await axios.post(`${API}/workorders/${rejectWorkOrderId}/accept`)
    await axios.post(`${API}/workorders/${rejectWorkOrderId}/start`)
    await axios.post(`${API}/workorders/${rejectWorkOrderId}/submit`, {
      workerId: testData.workerId,
      actualQuantity: { '测试': '1 项' },
      materialsUsed: ['测试材料'],
      beforeImages: ['https://example.com/test-before.jpg'],
      afterImages: ['https://example.com/test-after.jpg'],
      description: '测试施工记录',
      latitude: 31.23,
      longitude: 121.47
    })
    console.log('   已完成提交')
  })

  await test('15. 驳回工单', async () => {
    const res = await axios.post(`${API}/workorders/${rejectWorkOrderId}/approve`, {
      approvedBy: testData.adminId,
      approved: false,
      notes: '施工质量不达标，需要返工'
    })
    console.log('   消息:', res.data.message)
    console.log('   工单状态:', res.data.workOrder.status)
    console.log('   驳回原因:', res.data.workOrder.reject_reason)
  })

  // 14. 最终统计
  console.log('\n' + '='.repeat(50))
  console.log('📊 最终统计')
  console.log('=' .repeat(50))

  await test('14. 获取统计数据', async () => {
    const res = await axios.get(`${API}/statistics`)
    console.log('   总病害数:', res.data.totalDefects)
    console.log('   已完成病害:', res.data.completedDefects)
    console.log('   修复率:', res.data.repairRate + '%')
    console.log('   已完成工单:', res.data.workOrdersCompleted)
    console.log('   待验收工单:', res.data.submittedOrders)
  })

  console.log('\n' + '='.repeat(50))
  console.log('✅ 完整流程测试通过！')
  console.log('=' .repeat(50))
}

main().catch(err => {
  console.error('\n❌ 测试失败:', err.message)
  process.exit(1)
})
