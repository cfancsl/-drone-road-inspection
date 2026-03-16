<template>
  <div class="inspection-history-view">
    <!-- 统计概览 -->
    <el-row :gutter="16" class="overview-cards">
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
            <el-icon :size="32"><VideoCamera /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalInspections }}</div>
            <div class="card-label">总巡检次数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
            <el-icon :size="32"><Position /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalDefects }}</div>
            <div class="card-label">发现病害</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
            <el-icon :size="32"><VideoPlay /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalVideos }}</div>
            <div class="card-label">巡检录像</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card">
          <div class="card-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
            <el-icon :size="32"><CircleCheck /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ completedRate }}%</div>
            <div class="card-label">完成率</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="main-content">
      <!-- 左侧：巡检记录列表 -->
      <el-col :span="10" class="list-section">
        <el-card class="list-card">
          <template #header>
            <div class="card-header">
              <span>📋 巡检记录</span>
              <el-button type="primary" size="small" @click="showAddInspection">
                <el-icon><Plus /></el-icon> 新增记录
              </el-button>
            </div>
          </template>

          <!-- 筛选工具栏 -->
          <div class="filter-toolbar">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索无人机编号、路线"
              :prefix-icon="Search"
              clearable
              style="width: 100%"
            />
          </div>

          <!-- 巡检记录列表 -->
          <div class="inspection-list">
            <div
              v-for="inspection in filteredInspections"
              :key="inspection.id"
              class="inspection-item"
              :class="{ active: selectedInspection?.id === inspection.id }"
              @click="selectInspection(inspection)"
            >
              <div class="inspection-header">
                <div class="inspection-id">
                  <el-icon><VideoCamera /></el-icon>
                  <span>{{ inspection.droneId }}</span>
                </div>
                <el-tag :type="inspection.status === 'completed' ? 'success' : 'warning'" size="small">
                  {{ inspection.status === 'completed' ? '已完成' : '进行中' }}
                </el-tag>
              </div>
              <div class="inspection-info">
                <div class="inspection-route">
                  <el-icon><Position /></el-icon>
                  <span>{{ inspection.routeName }}</span>
                </div>
                <div class="inspection-time">
                  <el-icon><Clock /></el-icon>
                  <span>{{ formatDate(inspection.inspectionTime) }}</span>
                </div>
              </div>
              <div class="inspection-stats">
                <el-tag size="small" type="info">
                  <el-icon><Position /></el-icon>
                  {{ inspection.distance }} km
                </el-tag>
                <el-tag size="small" type="danger">
                  <el-icon><Warning /></el-icon>
                  {{ inspection.defectCount }} 个病害
                </el-tag>
                <el-tag size="small" type="primary" v-if="inspection.hasVideo">
                  <el-icon><VideoPlay /></el-icon>
                  有录像
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：地图和详情 -->
      <el-col :span="14" class="detail-section">
        <el-card class="map-card" v-if="selectedInspection">
          <template #header>
            <div class="card-header">
              <span>🗺️ 巡检轨迹</span>
              <el-tag type="success">{{ selectedInspection.droneId }}</el-tag>
            </div>
          </template>

          <!-- 地图容器 -->
          <div ref="mapContainer" class="inspection-map"></div>

          <!-- 巡检详情 -->
          <div class="inspection-detail">
            <el-descriptions :column="3" border size="small">
              <el-descriptions-item label="无人机编号">{{ selectedInspection.droneId }}</el-descriptions-item>
              <el-descriptions-item label="巡检时间">{{ formatDate(selectedInspection.inspectionTime) }}</el-descriptions-item>
              <el-descriptions-item label="巡检路线">{{ selectedInspection.routeName }}</el-descriptions-item>
              <el-descriptions-item label="飞行距离">{{ selectedInspection.distance }} km</el-descriptions-item>
              <el-descriptions-item label="飞行时长">{{ selectedInspection.duration }} 分钟</el-descriptions-item>
              <el-descriptions-item label="发现病害">{{ selectedInspection.defectCount }} 个</el-descriptions-item>
            </el-descriptions>

            <!-- 巡检录像 -->
            <div class="video-section" v-if="selectedInspection.hasVideo">
              <div class="section-title">
                <el-icon><VideoPlay /></el-icon>
                <span>巡检录像</span>
              </div>
              <div class="video-list">
                <div v-for="(video, idx) in selectedInspection.videos" :key="idx" class="video-item">
                  <div class="video-thumbnail">
                    <el-icon :size="40"><VideoCamera /></el-icon>
                    <div class="video-duration">{{ video.duration }}</div>
                  </div>
                  <div class="video-info">
                    <div class="video-name">{{ video.name }}</div>
                    <div class="video-time">{{ video.time }}</div>
                  </div>
                  <el-button type="primary" size="small" circle>
                    <el-icon><VideoPlay /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>

            <!-- 发现病害 -->
            <div class="defects-section" v-if="selectedInspection.defects && selectedInspection.defects.length > 0">
              <div class="section-title">
                <el-icon><Warning /></el-icon>
                <span>发现病害 ({{ selectedInspection.defects.length }} 个)</span>
              </div>
              <el-table :data="selectedInspection.defects" style="width: 100%" max-height="250" size="small">
                <el-table-column prop="id" label="编号" width="80" />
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
                <el-table-column label="操作" width="80">
                  <template #default="{ row }">
                    <el-button link type="primary" size="small" @click="viewDefectDetail(row)">详情</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-card>

        <el-card class="empty-card" v-else>
          <el-empty description="请选择巡检记录查看详情" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 新增巡检记录对话框 -->
    <el-dialog v-model="addDialogVisible" title="新增巡检记录" width="700px">
      <el-form :model="newInspection" label-width="120px">
        <el-form-item label="无人机编号" required>
          <el-select v-model="newInspection.droneId" placeholder="请选择无人机" style="width: 100%">
            <el-option label="DRONE-01" value="DRONE-01" />
            <el-option label="DRONE-02" value="DRONE-02" />
            <el-option label="DRONE-03" value="DRONE-03" />
          </el-select>
        </el-form-item>
        <el-form-item label="巡检路线" required>
          <el-select v-model="newInspection.routeName" placeholder="请选择路线" style="width: 100%">
            <el-option label="G56 杭瑞高速 K0-K50" value="G56 杭瑞高速 K0-K50" />
            <el-option label="G60 沪昆高速 K0-K80" value="G60 沪昆高速 K0-K80" />
            <el-option label="G85 银昆高速 K0-K60" value="G85 银昆高速 K0-K60" />
            <el-option label="S11 昆明绕城 K0-K40" value="S11 昆明绕城 K0-K40" />
          </el-select>
        </el-form-item>
        <el-form-item label="巡检时间" required>
          <el-date-picker
            v-model="newInspection.inspectionTime"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="飞行距离 (km)">
          <el-input-number v-model="newInspection.distance" :min="0" :precision="1" :step="0.1" />
        </el-form-item>
        <el-form-item label="飞行时长 (分钟)">
          <el-input-number v-model="newInspection.duration" :min="0" :step="1" />
        </el-form-item>
        <el-form-item label="发现病害数量">
          <el-input-number v-model="newInspection.defectCount" :min="0" :step="1" />
        </el-form-item>
        <el-form-item label="巡检录像">
          <el-switch v-model="newInspection.hasVideo" active-text="有录像" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="newInspection.notes" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitInspection">确定</el-button>
      </template>
    </el-dialog>

    <!-- 病害详情对话框 -->
    <el-dialog v-model="defectDialogVisible" title="病害详情" width="800px">
      <div v-if="selectedDefect" class="defect-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="编号">{{ selectedDefect.id }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ selectedDefect.type }}</el-descriptions-item>
          <el-descriptions-item label="等级">
            <el-tag :type="severityType(selectedDefect.severity)">{{ severityText(selectedDefect.severity) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusType(selectedDefect.status)">{{ statusText(selectedDefect.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="路线">{{ selectedDefect.roadName }}</el-descriptions-item>
          <el-descriptions-item label="桩号">K{{ selectedDefect.mileage }}</el-descriptions-item>
          <el-descriptions-item label="面积" :span="2">{{ selectedDefect.area }} m²</el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">{{ selectedDefect.description }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { Camera as VideoCamera, Position, VideoCamera as VideoPlay, CircleCheck, Plus, Search, Clock, Warning } from '@element-plus/icons-vue'

const mapContainer = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const trajectoryLine = ref<L.Polyline | null>(null)
const defectMarkers = ref<L.Marker[]>([])

const searchKeyword = ref('')
const selectedInspection = ref<any>(null)
const selectedDefect = ref<any>(null)
const addDialogVisible = ref(false)
const defectDialogVisible = ref(false)

const newInspection = ref({
  droneId: '',
  routeName: '',
  inspectionTime: new Date(),
  distance: 0,
  duration: 0,
  defectCount: 0,
  hasVideo: false,
  notes: ''
})

// 模拟巡检数据
const inspections = ref<any[]>([
  {
    id: 'INS-001',
    droneId: 'DRONE-01',
    routeName: 'G56 杭瑞高速 K0-K50',
    inspectionTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    distance: 50.5,
    duration: 35,
    defectCount: 8,
    hasVideo: true,
    status: 'completed',
    videos: [
      { name: 'G56 巡检录像 - 前段', duration: '15:30', time: 'K0-K25' },
      { name: 'G56 巡检录像 - 后段', duration: '14:20', time: 'K25-K50' }
    ],
    trajectory: [
      [25.040609, 102.712251],
      [25.045, 102.720],
      [25.050, 102.730],
      [25.055, 102.740],
      [25.060, 102.750]
    ],
    defects: [
      { id: 'DEF-001', type: '裂缝', severity: 'high', roadName: 'G56 杭瑞高速', mileage: 12.5, area: 45, description: '纵向裂缝', status: 'pending' },
      { id: 'DEF-002', type: '坑槽', severity: 'critical', roadName: 'G56 杭瑞高速', mileage: 25.8, area: 12, description: '路面坑槽', status: 'dispatched' },
      { id: 'DEF-003', type: '车辙', severity: 'medium', roadName: 'G56 杭瑞高速', mileage: 38.2, area: 80, description: '车辙痕迹', status: 'pending' }
    ]
  },
  {
    id: 'INS-002',
    droneId: 'DRONE-02',
    routeName: 'G60 沪昆高速 K0-K80',
    inspectionTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    distance: 80.2,
    duration: 52,
    defectCount: 12,
    hasVideo: true,
    status: 'completed',
    videos: [
      { name: 'G60 巡检录像 - 全程', duration: '28:45', time: 'K0-K80' }
    ],
    trajectory: [
      [25.486369, 103.796449],
      [25.490, 103.805],
      [25.495, 103.815],
      [25.500, 103.825]
    ],
    defects: [
      { id: 'DEF-004', type: '剥落', severity: 'low', roadName: 'G60 沪昆高速', mileage: 15.3, area: 25, description: '路面剥落', status: 'completed' },
      { id: 'DEF-005', type: '沉陷', severity: 'high', roadName: 'G60 沪昆高速', mileage: 42.7, area: 95, description: '路面沉陷', status: 'pending' }
    ]
  },
  {
    id: 'INS-003',
    droneId: 'DRONE-03',
    routeName: 'G85 银昆高速 K0-K60',
    inspectionTime: new Date().toISOString(),
    distance: 60.0,
    duration: 40,
    defectCount: 5,
    hasVideo: false,
    status: 'in_progress',
    videos: [],
    trajectory: [
      [25.606469, 100.267634],
      [25.610, 100.275],
      [25.615, 100.285]
    ],
    defects: [
      { id: 'DEF-006', type: '拥包', severity: 'medium', roadName: 'G85 银昆高速', mileage: 28.5, area: 35, description: '路面拥包', status: 'pending' }
    ]
  }
])

const totalInspections = computed(() => inspections.value.length)
const totalDefects = computed(() => inspections.value.reduce((sum, i) => sum + i.defectCount, 0))
const totalVideos = computed(() => inspections.value.filter(i => i.hasVideo).length)
const completedRate = computed(() => {
  const completed = inspections.value.filter(i => i.status === 'completed').length
  return totalInspections.value > 0 ? Math.round((completed / totalInspections.value) * 100) : 0
})

const filteredInspections = computed(() => {
  if (!searchKeyword.value) return inspections.value
  const keyword = searchKeyword.value.toLowerCase()
  return inspections.value.filter(i =>
    i.droneId.toLowerCase().includes(keyword) ||
    i.routeName.toLowerCase().includes(keyword)
  )
})

const severityType = (severity: string) => ({ low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }[severity] || 'info')
const severityText = (severity: string) => ({ low: '低', medium: '中', high: '高', critical: '严重' }[severity] || severity)
const statusType = (status: string) => ({ pending: 'info', dispatched: 'warning', completed: 'success' }[status] || 'info')
const statusText = (status: string) => ({ pending: '待处理', dispatched: '已派单', completed: '已完成' }[status] || status)
const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const initMap = () => {
  if (!mapContainer.value) return
  if (map.value) map.value.remove()

  map.value = L.map(mapContainer.value, {
    center: [25.040609, 102.712251],
    zoom: 11,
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

const showInspectionOnMap = (inspection: any) => {
  if (!map.value || !inspection.trajectory) return

  // 清除旧轨迹和标记
  if (trajectoryLine.value) map.value.removeLayer(trajectoryLine.value)
  defectMarkers.value.forEach(m => map.value?.removeLayer(m))
  defectMarkers.value = []

  // 绘制轨迹
  trajectoryLine.value = L.polyline(inspection.trajectory, {
    color: '#409EFF',
    weight: 4,
    opacity: 0.8,
    dashArray: '10, 10'
  }).addTo(map.value)

  // 添加病害标记
  if (inspection.defects) {
    inspection.defects.forEach((defect: any, idx: number) => {
      const color = defect.severity === 'critical' ? '#F56C6C' :
                   defect.severity === 'high' ? '#E6A23C' :
                   defect.severity === 'medium' ? '#E6A23C' : '#67C23A'

      const marker = L.circleMarker(
        [inspection.trajectory[idx % inspection.trajectory.length][0] + (Math.random() - 0.5) * 0.01,
         inspection.trajectory[idx % inspection.trajectory.length][1] + (Math.random() - 0.5) * 0.01],
        {
          radius: 10,
          fillColor: color,
          color: '#fff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8
        }
      ).addTo(map.value)

      marker.bindPopup(`<b>${defect.type}</b><br>${defect.roadName} K${defect.mileage}<br>等级：${severityText(defect.severity)}`)
      defectMarkers.value.push(marker)
    })
  }

  // 缩放至轨迹范围
  if (inspection.trajectory.length > 0) {
    map.value.fitBounds(trajectoryLine.value.getBounds(), { padding: [50, 50] })
  }
}

const selectInspection = (inspection: any) => {
  selectedInspection.value = inspection
  nextTick(() => {
    initMap()
    setTimeout(() => showInspectionOnMap(inspection), 100)
  })
}

const showAddInspection = () => {
  newInspection.value = {
    droneId: '',
    routeName: '',
    inspectionTime: new Date(),
    distance: 0,
    duration: 0,
    defectCount: 0,
    hasVideo: false,
    notes: ''
  }
  addDialogVisible.value = true
}

const submitInspection = () => {
  if (!newInspection.value.droneId || !newInspection.value.routeName) {
    return ElMessage.warning('请填写完整信息')
  }

  const inspection = {
    id: `INS-${String(inspections.value.length + 1).padStart(3, '0')}`,
    ...newInspection.value,
    status: 'completed',
    videos: newInspection.value.hasVideo ? [{ name: '巡检录像', duration: '20:00', time: '全程' }] : [],
    trajectory: [[25.04, 102.71], [25.05, 102.72], [25.06, 102.73]],
    defects: newInspection.value.defectCount > 0 ? Array.from({ length: newInspection.value.defectCount }, (_, i) => ({
      id: `DEF-${Date.now()}-${i}`,
      type: ['裂缝', '坑槽', '车辙'][Math.floor(Math.random() * 3)],
      severity: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
      roadName: newInspection.value.routeName.split(' ')[0],
      mileage: Math.floor(Math.random() * 50) + Math.random(),
      area: Math.floor(Math.random() * 100) + 10,
      description: '巡检发现',
      status: 'pending'
    })) : []
  }

  inspections.value.unshift(inspection)
  ElMessage.success('巡检记录添加成功')
  addDialogVisible.value = false
}

const viewDefectDetail = (defect: any) => {
  selectedDefect.value = defect
  defectDialogVisible.value = true
}

onMounted(() => {
  initMap()
})
</script>

<style scoped>
.inspection-history-view {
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
}

.filter-toolbar {
  margin-bottom: 16px;
}

.inspection-list {
  flex: 1;
  overflow-y: auto;
}

.inspection-item {
  padding: 14px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.inspection-item:hover {
  border-color: #409EFF;
  box-shadow: 0 2px 12px rgba(64,158,255,0.15);
}

.inspection-item.active {
  border-color: #409EFF;
  background: #ecf5ff;
}

.inspection-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.inspection-id {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #303133;
}

.inspection-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.inspection-route,
.inspection-time {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #606266;
}

.inspection-stats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.inspection-stats .el-tag {
  display: flex;
  align-items: center;
  gap: 4px;
}

.inspection-map {
  height: 350px;
  border-radius: 8px;
  margin-bottom: 16px;
  border: 1px solid #e4e7ed;
}

.inspection-detail {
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

.video-section {
  margin-top: 16px;
}

.video-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.video-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
}

.video-thumbnail {
  width: 80px;
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  position: relative;
}

.video-duration {
  position: absolute;
  bottom: 4px;
  right: 4px;
  font-size: 11px;
  background: rgba(0,0,0,0.6);
  padding: 2px 4px;
  border-radius: 4px;
}

.video-info {
  flex: 1;
}

.video-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.video-time {
  font-size: 13px;
  color: #909399;
}

.defects-section {
  margin-top: 16px;
}

.empty-card {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.defect-detail {
  padding: 10px 0;
}
</style>
