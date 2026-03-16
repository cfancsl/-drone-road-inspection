<template>
  <div class="workorder-view">
    <!-- 状态概览卡片 -->
    <el-row :gutter="16" class="status-overview">
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === '' }" @click="statusFilter = ''">
          <div class="status-value">{{ totalWorkOrders }}</div>
          <div class="status-label">全部任务</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === 'pending' }" @click="statusFilter = 'pending'">
          <div class="status-value" style="color: #909399">{{ pendingCount }}</div>
          <div class="status-label">待处理</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === 'in_progress' }" @click="statusFilter = 'in_progress'">
          <div class="status-value" style="color: #409EFF">{{ inProgressCount }}</div>
          <div class="status-label">进行中</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === 'completed' }" @click="statusFilter = 'completed'">
          <div class="status-value" style="color: #67C23A">{{ completedCount }}</div>
          <div class="status-label">已完成</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 任务单列表卡片 -->
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span>📋 任务单管理</span>
          <el-button type="primary" :icon="Plus" @click="showCreateDialog">创建任务单</el-button>
        </div>
      </template>

      <!-- 筛选工具栏 -->
      <div class="filter-toolbar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索任务单号、路线、处理人"
          :prefix-icon="Search"
          clearable
          style="width: 300px"
        />
        <el-select
          v-model="statusFilter"
          placeholder="任务状态"
          clearable
          style="width: 120px"
          @change="filterWorkOrders"
        >
          <el-option label="待处理" value="pending" />
          <el-option label="进行中" value="in_progress" />
          <el-option label="已完成" value="completed" />
        </el-select>
      </div>

      <!-- 任务单树形表格 -->
      <el-table
        :data="tableData"
        style="width: 100%"
        v-loading="loading"
        row-key="id"
        :tree-props="{ children: 'defects', hasChildren: 'hasDefects' }"
        @expand-change="handleExpand"
      >
        <el-table-column type="expand">
          <template #default="props">
            <div class="expand-content" v-if="props.row.type === 'workorder'">
              <el-descriptions :column="3" border size="small">
                <el-descriptions-item label="任务单号">{{ props.row.id }}</el-descriptions-item>
                <el-descriptions-item label="处理人">{{ props.row.assignee }}</el-descriptions-item>
                <el-descriptions-item label="优先级">
                  <el-tag :type="priorityType(props.row.priority)" size="small">
                    {{ priorityText(props.row.priority) }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="路线">{{ props.row.roadName }}</el-descriptions-item>
                <el-descriptions-item label="桩号范围">K{{ props.row.startMileage }} - K{{ props.row.endMileage }}</el-descriptions-item>
                <el-descriptions-item label="创建时间">{{ formatDate(props.row.createdAt) }}</el-descriptions-item>
                <el-descriptions-item label="截止时间">{{ formatDate(props.row.dueDate) }}</el-descriptions-item>
                <el-descriptions-item label="备注" :span="2">{{ props.row.notes || '-' }}</el-descriptions-item>
              </el-descriptions>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="任务单/病害" min-width="200">
          <template #default="{ row }">
            <div class="tree-item" :class="row.type">
              <el-icon v-if="row.type === 'workorder'"><Document /></el-icon>
              <el-icon v-else><Warning /></el-icon>
              <span>{{ row.type === 'workorder' ? row.id : row.id }}</span>
              <el-tag v-if="row.type === 'workorder'" :type="statusType(row.status)" size="small" style="margin-left: 8px">
                {{ statusText(row.status) }}
              </el-tag>
              <el-tag v-else :type="severityType(row.severity)" size="small" style="margin-left: 8px">
                {{ row.type }}
              </el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="路线位置" min-width="180">
          <template #default="{ row }">
            <div v-if="row.type === 'workorder'">
              <el-icon><Position /></el-icon>
              <span>{{ row.roadName }}</span>
            </div>
            <div v-else>
              <el-icon><Position /></el-icon>
              <span>{{ row.roadName }} K{{ row.mileage }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="面积/工程量" width="120">
          <template #default="{ row }">
            <span v-if="row.type === 'workorder'" style="font-weight: 600; color: #409EFF">
              {{ row.totalArea }} m²
            </span>
            <span v-else>{{ row.area }} m²</span>
          </template>
        </el-table-column>

        <el-table-column label="处理人" width="120">
          <template #default="{ row }">
            <div v-if="row.type === 'workorder'" class="assignee">
              <el-avatar :size="24" style="margin-right: 8px">{{ row.assignee[0] }}</el-avatar>
              <span>{{ row.assignee }}</span>
            </div>
            <span v-else>-</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 'workorder' ? statusType(row.status) : 'info'" size="small">
              {{ row.type === 'workorder' ? statusText(row.status) : row.status }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <template v-if="row.type === 'workorder'">
              <el-button link type="primary" size="small" @click="viewWorkOrderDetail(row)">详情</el-button>
              <el-button
                v-if="row.status === 'pending'"
                link
                type="success"
                size="small"
                @click="startWorkOrder(row)"
              >
                开始
              </el-button>
              <el-button
                v-if="row.status === 'in_progress'"
                link
                type="success"
                size="small"
                @click="completeWorkOrder(row)"
              >
                完成
              </el-button>
              <el-button link type="danger" size="small" @click="deleteWorkOrder(row)">删除</el-button>
            </template>
            <template v-else>
              <el-button link type="primary" size="small" @click="viewDefectDetail(row)">详情</el-button>
              <el-tag size="small" type="info">病害明细</el-tag>
            </template>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 创建任务单对话框 -->
    <el-dialog v-model="createDialogVisible" title="创建任务单" width="700px">
      <el-form :model="newWorkOrder" label-width="120px">
        <el-form-item label="关联病害" required>
          <el-select
            v-model="newWorkOrder.defectIds"
            multiple
            filterable
            placeholder="请选择病害（可多选）"
            style="width: 100%"
          >
            <el-option
              v-for="defect in pendingDefects"
              :key="defect.id"
              :label="`${defect.id} - ${defect.type} - ${defect.roadName} K${defect.mileage}`"
              :value="defect.id"
            >
              <div class="defect-option">
                <span>{{ defect.id }} - {{ defect.type }}</span>
                <el-tag size="small" type="info">{{ defect.roadName }} K{{ defect.mileage }}</el-tag>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="处理人员" required>
          <el-select v-model="newWorkOrder.assignee" placeholder="请选择" filterable style="width: 100%">
            <el-option label="云南路桥股份有限公司" value="云南路桥股份有限公司" />
            <el-option label="昆明公路工程有限公司" value="昆明公路工程有限公司" />
            <el-option label="大理道路养护中心" value="大理道路养护中心" />
            <el-option label="张三" value="张三" />
            <el-option label="李四" value="李四" />
            <el-option label="王五" value="王五" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级" required>
          <el-radio-group v-model="newWorkOrder.priority">
            <el-radio label="low">低</el-radio>
            <el-radio label="medium">中</el-radio>
            <el-radio label="high">高</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="截止日期" required>
          <el-date-picker
            v-model="newWorkOrder.dueDate"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="newWorkOrder.notes" type="textarea" :rows="3" placeholder="请输入备注信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitWorkOrder">创建</el-button>
      </template>
    </el-dialog>

    <!-- 任务单详情对话框 -->
    <el-dialog v-model="detailDialogVisible" title="任务单详情" width="900px">
      <div v-if="selectedWorkOrder" class="workorder-detail">
        <el-descriptions :column="3" border>
          <el-descriptions-item label="任务单号">{{ selectedWorkOrder.id }}</el-descriptions-item>
          <el-descriptions-item label="处理人">{{ selectedWorkOrder.assignee }}</el-descriptions-item>
          <el-descriptions-item label="优先级">
            <el-tag :type="priorityType(selectedWorkOrder.priority)">{{ priorityText(selectedWorkOrder.priority) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusType(selectedWorkOrder.status)">{{ statusText(selectedWorkOrder.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="路线">{{ selectedWorkOrder.roadName }}</el-descriptions-item>
          <el-descriptions-item label="桩号范围">K{{ selectedWorkOrder.startMileage }} - K{{ selectedWorkOrder.endMileage }}</el-descriptions-item>
          <el-descriptions-item label="总面积">{{ selectedWorkOrder.totalArea }} m²</el-descriptions-item>
          <el-descriptions-item label="病害数量">{{ selectedWorkOrder.defectIds.length }} 个</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDate(selectedWorkOrder.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="截止时间">{{ formatDate(selectedWorkOrder.dueDate) }}</el-descriptions-item>
          <el-descriptions-item label="完成时间" :span="3">
            {{ selectedWorkOrder.completedAt ? formatDate(selectedWorkOrder.completedAt) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="3">{{ selectedWorkOrder.notes || '-' }}</el-descriptions-item>
        </el-descriptions>

        <!-- 关联病害列表 -->
        <div class="related-defects">
          <div class="section-title">
            <el-icon><Warning /></el-icon>
            <span>关联病害 ({{ selectedWorkOrder.defectIds.length }} 个)</span>
          </div>
          <el-table :data="getDefectDetails()" style="width: 100%" max-height="300" size="small">
            <el-table-column prop="id" label="编号" width="90" />
            <el-table-column prop="type" label="类型" width="80">
              <template #default="{ row }">
                <el-tag size="small">{{ row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="severity" label="等级" width="70">
              <template #default="{ row }">
                <el-tag :type="severityType(row.severity)" size="small">{{ severityText(row.severity) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="roadName" label="位置" min-width="150" />
            <el-table-column prop="mileage" label="桩号" width="90" />
            <el-table-column prop="area" label="面积" width="80">{{ row.area }} m²</el-table-column>
            <el-table-column label="操作" width="80">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="viewDefectDetail(row)">详情</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useInspectionStore } from '../stores/inspection'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Document, Warning, Position, Search } from '@element-plus/icons-vue'

const store = useInspectionStore()
const loading = ref(false)
const statusFilter = ref('')
const searchKeyword = ref('')
const createDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const selectedWorkOrder = ref<any>(null)

const newWorkOrder = ref({
  defectIds: [] as string[],
  assignee: '',
  priority: 'medium',
  dueDate: new Date(),
  notes: ''
})

// 计算属性
const totalWorkOrders = computed(() => store.workOrders.length)
const pendingCount = computed(() => store.workOrders.filter(w => w.status === 'pending').length)
const inProgressCount = computed(() => store.workOrders.filter(w => w.status === 'in_progress').length)
const completedCount = computed(() => store.workOrders.filter(w => w.status === 'completed').length)

const pendingDefects = computed(() => store.defects.filter(d => d.status === 'pending'))

// 树形表格数据
const tableData = computed(() => {
  let result = [...store.workOrders]
  
  if (statusFilter.value) {
    result = result.filter(w => w.status === statusFilter.value)
  }
  
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(w =>
      w.id.toLowerCase().includes(keyword) ||
      w.roadName.toLowerCase().includes(keyword) ||
      w.assignee.toLowerCase().includes(keyword)
    )
  }
  
  // 转换为树形结构
  return result.map(workOrder => {
    const defects = workOrder.defectIds
      .map(id => store.defects.find(d => d.id === id))
      .filter(Boolean) as any[]
    
    return {
      ...workOrder,
      type: 'workorder',
      defects: defects.map(defect => ({
        ...defect,
        type: 'defect'
      }))
    }
  })
})

const priorityType = (priority: string) => ({ low: 'info', medium: 'warning', high: 'danger' }[priority] || 'info')
const priorityText = (priority: string) => ({ low: '低', medium: '中', high: '高' }[priority] || priority)
const statusType = (status: string) => ({ pending: 'info', in_progress: 'primary', completed: 'success' }[status] || 'info')
const statusText = (status: string) => ({ pending: '待处理', in_progress: '进行中', completed: '已完成' }[status] || status)
const severityType = (severity: string) => ({ low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }[severity] || 'info')
const severityText = (severity: string) => ({ low: '低', medium: '中', high: '高', critical: '严重' }[severity] || severity)
const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const filterWorkOrders = () => {}

const handleExpand = (row: any, expanded: boolean) => {
  // 展开/折叠处理
}

const showCreateDialog = () => {
  newWorkOrder.value = {
    defectIds: [],
    assignee: '',
    priority: 'medium',
    dueDate: new Date(),
    notes: ''
  }
  createDialogVisible.value = true
}

const submitWorkOrder = () => {
  if (newWorkOrder.value.defectIds.length === 0 || !newWorkOrder.value.assignee) {
    return ElMessage.warning('请选择病害和处理人员')
  }

  const workOrder = store.createWorkOrder(
    newWorkOrder.value.defectIds,
    newWorkOrder.value.assignee,
    newWorkOrder.value.priority as any,
    newWorkOrder.value.dueDate.toISOString()
  )

  if (workOrder) {
    workOrder.notes = newWorkOrder.value.notes
    ElMessage.success('任务单创建成功')
    createDialogVisible.value = false
  }
}

const viewWorkOrderDetail = (workOrder: any) => {
  selectedWorkOrder.value = workOrder
  detailDialogVisible.value = true
}

const getDefectDetails = () => {
  if (!selectedWorkOrder.value) return []
  return selectedWorkOrder.value.defectIds
    .map(id => store.defects.find(d => d.id === id))
    .filter(Boolean)
}

const viewDefectDetail = (defect: any) => {
  ElMessage.info(`查看病害详情：${defect.id}`)
}

const startWorkOrder = async (workOrder: any) => {
  try {
    await ElMessageBox.confirm('确定开始此任务？', '提示', { type: 'info' })
    store.updateWorkOrderStatus(workOrder.id, 'in_progress')
    ElMessage.success('任务已开始')
  } catch (err) {}
}

const completeWorkOrder = async (workOrder: any) => {
  try {
    await ElMessageBox.confirm('确定完成此任务？', '提示', { type: 'info' })
    store.updateWorkOrderStatus(workOrder.id, 'completed')
    ElMessage.success('任务已完成')
  } catch (err) {}
}

const deleteWorkOrder = async (workOrder: any) => {
  try {
    await ElMessageBox.confirm('确定删除此任务单？', '警告', { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' })
    store.workOrders = store.workOrders.filter(w => w.id !== workOrder.id)
    ElMessage.success('删除成功')
  } catch (err) {}
}

onMounted(() => {
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 500)
})
</script>

<style scoped>
.workorder-view {
  height: 100%;
  padding: 20px;
  background: #f5f7fa;
}

.status-overview {
  margin-bottom: 20px;
}

.status-card {
  text-align: center;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.status-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.status-card.active {
  border: 2px solid #409EFF;
  box-shadow: 0 4px 16px rgba(64,158,255,0.3);
}

.status-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}

.status-label {
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.list-card {
  min-height: calc(100vh - 240px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  align-items: center;
}

/* 树形表格样式 */
:deep(.el-table__expand-icon) {
  font-size: 16px;
  color: #409EFF;
}

:deep(.el-table__expand-column) {
  width: 50px;
}

.tree-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tree-item.workorder {
  font-weight: 600;
  color: #303133;
}

.tree-item.defect {
  color: #606266;
  padding-left: 24px;
}

.expand-content {
  padding: 16px 24px;
  background: #f5f7fa;
}

.defect-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.workorder-detail {
  padding: 10px 0;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #303133;
  margin: 20px 0 12px;
  font-size: 15px;
}

.related-defects {
  margin-top: 20px;
}

.assignee {
  display: flex;
  align-items: center;
}
</style>
