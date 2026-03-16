# 无人机公路巡检平台 - 工单完整流程 API 文档

## 📋 工单状态流转

```
pending (待派单)
   ↓ [派单]
dispatched (已派单，待接收)
   ↓ [接收任务]
accepted (已接收)
   ↓ [开始施工]
in_progress (施工中)
   ↓ [提交施工记录]
submitted (已提交，待验收)
   ↓ [验收]
   ├─→ completed (已完成) ✅
   └─→ rejected (已驳回) ❌
```

## 🔧 API 端点

### 1. 派单（创建工单）

```bash
POST /api/workorders
Content-Type: application/json

{
  "defectIds": ["病害 ID1", "病害 ID2"],
  "assignee": "张三",  // 或 assigneeId: UUID
  "dispatcher": "管理员",  // 派单人，可选
  "priority": "high",  // low | medium | high
  "dueDate": "2026-03-20T23:59:59Z",
  "notes": "紧急处理"
}
```

**响应：**
```json
{
  "id": "工单 ID",
  "status": "dispatched",
  "dispatchedAt": "2026-03-15T12:00:00Z",
  ...
}
```

---

### 2. 接收任务

```bash
POST /api/workorders/:id/accept
Content-Type: application/json

{
  "workerId": "施工人员 ID"  // 可选
}
```

**响应：**
```json
{
  "message": "任务已接收",
  "workOrder": { ... }
}
```

---

### 3. 开始施工

```bash
POST /api/workorders/:id/start
```

**响应：**
```json
{
  "message": "施工已开始",
  "workOrder": { ... }
}
```

---

### 4. 提交施工记录（含工程量和照片）

```bash
POST /api/workorders/:id/submit
Content-Type: application/json

{
  "workerId": "施工人员 ID",
  "actualQuantity": {
    "裂缝修复": "5 米",
    "沥青用量": "20kg",
    "人工": "2 工日"
  },
  "materialsUsed": ["沥青", "填补材料", "密封胶"],
  "beforeImages": [
    "https://example.com/before1.jpg",
    "https://example.com/before2.jpg"
  ],
  "afterImages": [
    "https://example.com/after1.jpg",
    "https://example.com/after2.jpg"
  ],
  "description": "已完成裂缝修复，使用热拌沥青混合料填补",
  "latitude": 31.2304,
  "longitude": 121.4737
}
```

**响应：**
```json
{
  "message": "施工记录已提交，等待验收",
  "record": {
    "id": "记录 ID",
    "submittedAt": "2026-03-15T15:30:00Z",
    ...
  }
}
```

---

### 5. 验收工单

```bash
POST /api/workorders/:id/approve
Content-Type: application/json

{
  "approvedBy": "管理员 ID",
  "approved": true,  // true=通过，false=驳回
  "notes": "验收通过，质量合格"  // 驳回时必填原因
}
```

**响应：**
```json
{
  "message": "工单已验收通过",
  "workOrder": {
    "id": "工单 ID",
    "status": "completed",
    "completedAt": "2026-03-15T16:00:00Z"
  }
}
```

---

### 6. 查询工单列表

```bash
GET /api/workorders?status=dispatched&assignee=张三
```

**参数：**
- `status` - 筛选状态（pending/dispatched/accepted/in_progress/submitted/completed/rejected）
- `assignee` - 接单人

**响应：**
```json
[
  {
    "id": "工单 ID",
    "defectIds": ["病害 ID"],
    "assignee": "张三",
    "assigneeId": "UUID",
    "dispatcher": "管理员",
    "status": "dispatched",
    "priority": "high",
    "createdAt": "2026-03-15T10:00:00Z",
    "dispatchedAt": "2026-03-15T10:05:00Z",
    "acceptedAt": null,
    "startedAt": null,
    "submittedAt": null,
    "completedAt": null,
    "dueDate": "2026-03-17T23:59:59Z",
    "notes": "紧急处理",
    "rejectReason": null
  }
]
```

---

### 7. 查询工单详情（含施工记录）

```bash
GET /api/workorders/:id
```

**响应：**
```json
{
  "id": "工单 ID",
  "defects": [...],  // 关联病害详情
  "assignee": "张三",
  "status": "submitted",
  "constructionRecord": {
    "id": "记录 ID",
    "actualQuantity": {...},
    "beforeImages": [...],
    "afterImages": [...],
    "description": "...",
    "approvalStatus": "pending"
  }
}
```

---

### 8. 查询施工记录列表

```bash
GET /api/construction-records?workOrderId=xxx&approvalStatus=pending
```

**参数：**
- `workOrderId` - 工单 ID
- `approvalStatus` - 验收状态（pending/approved/rejected）

---

### 9. 查询用户列表

```bash
GET /api/users
```

**响应：**
```json
[
  {
    "id": "UUID",
    "username": "admin",
    "real_name": "系统管理员",
    "role": "admin",
    "created_at": "2026-03-15T00:00:00Z"
  }
]
```

---

## 📊 完整流程示例

### 场景：管理员派单 → 工人施工 → 管理员验收

```bash
# 1. 管理员创建工单（派单）
curl -X POST http://localhost:3000/api/workorders \
  -H "Content-Type: application/json" \
  -d '{
    "defectIds": ["病害 ID"],
    "assignee": "张三",
    "dispatcher": "管理员",
    "priority": "high",
    "dueDate": "2026-03-20T23:59:59Z",
    "notes": "尽快处理"
  }'

# 2. 工人接收任务
curl -X POST http://localhost:3000/api/workorders/工单 ID/accept \
  -H "Content-Type: application/json" \
  -d '{"workerId": "工人 ID"}'

# 3. 工人开始施工
curl -X POST http://localhost:3000/api/workorders/工单 ID/start

# 4. 工人提交施工记录
curl -X POST http://localhost:3000/api/workorders/工单 ID/submit \
  -H "Content-Type: application/json" \
  -d '{
    "workerId": "工人 ID",
    "actualQuantity": {"裂缝修复": "5 米"},
    "materialsUsed": ["沥青"],
    "beforeImages": ["url1", "url2"],
    "afterImages": ["url3", "url4"],
    "description": "修复完成",
    "latitude": 31.2304,
    "longitude": 121.4737
  }'

# 5. 管理员验收
curl -X POST http://localhost:3000/api/workorders/工单 ID/approve \
  -H "Content-Type: application/json" \
  -d '{
    "approvedBy": "管理员 ID",
    "approved": true,
    "notes": "质量合格"
  }'
```

---

## 🗂️ 数据库表结构

### work_orders（工单表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| assignee | UUID | 接单人 |
| dispatcher | UUID | 派单人 |
| status | VARCHAR | 状态 |
| priority | VARCHAR | 优先级 |
| dispatched_at | TIMESTAMP | 派单时间 |
| accepted_at | TIMESTAMP | 接收时间 |
| started_at | TIMESTAMP | 开始施工时间 |
| submitted_at | TIMESTAMP | 提交验收时间 |
| completed_at | TIMESTAMP | 完成时间 |
| reject_reason | TEXT | 驳回原因 |

### construction_records（施工记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| work_order_id | UUID | 工单 ID |
| worker_id | UUID | 施工人员 |
| actual_quantity | JSONB | 实际工程量 |
| materials_used | TEXT[] | 使用材料 |
| before_images | TEXT[] | 施工前照片 |
| after_images | TEXT[] | 施工后照片 |
| description | TEXT | 施工说明 |
| latitude/longitude | DOUBLE | 施工位置 |
| approval_status | VARCHAR | 验收状态 |
| approved_by | UUID | 验收人 |
| approval_notes | TEXT | 验收意见 |
