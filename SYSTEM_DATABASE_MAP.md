# 🛰️ 无人机巡检系统 - 功能与数据库对照表

## 📊 系统模块与数据库表映射

### 1. 📋 巡检历史模块

**对应表**: `drone.inspections`

| 功能 | 数据库字段 | 说明 |
|------|-----------|------|
| 无人机编号 | `drone_id` | 关联 drones 表 |
| 巡检时间 | `inspection_time` | 巡检开始时间 |
| 巡检路线 | `road_code`, `road_name` | 路线编码和名称 |
| 起止桩号 | `start_mileage`, `end_mileage` | 巡检范围 |
| 飞行距离 | `distance` | 飞行公里数 |
| 飞行时长 | `duration` | 分钟 |
| 发现病害 | `defect_count` | 识别的病害数量 |
| 巡检录像 | `has_video` | 是否有录像 |
| 飞行轨迹 | `trajectory` | JSONB 存储轨迹点 |

---

### 2. 🤖 AI 智能分析模块

**对应表**: `drone.ai_problems`

| 功能 | 数据库字段 | 说明 |
|------|-----------|------|
| 问题编号 | `id` | AI 识别问题 ID |
| 问题类型 | `type` | 裂缝/坑槽/车辙等 |
| 识别路线 | `road_code`, `road_name` | 识别位置 |
| 桩号位置 | `mileage` | 具体桩号 |
| GPS 坐标 | `location_lat`, `location_lng` | 经纬度 |
| 置信度 | `confidence` | 0-1 之间的小数 |
| 识别状态 | `status` | pending/confirmed/rejected |
| AI 分析 | `area`, `length`, `width` | 病害尺寸 |
| 建议等级 | `suggested_severity` | AI 建议的严重程度 |
| 识别照片 | `images` | 数组存储照片 URL |
| 复核意见 | `review_comment` | 人工复核意见 |
| 关联病害 | `defect_id` | 确认后关联的病害 ID |

**流程**:
```
AI 识别 → ai_problems (status=pending)
   ↓
人工复核
   ├─ 确认 → 创建 defect → 更新 ai_problems (status=confirmed, defect_id=xxx)
   └─ 驳回 → 更新 ai_problems (status=rejected)
```

---

### 3. ⚠️ 病害台账模块

**对应表**: `drone.defects`

| 功能 | 数据库字段 | 说明 |
|------|-----------|------|
| 病害编号 | `id` | 病害唯一标识 |
| 病害类型 | `type` | 裂缝/坑槽/车辙等 |
| 严重程度 | `severity` | low/medium/high/critical |
| 路线编码 | `road_code` | G56/G60 等 |
| 路线名称 | `road_name` | 杭瑞高速等 |
| 桩号位置 | `mileage` | K125.5 等 |
| GPS 坐标 | `location_lat`, `location_lng` | 地图定位 |
| 病害尺寸 | `area`, `length`, `width` | 面积/长度/宽度 |
| 病害照片 | `images` | 照片 URL 数组 |
| 病害状态 | `status` | pending/dispatched/completed 等 |
| 处理人 | `assigned_to` | 关联 users 表 |

---

### 4. 📋 派单管理模块

**对应表**: `drone.work_orders` + `drone.work_order_defects`

**work_orders 表**:
| 功能 | 数据库字段 | 说明 |
|------|-----------|------|
| 任务单号 | `id` | 任务单唯一标识 |
| 处理人 | `assignee` | 关联 users 表 |
| 派单人 | `dispatcher` | 关联 users 表 |
| 路线信息 | `road_code`, `road_name` | 任务路线 |
| 桩号范围 | `start_mileage`, `end_mileage` | 任务范围 |
| 总面积 | `total_area` | 所有病害面积之和 |
| 优先级 | `priority` | low/medium/high |
| 任务状态 | `status` | pending/in_progress/completed |
| 时间节点 | `dispatched_at`, `accepted_at`, `started_at`, `submitted_at` | 各阶段时间 |

**work_order_defects 表** (关联表):
| 字段 | 说明 |
|------|------|
| `work_order_id` | 关联工单 |
| `defect_id` | 关联病害 |

---

### 5. 💰 结算管理模块

**对应表**: `drone.settlements`

| 功能 | 数据库字段 | 说明 |
|------|-----------|------|
| 结算单号 | `settlement_no` | 唯一结算编号 |
| 结算单位 | `contractor_id` | 关联 users 表 |
| 单位类型 | `contractor_type` | company/individual |
| 路线信息 | `road_code`, `road_name` | 结算路线 |
| 桩号范围 | `start_mileage`, `end_mileage` | 结算范围 |
| 关联工单 | `work_order_ids` | 数组存储工单 ID |
| 工程量 | `total_quantity` | 总结算面积 (m²) |
| 单价 | `unit_price` | 元/m² |
| 总金额 | `total_amount` | 元 |
| 支付状态 | `paid_amount`, `unpaid_amount` | 已付/未付 |
| 结算状态 | `status` | unpaid/partial/completed |

---

### 6. 📈 统计分析模块

**数据来源**: 所有表的聚合统计

| 统计项 | 数据来源 | 计算方式 |
|--------|---------|---------|
| 总巡检次数 | `inspections` | COUNT(*) |
| 总病害数 | `defects` | COUNT(*) |
| AI 识别数 | `ai_problems` | COUNT(*) |
| 转化率 | `ai_problems` | confirmed / total * 100% |
| 完成率 | `defects` | completed / total * 100% |
| 结算金额 | `settlements` | SUM(total_amount) |

---

## 🔄 完整数据流转

```
1. 无人机巡检
   ↓
   INSERT INTO inspections
   (drone_id, road_code, trajectory, ...)

2. AI 识别
   ↓
   INSERT INTO ai_problems
   (inspection_id, type, confidence, ...)

3. 人工复核
   ↓
   IF 确认:
     INSERT INTO defects (...)
     UPDATE ai_problems SET status='confirmed', defect_id=xxx
   ELSE:
     UPDATE ai_problems SET status='rejected'

4. 创建任务单
   ↓
   INSERT INTO work_orders (...)
   INSERT INTO work_order_defects (work_order_id, defect_id)
   UPDATE defects SET status='dispatched'

5. 任务执行
   ↓
   UPDATE work_orders SET status='in_progress'
   INSERT INTO construction_records (...)
   UPDATE work_orders SET status='completed'
   UPDATE defects SET status='completed'

6. 结算管理
   ↓
   INSERT INTO settlements
   (contractor_id, work_order_ids, total_amount, ...)
```

---

## 📋 数据库表总览

| 表名 | 说明 | 关联模块 |
|------|------|---------|
| **users** | 用户表 | 所有模块 |
| **drones** | 无人机表 | 巡检历史 |
| **inspections** | 巡检记录表 | 巡检历史 |
| **ai_problems** | AI 识别问题表 | AI 智能分析 |
| **defects** | 病害表 | 病害台账 |
| **work_orders** | 工单表 | 派单管理 |
| **work_order_defects** | 工单 - 病害关联表 | 派单管理 |
| **construction_records** | 施工记录表 | 任务执行 |
| **settlements** | 结算单表 | 结算管理 |
| **trajectories** | 轨迹表 | (可合并到 inspections) |

---

## ✅ 数据完整性检查

### 外键约束
- ✅ `inspections.drone_id` → `drones.id`
- ✅ `ai_problems.inspection_id` → `inspections.id`
- ✅ `ai_problems.defect_id` → `defects.id`
- ✅ `work_orders.assignee` → `users.id`
- ✅ `work_order_defects.work_order_id` → `work_orders.id`
- ✅ `work_order_defects.defect_id` → `defects.id`
- ✅ `construction_records.work_order_id` → `work_orders.id`
- ✅ `settlements.contractor_id` → `users.id`

### 索引优化
- ✅ `defects(road_code)` - 路线查询
- ✅ `defects(status)` - 状态筛选
- ✅ `work_orders(road_code)` - 路线查询
- ✅ `ai_problems(status)` - 复核筛选
- ✅ `ai_problems(confidence)` - 置信度排序
- ✅ `settlements(contractor_id)` - 单位结算
- ✅ `settlements(status)` - 支付状态

---

**系统功能与数据库已完全对应！** 🎉
