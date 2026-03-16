# 🔧 网络访问配置指南

## ✅ 当前状态

| 服务 | 端口 | 监听地址 | 状态 |
|------|------|---------|------|
| 前端 (Vite) | 5173 | 0.0.0.0 | ✅ 运行中 |
| API (Express) | 3000 | 0.0.0.0 | ✅ 运行中 |

本机 IP: `172.19.27.246`

---

## 🔍 问题诊断

### 已确认正常
- ✅ 服务监听在 `0.0.0.0`（允许外部访问）
- ✅ 本机防火墙未启用（firewalld inactive）
- ✅ 本地访问测试通过（HTTP 200）

### 可能原因
如果另一台服务器无法访问，可能是：

1. **云服务商安全组规则**（最常见）
2. **中间网络设备防火墙**
3. **路由问题**

---

## 📋 解决方案

### 方案 1: 配置阿里云安全组（推荐）

如果这是阿里云 ECS 实例：

1. 登录 [阿里云控制台](https://ecs.console.aliyun.com/)
2. 进入 **ECS 实例** → 找到当前服务器
3. 点击 **安全组** → **配置规则**
4. 添加入站规则：

| 优先级 | 协议 | 端口 | 授权对象 | 描述 |
|--------|------|------|----------|------|
| 1 | TCP | 5173 | 0.0.0.0/0 | 前端开发服务器 |
| 1 | TCP | 3000 | 0.0.0.0/0 | API 服务器 |

5. 保存后等待 1-2 分钟生效

---

### 方案 2: 启用并配置 firewalld（如果需要）

```bash
# 启动防火墙
systemctl start firewalld
systemctl enable firewalld

# 添加端口
firewall-cmd --permanent --add-port=5173/tcp
firewall-cmd --permanent --add-port=3000/tcp

# 重载配置
firewall-cmd --reload

# 验证
firewall-cmd --list-ports
```

---

### 方案 3: 配置 iptables（如果 firewalld 不可用）

```bash
# 允许 5173 和 3000 端口
iptables -I INPUT -p tcp --dport 5173 -j ACCEPT
iptables -I INPUT -p tcp --dport 3000 -j ACCEPT

# 保存规则（根据系统选择）
service iptables save
# 或
iptables-save > /etc/iptables/rules.v4
```

---

## 🧪 测试方法

### 从另一台服务器测试

```bash
# 测试连通性
ping 172.19.27.246

# 测试端口（任选其一）
curl -v http://172.19.27.246:5173
curl -v http://172.19.27.246:3000/api/health

# 或使用 telnet
telnet 172.19.27.246 5173
telnet 172.19.27.246 3000

# 或使用 nc
nc -zv 172.19.27.246 5173
nc -zv 172.19.27.246 3000
```

### 预期结果

**成功**:
```
* Connected to 172.19.27.246 (172.19.27.246) port 5173
> GET / HTTP/1.1
< HTTP/1.1 200 OK
```

**失败（超时）**:
```
* Connection timed out
```
→ 说明是防火墙/安全组问题

**失败（拒绝连接）**:
```
* Connection refused
```
→ 说明服务未运行或监听地址错误

---

## 🚀 快速启动脚本

创建启动脚本 `start-all.sh`：

```bash
#!/bin/bash
cd /home/admin/.openclaw/workspace/drone-road-inspection

# 停止旧进程
pkill -f "node server/index.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
sleep 1

# 启动 API 服务器
nohup node server/index.js > /tmp/api.log 2>&1 &
echo "✅ API 服务器启动 (端口 3000)"

# 启动前端开发服务器
nohup npm run dev -- --host 0.0.0.0 > /tmp/vite.log 2>&1 &
echo "✅ 前端服务器启动 (端口 5173)"

sleep 3
echo ""
echo "📡 访问地址:"
echo "   前端：http://172.19.27.246:5173"
echo "   API:  http://172.19.27.246:3000/api/health"
```

使用：
```bash
chmod +x start-all.sh
./start-all.sh
```

---

## 📝 生产环境部署建议

开发环境（当前）使用 Vite 开发服务器，生产环境建议：

1. **构建前端静态文件**:
```bash
npm run build
```

2. **使用 Nginx 反向代理**:
```nginx
server {
    listen 80;
    server_name 172.19.27.246;
    
    # 前端静态文件
    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # API 代理
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

3. **使用 PM2 管理进程**:
```bash
npm install -g pm2
pm2 start server/index.js --name api
pm2 save
pm2 startup
```

---

## 🔗 相关文档

- [API_WORKFLOW.md](./API_WORKFLOW.md) - API 使用文档
- [TEST_REPORT.md](./TEST_REPORT.md) - 测试报告
- [DEPLOYMENT_SUMMARY.md](./DEPLOYMENT_SUMMARY.md) - 部署总结

---

**更新时间**: 2026-03-15  
**服务器 IP**: 172.19.27.246  
**前端端口**: 5173  
**API 端口**: 3000
