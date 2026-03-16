# ✅ 结算管理完整逻辑

## 📋 数据关系

### 核心关系图

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   病害      │ 1:N  │   工单      │ N:1  │   结算单    │
│  Defect     │◄────►│ WorkOrder   │◄────►│ Settlement  │
└─────────────┘      └─────────────┘      └─────────────┘
   • 位置              • 多个病害           • 多个工单
   • 类型              • 处理人             • 按单位结算
   • 面积              • 总面积             • 总金额
                       • 结算状态           • 支付状态
```

---

## 🎯 数据关系说明

### 1. 病害 → 工单（1:N）
- 一个工单可以包含**多个病害**
- 病害通过 `defectIds` 关联到工单
- 工单总面积 = 所有病害面积之和

### 2. 工单 → 结算单（N:1）
- 一个结算单可以包含**多个工单**
- 工单通过 `workOrderIds` 关联到结算单
- 结算单按**单位/个人**汇总

### 3. 结算单 → 单位（1:1）
- 每个结算单对应**一个结算单位**
- 单位类型：公司 / 个人
- 同一单位的多个工单可合并结算

---

## 📊 数据结构

### 病害 (Defect)
```typescript
interface Defect {
  id: string
  type: string              // 裂缝、坑槽等
  severity: string          // 严重程度
  location: {
    lat: number
    lng: number
    roadName: string
    mileage: number
  }
  area: number              // 面积 (m²)
  status: string            // 病害状态
  // ...
}
```

### 工单 (WorkOrder)
```typescript
interface WorkOrder {
  id: string
  defectIds: string[]       // 关联病害列表
  assignee: string          // 处理人
  status: 'completed'       // 工单状态
  roadName: string          // 道路名称
  totalArea: number         // 总面积 (m²)
  settlementStatus: 'unsettled' | 'partial' | 'settled'
  settledAmount: number     // 已结算金额
  // ...
}
```

### 结算单 (Settlement)
```typescript
interface Settlement {
  id: string
  settlementNo: string      // 结算单号：SET-202603-001
  contractor: string        // 结算单位/个人
  contractorType: 'company' | 'individual'
  workOrderIds: string[]    // 关联工单列表
  roadName: string          // 主要道路
  totalQuantity: number     // 总结算工程量 (m²)
  unitPrice: number         // 单价 (元/m²)
  totalAmount: number       // 结算总金额 (元)
  paidAmount: number        // 已支付金额
  unpaidAmount: number      // 未支付金额
  status: 'unpaid' | 'partial' | 'completed'
  settlementDate: string    // 结算时间
  paymentDate?: string      // 支付时间
  // ...
}
```

---

## 💰 结算流程

### 完整流程

```
1. 病害发现
   ↓
2. 创建工单（包含多个病害）
   ↓
3. 工单施工完成
   ↓
4. 按单位创建结算单（包含多个工单）
   ↓
5. 结算审核
   ↓
6. 支付款项
   ↓
7. 结算完成
```

### 状态流转

#### 工单结算状态
```
unsettled (未结算)
   ↓ 创建结算单
partial (部分结算)
   ↓ 全部支付
settled (已结算)
```

#### 结算单状态
```
unpaid (待结算)
   ↓ 部分支付
partial (部分结算)
   ↓ 全部支付
completed (已结清)
```

---

## 🧮 金额计算

### 工单总面积
```typescript
totalArea = sum(defect.area)  // 所有病害面积之和
```

### 结算单总金额
```typescript
totalAmount = totalQuantity × unitPrice
            = 结算工程量 (m²) × 单价 (元/m²)
```

### 支付金额
```typescript
paidAmount = sum(所有支付记录)
unpaidAmount = totalAmount - paidAmount

if (unpaidAmount <= 0) {
  status = 'completed'  // 已结清
} else if (paidAmount > 0) {
  status = 'partial'    // 部分结算
} else {
  status = 'unpaid'     // 待结算
}
```

---

## 🏢 结算单位

### 公司单位
- 云南路桥股份有限公司
- 昆明公路工程有限公司
- 大理道路养护中心
- 曲靖市政公司

### 个人
- 张三
- 李四
- 王五

---

## 📋 示例数据

### 场景：云南路桥公司结算

```
结算单号：SET-202603-001
结算单位：云南路桥股份有限公司
关联工单：WO-003, WO-006, WO-008
道路名称：G56 杭瑞高速

工单详情:
┌─────────┬──────────┬─────────┬──────────┐
│ 工单号  │ 处理人   │ 道路    │ 面积     │
├─────────┼──────────┼─────────┼──────────┤
│ WO-003  │ 张三     │ G56     │ 125.5m²  │
│ WO-006  │ 李四     │ G56     │ 85.3m²   │
│ WO-008  │ 王五     │ G56     │ 100.2m²  │
└─────────┴──────────┴─────────┴──────────┘

总结算:
- 工程量：311.0 m²
- 单价：¥180/m²
- 总金额：¥55,980
- 状态：已结清
```

---

## 🎨 界面功能

### 1. 结算概览
- 总结算金额
- 结算单总数
- 本月结算
- 待结算数量

### 2. 状态筛选
- 全部
- 待结算
- 部分结算
- 已结清

### 3. 新增结算单
- 选择结算单位
- 选择多个工单（自动计算面积）
- 填写单价
- 自动计算总金额

### 4. 结算详情
- 结算单信息
- 关联工单列表
- 关联病害列表
- 修复后照片
- 支付记录

### 5. 支付功能
- 输入支付金额
- 自动更新状态
- 记录支付时间

---

## ✅ 验证要点

### 数据关系验证
1. ✅ 一个工单包含多个病害
2. ✅ 一个结算单包含多个工单
3. ✅ 结算单按单位汇总
4. ✅ 工单面积自动计算
5. ✅ 结算金额自动计算

### 状态流转验证
1. ✅ 工单完成后才能结算
2. ✅ 结算单可部分支付
3. ✅ 全部支付后状态更新
4. ✅ 已结算工单不可重复结算

### 金额计算验证
1. ✅ 工程量 = 工单面积之和
2. ✅ 总金额 = 工程量 × 单价
3. ✅ 未支付 = 总金额 - 已支付
4. ✅ 支付后自动更新状态

---

## 📁 更新的文件

| 文件 | 更新内容 |
|------|---------|
| **src/stores/inspection.ts** | Settlement 接口、WorkOrder 扩展 |
| **src/views/LedgerView.vue** | 完整结算管理功能 |

---

## 🚀 使用方法

### 创建结算单

1. 访问：http://172.19.27.246:5173/ledger
2. 点击"新增结算"
3. 选择结算单位
4. 选择已完成的工单（可多选）
5. 系统自动计算总面积
6. 填写单价
7. 系统自动计算总金额
8. 确认创建

### 支付结算款

1. 找到待结算或部分结算的结算单
2. 点击"支付"按钮
3. 输入支付金额
4. 选择支付时间
5. 确认支付
6. 状态自动更新

---

**更新时间**: 2026-03-15 14:46  
**功能**: 完整结算逻辑  
**状态**: ✅ 已完成
