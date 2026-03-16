# 🛣️ 公路管理平台 - 路线管理体系

## 📋 核心业务逻辑

**公路管理核心三要素**：
1. **路线编码** - G56、G60、S11 等
2. **路线名称** - 杭瑞高速、沪昆高速等
3. **起止桩号** - K100-K150 等

---

## 🎯 统一管理原则

**整个平台所有模块都使用统一的路线管理格式**：

```
格式：路线编码 + 路线名称 + 桩号
示例：G56 杭瑞高速 K125+500
```

---

## 📊 数据结构

### 1. 路线 (Road)

```typescript
interface Road {
  roadCode: string      // 路线编码：G56、G60、S11
  roadName: string      // 路线名称：杭瑞高速、沪昆高速
  fullName: string      // 完整名称：G56 杭瑞高速
  startMileage: number  // 起点桩号：0
  endMileage: number    // 终点桩号：500
  totalLength: number   // 总长度：500km
  region: string        // 所属地区：云南
}
```

**预设路线**:
| 编码 | 名称 | 完整名称 | 起止桩号 | 总长 | 地区 |
|------|------|---------|---------|------|------|
| G56 | 杭瑞高速 | G56 杭瑞高速 | K0-K500 | 500km | 云南 |
| G60 | 沪昆高速 | G60 沪昆高速 | K0-K400 | 400km | 云南 |
| G85 | 银昆高速 | G85 银昆高速 | K0-K450 | 450km | 云南 |
| S11 | 昆明绕城 | S11 昆明绕城高速 | K0-K200 | 200km | 昆明 |

---

### 2. 路段 (RoadSection)

```typescript
interface RoadSection {
  id: string
  roadCode: string      // 路线编码
  roadName: string      // 路线名称
  startMileage: number  // 起点桩号
  endMileage: number    // 终点桩号
  length: number        // 路段长度
}
```

**用途**: 划分养护责任范围

---

### 3. 病害 (Defect)

```typescript
interface Defect {
  id: string
  type: string          // 病害类型
  severity: string      // 严重程度
  
  // 位置信息 - 公路管理核心
  roadCode: string      // 路线编码
  roadName: string      // 路线名称
  mileage: number       // 桩号
  
  location: {           // GPS 坐标（地图显示用）
    lat: number
    lng: number
  }
  
  // 病害信息
  area: number          // 面积 (m²)
  length: number        // 长度 (m)
  width: number         // 宽度 (mm)
  
  // 状态
  status: string
  assignedTo?: string
}
```

**显示格式**:
```
G56 杭瑞高速 K125+500
```

---

### 4. 工单/任务单 (WorkOrder)

```typescript
interface WorkOrder {
  id: string
  defectIds: string[]   // 关联病害
  
  // 路线信息
  roadCode: string      // 路线编码
  roadName: string      // 路线名称
  startMileage: number  // 起点桩号
  endMileage: number    // 止点桩号
  
  // 工单信息
  assignee: string      // 处理单位
  status: string
  priority: string
  dueDate: string
  
  // 结算信息
  totalArea?: number
  settlementStatus?: 'unsettled' | 'partial' | 'settled'
}
```

**显示格式**:
```
工单号：WO-001
路线：G56 杭瑞高速 K100-K150
单位：云南路桥股份有限公司
```

---

### 5. 巡查航线 (FlightPlan)

```typescript
interface FlightPlan {
  id: string
  name: string
  
  // 路线信息
  roadCode: string      // 路线编码
  roadName: string      // 路线名称
  startMileage: number  // 起点桩号
  endMileage: number    // 止点桩号
  
  // 航线信息
  waypoints: Array<{
    lat: number
    lng: number
    altitude: number
    mileage?: number    // 对应桩号
  }>
  
  distance: number      // 距离 (km)
  duration: number      // 时长 (分钟)
}
```

**显示格式**:
```
航线：G56 杭瑞高速 K0-K50 巡查
距离：50km
时长：30 分钟
```

---

### 6. 验收单 (AcceptanceOrder)

```typescript
interface AcceptanceOrder {
  id: string
  acceptanceNo: string  // 验收单号
  workOrderId: string   // 关联工单
  
  // 路线信息
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  
  // 验收信息
  inspector: string     // 验收人
  inspectDate: string   // 验收日期
  result: 'passed' | 'rejected' | 'conditional'
  quantity: number      // 验收工程量
}
```

**显示格式**:
```
验收单：ACC-202603-001
路线：G56 杭瑞高速 K100-K150
验收人：张三
结果：通过
```

---

### 7. 结算单 (Settlement)

```typescript
interface Settlement {
  id: string
  settlementNo: string
  
  contractor: string    // 结算单位
  
  // 路线信息
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  
  workOrderIds: string[]  // 关联工单
  
  // 结算信息
  totalQuantity: number   // 工程量 (m²)
  unitPrice: number       // 单价 (元/m²)
  totalAmount: number     // 总金额
  status: string
}
```

**显示格式**:
```
结算单：SET-202603-001
单位：云南路桥股份有限公司
路线：G56 杭瑞高速 K100-K150
工程量：125.5 m²
金额：¥22,590
```

---

### 8. 养护单位 (Contractor)

```typescript
interface Contractor {
  id: string
  name: string          // 单位名称
  type: 'company' | 'individual'
  contactPerson: string // 联系人
  phone: string         // 电话
  
  roads: RoadSection[]  // 负责路段
}
```

**显示格式**:
```
云南路桥股份有限公司 [公司]
负责：G56 K0-K200, G85 K0-K150
联系人：张经理 0871-68888888
```

---

## 📋 完整业务流程

### 1. 无人机巡查

```
创建巡查航线
    ↓
路线：G56 杭瑞高速 K0-K50
航点：[K0, K10, K20, K30, K40, K50]
    ↓
执行巡查
    ↓
发现病害
```

### 2. 病害登记

```
病害位置：G56 杭瑞高速 K25+500
类型：裂缝
面积：45 m²
    ↓
系统自动匹配养护单位
    ↓
负责单位：云南路桥股份有限公司 (G56 K0-K200)
```

### 3. 创建工单

```
选择病害：DEF-001, DEF-002
    ↓
自动提取路线信息：
- 路线：G56 杭瑞高速
- 桩号范围：K25-K30
    ↓
派给：云南路桥股份有限公司
```

### 4. 施工验收

```
工单：WO-001
路线：G56 杭瑞高速 K25-K30
    ↓
施工完成
    ↓
创建验收单
路线：G56 杭瑞高速 K25-K30
验收：通过
```

### 5. 结算支付

```
结算单：SET-202603-001
单位：云南路桥股份有限公司
路线：G56 杭瑞高速 K25-K30
工程量：125.5 m²
金额：¥22,590
    ↓
支付完成
```

---

## 🎨 界面显示规范

### 位置显示格式

```
✅ 正确：G56 杭瑞高速 K125+500
❌ 错误：杭瑞高速 125 公里
❌ 错误：G56 K125
```

### 桩号范围格式

```
✅ 正确：K100-K150
✅ 正确：K100+500-K150+200
❌ 错误：100-150 公里
❌ 错误：100 至 150
```

### 表格显示

| 编号 | 路线 | 位置 | 类型 | 状态 |
|------|------|------|------|------|
| DEF-001 | G56 杭瑞高速 | K125+500 | 裂缝 | 待处理 |
| DEF-002 | G60 沪昆高速 | K88+200 | 坑槽 | 已派单 |

---

## 📁 更新的文件

| 文件 | 更新内容 |
|------|---------|
| **src/stores/inspection.ts** | 完整数据结构和业务逻辑 |
| **所有涉及位置的页面** | 统一显示格式 |

---

## 🚀 使用方法

### 创建病害

```typescript
store.addDefect({
  type: '裂缝',
  severity: 'high',
  roadCode: 'G56',
  roadName: 'G56 杭瑞高速',
  mileage: 125.5,  // K125+500
  location: { lat: 25.04, lng: 102.71 },
  area: 45,
  length: 3,
  width: 5,
  description: '纵向裂缝',
  images: [],
  status: 'pending'
})
```

### 创建工单

```typescript
store.createWorkOrder(
  ['DEF-001', 'DEF-002'],  // 病害 ID
  '云南路桥股份有限公司',    // 养护单位
  'high',                   // 优先级
  '2026-03-20'              // 截止日期
)
// 自动提取路线信息：G56 杭瑞高速 K100-K150
```

---

## ✅ 验证要点

- [x] 所有病害都有路线编码和桩号
- [x] 所有工单都有路线范围
- [x] 所有巡查航线都关联路线
- [x] 所有验收单都有路线信息
- [x] 所有结算单都有路线范围
- [x] 养护单位负责路段明确
- [x] 智能匹配根据路线和桩号

---

**更新时间**: 2026-03-15 16:35  
**核心**: 路线编码 + 路线名称 + 起止桩号  
**状态**: ✅ 已完成
