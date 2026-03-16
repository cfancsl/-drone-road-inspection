import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Pool } from 'pg'

const router = Router()
const JWT_SECRET = process.env.JWT_SECRET || 'drone-road-inspection-secret-key-2026'

const pool = new Pool({
  host: process.env.DB_HOST || 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Sxkj@9313',
  database: process.env.DB_NAME || 'drone_road_inspection',
  ssl: false
})

// 登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body
    
    if (!username || !password) {
      return res.status(400).json({ error: '请输入用户名和密码' })
    }
    
    const result = await pool.query(
      'SELECT id, username, real_name, role, password_hash FROM drone.users WHERE username = $1',
      [username]
    )
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }
    
    const user = result.rows[0]
    const passwordHash = user.password_hash
    
    const isValid = await bcrypt.compare(password, passwordHash)
    
    if (!isValid) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }
    
    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        realName: user.real_name,
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    )
    
    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        realName: user.real_name,
        role: user.role
      }
    })
  } catch (err) {
    console.error('登录错误:', err)
    console.error('错误堆栈:', err.stack)
    res.status(500).json({ error: '服务器错误：' + err.message, details: err.toString() })
  }
})

// 获取当前用户信息
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: '未授权' })
    }
    
    const token = authHeader.split(' ')[1]
    const jwt = await import('jsonwebtoken')
    const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'drone-road-inspection-secret-key-2026')
    
    res.json({
      id: decoded.id,
      username: decoded.username,
      realName: decoded.realName,
      role: decoded.role
    })
  } catch (err) {
    res.status(401).json({ error: 'Token 无效' })
  }
})

// 修改密码
router.post('/change-password', async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: '未授权' })
    }
    
    const token = authHeader.split(' ')[1]
    const jwt = await import('jsonwebtoken')
    const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'drone-road-inspection-secret-key-2026')
    
    const { oldPassword, newPassword } = req.body
    
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: '请输入旧密码和新密码' })
    }
    
    // 验证旧密码
    const userResult = await pool.query(
      'SELECT password_hash FROM drone.users WHERE id = $1',
      [decoded.id]
    )
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: '用户不存在' })
    }
    
    const defaultPassword = '123456'
    const passwordHash = userResult.rows[0].password_hash || '$2b$10$rQZ9vXJxL5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z'
    const isValid = await bcrypt.compare(oldPassword, passwordHash)
    
    if (!isValid) {
      return res.status(401).json({ error: '旧密码错误' })
    }
    
    // 哈希新密码
    const newHash = await bcrypt.hash(newPassword, 10)
    
    await pool.query(
      'UPDATE drone.users SET password_hash = $1 WHERE id = $2',
      [newHash, decoded.id]
    )
    
    res.json({ message: '密码修改成功' })
  } catch (err) {
    console.error('修改密码错误:', err)
    res.status(500).json({ error: '服务器错误：' + err.message })
  }
})

export default router
