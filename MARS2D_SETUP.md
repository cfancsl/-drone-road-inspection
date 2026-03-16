# 🗺️ Mars2D（火星 GIS）集成指南

## 📦 安装

```bash
npm install mars3d mars3d-leaflet --save
```

## 🚀 快速开始

### 1. 创建 Mars2D 地图组件

```vue
<template>
  <div class="mars-map-container">
    <div ref="mapContainer" class="map-div"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as mars3d from 'mars3d'
import 'mars3d/dist/mars3d.css'

const mapContainer = ref(null)
let map = null

onMounted(() => {
  // 初始化地图
  map = new mars3d.Map('mapContainer', {
    center: [102.712251, 25.040609, 2], // 昆明 [经度，纬度，高度]
    heading: 0,
    pitch: 90,
    zoom: 12,
    basemaps: [
      { name: '天地图影像', type: 'tianditu_img', show: true },
      { name: '天地图矢量', type: 'tianditu_vec' },
      { name: '高德地图', type: 'gaode' },
      { name: '卫星影像', type: 'img_google' }
    ],
    controls: {
      search: true,
      zoom: true,
      scale: true,
      compass: true
    }
  })
})

onBeforeUnmount(() => {
  map?.destroy()
})
</script>

<style scoped>
.mars-map-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.map-div {
  width: 100%;
  height: 100%;
}
</style>
```

### 2. 添加搜索功能

```javascript
// 搜索地点
map.search({
  keyword: '昆明',
  types: ['poi', 'address'],
  callback: (results) => {
    console.log('搜索结果:', results)
  }
})
```

### 3. 底图切换

```javascript
// 切换底图
map.setBaseMap('tianditu_img')
```

## 🎯 主要功能

### 底图类型

| 类型代码 | 说明 |
|---------|------|
| `tianditu_img` | 天地图卫星影像 |
| `tianditu_vec` | 天地图矢量 |
| `tianditu_ter` | 天地图地形 |
| `gaode` | 高德地图 |
| `baidu` | 百度地图 |
| `tencent` | 腾讯地图 |
| `osm` | OpenStreetMap |
| `img_google` | Google 卫星影像 |

### 地图控件

```javascript
controls: {
  search: true,      // 搜索框
  zoom: true,        // 缩放按钮
  scale: true,       // 比例尺
  compass: true,     // 罗盘
  layerControl: true,// 图层控制
  measure: true,     // 测量工具
  draw: true         // 标绘工具
}
```

### 坐标系统

Mars2D 默认使用 **WGS84** 坐标系，但支持自动转换：

```javascript
// 添加标记（自动转换 GCJ-02 到 WGS84）
const marker = new mars3d.Marker([102.712251, 25.040609], {
  style: {
    image: 'img/marker.png',
    scale: 1
  }
})
map.addLayer(marker)
```

## 📝 完整示例

参考 `src/views/MarsMapView.vue`

## 🔗 官方文档

- [Mars2D 官网](http://mars2d.cn)
- [Vue 示例](http://mars2d.cn/project/vue/index.html)
- [API 文档](http://mars2d.cn/api/)
- [示例中心](http://mars2d.cn/example/)

## ⚠️ 注意事项

1. Mars2D 基于 Cesium，需要 WebGL 支持
2. 三维模式下坐标格式为 `[经度，纬度，高度]`
3. 二维模式使用 Leaflet 兼容 API
4. 天地图 Key 需要在官网申请

## 🎨 样式定制

```css
/* 自定义搜索框样式 */
.mars3d-control-search {
  top: 20px;
  left: 20px;
}

/* 自定义底图切换器 */
.mars3d-control-basemap {
  top: 80px;
  left: 20px;
}
```

---

**更新日期**: 2026-03-15  
**坐标系**: WGS84（支持 GCJ-02 转换）  
**默认位置**: 昆明 (102.712251, 25.040609)
