import { Client } from 'pg'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const client = new Client({
  host: process.env.DB_HOST || 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Sxkj@9313',
  database: process.env.DB_NAME || 'drone_road_inspection',
  ssl: false
})

async function updateSchema() {
  try {
    console.log('📡 正在连接数据库...')
    await client.connect()
    console.log('✅ 数据库连接成功')

    const sqlPath = path.join(__dirname, 'update-schema.sql')
    const sql = fs.readFileSync(sqlPath, 'utf-8')
    
    console.log('📝 正在更新数据库结构...')
    await client.query(sql)
    console.log('✅ 数据库结构更新完成')

    // 验证新表
    const tableCheck = await client.query(`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'drone' AND tablename = 'construction_records'
    `)
    
    if (tableCheck.rows.length > 0) {
      console.log('✅ construction_records 表已创建')
    }

    // 验证工单表新字段
    const columnCheck = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_schema = 'drone' AND table_name = 'work_orders'
      AND column_name IN ('dispatcher', 'dispatched_at', 'accepted_at', 'submitted_at')
    `)
    
    console.log('\n📊 工单表新增字段:')
    columnCheck.rows.forEach(row => console.log(`   - ${row.column_name}`))

  } catch (err) {
    console.error('❌ 更新失败:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

updateSchema()
