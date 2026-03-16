<template>
  <div class="work-order-flow">
    <el-card class="header-card">
      <h2>📋 工单流程管理</h2>
      <el-tabs v-model="activeTab" @tab-change="loadWorkOrders">
        <el-tab-pane label="全部工单" name="all" />
        <el-tab-pane label="待接收" name="dispatched" />
        <el-tab-pane label="施工中" name="in_progress" />
        <el-tab-pane label="待验收" name="submitted" />
        <el-tab-pane label="已完成" name="completed" />
      </el-tabs>
    </el-card>

    <el-card class="table-card">
      <el-table :data="workOrders" v-loading="loading" stripe>
        <el-table-column prop="id" label="工单 ID" width="100">
          <template #default="{ row }">{{ row.id.slice(0, 8) }}...</template>
        </el-table-column>
        <el-table-column label="病害类型" width="120">
          <template #default="{ row }">
            <el-tag v-for="defectId in row.defectIds" :key="defectId" size="small">
              {{ getDefectType(defectId) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="assignee" label="接单人" width="100" />
        <el-table-column prop="dispatcher" label="派单人" width="100" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="80">
          <template #default="{ row }">
            <el-tag :type="getPriorityType(row.priority)" size="small">
              {{ getPriorityLabel(row.priority) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="dueDate" label="截止日期" width="160">
          <template #default="{ row }">{{ formatDate(row.dueDate) }}</template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="280">
          <template #default="{ row }">
            <el-button size="small" @click="viewDetail(row)">详情</el-button>
            
            <el-button 
              v-if="row.status === 'dispatched'" 
              size="small" 
              type="success"
              @click="acceptTask(row)"
            >
              接收任务
            </el-button>
            
            <el-button 
              v-if="row.status === 'accepted'" 
              size="small" 
              type="primary"
              @click="startConstruction(row)"
            >
              开始施工
            </el-button>
            
            <el-button 
              v-if="row.status === 'in_progress'" 
              size="small" 
              type="warning"
              @click="submitRecord(row)"
            >
              提交记录
            </el-button>
            
            <el-button 
              v-if="row.status === 'submitted'" 
              size="small" 
              type="success"
              @click="approveWorkOrder(row)"
            >
              验收
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 工单详情对话框 -->
    <el-dialog v-model="detailVisible" title="工单详情" width="800px">
      <el-descriptions :column="2" border v-if="selectedWorkOrder">
        <el-descriptions-item label="工单 ID">{{ selectedWorkOrder.id }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(selectedWorkOrder.status)">
            {{ getStatusLabel(selectedWorkOrder.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="接单人">{{ selectedWorkOrder.assignee }}</el-descriptions-item>
        <el-descriptions-item label="派单人">{{ selectedWorkOrder.dispatcher || '-' }}</el-descriptions-item>
        <el-descriptions-item label="优先级">
          <el-tag :type="getPriorityType(selectedWorkOrder.priority)">
            {{ getPriorityLabel(selectedWorkOrder.priority) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatDate(selectedWorkOrder.createdAt) }}</el-descriptions-item>
        <el-descriptions-item label="派单时间">{{ formatDate(selectedWorkOrder.dispatchedAt) }}</el-descriptions-item>
        <el-descriptions-item label="接收时间">{{ formatDate(selectedWorkOrder.acceptedAt) }}</el-descriptions-item>
        <el-descriptions-item label="开始施工时间">{{ formatDate(selectedWorkOrder.startedAt) }}</el-descriptions-item>
        <el-descriptions-item label="提交验收时间">{{ formatDate(selectedWorkOrder.submittedAt) }}</el-descriptions-item>
        <el-descriptions-item label="完成时间">{{ formatDate(selectedWorkOrder.completedAt) }}</el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ selectedWorkOrder.notes || '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>关联病害</el-divider>
      <el-table :data="selectedWorkOrder?.defects || []" size="small">
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="severity" label="严重程度" width="100">
          <template #default="{ row }">
            <el-tag :type="getSeverityType(row.severity)" size="small">{{ row.severity }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="location.roadName" label="位置" />
        <el-table-column prop="location.mileage" label="里程" width="100" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
      </el-table>

      <el-divider v-if="selectedWorkOrder?.constructionRecord">施工记录</el-divider>
      <div v-if="selectedWorkOrder?.constructionRecord" class="construction-record">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="施工人员">{{ selectedWorkOrder.constructionRecord.worker || '-' }}</el-descriptions-item>
          <el-descriptions-item label="验收状态">
            <el-tag :type="getApprovalType(selectedWorkOrder.constructionRecord.approvalStatus)">
              {{ getApprovalLabel(selectedWorkOrder.constructionRecord.approvalStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="工程量" :span="2">
            <pre>{{ JSON.stringify(selectedWorkOrder.constructionRecord.actualQuantity, null, 2) }}</pre>
          </el-descriptions-item>
          <el-descriptions-item label="使用材料" :span="2">{{ selectedWorkOrder.constructionRecord.materialsUsed?.join(', ') || '-' }}</el-descriptions-item>
          <el-descriptions-item label="施工说明" :span="2">{{ selectedWorkOrder.constructionRecord.description || '-' }}</el-descriptions-item>
        </el-descriptions>
        
        <div class="image-gallery" v-if="selectedWorkOrder.constructionRecord.beforeImages?.length">
          <h4>施工前照片</h4>
          <el-image 
            v-for="(img, idx) in selectedWorkOrder.constructionRecord.beforeImages" 
            :key="idx"
            :src="img" 
            fit="cover"
            class="gallery-image"
          />
        </div>
        
        <div class="image-gallery" v-if="selectedWorkOrder.constructionRecord.afterImages?.length">
          <h4>施工后照片</h4>
          <el-image 
            v-for="(img, idx) in selectedWorkOrder.constructionRecord.afterImages" 
            :key="idx"
            :src="img" 
            fit="cover"
            class="gallery-image"
          />
        </div>
      </div>
    </el-dialog>

    <!-- 提交施工记录对话框 -->
    <el-dialog v-model="submitVisible" title="提交施工记录" width="600px">
      <el-form :model="constructionForm" label-width="100px">
        <el-form-item label="实际工程量">
          <el-input 
            v-model="constructionForm.actualQuantityText" 
            type="textarea"
            placeholder='{"裂缝修复": "5 米", "沥青用量": "20kg"}'
            rows="3"
          />
          <el-text type="info" size="small">JSON 格式</el-text>
        </el-form-item>
        <el-form-item label="使用材料">
          <el-select v-model="constructionForm.materialsUsed" multiple placeholder="选择材料">
            <el-option label="沥青" value="沥青" />
            <el-option label="填补材料" value="填补材料" />
            <el-option label="密封胶" value="密封胶" />
            <el-option label="混凝土" value="混凝土" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="施工前照片">
          <el-input v-model="constructionForm.beforeImagesText" placeholder="图片 URL，多个用逗号分隔" />
        </el-form-item>
        <el-form-item label="施工后照片">
          <el-input v-model="constructionForm.afterImagesText" placeholder="图片 URL，多个用逗号分隔" />
        </el-form-item>
        <el-form-item label="施工说明">
          <el-input v-model="constructionForm.description" type="textarea" rows="3" />
        </el-form-item>
        <el-form-item label="施工位置">
          <el-row :gutter="10">
            <el-col :span="12">
              <el-input v-model="constructionForm.latitude" placeholder="纬度" />
            </el-col>
            <el-col :span="12">
              <el-input v-model="constructionForm.longitude" placeholder="经度" />
            </el-col>
          </el-row>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="submitVisible = false">取消</el-button>
        <el-button type="primary" @click="submitConstructionRecord">提交</el-button>
      </template>
    </el-dialog>

    <!-- 验收对话框 -->
    <el-dialog v-model="approveVisible" title="工单验收" width="500px">
      <el-form :model="approveForm" label-width="80px">
        <el-form-item label="验收结果">
          <el-radio-group v-model="approveForm.approved">
            <el-radio :label="true">✅ 通过</el-radio>
            <el-radio :label="false">❌ 驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="验收意见">
          <el-input v-model="approveForm.notes" type="textarea" rows="3" :placeholder="approveForm.approved ? '验收意见' : '驳回原因'" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="approveVisible = false">取消</el-button>
        <el-button type="primary" @click="submitApproval">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

const API_BASE = '/api'

const activeTab = ref('all')
const loading = ref(false)
const workOrders = ref([])
const defectsMap = ref({})
const detailVisible = ref(false)
const submitVisible = ref(false)
const approveVisible = ref(false)
const selectedWorkOrder = ref(null)

const constructionForm = reactive({
  actualQuantityText: '',
  materialsUsed: [],
  beforeImagesText: '',
  afterImagesText: '',
  description: '',
  latitude: '',
  longitude: ''
})

const approveForm = reactive({
  approved: true,
  notes: ''
})

onMounted(() => {
  loadDefects()
  loadWorkOrders()
})

async function loadDefects() {
  try {
    const res = await axios.get(`${API_BASE}/defects`)
    res.data.forEach(d => {
      defectsMap.value[d.id] = d
    })
  } catch (err) {
    console.error('Failed to load defects:', err)
  }
}

async function loadWorkOrders() {
  loading.value = true
  try {
    const params = activeTab.value === 'all' ? {} : { status: activeTab.value }
    const res = await axios.get(`${API_BASE}/workorders`, { params })
    workOrders.value = res.data
  } catch (err) {
    ElMessage.error('加载工单失败：' + err.message)
  } finally {
    loading.value = false
  }
}

function getDefectType(defectId) {
  return defectsMap.value[defectId]?.type || defectId.slice(0, 8)
}

function getStatusType(status) {
  const map = {
    pending: 'info',
    dispatched: 'warning',
    accepted: 'primary',
    in_progress: 'primary',
    submitted: 'warning',
    completed: 'success',
    rejected: 'danger'
  }
  return map[status] || 'info'
}

function getStatusLabel(status) {
  const map = {
    pending: '待派单',
    dispatched: '已派单',
    accepted: '已接收',
    in_progress: '施工中',
    submitted: '待验收',
    completed: '已完成',
    rejected: '已驳回'
  }
  return map[status] || status
}

function getPriorityType(priority) {
  return { low: 'info', medium: 'warning', high: 'danger' }[priority] || 'info'
}

function getPriorityLabel(priority) {
  return { low: '低', medium: '中', high: '高' }[priority] || priority
}

function getSeverityType(severity) {
  return { low: 'info', medium: 'warning', high: 'danger', critical: 'danger' }[severity] || 'info'
}

function getApprovalType(status) {
  return { pending: 'warning', approved: 'success', rejected: 'danger' }[status] || 'info'
}

function getApprovalLabel(status) {
  return { pending: '待验收', approved: '已通过', rejected: '已驳回' }[status] || status
}

function formatDate(date) {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

async function viewDetail(row) {
  try {
    const res = await axios.get(`${API_BASE}/workorders/${row.id}`)
    selectedWorkOrder.value = res.data
    detailVisible.value = true
  } catch (err) {
    ElMessage.error('加载详情失败：' + err.message)
  }
}

async function acceptTask(row) {
  try {
    await ElMessageBox.confirm('确认接收此任务？', '提示', { type: 'info' })
    await axios.post(`${API_BASE}/workorders/${row.id}/accept`)
    ElMessage.success('任务已接收')
    loadWorkOrders()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('接收失败：' + err.message)
  }
}

async function startConstruction(row) {
  try {
    await ElMessageBox.confirm('确认开始施工？', '提示', { type: 'info' })
    await axios.post(`${API_BASE}/workorders/${row.id}/start`)
    ElMessage.success('施工已开始')
    loadWorkOrders()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('操作失败：' + err.message)
  }
}

async function submitRecord(row) {
  selectedWorkOrder.value = row
  Object.assign(constructionForm, {
    actualQuantityText: '',
    materialsUsed: [],
    beforeImagesText: '',
    afterImagesText: '',
    description: '',
    latitude: '',
    longitude: ''
  })
  submitVisible.value = true
}

async function submitConstructionRecord() {
  try {
    let actualQuantity = {}
    try {
      actualQuantity = JSON.parse(constructionForm.actualQuantityText || '{}')
    } catch (e) {
      ElMessage.warning('工程量格式不正确，将使用空值')
    }

    const beforeImages = constructionForm.beforeImagesText.split(',').map(s => s.trim()).filter(Boolean)
    const afterImages = constructionForm.afterImagesText.split(',').map(s => s.trim()).filter(Boolean)

    await axios.post(`${API_BASE}/workorders/${selectedWorkOrder.value.id}/submit`, {
      workerId: '', // 实际使用时应从登录信息获取
      actualQuantity,
      materialsUsed: constructionForm.materialsUsed,
      beforeImages,
      afterImages,
      description: constructionForm.description,
      latitude: constructionForm.latitude ? parseFloat(constructionForm.latitude) : null,
      longitude: constructionForm.longitude ? parseFloat(constructionForm.longitude) : null
    })

    ElMessage.success('施工记录已提交')
    submitVisible.value = false
    loadWorkOrders()
  } catch (err) {
    ElMessage.error('提交失败：' + err.message)
  }
}

async function approveWorkOrder(row) {
  selectedWorkOrder.value = row
  approveForm.approved = true
  approveForm.notes = ''
  approveVisible.value = true
}

async function submitApproval() {
  try {
    if (!approveForm.approved && !approveForm.notes) {
      ElMessage.warning('请填写驳回原因')
      return
    }

    await axios.post(`${API_BASE}/workorders/${selectedWorkOrder.value.id}/approve`, {
      approvedBy: '', // 实际使用时应从登录信息获取
      approved: approveForm.approved,
      notes: approveForm.notes
    })

    ElMessage.success(approveForm.approved ? '验收通过' : '已驳回')
    approveVisible.value = false
    loadWorkOrders()
  } catch (err) {
    ElMessage.error('操作失败：' + err.message)
  }
}
</script>

<style scoped>
.work-order-flow {
  padding: 20px;
}

.header-card {
  margin-bottom: 20px;
}

.table-card {
  margin-bottom: 20px;
}

.construction-record {
  margin-top: 16px;
}

.image-gallery {
  margin-top: 16px;
}

.image-gallery h4 {
  margin-bottom: 8px;
  font-size: 14px;
  color: #666;
}

.gallery-image {
  width: 150px;
  height: 150px;
  margin-right: 8px;
  margin-bottom: 8px;
  border-radius: 4px;
}

pre {
  background: #f5f7fa;
  padding: 8px;
  border-radius: 4px;
  font-size: 12px;
}
</style>
