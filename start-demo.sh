#!/bin/bash

# 无人机公路巡检系统 - 快速启动脚本
# 用于演示前快速检查和启动系统

set -e

echo "=========================================="
echo "🛰️  无人机公路巡检系统 - 快速启动"
echo "=========================================="
echo ""

PROJECT_DIR="/home/admin/.openclaw/workspace/drone-road-inspection"
cd "$PROJECT_DIR"

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查函数
check_step() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓${NC} $1"
    else
        echo -e "${RED}✗${NC} $1"
        exit 1
    fi
}

warn_step() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# 1. 检查 Node.js
echo "1. 检查 Node.js..."
node --version > /dev/null 2>&1
check_step "Node.js 已安装"

# 2. 检查依赖
echo "2. 检查项目依赖..."
if [ -d "node_modules" ]; then
    check_step "node_modules 存在"
else
    warn_step "node_modules 不存在，正在安装依赖..."
    npm install
    check_step "依赖安装完成"
fi

# 3. 检查环境配置
echo "3. 检查环境配置..."
if [ -f ".env" ]; then
    check_step ".env 文件存在"
    # 验证数据库连接
    echo "4. 验证数据库连接..."
    node -e "
    const { Pool } = require('pg');
    const pool = new Pool({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: false
    });
    pool.query('SELECT NOW()', (err, res) => {
      if (err) {
        console.error('数据库连接失败:', err.message);
        process.exit(1);
      }
      console.log('数据库连接成功:', res.rows[0].now);
      pool.end();
      process.exit(0);
    });
    " 2>/dev/null && check_step "数据库连接成功" || warn_step "数据库连接失败（可能网络问题）"
else
    warn_step ".env 文件不存在"
fi

# 4. 检查构建
echo "5. 检查前端构建..."
if [ -d "dist" ]; then
    check_step "dist 目录存在"
else
    warn_step "dist 目录不存在，正在构建..."
    npm run build
    check_step "前端构建完成"
fi

# 5. 检查端口
echo "6. 检查端口占用..."
if netstat -tuln 2>/dev/null | grep -q ":3000"; then
    warn_step "端口 3000 已被占用"
    read -p "是否关闭现有进程？(y/N): " confirm
    if [ "$confirm" = "y" ]; then
        pkill -f "node server" || true
        sleep 2
        check_step "已关闭现有进程"
    fi
else
    check_step "端口 3000 可用"
fi

# 6. 启动服务器
echo ""
echo "7. 启动 API 服务器..."
echo ""
echo "=========================================="
echo "✅ 系统启动准备就绪！"
echo "=========================================="
echo ""
echo "访问地址："
echo "  - http://localhost:5137"
echo ""
echo "测试账号："
echo "  - admin / 123456 (管理员)"
echo "  - zhangsan / 123456 (巡检员)"
echo "  - lisi / 123456 (养护工人)"
echo ""
echo "按 Ctrl+C 停止服务器"
echo "=========================================="
echo ""

# 启动服务器
npm run server
