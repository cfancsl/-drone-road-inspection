<template>
  <div class="ai-analysis-view">
    <!-- 统计概览 -->
    <el-row :gutter="16" class="overview-cards">
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
            <el-icon :size="32"><Cpu /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalAIProblems }}</div>
            <div class="card-label">AI 识别问题</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
            <el-icon :size="32"><Review /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ pendingReviewCount }}</div>
            <div class="card-label">待复核</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
            <el-icon :size="32"><CircleCheck /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ confirmedCount }}</div>
            <div class="card-label">已确认</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
            <el-icon :size="32"><SuccessFilled /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ conversionRate }}%</div>
            <div class="card-label">转化率</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="main-content">
      <!-- 左侧：AI 识别问题列表 -->
      <el-col :span="10" class="list-section">
        <el-card class="list-card">
          <template #header>
            <div class="card-header">
              <span>🤖 AI 识别问题</span>
              <div class="header-actions">
                <el-radio-group v-model="filterStatus" size="small" @change="filterProblems">
                  <el-radio-button label="all">全部</el-radio-button>
                  <el-radio-button label="pending">待复核</el-radio-button>
                  <el-radio-button label="confirmed">已确认</el-radio-button>
                  <el-radio-button label="rejected">已驳回</el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </template>

          <!-- 筛选工具栏 -->
          <div class="filter-toolbar">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索问题编号、类型、路线"
              :prefix-icon="Search"
              clearable
              style="width: 100%"
            />
          </div>

          <!-- AI 问题列表 -->
          <div class="ai-problem-list">
            <div
              v-for="problem in filteredProblems"
              :key="problem.id"
              class="ai-problem-item"
              :class="{ 
                active: selectedProblem?.id === problem.id,
                'low-confidence': problem.confidence < 0.6,
                'high-confidence': problem.confidence >= 0.8
              }"
              @click="selectProblem(problem)"
            >
              <div class="problem-header">
                <div class="problem-id">
                  <el-icon><Brain /></el-icon>
                  <span>{{ problem.id }}</span>
                </div>
                <div class="problem-badges">
                  <el-tag :type="confidenceType(problem.confidence)" size="small">
                    {{ (problem.confidence * 100).toFixed(1) }}%
                  </el-tag>
                  <el-tag :type="statusType(problem.status)" size="small">
                    {{ statusText(problem.status) }}
                  </el-tag>
                </div>
              </div>
              <div class="problem-info">
                <div class="problem-type">
                  <el-icon><Warning /></el-icon>
                  <span>{{ problem.type }}</span>
                </div>
                <div class="problem-route">
                  <el-icon><Position /></el-icon>
                  <span>{{ problem.routeName }} K{{ problem.mileage }}</span>
                </div>
                <div class="problem-time">
                  <el-icon><Clock /></el-icon>
                  <span>{{ formatDate(problem.detectTime) }}</span>
                </div>
              </div>
              <div class="problem-footer" v-if="problem.status === 'pending' && problem.confidence < 0.8">
                <el-alert type="warning" :closable="false" show-icon style="padding: 8px 12px">
                  <template #title>
                    <span style="font-size: 12px">置信度较低，需要人工复核</span>
                  </template>
                </el-alert>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：地图和详情 -->
      <el-col :span="14" class="detail-section">
        <el-card class="map-card" v-if="selectedProblem">
          <template #header>
            <div class="card-header">
              <span>🗺️ 问题位置</span>
              <el-tag :type="confidenceType(selectedProblem.confidence)" size="small">
                置信度：{{ (selectedProblem.confidence * 100).toFixed(1) }}%
              </el-tag>
            </div>
          </template>

          <!-- 地图容器 -->
          <div ref="mapContainer" class="problem-map"></div>

          <!-- AI 识别详情 -->
          <div class="problem-detail">
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="问题编号">{{ selectedProblem.id }}</el-descriptions-item>
              <el-descriptions-item label="识别时间">{{ formatDate(selectedProblem.detectTime) }}</el-descriptions-item>
              <el-descriptions-item label="问题类型" :span="2">
                <el-tag size="small">{{ selectedProblem.type }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="识别路线">{{ selectedProblem.routeName }}</el-descriptions-item>
              <el-descriptions-item label="桩号位置">K{{ selectedProblem.mileage }}</el-descriptions-item>
              <el-descriptions-item label="置信度">
                <el-progress 
                  :percentage="selectedProblem.confidence * 100" 
                  :color="confidenceColor(selectedProblem.confidence)"
                  :stroke-width="12"
                />
              </el-descriptions-item>
              <el-descriptions-item label="识别状态">
                <el-tag :type="statusType(selectedProblem.status)" size="small">
                  {{ statusText(selectedProblem.status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="问题描述" :span="2">{{ selectedProblem.description }}</el-descriptions-item>
              <el-descriptions-item label="AI 分析" :span="2">
                <div class="ai-analysis">
                  <el-tag size="small" type="info">面积：{{ selectedProblem.area }} m²</el-tag>
                  <el-tag size="small" type="info">长度：{{ selectedProblem.length }} m</el-tag>
                  <el-tag size="small" type="info">宽度：{{ selectedProblem.width }} mm</el-tag>
                  <el-tag size="small" type="warning">建议等级：{{ severityText(selectedProblem.suggestedSeverity) }}</el-tag>
                </div>
              </el-descriptions-item>
            </el-descriptions>

            <!-- AI 识别照片 -->
            <div class="ai-photos" v-if="selectedProblem.images && selectedProblem.images.length > 0">
              <div class="section-title">
                <el-icon><Picture /></el-icon>
                <span>AI 识别照片 ({{ selectedProblem.images.length }} 张)</span>
              </div>
              <el-row :gutter="10">
                <el-col :span="8" v-for="(img, idx) in selectedProblem.images" :key="idx">
                  <el-image 
                    :src="img" 
                    fit="cover" 
                    class="ai-photo"
                    :preview-src-list="selectedProblem!.images"
                    :initial-index="idx"
                    preview-teleported
                  >
                    <template #placeholder>
                      <div class="photo-loading">
                        <el-icon><Loading /></el-icon>
                      </div>
                    </template>
                  </el-image>
                </el-col>
              </el-row>
            </div>

            <!-- 复核操作区 -->
            <div class="review-actions" v-if="selectedProblem.status === 'pending'">
              <div class="section-title">
                <el-icon><Search /></el-icon>
                <span>人工复核</span>
              </div>
              <el-form :model="reviewForm" label-width="100px" size="small">
                <el-form-item label="复核结果">
                  <el-radio-group v-model="reviewForm.result">
                    <el-radio label="confirm">确认问题</el-radio>
                    <el-radio label="reject">驳回问题</el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item label="修正类型" v-if="reviewForm.result === 'confirm'">
                  <el-select v-model="reviewForm.type" placeholder="选择病害类型" style="width: 100%">
                    <el-option label="裂缝" value="裂缝" />
                    <el-option label="坑槽" value="坑槽" />
                    <el-option label="车辙" value="车辙" />
                    <el-option label="剥落" value="剥落" />
                    <el-option label="沉陷" value="沉陷" />
                    <el-option label="拥包" value="拥包" />
                  </el-select>
                </el-form-item>
                <el-form-item label="修正等级" v-if="reviewForm.result === 'confirm'">
                  <el-select v-model="reviewForm.severity" placeholder="选择严重程度" style="width: 100%">
                    <el-option label="低" value="low" />
                    <el-option label="中" value="medium" />
                    <el-option label="高" value="high" />
                    <el-option label="严重" value="critical" />
                  </el-select>
                </el-form-item>
                <el-form-item label="复核意见">
                  <el-input v-model="reviewForm.comment" type="textarea" :rows="2" placeholder="请输入复核意见" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="submitReview" :loading="reviewLoading">
                    提交复核
                  </el-button>
                  <el-button @click="resetReview">重置</el-button>
                </el-form-item>
              </el-form>
            </div>

            <!-- 已确认提示信息 -->
            <el-alert
              v-if="selectedProblem.status === 'confirmed'"
              title="已确认并加入病害台账"
              type="success"
              :closable="false"
              show-icon
              style="margin-top: 16px"
            >
              <template #default>
                <div>该问题已确认，自动加入病害台账，可创建任务单进行处置</div>
                <el-button type="success" size="small" style="margin-top: 12px" @click="createWorkOrder">
                  <el-icon><Document /></el-icon> 创建任务单
                </el-button>
              </template>
            </el-alert>

            <el-alert
              v-if="selectedProblem.status === 'rejected'"
              title="已驳回"
              type="info"
              :closable="false"
              show-icon
              style="margin-top: 16px"
            >
              <template #default>
                <div>复核意见：{{ selectedProblem.reviewComment || '无' }}</div>
              </template>
            </el-alert>
          </div>
        </el-card>

        <el-card class="empty-card" v-else>
          <el-empty description="请选择 AI 识别问题进行复核" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Cpu, Search, CircleCheck, SuccessFilled, Position, Clock, Warning, Picture, Loading, Document } from '@element-plus/icons-vue'
import { useInspectionStore } from '../stores/inspection'

const store = useInspectionStore()
const mapContainer = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const problemMarker = ref<L.Marker | null>(null)

const filterStatus = ref('all')
const searchKeyword = ref('')
const selectedProblem = ref<any>(null)
const reviewLoading = ref(false)

const reviewForm = ref({
  result: 'confirm',
  type: '',
  severity: '',
  comment: ''
})

// 模拟 AI 识别问题数据
const aiProblems = ref<any[]>([
  {
    id: 'AI-001',
    type: '裂缝',
    routeName: 'G56 杭瑞高速',
    mileage: 125.5,
    location: { lat: 25.040609, lng: 102.712251 },
    confidence: 0.92,
    status: 'confirmed',
    detectTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    description: '纵向裂缝，沿行车方向延伸',
    area: 45,
    length: 12,
    width: 5,
    suggestedSeverity: 'high',
    images: [
      'https://picsum.photos/seed/ai-crack1/400/300',
      'https://picsum.photos/seed/ai-crack2/400/300'
    ],
    reviewComment: '确认无误，已加入病害台账',
    defectId: 'DEF-001'
  },
  {
    id: 'AI-002',
    type: '坑槽',
    routeName: 'G60 沪昆高速',
    mileage: 88.2,
    location: { lat: 25.486369, lng: 103.796449 },
    confidence: 0.45,
    status: 'pending',
    detectTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    description: '路面局部凹陷，疑似坑槽',
    area: 8,
    length: 3,
    width: 3,
    suggestedSeverity: 'medium',
    images: [
      'https://picsum.photos/seed/ai-pothole1/400/300'
    ],
    reviewComment: '',
    defectId: null
  },
  {
    id: 'AI-003',
    type: '车辙',
    routeName: 'G85 银昆高速',
    mileage: 52.8,
    location: { lat: 25.606469, lng: 100.267634 },
    confidence: 0.88,
    status: 'confirmed',
    detectTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    description: '明显车辙痕迹，深度较大',
    area: 95,
    length: 25,
    width: 8,
    suggestedSeverity: 'high',
    images: [
      'https://picsum.photos/seed/ai-rut1/400/300',
      'https://picsum.photos/seed/ai-rut2/400/300',
      'https://picsum.photos/seed/ai-rut3/400/300'
    ],
    reviewComment: '确认车辙，等级调整为高',
    defectId: 'DEF-002'
  },
  {
    id: 'AI-004',
    type: '剥落',
    routeName: 'S11 昆明绕城',
    mileage: 35.6,
    location: { lat: 25.077219, lng: 102.666992 },
    confidence: 0.55,
    status: 'pending',
    detectTime: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
    description: '路面表层材料脱落',
    area: 15,
    length: 5,
    width: 4,
    suggestedSeverity: 'low',
    images: [
      'https://picsum.photos/seed/ai-spall1/400/300'
    ],
    reviewComment: '',
    defectId: null
  },
  {
    id: 'AI-005',
    type: '阴影',
    routeName: 'G56 杭瑞高速',
    mileage: 142.3,
    location: { lat: 25.050, lng: 102.730 },
    confidence: 0.35,
    status: 'rejected',
    detectTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'AI 误识别，实际为桥梁阴影',
    area: 0,
    length: 0,
    width: 0,
    suggestedSeverity: 'low',
    images: [
      'https://picsum.photos/seed/ai-shadow1/400/300'
    ],
    reviewComment: '误识别，实际为桥梁阴影，非病害',
    defectId: null
  }
])

const totalAIProblems = computed(() => aiProblems.value.length)
const pendingReviewCount = computed(() => aiProblems.value.filter(p => p.status === 'pending').length)
const confirmedCount = computed(() => aiProblems.value.filter(p => p.status === 'confirmed').length)
const conversionRate = computed(() => {
  const confirmed = aiProblems.value.filter(p => p.status === 'confirmed').length
  return totalAIProblems.value > 0 ? Math.round((confirmed / totalAIProblems.value) * 100) : 0
})

const filteredProblems = computed(() => {
  let result = [...aiProblems.value]
  
  if (filterStatus.value !== 'all') {
    result = result.filter(p => p.status === filterStatus.value)
  }
  
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(p =>
      p.id.toLowerCase().includes(keyword) ||
      p.type.toLowerCase().includes(keyword) ||
      p.routeName.toLowerCase().includes(keyword)
    )
  }
  
  return result
})

const confidenceType = (confidence: number) => {
  if (confidence >= 0.8) return 'success'
  if (confidence >= 0.6) return 'warning'
  return 'danger'
}

const confidenceColor = (confidence: number) => {
  if (confidence >= 0.8) return '#67C23A'
  if (confidence >= 0.6) return '#E6A23C'
  return '#F56C6C'
}

const statusType = (status: string) => ({ pending: 'warning', confirmed: 'success', rejected: 'info' }[status] || 'info')
const statusText = (status: string) => ({ pending: '待复核', confirmed: '已确认', rejected: '已驳回' }[status] || status)
const severityType = (severity: string) => ({ low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }[severity] || 'info')
const severityText = (severity: string) => ({ low: '低', medium: '中', high: '高', critical: '严重' }[severity] || severity)
const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const filterProblems = () => {}

const initMap = () => {
  if (!mapContainer.value) return
  if (map.value) map.value.remove()

  map.value = L.map(mapContainer.value, {
    center: [25.040609, 102.712251],
    zoom: 12,
    zoomControl: false
  })

  L.control.zoom({ position: 'bottomright' }).addTo(map.value)

  const TDT_KEY = 'fcda8d00375376bff92d29990718f950'
  L.tileLayer(
    `https://t{s}.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`,
    { subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'], attribution: '天地图' }
  ).addTo(map.value)

  L.tileLayer(
    `https://t{s}.tianditu.gov.cn/cia_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=cia&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`,
    { subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'], attribution: '天地图' }
  ).addTo(map.value)
}

const showProblemOnMap = (problem: any) => {
  if (!map.value || !problem.location) return

  if (problemMarker.value) map.value.removeLayer(problemMarker.value)

  const color = problem.confidence >= 0.8 ? '#67C23A' :
                problem.confidence >= 0.6 ? '#E6A23C' : '#F56C6C'

  problemMarker.value = L.circleMarker([problem.location.lat, problem.location.lng], {
    radius: 14,
    fillColor: color,
    color: '#fff',
    weight: 3,
    opacity: 1,
    fillOpacity: 0.8
  }).addTo(map.value)

  problemMarker.value.bindPopup(`
    <b>${problem.type}</b><br>
    ${problem.routeName} K${problem.mileage}<br>
    置信度：${(problem.confidence * 100).toFixed(1)}%<br>
    状态：${statusText(problem.status)}
  `).openPopup()

  map.value.setView([problem.location.lat, problem.location.lng], 14)
}

const selectProblem = (problem: any) => {
  selectedProblem.value = problem
  nextTick(() => {
    initMap()
    setTimeout(() => showProblemOnMap(problem), 100)
  })
  reviewForm.value = { result: 'confirm', type: '', severity: '', comment: '' }
}

const submitReview = async () => {
  if (!selectedProblem.value) return

  if (reviewForm.value.result === 'confirm' && (!reviewForm.value.type || !reviewForm.value.severity)) {
    return ElMessage.warning('请选择修正类型和等级')
  }

  reviewLoading.value = true

  try {
    await new Promise(resolve => setTimeout(resolve, 500))

    const problem = selectedProblem.value
    if (reviewForm.value.result === 'confirm') {
      problem.status = 'confirmed'
      problem.type = reviewForm.value.type
      problem.reviewComment = reviewForm.value.comment || '确认无误'
      
      // 自动加入病害台账
      const defect = store.addDefect({
        type: reviewForm.value.type,
        severity: reviewForm.value.severity as any,
        roadCode: problem.routeName.split(' ')[0],
        roadName: problem.routeName,
        mileage: problem.mileage,
        location: problem.location,
        description: problem.description,
        images: problem.images,
        area: problem.area,
        length: problem.length,
        width: problem.width,
        status: 'pending'
      })
      
      problem.defectId = defect.id
      ElMessage.success('已确认并加入病害台账')
    } else {
      problem.status = 'rejected'
      problem.reviewComment = reviewForm.value.comment || '驳回'
      ElMessage.info('已驳回')
    }

    selectedProblem.value = { ...problem }
    reviewForm.value = { result: 'confirm', type: '', severity: '', comment: '' }
  } catch (err) {
    ElMessage.error('操作失败')
  } finally {
    reviewLoading.value = false
  }
}

const resetReview = () => {
  reviewForm.value = { result: 'confirm', type: '', severity: '', comment: '' }
}

const createWorkOrder = () => {
  if (!selectedProblem.value || !selectedProblem.value.defectId) return
  
  ElMessageBox.confirm(
    '确定要为此病害创建任务单吗？',
    '创建任务单',
    { type: 'info' }
  ).then(() => {
    ElMessage.success('任务单创建成功，请前往派单管理查看')
  }).catch(() => {})
}

onMounted(() => {
  initMap()
})
</script>

<style scoped>
.ai-analysis-view {
  height: 100%;
  padding: 20px;
  background: #f5f7fa;
}

.overview-cards {
  margin-bottom: 20px;
}

.overview-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
}

.card-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.card-info {
  flex: 1;
}

.card-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}

.card-label {
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.main-content {
  height: calc(100vh - 240px);
}

.list-section,
.detail-section {
  height: 100%;
}

.list-card,
.map-card {
  height: 100%;
  display: flex;
  flex-direction: column;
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

.filter-toolbar {
  margin-bottom: 16px;
}

.ai-problem-list {
  flex: 1;
  overflow-y: auto;
}

.ai-problem-item {
  padding: 14px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
}

.ai-problem-item:hover {
  border-color: #409EFF;
  box-shadow: 0 2px 12px rgba(64,158,255,0.15);
}

.ai-problem-item.active {
  border-color: #409EFF;
  background: #ecf5ff;
}

.ai-problem-item.low-confidence {
  border-left: 3px solid #F56C6C;
}

.ai-problem-item.high-confidence {
  border-left: 3px solid #67C23A;
}

.problem-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.problem-id {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #303133;
}

.problem-badges {
  display: flex;
  gap: 6px;
}

.problem-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.problem-type,
.problem-route,
.problem-time {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #606266;
}

.problem-footer {
  margin-top: 8px;
}

.problem-map {
  height: 300px;
  border-radius: 8px;
  margin-bottom: 16px;
  border: 1px solid #e4e7ed;
}

.problem-detail {
  padding: 0 4px;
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

.ai-analysis {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-photos {
  margin-top: 16px;
  margin-bottom: 16px;
}

.ai-photo {
  width: 100%;
  height: 100px;
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.3s;
}

.ai-photo:hover {
  transform: scale(1.05);
}

.photo-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100px;
  background: #f5f7fa;
  border-radius: 6px;
  color: #909399;
  font-size: 24px;
}

.review-actions {
  margin-top: 20px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
}

.empty-card {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
