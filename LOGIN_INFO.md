# 🔐 用户登录信息

## 📋 默认用户列表

所有用户的**初始密码均为**: `123456`

| 用户名 | 密码 | 姓名 | 角色 | 权限说明 |
|--------|------|------|------|---------|
| `admin` | 123456 | 系统管理员 | admin | 最高权限，可派单、验收 |
| `zhangsan` | 123456 | 张三 | inspector | 巡检员，可接收任务、施工 |
| `lisi` | 123456 | 李四 | worker | 工人，可接收任务、施工 |
| `wangwu` | 123456 | 王五 | worker | 工人，可接收任务、施工 |

---

## 🔑 登录 API

### 请求
```bash
POST http://172.19.27.246:3000/api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "123456"
}
```

### 成功响应
```json
{
  "message": "登录成功",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "c8d3c7a9-88d0-465e-9740-83c045c84e5a",
    "username": "admin",
    "realName": "系统管理员",
    "role": "admin"
  }
}
```

### 失败响应
```json
{
  "error": "用户名或密码错误"
}
```

---

## 📡 使用 Token

登录成功后，在后续请求的 Header 中添加：

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 示例
```bash
curl http://172.19.27.246:3000/api/workorders \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🔧 修改密码

### 请求
```bash
POST http://172.19.27.246:3000/api/auth/change-password
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{
  "oldPassword": "123456",
  "newPassword": "your_new_password"
}
```

---

## 🧪 测试命令

### 1. 登录
```bash
curl -X POST http://172.19.27.246:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"123456"}'
```

### 2. 获取当前用户信息
```bash
curl http://172.19.27.246:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3. 查询工单列表（需要登录）
```bash
curl http://172.19.27.246:3000/api/workorders \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## ⚠️ 安全建议

1. **首次登录后立即修改密码**
2. 生产环境应使用更强的 JWT_SECRET
3. 考虑添加密码复杂度要求
4. 添加登录失败次数限制
5. 使用 HTTPS 加密传输

---

## 📱 前端集成示例

```javascript
// 登录
async function login(username, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
  const data = await res.json()
  
  if (data.token) {
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
  }
  
  return data
}

// 获取存储的 Token
function getToken() {
  return localStorage.getItem('token')
}

// 在 API 请求中使用
async function apiRequest(url, options = {}) {
  const token = getToken()
  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${token}`
  }
  
  const res = await fetch(url, { ...options, headers })
  
  if (res.status === 401) {
    // Token 过期，跳转登录
    localStorage.removeItem('token')
    window.location.href = '/login'
  }
  
  return res
}
```

---

**更新时间**: 2026-03-15  
**服务器**: http://172.19.27.246:3000  
**前端**: http://172.19.27.246:5173
