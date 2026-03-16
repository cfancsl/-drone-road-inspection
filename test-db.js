import { Client } from 'pg';

const client = new Client({
  host: 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: 5432,
  user: 'postgres',
  password: 'Sxkj@9313',
  database: 'postgres',
  ssl: false
});

async function test() {
  try {
    await client.connect();
    console.log('✅ 连接成功!');
    
    // 检查现有数据库
    const dbs = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false');
    console.log('现有数据库:', dbs.rows.map(r => r.datname));
    
    // 创建专用数据库
    const dbName = 'drone_road_inspection';
    const dbExists = dbs.rows.some(r => r.datname === dbName);
    
    if (!dbExists) {
      console.log(`📡 正在创建数据库：${dbName}...`);
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ 数据库 ${dbName} 创建成功`);
    } else {
      console.log(`ℹ️  数据库 ${dbName} 已存在`);
    }
    
    // 检查 schema 权限
    const schemaCheck = await client.query(`
      SELECT has_schema_privilege('postgres', 'public', 'CREATE') as can_create
    `);
    console.log('Schema 创建权限:', schemaCheck.rows[0].can_create);
    
    await client.end();
  } catch (err) {
    console.error('❌ 错误:', err.message);
    process.exit(1);
  }
}

test();
