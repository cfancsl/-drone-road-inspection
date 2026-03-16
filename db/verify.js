import { Client } from 'pg'

const client = new Client({
  host: process.env.DB_HOST || 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Sxkj@9313',
  database: process.env.DB_NAME || 'drone_road_inspection',
  ssl: false
})

async function verify() {
  try {
    await client.connect()
    
    // 检查 schema
    const schemas = await client.query(`
      SELECT schema_name FROM information_schema.schemata 
      WHERE schema_name IN ('public', 'drone')
    `)
    console.log('📁 Schemas:', schemas.rows.map(r => r.schema_name))
    
    // 检查表
    const tables = await client.query(`
      SELECT schemaname, tablename FROM pg_tables 
      WHERE schemaname IN ('public', 'drone')
      ORDER BY schemaname, tablename
    `)
    console.log('\n📊 数据表:')
    tables.rows.forEach(row => console.log(`   ${row.schemaname}.${row.tablename}`))
    
    // 验证数据
    const result = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM drone.users) as users,
        (SELECT COUNT(*) FROM drone.defects) as defects,
        (SELECT COUNT(*) FROM drone.drones) as drones,
        (SELECT COUNT(*) FROM drone.work_orders) as work_orders,
        (SELECT COUNT(*) FROM drone.trajectories) as trajectories
    `)
    console.log('\n📈 数据统计:')
    console.log(`   用户：${result.rows[0].users}`)
    console.log(`   病害：${result.rows[0].defects}`)
    console.log(`   无人机：${result.rows[0].drones}`)
    console.log(`   工单：${result.rows[0].work_orders}`)
    console.log(`   轨迹：${result.rows[0].trajectories}`)
    
  } catch (err) {
    console.error('❌ 验证失败:', err.message)
  } finally {
    await client.end()
  }
}

verify()
