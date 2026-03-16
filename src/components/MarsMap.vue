<template>
  <div class="mars-map-wrapper">
    <!-- 搜索框 -->
    <div class="map-search">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索地点，如：昆明"
        :prefix-icon="Search"
        clearable
        @keyup.enter="searchLocation"
      >
        <template #append>
          <el-button @click="searchLocation">搜索</el-button>
        </template>
      </el-input>
      <!-- 搜索结果 -->
      <div v-if="searchResults.length > 0" class="search-results">
        <div v-for="(result, index) in searchResults" :key="index" class="search-item" @click="selectResult(result)">
          <el-icon><Location /></el-icon>
          <span>{{ result.name }}</span>
          <small>{{ result.address }}</small>
        </div>
      </div>
    </div>

    <!-- 地图容器 -->
    <div ref="mapContainer" class="map-container"></div>

    <!-- 底图切换器 -->
    <div class="basemap-switcher">
      <div class="switcher-title">底图</div>
      <div
        v-for="map in basemaps"
        :key="map.type"
        class="basemap-item"
        :class="{ active: currentBasemap === map.type }"
        @click="switchBasemap(map.type)"
      >
        <img :src="map.thumbnail" :alt="map.name" />
        <span>{{ map.name }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Search, Location } from '@element-plus/icons-vue'

// 天地图 Key
const TDT_KEY = 'fcda8d00375376bff92d29990718f950'

// 昆明坐标
const KUNMING = [25.040609, 102.712251]

const props = defineProps({
  center: { type: Array, default: () => KUNMING },
  zoom: { type: Number, default: 12 }
})

const emit = defineEmits(['mapReady', 'locationSelect'])

const mapContainer = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const baseLayer = ref<L.TileLayer | null>(null)
const annotationLayer = ref<L.TileLayer | null>(null)
const searchKeyword = ref('')
const searchResults = ref<any[]>([])
const currentBasemap = ref('tianditu_img')

const basemaps = [
  {
    type: 'tianditu_img',
    name: '卫星影像',
    thumbnail: 'https://t0.tianditu.gov.cn/img_c/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=c&FORMAT=tiles&TILEMATRIX=5&TILEROW=0&TILECOL=0&tk=' + TDT_KEY
  },
  {
    type: 'tianditu_vec',
    name: '矢量地图',
    thumbnail: 'https://t0.tianditu.gov.cn/vec_c/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=c&FORMAT=tiles&TILEMATRIX=5&TILEROW=0&TILECOL=0&tk=' + TDT_KEY
  },
  {
    type: 'gaode',
    name: '高德地图',
    thumbnail: 'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x=0&y=0&z=5'
  }
]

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
    center: props.center,
    zoom: props.zoom,
    zoomControl: false
  })

  L.control.zoom({ position: 'bottomright' }).addTo(map.value)
  L.control.scale({ imperial: false, metric: true }).addTo(map.value)

  switchBasemap('tianditu_img')

  emit('mapReady', map.value)
}

const switchBasemap = (type: string) => {
  if (!map.value) return

  if (baseLayer.value) map.value.removeLayer(baseLayer.value)
  if (annotationLayer.value) map.value.removeLayer(annotationLayer.value)

  currentBasemap.value = type

  switch (type) {
    case 'tianditu_img':
      baseLayer.value = createTDTLayer('img')
      annotationLayer.value = createTDTLayer('cia')
      break
    case 'tianditu_vec':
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

// 搜索地点（使用高德地图 API）
const searchLocation = async () => {
  if (!searchKeyword.value.trim()) return

  try {
    // 使用高德地图地理编码 API（需要替换为您的 Key）
    const response = await fetch(
      `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(searchKeyword.value)}&key=您的高德 Key&output=json`
    )
    const data = await response.json()

    if (data.geocodes && data.geocodes.length > 0) {
      searchResults.value = data.geocodes.map((g: any) => ({
        name: g.formatted_address,
        address: g.formatted_address,
        location: g.location.split(',').map(Number)
      }))
    }
  } catch (err) {
    console.error('搜索失败:', err)
    // 演示数据
    searchResults.value = [
      { name: '昆明市', address: '云南省昆明市', location: [102.712251, 25.040609] },
      { name: '大理市', address: '云南省大理州', location: [100.267634, 25.606469] },
      { name: '丽江市', address: '云南省丽江市', location: [100.227303, 26.872108] }
    ]
  }
}

const selectResult = (result: any) => {
  if (!map.value) return
  map.value.setView([result.location[1], result.location[0]], 13)
  searchResults.value = []
  searchKeyword.value = ''
  emit('locationSelect', result)
}

// 点击地图关闭搜索结果
const closeSearchResults = () => {
  searchResults.value = []
}

onMounted(() => {
  initMap()
  document.addEventListener('click', closeSearchResults)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closeSearchResults)
  map.value?.remove()
})

defineExpose({ map, switchBasemap, setView: (lat: number, lng: number, zoom?: number) => map.value?.setView([lat, lng], zoom) })
</script>

<style scoped>
.mars-map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}

.map-search {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 1000;
  width: 300px;
}

.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.1);
  max-height: 300px;
  overflow-y: auto;
  margin-top: 4px;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  cursor: pointer;
  transition: background 0.2s;
}

.search-item:hover {
  background: #f5f7fa;
}

.search-item .el-icon {
  color: #409EFF;
}

.search-item span {
  flex: 1;
  color: #303133;
}

.search-item small {
  color: #909399;
  font-size: 12px;
}

.map-container {
  width: 100%;
  height: 100%;
}

.basemap-switcher {
  position: absolute;
  top: 80px;
  left: 20px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.1);
  z-index: 1000;
  padding: 8px;
}

.switcher-title {
  font-size: 12px;
  color: #909399;
  text-align: center;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e4e7ed;
}

.basemap-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 80px;
  padding: 4px;
  margin-bottom: 4px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.basemap-item:hover {
  background: #f5f7fa;
}

.basemap-item.active {
  background: #ecf5ff;
  border: 1px solid #409EFF;
}

.basemap-item img {
  width: 100%;
  height: 60px;
  object-fit: cover;
  border-radius: 4px;
  margin-bottom: 4px;
}

.basemap-item span {
  font-size: 12px;
  color: #606266;
}

:deep(.leaflet-container) {
  font-family: inherit;
}
</style>
