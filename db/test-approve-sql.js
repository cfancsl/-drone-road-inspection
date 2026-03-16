import { Client } from 'pg'

const client = new Client({
  host: process.env.DB_HOST,
  port: 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: false
})

async function test() {
  await client.connect()
  
  // 获取一个 submitted 工单
  const woRes = await client.query(`SELECT id FROM drone.work_orders WHERE status = 'submitted' LIMIT 1`)
  if (woRes.rows.length === 0) {
    console.log('没有 submitted 状态的工单')
    await client.end()
    return
  }
  
  const woId = woRes.rows[0].id
  console.log('测试工单 ID:', woId)
  
  try {
    // 直接测试 SQL
    console.log('\n测试 SQL 更新...')
    const res = await client.query(`
      UPDATE drone.construction_records 
      SET approval_status = $1, approved_by = $2, approved_at = CURRENT_TIMESTAMP, approval_notes = $3
      WHERE work_order_id = $4
      RETURNING *
    `, ['approved', null, '测试备注', woId])
    
    console.log('更新成功:', res.rows.length, '行')
    
    // 更新工单
    const woRes2 = await client.query(`
      UPDATE drone.work_orders 
      SET status = $1, completed_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `, ['completed', woId])
    
    console.log('工单更新成功:', woRes2.rows.length, '行')
    
  } catch (err) {
    console.error('SQL 错误:', err.message)
    console.error('错误详情:', err.detail)
  }
  
  await client.end()
}

test()
