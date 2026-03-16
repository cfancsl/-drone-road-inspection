<template>
  <div class="map-view-fullscreen">
    <!-- 顶部工具栏 -->
    <div class="map-toolbar">
      <div class="toolbar-left">
        <el-button-group>
          <el-button @click="zoomIn"><el-icon><Plus /></el-icon></el-button>
          <el-button @click="zoomOut"><el-icon><Minus /></el-icon></el-button>
        </el-button-group>
        <el-button @click="locateUser"><el-icon><Location /></el-icon> 定位</el-button>
        <el-button @click="refreshMap"><el-icon><Refresh /></el-icon> 刷新</el-button>
        <el-button type="primary" @click="showAddDefectDialog"><el-icon><Plus /></el-icon> 标记病害</el-button>
      </div>
      <div class="toolbar-right">
        <el-checkbox-group v-model="mapLayers">
          <el-checkbox label="defects">显示病害</el-checkbox>
          <el-checkbox label="trajectories">显示轨迹</el-checkbox>
        </el-checkbox-group>
        <el-radio-group v-model="baseMapType" size="small" @change="changeBaseMap">
          <el-radio-button label="img">卫星影像</el-radio-button>
          <el-radio-button label="vec">矢量地图</el-radio-button>
          <el-radio-button label="gaode">高德地图</el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <!-- 地图容器 -->
    <div ref="mapContainer" class="map-container"></div>

    <!-- 病害详情弹窗 -->
    <el-dialog v-model="defectDialogVisible" title="病害详情" width="550px">
      <div v-if="selectedDefect" class="defect-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="编号">{{ selectedDefect.id }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ selectedDefect.type }}</el-descriptions-item>
          <el-descriptions-item label="严重程度">
            <el-tag :type="severityType(selectedDefect.severity)">{{ severityText(selectedDefect.severity) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="面积">{{ selectedDefect.area || 0 }} m²</el-descriptions-item>
          <el-descriptions-item label="位置" :span="2">
            <el-icon><Location /></el-icon>
            {{ selectedDefect.location.roadName }} K{{ selectedDefect.location.mileage.toFixed(1) }}
          </el-descriptions-item>
          <el-descriptions-item label="坐标" :span="2">
            {{ selectedDefect.location.lat.toFixed(6) }}, {{ selectedDefect.location.lng.toFixed(6) }}
          </el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">{{ selectedDefect.description }}</el-descriptions-item>
          <el-descriptions-item label="状态" :span="2">
            <el-tag :type="statusType(selectedDefect.status)">{{ statusText(selectedDefect.status) }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
        
        <!-- 病害图像 -->
        <div class="defect-images" v-if="selectedDefect.images && selectedDefect.images.length > 0">
          <h4>📸 病害照片 ({{ selectedDefect.images.length }} 张)</h4>
          <el-row :gutter="12">
            <el-col :span="8" v-for="(img, index) in selectedDefect.images" :key="index">
              <el-image
                :src="img"
                fit="cover"
                class="defect-image-item"
                :preview-src-list="selectedDefect!.images"
                :initial-index="index"
                preview-teleported
              >
                <template #placeholder>
                  <div class="image-loading">
                    <el-icon><Loading /></el-icon>
                  </div>
                </template>
              </el-image>
            </el-col>
          </el-row>
        </div>
        <div class="dialog-actions">
          <el-button @click="defectDialogVisible = false">关闭</el-button>
          <el-button v-if="selectedDefect.status === 'pending'" type="primary" @click="createWorkOrder">创建工单</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 新增病害弹窗 -->
    <el-dialog v-model="addDefectDialogVisible" title="标记病害" width="550px">
      <el-form :model="newDefectForm" label-width="100px">
        <el-form-item label="病害类型" required>
          <el-select v-model="newDefectForm.type" placeholder="请选择" style="width: 100%">
            <el-option label="裂缝" value="裂缝" />
            <el-option label="坑槽" value="坑槽" />
            <el-option label="车辙" value="车辙" />
            <el-option label="剥落" value="剥落" />
            <el-option label="沉陷" value="沉陷" />
            <el-option label="拥包" value="拥包" />
          </el-select>
        </el-form-item>
        <el-form-item label="严重程度" required>
          <el-select v-model="newDefectForm.severity" placeholder="请选择" style="width: 100%">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="严重" value="critical" />
          </el-select>
        </el-form-item>
        <el-form-item label="所在道路" required>
          <el-select v-model="newDefectForm.roadName" placeholder="请选择" style="width: 100%">
            <el-option label="G56 杭瑞高速" value="G56 杭瑞高速" />
            <el-option label="G60 沪昆高速" value="G60 沪昆高速" />
            <el-option label="G85 银昆高速" value="G85 银昆高速" />
            <el-option label="S11 昆明绕城高速" value="S11 昆明绕城高速" />
          </el-select>
        </el-form-item>
        <el-form-item label="里程桩号" required>
          <el-input-number v-model="newDefectForm.mileage" :min="0" :precision="1" :step="0.1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="坐标">
          <el-input :value="mapCenter" disabled placeholder="点击地图选择位置" />
        </el-form-item>
        <el-form-item label="描述" required>
          <el-input v-model="newDefectForm.description" type="textarea" :rows="3" placeholder="请描述病害详情" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDefectDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitNewDefect">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useInspectionStore, type Defect } from '../stores/inspection'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { wgs84ToGcj02 } from '../utils/coordTransform'
import { Plus, Minus, Location, Refresh, Loading } from '@element-plus/icons-vue'

// 天地图 Key
const TDT_KEY = 'fcda8d00375376bff92d29990718f950'

// 昆明市中心坐标 (GCJ-02)
const KUNMING_CENTER = [25.040609, 102.712251]

const store = useInspectionStore()
const mapContainer = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const markersLayer = ref<L.LayerGroup | null>(null)
const trajectoryLayer = ref<L.LayerGroup | null>(null)
const baseLayer = ref<L.TileLayer | null>(null)
const annotationLayer = ref<L.TileLayer | null>(null)
const defectDialogVisible = ref(false)
const addDefectDialogVisible = ref(false)
const selectedDefect = ref<Defect | null>(null)
const mapLayers = ref(['defects'])
const baseMapType = ref('img')
const clickedLatLng = ref<L.LatLng | null>(null)

const newDefectForm = ref({
  type: '',
  severity: 'medium',
  roadName: '',
  mileage: 0,
  description: ''
})

const mapCenter = ref('')

const severityType = (severity: string) => {
  const map: Record<string, any> = { low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }
  return map[severity] || 'info'
}

const severityText = (severity: string) => {
  const map: Record<string, string> = { low: '低', medium: '中', high: '高', critical: '严重' }
  return map[severity] || severity
}

const statusType = (status: string) => {
  const map: Record<string, any> = { pending: 'info', assigned: 'warning', repairing: 'primary', completed: 'success' }
  return map[status] || 'info'
}

const statusText = (status: string) => {
  const map: Record<string, string> = { pending: '待处理', assigned: '已派单', repairing: '修复中', completed: '已完成' }
  return map[status] || status
}

const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const createTDTLayer = (type: string) => {
  return L.tileLayer(
    `https://t{s}.tianditu.gov.cn/${type}_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${type}&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`,
    {
      subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
      attribution: '天地图',
      maxZoom: 18,
      minZoom: 3
    }
  )
}

const createGaodeLayer = () => {
  return L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}',
    {
      subdomains: ['1', '2', '3', '4'],
      attribution: '高德地图',
      maxZoom: 18,
      minZoom: 3
    }
  )
}

const initMap = () => {
  if (!mapContainer.value) return
  
  map.value = L.map(mapContainer.value, {
    center: KUNMING_CENTER,
    zoom: 12,
    zoomControl: false
  })
  
  L.control.zoom({ position: 'bottomright' }).addTo(map.value)
  L.control.scale({ imperial: false, metric: true }).addTo(map.value)
  
  changeBaseMap(baseMapType.value)
  
  markersLayer.value = L.layerGroup().addTo(map.value)
  trajectoryLayer.value = L.layerGroup()
  
  map.value.on('click', (e: L.LeafletMouseEvent) => {
    if (addDefectDialogVisible.value) {
      clickedLatLng.value = e.latlng
      mapCenter.value = `${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)} (GCJ-02)`
    }
  })
  
  watch(() => store.defects, () => {
    updateMarkers()
  }, { immediate: true, deep: true })
}

const changeBaseMap = (type: string) => {
  if (!map.value) return
  
  if (baseLayer.value) map.value.removeLayer(baseLayer.value)
  if (annotationLayer.value) map.value.removeLayer(annotationLayer.value)
  
  switch (type) {
    case 'img':
      baseLayer.value = createTDTLayer('img')
      annotationLayer.value = createTDTLayer('cia')
      break
    case 'vec':
      baseLayer.value = createTDTLayer('vec')
      annotationLayer.value = createTDTLayer('cva')
      break
    case 'gaode':
      baseLayer.value = createGaodeLayer()
      annotationLayer.value = null
      break
  }
  
  if (baseLayer.value) baseLayer.value.addTo(map.value)
  if (annotationLayer.value) annotationLayer.value.addTo(map.value)
}

const updateMarkers = () => {
  if (!markersLayer.value || !map.value) return
  markersLayer.value.clearLayers()
  
  if (mapLayers.value.includes('defects')) {
    store.defects.forEach(defect => {
      const color = defect.severity === 'critical' ? '#F56C6C' :
                   defect.severity === 'high' ? '#E6A23C' :
                   defect.severity === 'medium' ? '#E6A23C' : '#67C23A'
      
      const marker = L.circleMarker([defect.location.lat, defect.location.lng], {
        radius: 12,
        fillColor: color,
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8
      })
      
      marker.bindPopup(`
        <div style="min-width: 200px">
          <strong style="font-size: 14px">${defect.type}</strong><br>
          <span style="color: #606266">${defect.location.roadName} K${defect.location.mileage}</span><br>
          <el-tag size="small" type="${severityType(defect.severity)}" style="margin-top: 8px">${severityText(defect.severity)}</el-tag>
        </div>
      `)
      
      marker.on('click', () => {
        selectedDefect.value = defect
        defectDialogVisible.value = true
      })
      
      markersLayer.value!.addLayer(marker)
    })
  }
}

const zoomIn = () => map.value?.setZoom(map.value.getZoom() + 1)
const zoomOut = () => map.value?.setZoom(map.value.getZoom() - 1)
const locateUser = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const gcj = wgs84ToGcj02(position.coords.latitude, position.coords.longitude)
        map.value?.setView([gcj.lat, gcj.lng], 15)
      },
      () => {
        map.value?.setView(KUNMING_CENTER, 13)
        ElMessage.info('无法获取位置，显示昆明')
      }
    )
  } else {
    map.value?.setView(KUNMING_CENTER, 13)
  }
}
const refreshMap = () => {
  changeBaseMap(baseMapType.value)
  updateMarkers()
}

const showAddDefectDialog = () => {
  newDefectForm.value = { type: '', severity: 'medium', roadName: '', mileage: 0, description: '' }
  clickedLatLng.value = null
  mapCenter.value = '请在地图上点击选择位置'
  addDefectDialogVisible.value = true
}

const createWorkOrder = () => {
  defectDialogVisible.value = false
  ElMessage.info('请在工单管理中创建工单')
}

const submitNewDefect = () => {
  if (!newDefectForm.value.type || !newDefectForm.value.roadName) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (!clickedLatLng.value) {
    ElMessage.warning('请在地图上点击选择病害位置')
    return
  }
  
  store.addDefect({
    type: newDefectForm.value.type,
    severity: newDefectForm.value.severity as any,
    location: {
      lat: clickedLatLng.value.lat,
      lng: clickedLatLng.value.lng,
      roadName: newDefectForm.value.roadName,
      mileage: newDefectForm.value.mileage
    },
    description: newDefectForm.value.description,
    images: []
  })
  
  ElMessage.success('病害标记成功')
  addDefectDialogVisible.value = false
  updateMarkers()
}

onMounted(() => {
  setTimeout(() => initMap(), 100)
})

watch(mapLayers, () => updateMarkers())
</script>

<style scoped>
.map-view-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  z-index: 9999;
  background: #fff;
}

.map-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  flex-wrap: wrap;
  gap: 12px;
  z-index: 1000;
}

.toolbar-left, .toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.map-container {
  flex: 1;
  width: 100%;
  min-height: 0;
}

.defect-detail { padding: 10px 0; }
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

:deep(.leaflet-container) { font-family: inherit; }
:deep(.leaflet-control-zoom) {
  border: 1px solid #dcdfe6;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
:deep(.leaflet-control-zoom a) { background: #fff; color: #606266; }
:deep(.leaflet-control-zoom a:hover) { background: #f5f7fa; }

.defect-images {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

.defect-images h4 {
  margin-bottom: 16px;
  color: #303133;
  font-size: 16px;
}

.defect-image-item {
  width: 100%;
  height: 150px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.3s;
}

.defect-image-item:hover {
  transform: scale(1.05);
}

.image-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 150px;
  background: #f5f7fa;
  color: #909399;
  font-size: 24px;
}
</style>
