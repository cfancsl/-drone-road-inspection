# 👥 用户管理模块 - 数据库表结构

## 📊 数据库表对应关系

### 1. 🏢 组织架构模块

**对应表**: `drone.organizations`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | UUID | 组织 ID |
| `parent_id` | UUID | 父级组织 ID（支持树形结构） |
| `org_code` | VARCHAR(50) | 组织编码（唯一） |
| `org_name` | VARCHAR(100) | 组织名称 |
| `org_type` | VARCHAR(20) | 组织类型：company/department/office |
| `level` | INTEGER | 组织层级（1=总公司，2=部门，3=站点） |
| `leader_id` | UUID | 负责人 ID（关联 users 表） |
| `contact_person` | VARCHAR(50) | 联系人 |
| `contact_phone` | VARCHAR(20) | 联系电话 |
| `sort_order` | INTEGER | 排序 |
| `status` | VARCHAR(20) | 状态：active/inactive |

**树形结构示例**:
```
云南公路巡检总公司 (L1)
├─ 巡检运维部 (L2)
│  ├─ 昆明巡检站 (L3)
│  ├─ 大理巡检站 (L3)
│  └─ 曲靖巡检站 (L3)
├─ 技术支撑部 (L2)
└─ 财务部 (L2)
```

---

### 2. 👥 角色管理模块

**对应表**: `drone.roles`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | UUID | 角色 ID |
| `role_code` | VARCHAR(50) | 角色编码（唯一） |
| `role_name` | VARCHAR(100) | 角色名称 |
| `description` | TEXT | 角色描述 |
| `permissions` | JSONB | 权限配置 |
| `sort_order` | INTEGER | 排序 |
| `status` | VARCHAR(20) | 状态：active/inactive |

**预定义角色**:

| 角色编码 | 角色名称 | 说明 |
|---------|---------|------|
| `admin` | 系统管理员 | 拥有所有权限 |
| `manager` | 部门经理 | 管理部门和用户 |
| `supervisor` | 巡检主管 | 负责巡检和 AI 复核 |
| `inspector` | 巡检员 | 执行巡检任务 |
| `worker` | 养护工人 | 执行养护任务 |
| `accountant` | 财务人员 | 负责结算管理 |

---

### 3. 🔐 权限管理模块

**对应表**: `drone.permissions` + `drone.role_permissions`

**permissions 表**:
| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | UUID | 权限 ID |
| `permission_code` | VARCHAR(100) | 权限编码（唯一） |
| `permission_name` | VARCHAR(100) | 权限名称 |
| `module` | VARCHAR(50) | 所属模块 |
| `action` | VARCHAR(50) | 操作类型：view/add/edit/delete |
| `description` | TEXT | 权限描述 |

**role_permissions 表** (关联表):
| 字段 | 说明 |
|------|------|
| `role_id` | 关联角色 |
| `permission_id` | 关联权限 |

**权限点示例**:
```
inspection:view   - 查看巡检记录
inspection:add    - 新增巡检记录
ai:review         - AI 复核
defect:dispatch   - 病害派工
workorder:complete - 完成任务
settlement:pay    - 结算支付
```

---

### 4. 👤 用户管理模块

**对应表**: `drone.users` + `drone.user_roles` + `drone.user_organization`

**users 表** (基础用户信息):
| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | UUID | 用户 ID |
| `username` | VARCHAR(50) | 用户名（唯一） |
| `password_hash` | VARCHAR(255) | 密码哈希 |
| `real_name` | VARCHAR(50) | 真实姓名 |
| `role` | VARCHAR(50) | 角色（兼容旧字段） |
| `created_at` | TIMESTAMP | 创建时间 |
| `updated_at` | TIMESTAMP | 更新时间 |

**user_roles 表** (用户 - 角色关联，支持多角色):
| 字段 | 说明 |
|------|------|
| `user_id` | 关联用户 |
| `role_id` | 关联角色 |

**user_organization 表** (用户 - 组织关联):
| 字段 | 说明 |
|------|------|
| `user_id` | 关联用户 |
| `org_id` | 关联组织 |
| `position` | 职位 |
| `is_primary` | 是否主要组织 |
| `joined_at` | 加入时间 |

---

## 🔄 数据关系图

```
┌─────────────────┐
│ drone.users     │ 用户表
│ - id            │
│ - username      │
│ - real_name     │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌───────────┐ ┌─────────────────┐
│user_roles │ │user_organization│
│- user_id  │ │- user_id        │
│- role_id  │ │- org_id         │
└─────┬─────┘ └────────┬────────┘
      │                │
      ▼                ▼
┌───────────┐   ┌──────────────┐
│roles      │   │organizations │
│- role_code│   │- org_code    │
│- role_name│   │- org_name    │
│- perms    │   │- parent_id   │
└─────┬─────┘   └──────────────┘
      │
      ▼
┌─────────────────┐
│role_permissions │
│- role_id        │
│- permission_id  │
└────────┬────────┘
         │
         ▼
┌─────────────┐
│permissions  │
│- code       │
│- module     │
│- action     │
└─────────────┘
```

---

## 📋 完整示例

### 查询用户完整信息

```sql
SELECT 
  u.id,
  u.username,
  u.real_name,
  STRING_AGG(r.role_name, ', ') as roles,
  STRING_AGG(o.org_name, ', ') as organizations,
  MAX(uo.position) as position
FROM drone.users u
LEFT JOIN drone.user_roles ur ON u.id = ur.user_id
LEFT JOIN drone.roles r ON ur.role_id = r.id
LEFT JOIN drone.user_organization uo ON u.id = uo.user_id
LEFT JOIN drone.organizations o ON uo.org_id = o.id
WHERE u.username = 'admin'
GROUP BY u.id, u.username, u.real_name;
```

**结果示例**:
```
username | real_name | roles       | organizations        | position
---------|-----------|-------------|---------------------|----------
admin    | 系统管理员 | 系统管理员   | 云南公路巡检总公司   | 总经理
```

---

### 查询角色权限

```sql
SELECT 
  r.role_code,
  r.role_name,
  p.permission_code,
  p.permission_name,
  p.module,
  p.action
FROM drone.roles r
JOIN drone.role_permissions rp ON r.id = rp.role_id
JOIN drone.permissions p ON rp.permission_id = p.id
WHERE r.role_code = 'inspector'
ORDER BY p.module, p.action;
```

**结果示例**:
```
role_code | role_name | permission_code | permission_name | module    | action
----------|-----------|-----------------|-----------------|-----------|--------
inspector | 巡检员    | defect:add      | 新增病害        | defect    | add
inspector | 巡检员    | defect:view     | 查看病害        | defect    | view
inspector | 巡检员    | inspection:add  | 新增巡检记录    | inspection| add
inspector | 巡检员    | inspection:view | 查看巡检记录    | inspection| view
```

---

### 查询组织架构树

```sql
WITH RECURSIVE org_tree AS (
  -- 根节点
  SELECT 
    id, parent_id, org_code, org_name, org_type, level, 
    org_name as full_path
  FROM drone.organizations
  WHERE parent_id IS NULL
  
  UNION ALL
  
  -- 子节点
  SELECT 
    o.id, o.parent_id, o.org_code, o.org_name, o.org_type, o.level,
    ot.full_path || ' > ' || o.org_name as full_path
  FROM drone.organizations o
  JOIN org_tree ot ON o.parent_id = ot.id
)
SELECT * FROM org_tree ORDER BY full_path;
```

---

## ✅ 数据完整性

### 外键约束
- ✅ `user_roles.user_id` → `users.id`
- ✅ `user_roles.role_id` → `roles.id`
- ✅ `user_organization.user_id` → `users.id`
- ✅ `user_organization.org_id` → `organizations.id`
- ✅ `role_permissions.role_id` → `roles.id`
- ✅ `role_permissions.permission_id` → `permissions.id`

### 索引优化
- ✅ `idx_organizations_parent` - 父级组织查询
- ✅ `idx_user_roles_user` - 用户角色查询
- ✅ `idx_user_organization_user` - 用户组织查询

---

## 🎯 功能对应表

| 功能模块 | 主表 | 关联表 |
|---------|------|--------|
| 🏢 组织架构 | organizations | - |
| 👥 角色管理 | roles | permissions, role_permissions |
| 🔐 权限管理 | permissions | role_permissions |
| 👤 用户管理 | users | user_roles, user_organization |

---

**用户管理模块数据库结构已完善！** 🎉

所有数据都从数据库关联，支持完整的组织架构、角色权限管理！
