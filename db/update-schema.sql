-- 更新工单表结构 - 添加新字段
ALTER TABLE drone.work_orders 
ADD COLUMN IF NOT EXISTS dispatcher UUID,
ADD COLUMN IF NOT EXISTS dispatched_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS started_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS reject_reason TEXT;

-- 创建施工记录表
CREATE TABLE IF NOT EXISTS drone.construction_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID REFERENCES drone.work_orders(id) ON DELETE CASCADE,
  worker_id UUID REFERENCES drone.users(id),
  actual_quantity JSONB,
  materials_used TEXT[],
  before_images TEXT[],
  after_images TEXT[],
  description TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  approved_by UUID REFERENCES drone.users(id),
  approved_at TIMESTAMP,
  approval_status VARCHAR(20) DEFAULT 'pending',
  approval_notes TEXT
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_construction_records_work_order ON drone.construction_records(work_order_id);
CREATE INDEX IF NOT EXISTS idx_construction_records_approval ON drone.construction_records(approval_status);
