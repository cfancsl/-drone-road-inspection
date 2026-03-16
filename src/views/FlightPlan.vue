<template>
  <div class="flight-plan-view">
    <el-row :gutter="20">
      <!-- 航线列表 -->
      <el-col :span="8">
        <el-card class="plan-list-card">
          <template #header>
            <div class="card-header">
              <span>🛤️ 巡检航线</span>
              <el-button type="primary" size="small" @click="showCreatePlan">
                <el-icon><Plus /></el-icon> 新建航线
              </el-button>
            </div>
          </template>
          
          <el-input v-model="searchText" placeholder="搜索航线名称" :prefix-icon="Search" style="margin-bottom: 16px" clearable />
          
          <el-table :data="filteredPlans" highlight-current-row @current-change="selectPlan" style="width: 100%">
            <el-table-column prop="name" label="航线名称" min-width="120" />
            <el-table-column prop="road" label="道路" width="120" />
            <el-table-column prop="distance" label="距离" width="70">
              <template #default="{ row }">{{ row.distance }}km</template>
            </el-table-column>
            <el-table-column label="状态" width="70">
              <template #default="{ row }">
                <el-tag :type="planStatusType(row.status)" size="small">{{ row.statusText }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- 无人机状态 -->
        <el-card class="drone-status-card" style="margin-top: 20px">
          <template #header><span>🚁 无人机状态</span></template>
          <div class="drone-list">
            <div v-for="drone in drones" :key="drone.id" class="drone-item" :class="{ active: selectedDrone === drone.id }" @click="selectedDrone = drone.id">
              <div class="drone-icon"><el-icon :size="24"><VideoCamera /></el-icon></div>
              <div class="drone-info">
                <div class="drone-name">{{ drone.name }}</div>
                <div class="drone-status">
                  <span class="status-dot" :class="drone.status"></span> {{ drone.statusText }}
                </div>
                <div class="drone-battery">
                  <el-progress :percentage="drone.battery" :stroke-width="6" :show-text="false" :color="batteryColor(drone.battery)" />
                  <span class="battery-text">{{ drone.battery }}%</span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 航线规划地图 -->
      <el-col :span="16">
        <el-card class="map-card">
          <template #header>
            <div class="card-header">
              <span>🗺️ 航线规划</span>
              <div class="header-actions">
                <el-button size="small" @click="autoPlan"><el-icon><MagicStick /></el-icon> 自动规划</el-button>
                <el-button size="small" @click="optimizeRoute"><el-icon><Sort /></el-icon> 优化航线</el-button>
                <el-button type="primary" size="small" @click="startInspection" :disabled="!selectedPlan">
                  <el-icon><VideoPlay /></el-icon> 开始巡检
                </el-button>
              </div>
            </div>
          </template>
          
          <div ref="mapContainer" class="map-container"></div>
          
          <!-- 航线参数 -->
          <div class="plan-params">
            <el-form :inline="true" :model="planParams" size="small">
              <el-form-item label="飞行高度">
                <el-input-number v-model="planParams.altitude" :min="50" :max="200" :step="10" />
                <span class="unit">米</span>
              </el-form-item>
              <el-form-item label="飞行速度">
                <el-input-number v-model="planParams.speed" :min="5" :max="30" :step="1" />
                <span class="unit">m/s</span>
              </el-form-item>
              <el-form-item label="重叠率">
                <el-input-number v-model="planParams.overlap" :min="60" :max="90" :step="5" />
                <span class="unit">%</span>
              </el-form-item>
              <el-form-item label="相机角度">
                <el-input-number v-model="planParams.angle" :min="-90" :max="0" :step="5" />
                <span class="unit">°</span>
              </el-form-item>
            </el-form>
          </div>
        </el-card>

        <!-- 航线详情 -->
        <el-card class="plan-detail-card" style="margin-top: 20px" v-if="selectedPlan">
          <template #header><span>📋 航线详情</span></template>
          <el-descriptions :column="4" border>
            <el-descriptions-item label="航线名称">{{ selectedPlan.name }}</el-descriptions-item>
            <el-descriptions-item label="道路">{{ selectedPlan.road }}</el-descriptions-item>
            <el-descriptions-item label="总距离">{{ selectedPlan.distance }} km</el-descriptions-item>
            <el-descriptions-item label="预计时长">{{ selectedPlan.duration }} 分钟</el-descriptions-item>
            <el-descriptions-item label="航点数量">{{ selectedPlan.waypoints.length }}</el-descriptions-item>
            <el-descriptions-item label="覆盖面积">{{ selectedPlan.area }} km²</el-descriptions-item>
            <el-descriptions-item label="预计照片">{{ selectedPlan.estimatedPhotos }} 张</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ selectedPlan.createdAt }}</el-descriptions-item>
          </el-descriptions>
          
          <div class="waypoints-section">
            <h4>航点列表</h4>
            <el-table :data="selectedPlan.waypoints" style="width: 100%" max-height="200">
              <el-table-column prop="index" label="序号" width="60" />
              <el-table-column prop="lat" label="纬度" width="120" />
              <el-table-column prop="lng" label="经度" width="120" />
              <el-table-column prop="altitude" label="高度 (m)" width="90" />
              <el-table-column prop="action" label="动作" width="150" />
            </el-table>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 创建航线对话框 -->
    <el-dialog v-model="createDialogVisible" title="创建巡检航线" width="700px">
      <el-form :model="newPlan" label-width="100px">
        <el-form-item label="航线名称" required>
          <el-input v-model="newPlan.name" placeholder="如：G56 杭瑞高速 K100-K150 段" />
        </el-form-item>
        <el-form-item label="巡检道路" required>
          <el-select v-model="newPlan.road" placeholder="请选择" style="width: 100%">
            <el-option label="G56 杭瑞高速" value="G56 杭瑞高速" />
            <el-option label="G60 沪昆高速" value="G60 沪昆高速" />
            <el-option label="G85 银昆高速" value="G85 银昆高速" />
            <el-option label="S11 昆明绕城高速" value="S11 昆明绕城高速" />
          </el-select>
        </el-form-item>
        <el-form-item label="起点桩号" required>
          <el-input-number v-model="newPlan.startMileage" :min="0" :precision="1" />
        </el-form-item>
        <el-form-item label="终点桩号" required>
          <el-input-number v-model="newPlan.endMileage" :min="0" :precision="1" />
        </el-form-item>
        <el-form-item label="飞行高度">
          <el-input-number v-model="newPlan.altitude" :min="50" :max="200" :step="10" />
          <span class="unit">米</span>
        </el-form-item>
        <el-form-item label="航线类型">
          <el-radio-group v-model="newPlan.type">
            <el-radio label="linear">直线往返</el-radio>
            <el-radio label="grid">网格覆盖</el-radio>
            <el-radio label="custom">自定义</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPlan">创建</el-button>
      </template>
    </el-dialog>

    <!-- 实时巡检监控 -->
    <el-dialog v-model="inspectionDialogVisible" title="实时巡检监控" width="900px" :close-on-click-modal="false">
      <el-row :gutter="20">
        <el-col :span="16">
          <div class="live-video">
            <div class="video-placeholder">
              <el-icon :size="48"><VideoCamera /></el-icon>
              <p>实时视频回传</p>
            </div>
            <div class="video-overlay">
              <el-tag type="danger" effect="dark">LIVE</el-tag>
              <span class="recording-time">{{ recordingTime }}</span>
            </div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="telemetry-data">
            <h4>飞行遥测</h4>
            <el-descriptions :column="1" size="small" border>
              <el-descriptions-item label="实时高度">{{ telemetry.altitude }} m</el-descriptions-item>
              <el-descriptions-item label="飞行速度">{{ telemetry.speed }} m/s</el-descriptions-item>
              <el-descriptions-item label="剩余电量">{{ telemetry.battery }}%</el-descriptions-item>
              <el-descriptions-item label="GPS 信号">{{ telemetry.gps }} 颗</el-descriptions-item>
              <el-descriptions-item label="图传信号">
                <el-tag :type="telemetry.signal > 80 ? 'success' : 'warning'" size="small">{{ telemetry.signal }}%</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="已拍摄">{{ telemetry.photos }} 张</el-descriptions-item>
            </el-descriptions>
            
            <div class="mission-progress">
              <h4>任务进度</h4>
              <el-progress :percentage="missionProgress" :stroke-width="12" />
            </div>
            
            <div class="control-buttons">
              <el-button type="danger" @click="emergencyStop">紧急返航</el-button>
              <el-button @click="pauseInspection">暂停</el-button>
              <el-button type="success" @click="resumeInspection">继续</el-button>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, MagicStick, Sort, VideoPlay } from '@element-plus/icons-vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// 昆明市中心坐标 (GCJ-02)
const KUNMING_CENTER = [25.040609, 102.712251]

const searchText = ref('')
const selectedPlan = ref<any>(null)
const selectedDrone = ref('DRONE-01')
const createDialogVisible = ref(false)
const inspectionDialogVisible = ref(false)
const mapContainer = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const routeLine = ref<L.Polyline | null>(null)

const planParams = ref({ altitude: 100, speed: 15, overlap: 80, angle: -90 })
const newPlan = ref({ name: '', road: '', startMileage: 0, endMileage: 0, altitude: 100, type: 'linear' })

const drones = ref([
  { id: 'DRONE-01', name: '无人机 01 号', status: 'idle', statusText: '待命', battery: 95 },
  { id: 'DRONE-02', name: '无人机 02 号', status: 'working', statusText: '执行任务', battery: 67 },
  { id: 'DRONE-03', name: '无人机 03 号', status: 'charging', statusText: '充电中', battery: 34 },
  { id: 'DRONE-04', name: '无人机 04 号', status: 'idle', statusText: '待命', battery: 100 }
])

const telemetry = ref({ altitude: 100, speed: 15, battery: 95, gps: 12, signal: 92, photos: 0 })
const missionProgress = ref(0)
const recordingTime = ref('00:00:00')

// 云南/昆明地区的示例航线数据
const flightPlans = ref([
  {
    id: 'PLAN-001',
    name: 'G56 杭瑞高速（昆明段）巡检',
    road: 'G56 杭瑞高速',
    distance: 32.5,
    duration: 52,
    status: 'active',
    statusText: '执行中',
    area: 16.3,
    estimatedPhotos: 650,
    createdAt: '2026-03-15 09:00',
    waypoints: Array.from({ length: 18 }, (_, i) => ({
      index: i + 1,
      lat: 25.040609 + i * 0.008,
      lng: 102.712251 + i * 0.005,
      altitude: 100,
      action: i % 3 === 0 ? '拍摄' : '巡航'
    }))
  },
  {
    id: 'PLAN-002',
    name: 'G60 沪昆高速（曲靖段）巡检',
    road: 'G60 沪昆高速',
    distance: 28.2,
    duration: 45,
    status: 'pending',
    statusText: '待执行',
    area: 14.1,
    estimatedPhotos: 560,
    createdAt: '2026-03-15 08:30',
    waypoints: Array.from({ length: 15 }, (_, i) => ({
      index: i + 1,
      lat: 25.486369 + i * 0.006,
      lng: 103.796449 + i * 0.004,
      altitude: 100,
      action: '巡航'
    }))
  },
  {
    id: 'PLAN-003',
    name: 'G85 银昆高速（昭通段）巡检',
    road: 'G85 银昆高速',
    distance: 22.8,
    duration: 38,
    status: 'completed',
    statusText: '已完成',
    area: 11.4,
    estimatedPhotos: 460,
    createdAt: '2026-03-14 14:00',
    waypoints: []
  },
  {
    id: 'PLAN-004',
    name: 'S11 昆明绕城高速巡检',
    road: 'S11 昆明绕城高速',
    distance: 18.5,
    duration: 30,
    status: 'pending',
    statusText: '待执行',
    area: 9.3,
    estimatedPhotos: 370,
    createdAt: '2026-03-15 07:00',
    waypoints: []
  }
])

const filteredPlans = computed(() => {
  if (!searchText.value) return flightPlans.value
  return flightPlans.value.filter(p => p.name.toLowerCase().includes(searchText.value.toLowerCase()))
})

const planStatusType = (status: string) => {
  const map: Record<string, any> = { active: 'warning', pending: 'info', completed: 'success' }
  return map[status] || 'info'
}

const batteryColor = (battery: number) => {
  if (battery >= 60) return '#67C23A'
  if (battery >= 30) return '#E6A23C'
  return '#F56C6C'
}

const initMap = () => {
  if (!mapContainer.value) return
  
  map.value = L.map(mapContainer.value, {
    center: KUNMING_CENTER,
    zoom: 11
  })
  
  // 天地图卫星影像
  const TDT_KEY = 'fcda8d00375376bff92d29990718f950'
  L.tileLayer(
    `https://t{s}.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`,
    {
      subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
      attribution: '天地图',
      maxZoom: 18
    }
  ).addTo(map.value)
  
  // 天地图注记
  L.tileLayer(
    `https://t{s}.tianditu.gov.cn/cia_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=cia&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`,
    {
      subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
      attribution: '天地图',
      maxZoom: 18
    }
  ).addTo(map.value)
}

const selectPlan = (plan: any) => {
  selectedPlan.value = plan
  drawRoute(plan)
}

const drawRoute = (plan: any) => {
  if (!map.value || !plan.waypoints.length) return
  
  if (routeLine.value) map.value.removeLayer(routeLine.value)
  
  const points = plan.waypoints.map(wp => [wp.lat, wp.lng])
  routeLine.value = L.polyline(points, {
    color: '#409EFF',
    weight: 4,
    opacity: 0.8
  }).addTo(map.value)
  
  map.value.fitBounds(routeLine.value.getBounds(), { padding: [50, 50] })
}

const showCreatePlan = () => {
  newPlan.value = { name: '', road: '', startMileage: 0, endMileage: 0, altitude: 100, type: 'linear' }
  createDialogVisible.value = true
}

const submitPlan = () => {
  if (!newPlan.value.name || !newPlan.value.road) {
    ElMessage.warning('请填写完整信息')
    return
  }
  ElMessage.success('航线创建成功')
  createDialogVisible.value = false
}

const autoPlan = () => ElMessage.success('已自动生成最优航线')
const optimizeRoute = () => ElMessage.success('航线已优化')

const startInspection = () => {
  if (!selectedPlan.value) {
    ElMessage.warning('请选择航线')
    return
  }
  inspectionDialogVisible.value = true
  simulateInspection()
}

const simulateInspection = () => {
  let seconds = 0
  const interval = setInterval(() => {
    seconds++
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    recordingTime.value = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:00`
    telemetry.value.photos = Math.floor(seconds / 3)
    missionProgress.value = Math.min(100, Math.floor(seconds / 2))
    if (missionProgress.value >= 100) {
      clearInterval(interval)
      ElMessage.success('巡检任务完成')
    }
  }, 1000)
}

const emergencyStop = () => ElMessage.error('紧急返航中...')
const pauseInspection = () => ElMessage.warning('已暂停')
const resumeInspection = () => ElMessage.success('继续执行')

onMounted(() => {
  setTimeout(() => initMap(), 100)
})
</script>

<style scoped>
.flight-plan-view { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.header-actions { display: flex; gap: 8px; }
.map-card { min-height: 500px; display: flex; flex-direction: column; }
.map-container { flex: 1; min-height: 450px; border-radius: 8px; overflow: hidden; }
.plan-params { padding: 16px 0; border-top: 1px solid #e4e7ed; background: #f5f7fa; }
.unit { margin-left: 8px; color: #909399; }
.drone-list { display: flex; flex-direction: column; gap: 12px; }
.drone-item {
  display: flex; align-items: center; gap: 12px; padding: 12px;
  border: 1px solid #e4e7ed; border-radius: 8px; cursor: pointer; transition: all 0.3s;
}
.drone-item:hover, .drone-item.active { border-color: #409EFF; background: #ecf5ff; }
.drone-icon {
  width: 48px; height: 48px; display: flex; align-items: center; justify-content: center;
  background: #f5f7fa; border-radius: 8px; color: #409EFF;
}
.drone-info { flex: 1; }
.drone-name { font-weight: 500; color: #303133; margin-bottom: 4px; }
.drone-status { font-size: 12px; color: #909399; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
.status-dot { width: 8px; height: 8px; border-radius: 50%; }
.status-dot.idle { background: #909399; }
.status-dot.working { background: #67C23A; }
.status-dot.charging { background: #E6A23C; }
.drone-battery { display: flex; align-items: center; gap: 8px; }
.battery-text { font-size: 12px; color: #606266; min-width: 35px; }
.plan-detail-card { min-height: 300px; }
.waypoints-section { margin-top: 16px; }
.waypoints-section h4 { margin-bottom: 12px; color: #303133; }
.live-video {
  position: relative; background: #000; border-radius: 8px; overflow: hidden; aspect-ratio: 16/9;
}
.video-placeholder {
  width: 100%; height: 100%; display: flex; flex-direction: column;
  align-items: center; justify-content: center; color: #fff;
}
.video-overlay { position: absolute; top: 12px; left: 12px; display: flex; align-items: center; gap: 12px; }
.recording-time { color: #fff; font-family: monospace; font-size: 14px; }
.telemetry-data { padding: 10px; }
.telemetry-data h4 { margin-bottom: 12px; color: #303133; }
.mission-progress { margin-top: 20px; }
.mission-progress h4 { margin-bottom: 12px; color: #303133; }
.control-buttons { margin-top: 20px; display: flex; gap: 12px; }
</style>
