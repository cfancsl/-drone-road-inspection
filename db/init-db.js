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
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
})

async function initDatabase() {
  try {
    console.log('📡 正在连接数据库...')
    await client.connect()
    console.log('✅ 数据库连接成功')

    // 读取初始化 SQL
    const sqlPath = path.join(__dirname, 'init.sql')
    const sql = fs.readFileSync(sqlPath, 'utf-8')
    
    console.log('📝 正在执行数据库初始化脚本...')
    await client.query(sql)
    console.log('✅ 数据库初始化完成')

    // 验证表创建
    const tables = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `)
    console.log('\n📊 已创建的表:')
    tables.rows.forEach(row => console.log(`   - ${row.table_name}`))

    // 验证数据
    const defectCount = await client.query('SELECT COUNT(*) FROM drone.defects')
    const userCount = await client.query('SELECT COUNT(*) FROM drone.users')
    const droneCount = await client.query('SELECT COUNT(*) FROM drone.drones')
    const woCount = await client.query('SELECT COUNT(*) FROM drone.work_orders')
    const recordCount = await client.query('SELECT COUNT(*) FROM drone.construction_records')
    
    console.log('\n📈 初始数据:')
    console.log(`   - 用户：${userCount.rows[0].count} 个`)
    console.log(`   - 病害：${defectCount.rows[0].count} 个`)
    console.log(`   - 无人机：${droneCount.rows[0].count} 个`)
    console.log(`   - 工单：${woCount.rows[0].count} 个`)
    console.log(`   - 施工记录：${recordCount.rows[0].count} 个`)

  } catch (err) {
    console.error('❌ 初始化失败:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

initDatabase()
