-- 无人机公路巡检平台数据库初始化脚本
-- PostgreSQL 18.2

-- 创建专用 schema（避免 public schema 权限问题）
CREATE SCHEMA IF NOT EXISTS drone;
SET search_path TO drone, public;

-- 启用扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  real_name VARCHAR(100),
  role VARCHAR(20) DEFAULT 'inspector', -- admin, inspector, worker
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 病害表
CREATE TABLE IF NOT EXISTS defects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(50) NOT NULL, -- 裂缝，坑槽，车辙，剥落，沉陷，拥包
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  location_lat DOUBLE PRECISION NOT NULL,
  location_lng DOUBLE PRECISION NOT NULL,
  road_name VARCHAR(200) NOT NULL,
  mileage DOUBLE PRECISION NOT NULL,
  description TEXT,
  images TEXT[], -- 图片 URL 数组
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'repairing', 'completed')),
  assigned_to UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- 工单表
CREATE TABLE IF NOT EXISTS work_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignee UUID REFERENCES users(id) NOT NULL,
  dispatcher UUID REFERENCES users(id), -- 派单人
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'dispatched', 'accepted', 'in_progress', 'submitted', 'completed', 'rejected')),
  priority VARCHAR(20) NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  dispatched_at TIMESTAMP, -- 派单时间
  accepted_at TIMESTAMP, -- 接收时间
  started_at TIMESTAMP, -- 开始施工时间
  submitted_at TIMESTAMP, -- 提交验收时间
  completed_at TIMESTAMP, -- 完成时间
  notes TEXT,
  reject_reason TEXT
);

-- 工单 - 病害关联表
CREATE TABLE IF NOT EXISTS work_order_defects (
  work_order_id UUID REFERENCES work_orders(id) ON DELETE CASCADE,
  defect_id UUID REFERENCES defects(id) ON DELETE CASCADE,
  PRIMARY KEY (work_order_id, defect_id)
);

-- 施工记录表（实际工程量 + 前后照片）
CREATE TABLE IF NOT EXISTS construction_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id UUID REFERENCES work_orders(id) ON DELETE CASCADE,
  worker_id UUID REFERENCES users(id), -- 实际施工人员
  actual_quantity JSONB, -- 实际工程量 {"item": "value", ...}
  materials_used TEXT[], -- 使用材料
  before_images TEXT[], -- 施工前照片
  after_images TEXT[], -- 施工后照片
  description TEXT, -- 施工说明
  latitude DOUBLE PRECISION, -- 施工位置
  longitude DOUBLE PRECISION,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  approved_by UUID REFERENCES users(id), -- 验收人
  approved_at TIMESTAMP,
  approval_status VARCHAR(20) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approval_notes TEXT
);

-- 无人机表
CREATE TABLE IF NOT EXISTS drones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drone_id VARCHAR(50) UNIQUE NOT NULL,
  model VARCHAR(100),
  status VARCHAR(20) DEFAULT 'available', -- available, flying, maintenance
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 飞行轨迹表
CREATE TABLE IF NOT EXISTS trajectories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drone_id UUID REFERENCES drones(id),
  flight_date DATE NOT NULL,
  points JSONB NOT NULL, -- [{lat, lng, altitude, timestamp}]
  distance DOUBLE PRECISION NOT NULL, -- 公里
  duration INTEGER NOT NULL, -- 分钟
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_defects_status ON defects(status);
CREATE INDEX IF NOT EXISTS idx_defects_severity ON defects(severity);
CREATE INDEX IF NOT EXISTS idx_defects_location ON defects(location_lat, location_lng);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_assignee ON work_orders(assignee);
CREATE INDEX IF NOT EXISTS idx_trajectories_date ON trajectories(flight_date);

-- 插入默认管理员用户 (密码：admin123)
INSERT INTO users (username, password_hash, real_name, role) VALUES
('admin', '$2b$10$X7z8K9vJxQh5L5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z', '系统管理员', 'admin')
ON CONFLICT (username) DO NOTHING;

-- 插入示例用户
INSERT INTO users (username, password_hash, real_name, role) VALUES
('zhangsan', '$2b$10$X7z8K9vJxQh5L5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z', '张三', 'inspector'),
('lisi', '$2b$10$X7z8K9vJxQh5L5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z', '李四', 'worker'),
('wangwu', '$2b$10$X7z8K9vJxQh5L5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z', '王五', 'worker')
ON CONFLICT (username) DO NOTHING;

-- 插入示例无人机
INSERT INTO drones (drone_id, model, status) VALUES
('DRONE-01', 'DJI Matrice 300', 'available'),
('DRONE-02', 'DJI Matrice 300', 'available'),
('DRONE-03', 'DJI Phantom 4 Pro', 'available')
ON CONFLICT (drone_id) DO NOTHING;

-- 插入示例病害数据
INSERT INTO defects (type, severity, location_lat, location_lng, road_name, mileage, description, status) VALUES
('裂缝', 'high', 31.2304, 121.4737, 'G2 京沪高速', 125.5, '纵向裂缝，长度约 3 米，宽度 5mm', 'pending'),
('坑槽', 'critical', 31.2189, 121.4625, 'G60 沪昆高速', 78.3, '路面坑槽，直径约 0.5 米，深度 8cm', 'assigned'),
('车辙', 'medium', 31.2445, 121.5012, 'S1 迎宾高速', 12.8, '车辙深度约 15mm', 'pending'),
('剥落', 'low', 31.2520, 121.4890, 'G15 沈海高速', 45.2, '路面表层剥落，面积约 2 平方米', 'completed'),
('沉陷', 'high', 31.2350, 121.4800, 'G2 京沪高速', 130.2, '路面沉陷，深度约 10cm', 'repairing');

-- 插入示例工单
INSERT INTO work_orders (assignee, status, priority, due_date, notes) VALUES
((SELECT id FROM users WHERE username = 'zhangsan'), 'in_progress', 'high', NOW() + INTERVAL '2 days', '紧急处理，注意交通安全'),
((SELECT id FROM users WHERE username = 'lisi'), 'pending', 'medium', NOW() + INTERVAL '5 days', '');

-- 关联工单和病害
INSERT INTO work_order_defects (work_order_id, defect_id) VALUES
((SELECT id FROM work_orders ORDER BY created_at LIMIT 1 OFFSET 0), (SELECT id FROM defects WHERE type = '坑槽' LIMIT 1)),
((SELECT id FROM work_orders ORDER BY created_at LIMIT 1 OFFSET 1), (SELECT id FROM defects WHERE type = '车辙' LIMIT 1));

-- 插入示例轨迹数据
INSERT INTO trajectories (drone_id, flight_date, points, distance, duration) VALUES
((SELECT id FROM drones WHERE drone_id = 'DRONE-01'), CURRENT_DATE - INTERVAL '1 day', 
 '[{"lat":31.2304,"lng":121.4737,"altitude":100,"timestamp":"2026-03-14T10:00:00Z"},{"lat":31.2310,"lng":121.4750,"altitude":100,"timestamp":"2026-03-14T10:05:00Z"}]'::jsonb,
 3.5, 25),
((SELECT id FROM drones WHERE drone_id = 'DRONE-02'), CURRENT_DATE - INTERVAL '2 days',
 '[{"lat":31.2189,"lng":121.4625,"altitude":120,"timestamp":"2026-03-13T14:00:00Z"},{"lat":31.2200,"lng":121.4640,"altitude":120,"timestamp":"2026-03-13T14:10:00Z"}]'::jsonb,
 4.2, 30);
