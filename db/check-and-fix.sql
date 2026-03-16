-- =============================================
-- 无人机巡检系统 - 数据库表结构完善
-- =============================================

-- 1. 给 work_orders 表添加路线相关字段
ALTER TABLE drone.work_orders 
ADD COLUMN IF NOT EXISTS road_code VARCHAR(20),
ADD COLUMN IF NOT EXISTS road_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS start_mileage NUMERIC(10,1),
ADD COLUMN IF NOT EXISTS end_mileage NUMERIC(10,1),
ADD COLUMN IF NOT EXISTS total_area NUMERIC(10,2);

-- 2. 给 defects 表添加路线编码字段
ALTER TABLE drone.defects 
ADD COLUMN IF NOT EXISTS road_code VARCHAR(20);

-- 3. 给 defects 表添加面积、长度、宽度字段
ALTER TABLE drone.defects 
ADD COLUMN IF NOT EXISTS area NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS length NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS width NUMERIC(10,2);

-- 4. 创建巡检记录表（无人机巡检历史）
CREATE TABLE IF NOT EXISTS drone.inspections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drone_id UUID REFERENCES drone.drones(id),
  inspection_time TIMESTAMP NOT NULL,
  road_code VARCHAR(20) NOT NULL,
  road_name VARCHAR(100) NOT NULL,
  start_mileage NUMERIC(10,1) NOT NULL,
  end_mileage NUMERIC(10,1) NOT NULL,
  distance NUMERIC(10,2), -- 飞行距离 (km)
  duration INTEGER, -- 飞行时长 (分钟)
  defect_count INTEGER DEFAULT 0, -- 发现病害数量
  has_video BOOLEAN DEFAULT false, -- 是否有录像
  status VARCHAR(20) DEFAULT 'completed', -- completed, in_progress
  trajectory JSONB, -- 飞行轨迹 [{lat, lng}]
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. 创建 AI 识别问题表
CREATE TABLE IF NOT EXISTS drone.ai_problems (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inspection_id UUID REFERENCES drone.inspections(id),
  type VARCHAR(50) NOT NULL, -- 病害类型
  road_code VARCHAR(20) NOT NULL,
  road_name VARCHAR(100) NOT NULL,
  mileage NUMERIC(10,1) NOT NULL,
  location_lat DOUBLE PRECISION NOT NULL,
  location_lng DOUBLE PRECISION NOT NULL,
  confidence NUMERIC(5,4) NOT NULL, -- 置信度 0-1
  status VARCHAR(20) DEFAULT 'pending', -- pending, confirmed, rejected
  description TEXT,
  area NUMERIC(10,2),
  length NUMERIC(10,2),
  width NUMERIC(10,2),
  suggested_severity VARCHAR(20), -- AI 建议等级
  images TEXT[], -- AI 识别照片
  review_comment TEXT, -- 复核意见
  defect_id UUID REFERENCES drone.defects(id), -- 关联的病害 ID
  detect_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. 创建结算单表
CREATE TABLE IF NOT EXISTS drone.settlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  settlement_no VARCHAR(50) UNIQUE NOT NULL,
  contractor_id UUID REFERENCES drone.users(id), -- 结算单位/个人
  contractor_type VARCHAR(20) NOT NULL, -- company, individual
  road_code VARCHAR(20) NOT NULL,
  road_name VARCHAR(100) NOT NULL,
  start_mileage NUMERIC(10,1) NOT NULL,
  end_mileage NUMERIC(10,1) NOT NULL,
  work_order_ids UUID[], -- 关联工单
  total_quantity NUMERIC(10,2) NOT NULL, -- 总结算工程量
  unit_price NUMERIC(10,2) NOT NULL, -- 单价
  total_amount NUMERIC(12,2) NOT NULL, -- 结算总金额
  paid_amount NUMERIC(12,2) DEFAULT 0, -- 已支付金额
  unpaid_amount NUMERIC(12,2), -- 未支付金额
  status VARCHAR(20) DEFAULT 'unpaid', -- unpaid, partial, completed
  settlement_date TIMESTAMP NOT NULL,
  payment_date TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID REFERENCES drone.users(id)
);

-- 7. 创建索引
CREATE INDEX IF NOT EXISTS idx_defects_road_code ON drone.defects(road_code);
CREATE INDEX IF NOT EXISTS idx_defects_status ON drone.defects(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_road ON drone.work_orders(road_code);
CREATE INDEX IF NOT EXISTS idx_inspections_drone ON drone.inspections(drone_id);
CREATE INDEX IF NOT EXISTS idx_inspections_time ON drone.inspections(inspection_time);
CREATE INDEX IF NOT EXISTS idx_ai_problems_status ON drone.ai_problems(status);
CREATE INDEX IF NOT EXISTS idx_ai_problems_confidence ON drone.ai_problems(confidence);
CREATE INDEX IF NOT EXISTS idx_settlements_contractor ON drone.settlements(contractor_id);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON drone.settlements(status);

-- 8. 添加注释
COMMENT ON TABLE drone.inspections IS '无人机巡检记录表';
COMMENT ON TABLE drone.ai_problems IS 'AI 识别问题表';
COMMENT ON TABLE drone.settlements IS '结算单表';

-- 9. 插入示例巡检数据
INSERT INTO drone.inspections (drone_id, inspection_time, road_code, road_name, start_mileage, end_mileage, distance, duration, defect_count, has_video, status, trajectory, notes)
SELECT 
  d.id,
  NOW() - INTERVAL '2 days',
  'G56',
  'G56 杭瑞高速',
  0,
  50,
  50.5,
  35,
  8,
  true,
  'completed',
  '[{"lat":25.040609,"lng":102.712251},{"lat":25.045,"lng":102.720},{"lat":25.050,"lng":102.730}]'::jsonb,
  '例行巡检'
FROM drone.drones d
WHERE d.drone_id = 'DRONE-01'
ON CONFLICT DO NOTHING;

-- 10. 插入示例 AI 识别问题
INSERT INTO drone.ai_problems (inspection_id, type, road_code, road_name, mileage, location_lat, location_lng, confidence, status, description, area, length, width, suggested_severity, images)
SELECT 
  i.id,
  '裂缝',
  'G56',
  'G56 杭瑞高速',
  12.5,
  25.040609,
  102.712251,
  0.92,
  'confirmed',
  '纵向裂缝，沿行车方向延伸',
  45,
  12,
  5,
  'high',
  ARRAY['https://picsum.photos/seed/ai-crack1/400/300']
FROM drone.inspections i
WHERE i.road_code = 'G56'
ON CONFLICT DO NOTHING;

-- 11. 插入示例结算单
INSERT INTO drone.settlements (settlement_no, contractor_id, contractor_type, road_code, road_name, start_mileage, end_mileage, total_quantity, unit_price, total_amount, status, settlement_date, notes)
SELECT 
  'SET-202603-001',
  u.id,
  'company',
  'G56',
  'G56 杭瑞高速',
  0,
  50,
  125.50,
  180,
  22590,
  'completed',
  NOW(),
  '3 月份结算单'
FROM drone.users u
WHERE u.real_name = '云南路桥股份有限公司'
ON CONFLICT DO NOTHING;
