-- =============================================
-- 用户管理模块 - 完整数据库结构
-- =============================================

-- 1. 创建组织架构表（部门/单位）
CREATE TABLE IF NOT EXISTS drone.organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID REFERENCES drone.organizations(id), -- 父级组织（支持树形结构）
  org_code VARCHAR(50) UNIQUE NOT NULL, -- 组织编码
  org_name VARCHAR(100) NOT NULL, -- 组织名称
  org_type VARCHAR(20) NOT NULL, -- company:公司，department:部门，office:办公室
  level INTEGER DEFAULT 1, -- 组织层级
  leader_id UUID REFERENCES drone.users(id), -- 负责人
  contact_person VARCHAR(50), -- 联系人
  contact_phone VARCHAR(20), -- 联系电话
  address VARCHAR(200), -- 地址
  sort_order INTEGER DEFAULT 0, -- 排序
  status VARCHAR(20) DEFAULT 'active', -- active, inactive
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. 创建角色表
CREATE TABLE IF NOT EXISTS drone.roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_code VARCHAR(50) UNIQUE NOT NULL, -- 角色编码
  role_name VARCHAR(100) NOT NULL, -- 角色名称
  description TEXT, -- 角色描述
  permissions JSONB, -- 权限配置
  sort_order INTEGER DEFAULT 0, -- 排序
  status VARCHAR(20) DEFAULT 'active', -- active, inactive
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. 创建用户 - 角色关联表（支持多角色）
CREATE TABLE IF NOT EXISTS drone.user_roles (
  user_id UUID REFERENCES drone.users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES drone.roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

-- 4. 创建用户 - 组织关联表
CREATE TABLE IF NOT EXISTS drone.user_organization (
  user_id UUID REFERENCES drone.users(id) ON DELETE CASCADE,
  org_id UUID REFERENCES drone.organizations(id) ON DELETE CASCADE,
  position VARCHAR(50), -- 职位
  is_primary BOOLEAN DEFAULT true, -- 是否主要组织
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, org_id)
);

-- 5. 创建权限表
CREATE TABLE IF NOT EXISTS drone.permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  permission_code VARCHAR(100) UNIQUE NOT NULL, -- 权限编码
  permission_name VARCHAR(100) NOT NULL, -- 权限名称
  module VARCHAR(50), -- 所属模块
  action VARCHAR(50), -- 操作类型：view, add, edit, delete
  description TEXT, -- 权限描述
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. 创建角色 - 权限关联表
CREATE TABLE IF NOT EXISTS drone.role_permissions (
  role_id UUID REFERENCES drone.roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES drone.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 7. 添加索引
CREATE INDEX IF NOT EXISTS idx_organizations_parent ON drone.organizations(parent_id);
CREATE INDEX IF NOT EXISTS idx_organizations_type ON drone.organizations(org_type);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON drone.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON drone.user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_organization_user ON drone.user_organization(user_id);
CREATE INDEX IF NOT EXISTS idx_user_organization_org ON drone.user_organization(org_id);

-- 8. 添加注释
COMMENT ON TABLE drone.organizations IS '组织架构表';
COMMENT ON TABLE drone.roles IS '角色表';
COMMENT ON TABLE drone.user_roles IS '用户 - 角色关联表';
COMMENT ON TABLE drone.user_organization IS '用户 - 组织关联表';
COMMENT ON TABLE drone.permissions IS '权限表';
COMMENT ON TABLE drone.role_permissions IS '角色 - 权限关联表';

-- 9. 插入示例组织架构数据
INSERT INTO drone.organizations (org_code, org_name, org_type, level, contact_person, contact_phone, sort_order) VALUES
('COMP-001', '云南公路巡检总公司', 'company', 1, '总公司办公室', '0871-68888888', 1),
('DEPT-001', '巡检运维部', 'department', 2, '张主任', '0871-68888889', 1),
('DEPT-002', '技术支撑部', 'department', 2, '李经理', '0871-68888890', 2),
('DEPT-003', '财务部', 'department', 2, '王会计', '0871-68888891', 3),
('OFFICE-001', '昆明巡检站', 'office', 3, '赵站长', '0871-68888892', 1),
('OFFICE-002', '大理巡检站', 'office', 3, '钱站长', '0872-26666666', 2),
('OFFICE-003', '曲靖巡检站', 'office', 3, '孙站长', '0874-33333333', 3)
ON CONFLICT (org_code) DO NOTHING;

-- 更新父级组织
UPDATE drone.organizations 
SET parent_id = (SELECT id FROM drone.organizations WHERE org_code = 'COMP-001')
WHERE org_code IN ('DEPT-001', 'DEPT-002', 'DEPT-003')
AND parent_id IS NULL;

UPDATE drone.organizations 
SET parent_id = (SELECT id FROM drone.organizations WHERE org_code = 'DEPT-001')
WHERE org_code IN ('OFFICE-001', 'OFFICE-002', 'OFFICE-003')
AND parent_id IS NULL;

-- 10. 插入示例角色数据
INSERT INTO drone.roles (role_code, role_name, description, permissions, sort_order) VALUES
('admin', '系统管理员', '拥有系统所有权限', '{"modules": ["*"], "actions": ["*"]}'::jsonb, 1),
('manager', '部门经理', '管理部门和用户', '{"modules": ["user", "workorder", "settlement"], "actions": ["view", "add", "edit"]}'::jsonb, 2),
('supervisor', '巡检主管', '负责巡检任务和 AI 复核', '{"modules": ["inspection", "ai-detection", "defect"], "actions": ["view", "add", "edit", "review"]}'::jsonb, 3),
('inspector', '巡检员', '执行巡检任务', '{"modules": ["inspection", "defect"], "actions": ["view", "add"]}'::jsonb, 4),
('worker', '养护工人', '执行养护任务', '{"modules": ["workorder"], "actions": ["view", "update"]}'::jsonb, 5),
('accountant', '财务人员', '负责结算管理', '{"modules": ["settlement", "statistics"], "actions": ["view", "add", "edit"]}'::jsonb, 6)
ON CONFLICT (role_code) DO NOTHING;

-- 11. 插入示例权限数据
INSERT INTO drone.permissions (permission_code, permission_name, module, action, description) VALUES
-- 巡检历史模块
('inspection:view', '查看巡检记录', 'inspection', 'view', '查看无人机巡检历史'),
('inspection:add', '新增巡检记录', 'inspection', 'add', '添加新的巡检记录'),
('inspection:edit', '编辑巡检记录', 'inspection', 'edit', '修改巡检记录'),
-- AI 智能分析模块
('ai:view', '查看 AI 识别', 'ai-detection', 'view', '查看 AI 识别问题'),
('ai:review', 'AI 复核', 'ai-detection', 'review', '人工复核 AI 识别结果'),
-- 病害台账模块
('defect:view', '查看病害', 'defect', 'view', '查看病害台账'),
('defect:add', '新增病害', 'defect', 'add', '添加新病害'),
('defect:edit', '编辑病害', 'defect', 'edit', '修改病害信息'),
('defect:dispatch', '病害派工', 'defect', 'dispatch', '创建派工单'),
-- 派单管理模块
('workorder:view', '查看任务单', 'workorder', 'view', '查看任务单'),
('workorder:add', '创建任务单', 'workorder', 'add', '创建新的任务单'),
('workorder:edit', '编辑任务单', 'workorder', 'edit', '修改任务单'),
('workorder:complete', '完成任务', 'workorder', 'complete', '完成任务单'),
-- 结算管理模块
('settlement:view', '查看结算', 'settlement', 'view', '查看结算单'),
('settlement:add', '创建结算', 'settlement', 'add', '创建结算单'),
('settlement:pay', '结算支付', 'settlement', 'pay', '执行支付操作'),
-- 统计分析模块
('statistics:view', '查看统计', 'statistics', 'view', '查看统计报表'),
-- 用户管理模块
('user:view', '查看用户', 'user', 'view', '查看用户列表'),
('user:add', '新增用户', 'user', 'add', '添加新用户'),
('user:edit', '编辑用户', 'user', 'edit', '修改用户信息'),
('user:delete', '删除用户', 'user', 'delete', '删除用户')
ON CONFLICT (permission_code) DO NOTHING;

-- 12. 关联角色和权限（管理员拥有所有权限）
INSERT INTO drone.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM drone.roles r, drone.permissions p
WHERE r.role_code = 'admin'
ON CONFLICT DO NOTHING;

-- 13. 关联用户和组织
INSERT INTO drone.user_organization (user_id, org_id, position, is_primary)
SELECT 
  (SELECT id FROM drone.users WHERE username = 'admin'),
  (SELECT id FROM drone.organizations WHERE org_code = 'COMP-001'),
  '总经理',
  true
ON CONFLICT DO NOTHING;

INSERT INTO drone.user_organization (user_id, org_id, position, is_primary)
SELECT 
  u.id,
  o.id,
  '巡检员',
  true
FROM drone.users u, drone.organizations o
WHERE u.username IN ('zhangsan', 'lisi', 'wangwu')
AND o.org_code = 'OFFICE-001'
ON CONFLICT DO NOTHING;

-- 14. 关联用户和角色
INSERT INTO drone.user_roles (user_id, role_id)
SELECT 
  (SELECT id FROM drone.users WHERE username = 'admin'),
  (SELECT id FROM drone.roles WHERE role_code = 'admin')
ON CONFLICT DO NOTHING;

INSERT INTO drone.user_roles (user_id, role_id)
SELECT 
  u.id,
  r.id
FROM drone.users u, drone.roles r
WHERE u.username = 'zhangsan' AND r.role_code = 'inspector'
ON CONFLICT DO NOTHING;

INSERT INTO drone.user_roles (user_id, role_id)
SELECT 
  u.id,
  r.id
FROM drone.users u, drone.roles r
WHERE u.username IN ('lisi', 'wangwu') AND r.role_code = 'worker'
ON CONFLICT DO NOTHING;
