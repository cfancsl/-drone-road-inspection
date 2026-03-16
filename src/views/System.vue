<template>
  <div class="system-view">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 费用标准管理 -->
      <el-tab-pane label="💰 费用标准" name="cost">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>工程费用标准库</span>
              <el-button type="primary" @click="showAddCostDialog">
                <el-icon><Plus /></el-icon>
                新增费用项
              </el-button>
            </div>
          </template>
          
          <el-table :data="costStandards" style="width: 100%" border stripe>
            <el-table-column prop="code" label="编码" width="120" />
            <el-table-column prop="name" label="费用名称" min-width="150" />
            <el-table-column prop="category" label="类别" width="120">
              <template #default="{ row }">
                <el-tag :type="categoryType(row.category)">{{ row.category }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="unit" label="单位" width="80" />
            <el-table-column prop="unitPrice" label="单价 (元)" width="100" align="right">
              <template #default="{ row }">¥{{ row.unitPrice.toFixed(2) }}</template>
            </el-table-column>
            <el-table-column prop="description" label="说明" min-width="180" />
            <el-table-column prop="effectiveDate" label="生效日期" width="120" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
                  {{ row.status === 'active' ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editCost(row)">编辑</el-button>
                <el-button link type="danger" size="small" @click="deleteCost(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- 病害类型字典 -->
      <el-tab-pane label="📑 病害字典" name="defect-type">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>病害类型字典</span>
              <el-button type="primary" @click="showAddDefectTypeDialog">
                <el-icon><Plus /></el-icon>
                新增类型
              </el-button>
            </div>
          </template>
          
          <el-table :data="defectTypes" style="width: 100%" border>
            <el-table-column prop="code" label="编码" width="100" />
            <el-table-column prop="name" label="名称" width="120" />
            <el-table-column prop="parentName" label="父级类型" width="120" />
            <el-table-column prop="severity" label="默认严重程度" width="100">
              <template #default="{ row }">
                <el-tag :type="severityType(row.severity)" size="small">{{ severityText(row.severity) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="repairMethod" label="典型修复方法" min-width="180" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
                  {{ row.status === 'active' ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editDefectType(row)">编辑</el-button>
                <el-button link type="danger" size="small" @click="deleteDefectType(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- 灾害类型字典 -->
      <el-tab-pane label="🏔️ 灾害字典" name="disaster-type">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>地质灾害类型字典</span>
              <el-button type="primary" @click="showAddDisasterTypeDialog">
                <el-icon><Plus /></el-icon>
                新增类型
              </el-button>
            </div>
          </template>
          
          <el-table :data="disasterTypes" style="width: 100%" border>
            <el-table-column prop="code" label="编码" width="100" />
            <el-table-column prop="name" label="名称" width="120" />
            <el-table-column prop="riskLevel" label="默认风险等级" width="100">
              <template #default="{ row }">
                <el-tag :type="riskLevelType(row.riskLevel)" size="small">{{ riskLevelText(row.riskLevel) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="emergencyLevel" label="应急等级" width="100">
              <template #default="{ row }">
                <el-tag :type="emergencyLevelType(row.emergencyLevel)" size="small">{{ row.emergencyLevel }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="responsePlan" label="响应预案" min-width="150" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
                  {{ row.status === 'active' ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editDisasterType(row)">编辑</el-button>
                <el-button link type="danger" size="small" @click="deleteDisasterType(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- 道路等级字典 -->
      <el-tab-pane label="🛣️ 道路字典" name="road-type">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>道路等级字典</span>
              <el-button type="primary" @click="showAddRoadTypeDialog">
                <el-icon><Plus /></el-icon>
                新增等级
              </el-button>
            </div>
          </template>
          
          <el-table :data="roadTypes" style="width: 100%" border>
            <el-table-column prop="code" label="编码" width="100" />
            <el-table-column prop="name" label="等级名称" width="150" />
            <el-table-column prop="fullName" label="全称" min-width="180" />
            <el-table-column prop="speedLimit" label="限速 (km/h)" width="100" />
            <el-table-column prop="maintenanceCycle" label="养护周期 (月)" width="120" />
            <el-table-column prop="inspectionFrequency" label="巡检频率" width="120" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
                  {{ row.status === 'active' ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editRoadType(row)">编辑</el-button>
                <el-button link type="danger" size="small" @click="deleteRoadType(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 费用标准对话框 -->
    <el-dialog v-model="costDialogVisible" :title="costForm.id ? '编辑费用标准' : '新增费用标准'" width="600px">
      <el-form :model="costForm" label-width="120px">
        <el-form-item label="编码" required>
          <el-input v-model="costForm.code" placeholder="如：COST-001" />
        </el-form-item>
        <el-form-item label="费用名称" required>
          <el-input v-model="costForm.name" placeholder="如：土方清理" />
        </el-form-item>
        <el-form-item label="类别" required>
          <el-select v-model="costForm.category" placeholder="请选择" style="width: 100%">
            <el-option label="人工费" value="labor" />
            <el-option label="材料费" value="material" />
            <el-option label="机械费" value="machine" />
            <el-option label="清理费" value="cleanup" />
            <el-option label="修复费" value="repair" />
            <el-option label="加固费" value="reinforcement" />
          </el-select>
        </el-form-item>
        <el-form-item label="单位" required>
          <el-input v-model="costForm.unit" placeholder="如：m³、m²、m、工日" />
        </el-form-item>
        <el-form-item label="单价 (元)" required>
          <el-input-number v-model="costForm.unitPrice" :min="0" :precision="2" :step="0.01" style="width: 100%" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="costForm.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="生效日期">
          <el-date-picker v-model="costForm.effectiveDate" type="date" placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="costForm.status" active-value="active" inactive-value="inactive" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="costDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCostForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const activeTab = ref('cost')
const costDialogVisible = ref(false)
const costForm = ref<any>({
  code: '',
  name: '',
  category: '',
  unit: '',
  unitPrice: 0,
  description: '',
  effectiveDate: new Date(),
  status: 'active'
})

// 费用标准数据
const costStandards = ref([
  { code: 'COST-001', name: '土方清理', category: 'cleanup', unit: 'm³', unitPrice: 35, description: '包含装车、运输', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-002', name: '石方清理', category: 'cleanup', unit: 'm³', unitPrice: 65, description: '包含破碎、装车、运输', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-003', name: '边坡加固', category: 'reinforcement', unit: 'm²', unitPrice: 180, description: '包含锚杆、挂网、喷浆', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-004', name: '排水设施', category: 'repair', unit: 'm', unitPrice: 250, description: '包含开挖、铺设、回填', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-005', name: '路面修复', category: 'repair', unit: 'm²', unitPrice: 320, description: '沥青混凝土路面修复', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-006', name: '人工费', category: 'labor', unit: '工日', unitPrice: 280, description: '普通工人日工资', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-007', name: '挖掘机台班', category: 'machine', unit: '台班', unitPrice: 2500, description: '220 型挖掘机', effectiveDate: '2026-01-01', status: 'active' },
  { code: 'COST-008', name: 'C25 混凝土', category: 'material', unit: 'm³', unitPrice: 450, description: '商品混凝土', effectiveDate: '2026-01-01', status: 'active' }
])

// 病害类型数据
const defectTypes = ref([
  { code: 'DT-001', name: '裂缝', parentName: '路面病害', severity: 'medium', repairMethod: '灌缝、贴缝', status: 'active' },
  { code: 'DT-002', name: '坑槽', parentName: '路面病害', severity: 'high', repairMethod: '挖补、热补', status: 'active' },
  { code: 'DT-003', name: '车辙', parentName: '路面病害', severity: 'medium', repairMethod: '铣刨、重铺', status: 'active' },
  { code: 'DT-004', name: '剥落', parentName: '路面病害', severity: 'low', repairMethod: '清扫、封层', status: 'active' },
  { code: 'DT-005', name: '沉陷', parentName: '路基病害', severity: 'high', repairMethod: '注浆、加固', status: 'active' },
  { code: 'DT-006', name: '拥包', parentName: '路面病害', severity: 'medium', repairMethod: '铣刨、整平', status: 'active' }
])

// 灾害类型数据
const disasterTypes = ref([
  { code: 'GS-001', name: '塌方', riskLevel: 'critical', emergencyLevel: 'Ⅰ级', responsePlan: '立即封锁、机械清理', status: 'active' },
  { code: 'GS-002', name: '滑坡', riskLevel: 'critical', emergencyLevel: 'Ⅰ级', responsePlan: '监测预警、工程治理', status: 'active' },
  { code: 'GS-003', name: '泥石流', riskLevel: 'critical', emergencyLevel: 'Ⅰ级', responsePlan: '疏散人员、清理淤积', status: 'active' },
  { code: 'GS-004', name: '路基沉降', riskLevel: 'high', emergencyLevel: 'Ⅱ级', responsePlan: '限速通行、注浆加固', status: 'active' },
  { code: 'GS-005', name: '边坡失稳', riskLevel: 'high', emergencyLevel: 'Ⅱ级', responsePlan: '临时支护、永久加固', status: 'active' },
  { code: 'GS-006', name: '落石', riskLevel: 'medium', emergencyLevel: 'Ⅲ级', responsePlan: '清理落石、防护网', status: 'active' }
])

// 道路等级数据
const roadTypes = ref([
  { code: 'RD-001', name: '高速公路', fullName: '高速公路', speedLimit: 120, maintenanceCycle: 12, inspectionFrequency: '每周 1 次', status: 'active' },
  { code: 'RD-002', name: '一级公路', fullName: '一级公路', speedLimit: 100, maintenanceCycle: 12, inspectionFrequency: '每周 1 次', status: 'active' },
  { code: 'RD-003', name: '二级公路', fullName: '二级公路', speedLimit: 80, maintenanceCycle: 6, inspectionFrequency: '每半月 1 次', status: 'active' },
  { code: 'RD-004', name: '三级公路', fullName: '三级公路', speedLimit: 60, maintenanceCycle: 6, inspectionFrequency: '每月 1 次', status: 'active' },
  { code: 'RD-005', name: '县道', fullName: '县级公路', speedLimit: 40, maintenanceCycle: 3, inspectionFrequency: '每月 2 次', status: 'active' }
])

const categoryType = (category: string) => {
  const map: Record<string, any> = { labor: 'success', material: 'warning', machine: 'info', cleanup: 'danger', repair: 'primary', reinforcement: 'danger' }
  return map[category] || 'info'
}

const severityType = (severity: string) => {
  const map: Record<string, any> = { low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }
  return map[severity] || 'info'
}

const severityText = (severity: string) => {
  const map: Record<string, string> = { low: '低', medium: '中', high: '高', critical: '严重' }
  return map[severity] || severity
}

const riskLevelType = (level: string) => {
  const map: Record<string, any> = { low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }
  return map[level] || 'info'
}

const riskLevelText = (level: string) => {
  const map: Record<string, string> = { low: '低风险', medium: '中风险', high: '高风险', critical: '极高风险' }
  return map[level] || level
}

const emergencyLevelType = (level: string) => {
  const map: Record<string, any> = { 'Ⅰ级': 'danger', 'Ⅱ级': 'danger', 'Ⅲ级': 'warning', 'Ⅳ级': 'info' }
  return map[level] || 'info'
}

const showAddCostDialog = () => {
  costForm.value = { code: '', name: '', category: '', unit: '', unitPrice: 0, description: '', effectiveDate: new Date(), status: 'active' }
  costDialogVisible.value = true
}

const submitCostForm = () => {
  if (!costForm.value.code || !costForm.value.name) {
    ElMessage.warning('请填写完整信息')
    return
  }
  ElMessage.success('费用标准已保存')
  costDialogVisible.value = false
}

const editCost = (row: any) => {
  costForm.value = { ...row }
  costDialogVisible.value = true
}

const deleteCost = (row: any) => {
  ElMessageBox.confirm('确认删除该费用标准？', '提示', { type: 'warning' }).then(() => {
    ElMessage.success('删除成功')
  })
}

// 其他对话框方法...
const showAddDefectTypeDialog = () => ElMessage.info('功能开发中...')
const editDefectType = (row: any) => ElMessage.info('功能开发中...')
const deleteDefectType = (row: any) => ElMessage.info('功能开发中...')
const showAddDisasterTypeDialog = () => ElMessage.info('功能开发中...')
const editDisasterType = (row: any) => ElMessage.info('功能开发中...')
const deleteDisasterType = (row: any) => ElMessage.info('功能开发中...')
const showAddRoadTypeDialog = () => ElMessage.info('功能开发中...')
const editRoadType = (row: any) => ElMessage.info('功能开发中...')
const deleteRoadType = (row: any) => ElMessage.info('功能开发中...')
</script>

<style scoped>
.system-view {
  height: 100%;
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
