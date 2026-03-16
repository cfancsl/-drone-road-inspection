import { Client } from 'pg'

const client = new Client({
  host: process.env.DB_HOST || 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Sxkj@9313',
  database: process.env.DB_NAME || 'drone_road_inspection',
  ssl: false
})

async function fixConstraint() {
  try {
    await client.connect()
    console.log('✅ 数据库连接成功')

    // 删除旧约束
    console.log('📝 删除旧约束...')
    await client.query(`
      ALTER TABLE drone.work_orders 
      DROP CONSTRAINT IF EXISTS work_orders_status_check
    `)
    
    // 创建新约束（包含所有状态）
    console.log('📝 创建新约束...')
    await client.query(`
      ALTER TABLE drone.work_orders 
      ADD CONSTRAINT work_orders_status_check 
      CHECK (status IN ('pending', 'dispatched', 'accepted', 'in_progress', 'submitted', 'completed', 'rejected'))
    `)
    
    console.log('✅ 约束修复完成')
    
    // 验证约束
    const result = await client.query(`
      SELECT conname, pg_get_constraintdef(oid) as def
      FROM pg_constraint 
      WHERE conname = 'work_orders_status_check'
    `)
    console.log('\n📊 当前约束:')
    console.log('   名称:', result.rows[0].conname)
    console.log('   定义:', result.rows[0].def)
    
  } catch (err) {
    console.error('❌ 错误:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

fixConstraint()
