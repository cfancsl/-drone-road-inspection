import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'drone-road-inspection-secret-key-2026'

// 验证 Token 中间件
export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未授权，请先登录' })
  }
  
  const token = authHeader.split(' ')[1]
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Token 无效或已过期' })
  }
}

// 可选认证（不强制登录）
export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1]
    try {
      const decoded = jwt.verify(token, JWT_SECRET)
      req.user = decoded
    } catch (err) {
      // Token 无效但继续
    }
  }
  next()
}

// 生成 Token
export function generateToken(user) {
  return jwt.sign(
    { 
      id: user.id, 
      username: user.username, 
      realName: user.real_name,
      role: user.role 
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  )
}

export { JWT_SECRET }
