import { Client } from 'pg'

const client = new Client({
  host: process.env.DB_HOST || 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Sxkj@9313',
  database: process.env.DB_NAME || 'drone_road_inspection',
  ssl: false
})

async function testWorkflow() {
  try {
    await client.connect()
    console.log('✅ 数据库连接成功\n')

    // 1. 查看现有工单
    console.log('📋 当前工单状态:')
    const woResult = await client.query(`
      SELECT w.id, w.status, u.real_name as assignee, 
             w.dispatched_at, w.accepted_at, w.started_at, w.submitted_at
      FROM drone.work_orders w
      LEFT JOIN drone.users u ON w.assignee = u.id
      ORDER BY w.created_at
    `)
    woResult.rows.forEach(row => {
      console.log(`   - ${row.id.slice(0,8)}... | 状态：${row.status} | 接单人：${row.assignee || '无'}`)
    })

    // 2. 查看施工记录
    console.log('\n📝 施工记录:')
    const recordResult = await client.query(`
      SELECT cr.id, w.status as wo_status, cr.approval_status, cr.submitted_at
      FROM drone.construction_records cr
      JOIN drone.work_orders w ON cr.work_order_id = w.id
      ORDER BY cr.submitted_at
    `)
    if (recordResult.rows.length === 0) {
      console.log('   (暂无施工记录)')
    } else {
      recordResult.rows.forEach(row => {
        console.log(`   - ${row.id.slice(0,8)}... | 工单状态：${row.wo_status} | 验收：${row.approval_status}`)
      })
    }

    // 3. 统计各状态工单数量
    console.log('\n📊 工单统计:')
    const statsResult = await client.query(`
      SELECT status, COUNT(*) as count
      FROM drone.work_orders
      GROUP BY status
      ORDER BY count DESC
    `)
    statsResult.rows.forEach(row => {
      console.log(`   ${row.status}: ${row.count} 个`)
    })

    // 4. 查看用户列表
    console.log('\n👥 用户列表:')
    const userResult = await client.query('SELECT id, username, real_name, role FROM drone.users')
    userResult.rows.forEach(row => {
      console.log(`   - ${row.real_name} (${row.username}) - ${row.role}`)
      console.log(`     ID: ${row.id}`)
    })

  } catch (err) {
    console.error('❌ 错误:', err.message)
  } finally {
    await client.end()
  }
}

testWorkflow()
