<template>
  <div class="workload-view">
    <!-- 统计概览 -->
    <el-row :gutter="20" class="overview-cards">
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
            <el-icon :size="32"><WarningFilled /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ disasterCount }}</div>
            <div class="card-label">灾害点数量</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
            <el-icon :size="32"><Odometer /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalArea.toLocaleString() }}</div>
            <div class="card-label">影响面积 (m²)</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
            <el-icon :size="32"><Box /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalVolume.toLocaleString() }}</div>
            <div class="card-label">土石方量 (m³)</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%)">
            <el-icon :size="32"><Money /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">¥{{ (totalCost / 10000).toFixed(1) }}万</div>
            <div class="card-label">预估总费用</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <!-- 工程量清单 -->
      <el-col :span="16">
        <el-card class="workload-card">
          <template #header>
            <div class="card-header">
              <span>📐 工程量清单</span>
              <div class="header-actions">
                <el-button :icon="Download" @click="exportBill">导出清单</el-button>
                <el-button :icon="Printer" @click="printBill">打印</el-button>
                <el-button type="primary" @click="generatePlan">生成修复方案</el-button>
              </div>
            </div>
          </template>
          
          <el-table :data="workloadList" style="width: 100%" border stripe>
            <el-table-column type="index" label="序号" width="60" />
            <el-table-column prop="id" label="编号" width="120" />
            <el-table-column prop="disasterType" label="灾害类型" width="100">
              <template #default="{ row }">
                <el-tag :type="disasterTypeColor(row.disasterType)">{{ row.disasterType }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="location" label="位置" min-width="180" />
            <el-table-column prop="area" label="面积 (m²)" width="90" align="right" />
            <el-table-column prop="volume" label="方量 (m³)" width="90" align="right" />
            <el-table-column prop="roadBlocked" label="阻断" width="70" align="center">
              <template #default="{ row }">
                <el-icon v-if="row.roadBlocked" color="#F56C6C"><CircleClose /></el-icon>
                <el-icon v-else color="#67C23A"><CircleCheck /></el-icon>
              </template>
            </el-table-column>
            <el-table-column prop="estimatedCost" label="估算费用 (元)" width="120" align="right">
              <template #default="{ row }">¥{{ row.estimatedCost?.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="viewDetail(row)">详情</el-button>
                <el-button link type="success" size="small" @click="addToPlan(row)">纳入方案</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- 费用分类统计 -->
        <el-card class="cost-card" style="margin-top: 20px">
          <template #header>
            <span>💰 费用分类统计</span>
          </template>
          <el-table :data="costBreakdown" style="width: 100%">
            <el-table-column prop="category" label="费用类别" />
            <el-table-column prop="quantity" label="数量" align="right" />
            <el-table-column prop="unit" label="单位" width="60" />
            <el-table-column prop="unitPrice" label="单价 (元)" width="100" align="right" />
            <el-table-column prop="subtotal" label="小计 (元)" width="120" align="right">
              <template #default="{ row }">¥{{ row.subtotal?.toLocaleString() }}</template>
            </el-table-column>
          </el-table>
          <div class="total-summary">
            <div class="total-row">
              <span>合计：</span>
              <span class="total-value">¥{{ totalCost.toLocaleString() }}</span>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 修复方案 -->
      <el-col :span="8">
        <el-card class="plan-card">
          <template #header>
            <div class="card-header">
              <span>📋 修复方案</span>
              <el-button type="primary" size="small" @click="savePlan">保存方案</el-button>
            </div>
          </template>
          
          <el-steps direction="vertical" :active="planStep">
            <el-step title="现场勘察" description="无人机航拍、地面勘测" :status="planStep > 0 ? 'success' : 'process'" />
            <el-step title="方案设计" description="技术方案编制、工程量计算" :status="planStep > 1 ? 'success' : 'process'" />
            <el-step title="预算编制" description="费用估算、材料清单" :status="planStep > 2 ? 'success' : 'process'" />
            <el-step title="施工准备" description="队伍组织、材料采购" :status="planStep > 3 ? 'success' : 'process'" />
            <el-step title="施工实施" description="现场施工、质量监控" :status="planStep > 4 ? 'success' : 'process'" />
            <el-step title="验收交付" description="质量验收、资料归档" :status="planStep > 5 ? 'success' : 'process'" />
          </el-steps>
          
          <div class="plan-items" v-if="planItems.length > 0">
            <h4>纳入修复点 ({{ planItems.length }})</h4>
            <el-tag
              v-for="item in planItems"
              :key="item.id"
              closable
              @close="removeFromPlan(item)"
              style="margin: 4px"
            >
              {{ item.disasterType }} - {{ item.location }}
            </el-tag>
          </div>
          
          <el-empty v-else description="请选择灾害点纳入修复方案" />
          
          <div class="plan-summary">
            <el-descriptions :column="1" size="small" border>
              <el-descriptions-item label="修复点数量">{{ planItems.length }}</el-descriptions-item>
              <el-descriptions-item label="总工程量">
                {{ planTotalVolume }} m³
              </el-descriptions-item>
              <el-descriptions-item label="总费用">
                ¥{{ planTotalCost.toLocaleString() }}
              </el-descriptions-item>
              <el-descriptions-item label="预计工期">
                {{ estimatedDays }} 天
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-card>

        <!-- 材料清单 -->
        <el-card class="material-card" style="margin-top: 20px">
          <template #header>
            <span>🧱 主要材料清单</span>
          </template>
          <el-table :data="materialList" size="small">
            <el-table-column prop="name" label="材料" width="100" />
            <el-table-column prop="quantity" label="数量" align="right" />
            <el-table-column prop="unit" label="单位" width="50" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailDialogVisible" title="工程量详情" width="800px">
      <div v-if="selectedItem" class="detail-content">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="编号">{{ selectedItem.id }}</el-descriptions-item>
          <el-descriptions-item label="灾害类型">{{ selectedItem.disasterType }}</el-descriptions-item>
          <el-descriptions-item label="位置" :span="2">{{ selectedItem.location }}</el-descriptions-item>
          <el-descriptions-item label="影响面积">{{ selectedItem.area }} m²</el-descriptions-item>
          <el-descriptions-item label="土石方量">{{ selectedItem.volume }} m³</el-descriptions-item>
          <el-descriptions-item label="长度">{{ selectedItem.length }} m</el-descriptions-item>
          <el-descriptions-item label="宽度">{{ selectedItem.width }} m</el-descriptions-item>
          <el-descriptions-item label="深度">{{ selectedItem.depth }} m</el-descriptions-item>
          <el-descriptions-item label="道路阻断">
            <el-tag :type="selectedItem.roadBlocked ? 'danger' : 'success'">
              {{ selectedItem.roadBlocked ? '已阻断' : '未阻断' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="风险等级">
            <el-tag :type="riskLevelType(selectedItem.riskLevel)">
              {{ riskLevelText(selectedItem.riskLevel) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="估算费用" :span="2">
            <span class="cost-highlight">¥{{ selectedItem.estimatedCost?.toLocaleString() }}</span>
          </el-descriptions-item>
        </el-descriptions>
        
        <div class="cost-breakdown">
          <h4>费用明细</h4>
          <el-table :data="getItemCostBreakdown(selectedItem)" size="small">
            <el-table-column prop="item" label="项目" />
            <el-table-column prop="quantity" label="数量" align="right" />
            <el-table-column prop="unit" label="单位" width="60" />
            <el-table-column prop="unitPrice" label="单价 (元)" width="80" align="right" />
            <el-table-column prop="total" label="合计 (元)" width="100" align="right" />
          </el-table>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'

const detailDialogVisible = ref(false)
const selectedItem = ref<any>(null)
const planStep = ref(2)
const planItems = ref<any[]>([])

// 模拟数据
const workloadList = ref([
  {
    id: 'GEO-001',
    disasterType: '塌方',
    location: 'G56 杭瑞高速 K125+500',
    area: 280,
    volume: 450,
    length: 35,
    width: 8,
    depth: 2.5,
    roadBlocked: true,
    riskLevel: 'critical',
    estimatedCost: 45000
  },
  {
    id: 'GEO-002',
    disasterType: '滑坡',
    location: 'G60 沪昆高速 K88+200',
    area: 520,
    volume: 890,
    length: 52,
    width: 10,
    depth: 3.2,
    roadBlocked: true,
    riskLevel: 'high',
    estimatedCost: 89000
  },
  {
    id: 'GEO-003',
    disasterType: '路基沉降',
    location: 'G85 银昆高速 K15+800',
    area: 180,
    volume: 120,
    length: 25,
    width: 7,
    depth: 1.2,
    roadBlocked: false,
    riskLevel: 'medium',
    estimatedCost: 18000
  },
  {
    id: 'GEO-004',
    disasterType: '边坡失稳',
    location: 'S11 昆明绕城高速 K23+100',
    area: 350,
    volume: 280,
    length: 40,
    width: 9,
    depth: 2.0,
    roadBlocked: false,
    riskLevel: 'high',
    estimatedCost: 42000
  }
])

const disasterCount = computed(() => workloadList.value.length)
const totalArea = computed(() => workloadList.value.reduce((acc, item) => acc + item.area, 0))
const totalVolume = computed(() => workloadList.value.reduce((acc, item) => acc + item.volume, 0))
const totalCost = computed(() => workloadList.value.reduce((acc, item) => acc + (item.estimatedCost || 0), 0))

const costBreakdown = computed(() => [
  { category: '土方清理', quantity: (totalVolume.value * 0.7).toFixed(1), unit: 'm³', unitPrice: 35, subtotal: Math.round(totalVolume.value * 0.7 * 35) },
  { category: '石方清理', quantity: (totalVolume.value * 0.3).toFixed(1), unit: 'm³', unitPrice: 65, subtotal: Math.round(totalVolume.value * 0.3 * 65) },
  { category: '边坡加固', quantity: totalArea.value.toFixed(1), unit: 'm²', unitPrice: 180, subtotal: Math.round(totalArea.value * 180) },
  { category: '排水设施', quantity: workloadList.value.reduce((acc, item) => acc + item.length, 0).toFixed(1), unit: 'm', unitPrice: 250, subtotal: Math.round(workloadList.value.reduce((acc, item) => acc + item.length, 0) * 250) },
  { category: '路面修复', quantity: (workloadList.value.reduce((acc, item) => acc + item.length, 0) * 8).toFixed(1), unit: 'm²', unitPrice: 320, subtotal: Math.round(workloadList.value.reduce((acc, item) => acc + item.length, 0) * 8 * 320) }
])

const materialList = ref([
  { name: 'C25 混凝土', quantity: '120', unit: 'm³' },
  { name: '钢筋', quantity: '8.5', unit: '吨' },
  { name: '土工格栅', quantity: '850', unit: 'm²' },
  { name: '排水管', quantity: '320', unit: 'm' },
  { name: '沥青混合料', quantity: '95', unit: 'm³' }
])

const planTotalVolume = computed(() => planItems.value.reduce((acc, item) => acc + item.volume, 0))
const planTotalCost = computed(() => planItems.value.reduce((acc, item) => acc + (item.estimatedCost || 0), 0))
const estimatedDays = computed(() => Math.ceil(planTotalVolume.value / 50 + planItems.value.length * 2))

const disasterTypeColor = (type: string) => {
  const map: Record<string, any> = {
    '塌方': 'danger', '滑坡': 'danger', '泥石流': 'danger',
    '路基沉降': 'warning', '边坡失稳': 'warning', '落石': 'info'
  }
  return map[type] || 'info'
}

const riskLevelType = (level: string) => {
  const map: Record<string, any> = { low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }
  return map[level || 'low'] || 'info'
}

const riskLevelText = (level: string) => {
  const map: Record<string, string> = { low: '低风险', medium: '中风险', high: '高风险', critical: '极高风险' }
  return map[level || 'low'] || '未知'
}

const viewDetail = (item: any) => {
  selectedItem.value = item
  detailDialogVisible.value = true
}

const addToPlan = (item: any) => {
  if (!planItems.value.find(i => i.id === item.id)) {
    planItems.value.push(item)
    ElMessage.success('已纳入修复方案')
  } else {
    ElMessage.warning('该灾害点已在方案中')
  }
}

const removeFromPlan = (item: any) => {
  planItems.value = planItems.value.filter(i => i.id !== item.id)
}

const generatePlan = () => {
  ElMessage.success('修复方案已生成')
  planStep.value = 1
}

const savePlan = () => {
  if (planItems.value.length === 0) {
    ElMessage.warning('请先选择灾害点')
    return
  }
  ElMessage.success('方案已保存')
}

const exportBill = () => {
  ElMessage.success('工程量清单导出中...')
}

const printBill = () => {
  window.print()
}

const getItemCostBreakdown = (item: any) => {
  const volume = item.volume
  return [
    { item: '土方清理', quantity: (volume * 0.7).toFixed(1), unit: 'm³', unitPrice: 35, total: Math.round(volume * 0.7 * 35) },
    { item: '石方清理', quantity: (volume * 0.3).toFixed(1), unit: 'm³', unitPrice: 65, total: Math.round(volume * 0.3 * 65) },
    { item: '边坡加固', quantity: item.area.toFixed(1), unit: 'm²', unitPrice: 180, total: Math.round(item.area * 180) },
    { item: '排水设施', quantity: item.length.toFixed(1), unit: 'm', unitPrice: 250, total: Math.round(item.length * 250) },
    { item: '路面修复', quantity: (item.length * 8).toFixed(1), unit: 'm²', unitPrice: 320, total: Math.round(item.length * 8 * 320) }
  ]
}
</script>

<style scoped>
.workload-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.overview-cards {
  margin-bottom: 10px;
}

.overview-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
}

.card-icon {
  width: 70px;
  height: 70px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}

.card-info {
  flex: 1;
}

.card-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
}

.card-label {
  font-size: 14px;
  color: #909399;
  margin-top: 6px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.workload-card, .cost-card, .plan-card, .material-card {
  margin-bottom: 20px;
}

.total-summary {
  margin-top: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 4px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: 600;
}

.total-value {
  color: #F56C6C;
  font-size: 24px;
}

.plan-items {
  margin: 20px 0;
}

.plan-items h4 {
  margin-bottom: 12px;
  color: #303133;
}

.plan-summary {
  margin-top: 20px;
  padding: 16px;
  background: #f0f9eb;
  border-radius: 4px;
}

.detail-content {
  padding: 10px 0;
}

.cost-breakdown {
  margin-top: 20px;
}

.cost-breakdown h4 {
  margin-bottom: 12px;
  color: #303133;
}

.cost-highlight {
  color: #F56C6C;
  font-size: 20px;
  font-weight: 600;
}
</style>
