<template>
  <div class="trajectory-view">
    <el-row :gutter="20">
      <!-- 轨迹列表 -->
      <el-col :span="8">
        <el-card class="list-card">
          <template #header>
            <div class="card-header">
              <span>飞行轨迹</span>
              <el-button :icon="Refresh" circle @click="loadTrajectories" />
            </div>
          </template>
          
          <el-input
            v-model="searchText"
            placeholder="搜索无人机编号或日期"
            :prefix-icon="Search"
            style="margin-bottom: 16px"
            clearable
          />
          
          <el-table
            :data="filteredTrajectories"
            highlight-current-row
            @current-change="selectTrajectory"
            style="width: 100%"
          >
            <el-table-column prop="droneId" label="无人机" width="100" />
            <el-table-column prop="date" label="日期" width="110" />
            <el-table-column prop="distance" label="距离 (km)" width="80" />
            <el-table-column prop="duration" label="时长 (min)" width="70" />
            <el-table-column label="操作" width="100" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="playTrajectory(row)">回放</el-button>
                <el-button link type="success" @click="viewDetail(row)">详情</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- 轨迹统计 -->
        <el-card class="stats-card" style="margin-top: 20px">
          <template #header>
            <span>飞行统计</span>
          </template>
          <el-descriptions :column="1" size="small">
            <el-descriptions-item label="总飞行次数">{{ store.trajectories.length }}</el-descriptions-item>
            <el-descriptions-item label="总飞行距离">
              {{ totalDistance.toFixed(1) }} km
            </el-descriptions-item>
            <el-descriptions-item label="总飞行时长">
              {{ totalDuration }} min
            </el-descriptions-item>
            <el-descriptions-item label="今日飞行">
              {{ todayFlights }} 次
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <!-- 地图和回放控制 -->
      <el-col :span="16">
        <el-card class="map-card">
          <div ref="mapContainer" class="map-container"></div>
          
          <div class="playback-controls" v-if="selectedTrajectory">
            <div class="progress-info">
              <div class="time-display">
                <el-icon><Clock /></el-icon>
                <span>{{ currentTimeLabel }}</span>
              </div>
              <div class="point-info">
                <span>航点 {{ currentPointIndex + 1 }} / {{ selectedTrajectory.points.length }}</span>
              </div>
            </div>
            <el-slider
              v-model="currentPointIndex"
              :min="0"
              :max="selectedTrajectory.points.length - 1"
              :step="1"
              :disabled="isPlaying"
              @input="updatePosition"
            />
            <div class="control-buttons">
              <el-button :icon="VideoPause" @click="togglePlay" :type="isPlaying ? 'warning' : 'success'" circle size="large" />
              <el-button :icon="RefreshLeft" @click="resetPlayback" circle />
              <el-button :icon="RefreshRight" @click="jumpToEnd" circle />
              <div class="speed-control">
                <span>速度：</span>
                <el-select v-model="playbackSpeed" size="small" style="width: 90px">
                  <el-option label="0.5x" :value="0.5" />
                  <el-option label="1x" :value="1" />
                  <el-option label="2x" :value="2" />
                  <el-option label="5x" :value="5" />
                </el-select>
              </div>
            </div>
          </div>
          
          <div class="empty-hint" v-else>
            <el-empty description="请选择一条轨迹进行回放" />
          </div>
        </el-card>

        <!-- 轨迹详情 -->
        <el-card class="detail-card" v-if="selectedTrajectory">
          <template #header>
            <div class="detail-header">
              <span>轨迹详情</span>
              <el-tag type="info">{{ selectedTrajectory.droneId }}</el-tag>
            </div>
          </template>
          <el-descriptions :column="4" border>
            <el-descriptions-item label="无人机编号">{{ selectedTrajectory.droneId }}</el-descriptions-item>
            <el-descriptions-item label="飞行日期">{{ selectedTrajectory.date }}</el-descriptions-item>
            <el-descriptions-item label="飞行距离">{{ selectedTrajectory.distance }} km</el-descriptions-item>
            <el-descriptions-item label="飞行时长">{{ selectedTrajectory.duration }} min</el-descriptions-item>
            <el-descriptions-item label="航点数量">{{ selectedTrajectory.points.length }}</el-descriptions-item>
            <el-descriptions-item label="平均高度">{{ avgAltitude }} m</el-descriptions-item>
            <el-descriptions-item label="最高高度">{{ maxAltitude }} m</el-descriptions-item>
            <el-descriptions-item label="平均速度">{{ avgSpeed.toFixed(1) }} km/h</el-descriptions-item>
          </el-descriptions>
          
          <!-- 高度变化图表 -->
          <div ref="altitudeChartRef" class="altitude-chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailDialogVisible" title="轨迹详情" width="700px">
      <div v-if="selectedTrajectory" class="trajectory-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="轨迹 ID">{{ selectedTrajectory.id }}</el-descriptions-item>
          <el-descriptions-item label="无人机编号">{{ selectedTrajectory.droneId }}</el-descriptions-item>
          <el-descriptions-item label="飞行日期">{{ selectedTrajectory.date }}</el-descriptions-item>
          <el-descriptions-item label="飞行时长">{{ selectedTrajectory.duration }} 分钟</el-descriptions-item>
          <el-descriptions-item label="飞行距离">{{ selectedTrajectory.distance }} km</el-descriptions-item>
          <el-descriptions-item label="航点数量">{{ selectedTrajectory.points.length }} 个</el-descriptions-item>
        </el-descriptions>
        
        <div class="points-list">
          <h4>航点列表</h4>
          <el-table :data="selectedTrajectory.points" style="width: 100%" max-height="300">
            <el-table-column prop="timestamp" label="时间" width="180">
              <template #default="{ row }">{{ formatTime(row.timestamp) }}</template>
            </el-table-column>
            <el-table-column prop="lat" label="纬度" width="120" />
            <el-table-column prop="lng" label="经度" width="120" />
            <el-table-column prop="altitude" label="高度 (m)" width="100" />
          </el-table>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useInspectionStore, type Trajectory } from '../stores/inspection'
import L from 'leaflet'
import dayjs from 'dayjs'
import * as echarts from 'echarts'

const store = useInspectionStore()
const mapContainer = ref<HTMLElement>()
const altitudeChartRef = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const trajectoryLayer = ref<L.Polyline | null>(null)
const marker = ref<L.Marker | null>(null)
const markerLine = ref<L.Polyline | null>(null)

const searchText = ref('')
const selectedTrajectory = ref<Trajectory | null>(null)
const currentPointIndex = ref(0)
const isPlaying = ref(false)
const playbackSpeed = ref(1)
const detailDialogVisible = ref(false)
let playInterval: number | null = null

const filteredTrajectories = computed(() => {
  if (!searchText.value) return store.trajectories
  return store.trajectories.filter(t =>
    t.droneId.toLowerCase().includes(searchText.value.toLowerCase()) ||
    t.date.includes(searchText.value)
  )
})

const currentTimeLabel = computed(() => {
  if (!selectedTrajectory.value) return ''
  const point = selectedTrajectory.value.points[currentPointIndex.value]
  return dayjs(point.timestamp).format('HH:mm:ss')
})

const avgAltitude = computed(() => {
  if (!selectedTrajectory.value) return 0
  const sum = selectedTrajectory.value.points.reduce((acc, p) => acc + p.altitude, 0)
  return Math.round(sum / selectedTrajectory.value.points.length)
})

const maxAltitude = computed(() => {
  if (!selectedTrajectory.value) return 0
  return Math.max(...selectedTrajectory.value.points.map(p => p.altitude))
})

const avgSpeed = computed(() => {
  if (!selectedTrajectory.value || selectedTrajectory.value.duration === 0) return 0
  return (selectedTrajectory.value.distance / selectedTrajectory.value.duration) * 60
})

const totalDistance = computed(() => {
  return store.trajectories.reduce((acc, t) => acc + t.distance, 0)
})

const totalDuration = computed(() => {
  return store.trajectories.reduce((acc, t) => acc + t.duration, 0)
})

const todayFlights = computed(() => {
  const today = dayjs().format('YYYY-MM-DD')
  return store.trajectories.filter(t => t.date === today).length
})

const initMap = () => {
  if (!mapContainer.value) return
  
  map.value = L.map(mapContainer.value, {
    center: [25.040609, 102.712251],  // 昆明
    zoom: 13,
    zoomControl: false
  })
  
  L.control.zoom({ position: 'bottomright' }).addTo(map.value)
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
  }).addTo(map.value)
}

const selectTrajectory = (trajectory: Trajectory) => {
  if (!trajectory || !map.value) return
  selectedTrajectory.value = trajectory
  currentPointIndex.value = 0
  
  // 清除旧图层
  if (trajectoryLayer.value) {
    map.value.removeLayer(trajectoryLayer.value)
  }
  if (marker.value) {
    map.value.removeLayer(marker.value)
  }
  if (markerLine.value) {
    map.value.removeLayer(markerLine.value)
  }
  
  // 绘制轨迹线
  const points = trajectory.points.map(p => [p.lat, p.lng])
  trajectoryLayer.value = L.polyline(points, {
    color: '#409EFF',
    weight: 4,
    opacity: 0.8,
    dashArray: '10, 10'
  }).addTo(map.value)
  
  // 创建起始标记
  const firstPoint = trajectory.points[0]
  marker.value = L.marker([firstPoint.lat, firstPoint.lng], {
    icon: L.divIcon({
      className: 'start-marker',
      html: '<div style="background: #67C23A; width: 16px; height: 16px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.3)"></div>',
      iconSize: [16, 16]
    })
  }).addTo(map.value)
  
  // 调整地图视野
  map.value.fitBounds(trajectoryLayer.value.getBounds(), { padding: [50, 50] })
  
  updatePosition()
  nextTick(() => {
    initAltitudeChart()
  })
}

const updatePosition = () => {
  if (!selectedTrajectory.value || !map.value) return
  
  const point = selectedTrajectory.value.points[currentPointIndex.value]
  
  if (!markerLine.value) {
    markerLine.value = L.polyline([], {
      color: '#F56C6C',
      weight: 3,
      opacity: 1
    }).addTo(map.value)
  }
  
  // 更新已飞行路径
  const flownPoints = selectedTrajectory.value.points
    .slice(0, currentPointIndex.value + 1)
    .map(p => [p.lat, p.lng])
  markerLine.value.setLatLngs(flownPoints)
  
  // 更新标记位置
  if (!marker.value) {
    marker.value = L.marker([point.lat, point.lng]).addTo(map.value)
  } else {
    marker.value.setLatLng([point.lat, point.lng])
  }
}

const playTrajectory = (trajectory: Trajectory) => {
  selectTrajectory(trajectory)
  startPlayback()
}

const startPlayback = () => {
  if (isPlaying.value || !selectedTrajectory.value) return
  
  isPlaying.value = true
  const interval = 800 / playbackSpeed.value
  
  playInterval = window.setInterval(() => {
    if (currentPointIndex.value < selectedTrajectory.value!.points.length - 1) {
      currentPointIndex.value++
      updatePosition()
    } else {
      stopPlayback()
    }
  }, interval)
}

const togglePlay = () => {
  if (isPlaying.value) {
    stopPlayback()
  } else {
    startPlayback()
  }
}

const stopPlayback = () => {
  isPlaying.value = false
  if (playInterval) {
    clearInterval(playInterval)
    playInterval = null
  }
}

const resetPlayback = () => {
  stopPlayback()
  currentPointIndex.value = 0
  updatePosition()
}

const jumpToEnd = () => {
  stopPlayback()
  if (selectedTrajectory.value) {
    currentPointIndex.value = selectedTrajectory.value.points.length - 1
    updatePosition()
  }
}

const viewDetail = (trajectory: Trajectory) => {
  selectedTrajectory.value = trajectory
  detailDialogVisible.value = true
}

const formatTime = (timestamp: string) => dayjs(timestamp).format('HH:mm:ss')

const initAltitudeChart = () => {
  if (!altitudeChartRef.value || !selectedTrajectory.value) return
  
  const chart = echarts.init(altitudeChartRef.value)
  const points = selectedTrajectory.value.points
  
  chart.setOption({
    title: { text: '高度变化曲线', left: 'center' },
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: points.map((_, i) => i + 1),
      name: '航点'
    },
    yAxis: {
      type: 'value',
      name: '高度 (m)'
    },
    series: [{
      data: points.map(p => p.altitude),
      type: 'line',
      smooth: true,
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
          { offset: 1, color: 'rgba(64, 158, 255, 0.01)' }
        ])
      },
      itemStyle: { color: '#409EFF' }
    }]
  })
}

const loadTrajectories = () => {
  // 重新加载数据
}

watch(playbackSpeed, () => {
  if (isPlaying.value) {
    stopPlayback()
    startPlayback()
  }
})

onMounted(() => {
  initMap()
})
</script>

<style scoped>
.trajectory-view {
  height: 100%;
}

.list-card, .map-card, .detail-card {
  margin-bottom: 20px;
}

.map-card {
  min-height: 500px;
  display: flex;
  flex-direction: column;
}

.map-container {
  flex: 1;
  border-radius: 8px;
  overflow: hidden;
  z-index: 1;
  min-height: 400px;
}

.playback-controls {
  padding: 20px;
  border-top: 1px solid #e4e7ed;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
  font-size: 14px;
  color: #606266;
}

.time-display {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.control-buttons {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
}

.speed-control {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.empty-hint {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.altitude-chart {
  height: 250px;
  margin-top: 20px;
}

.trajectory-detail {
  padding: 10px 0;
}

.points-list {
  margin-top: 20px;
}

.points-list h4 {
  margin-bottom: 12px;
  color: #303133;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stats-card {
  margin-top: 20px;
}
</style>
