# 🗺️ 地图巡检页面更新

## ✅ 已完成的优化

### 1. 地图高度修复
- ✅ 地图现在占满整个视口（100vh）
- ✅ 底部无空白区域
- ✅ 使用固定定位布局，z-index 9999

### 2. 底图切换优化（类似 leaflet.ChineseTmsProviders 风格）

使用**单选按钮组**切换底图，更直观：

| 底图 | 说明 | 组成 |
|------|------|------|
| **卫星影像** | 天地图卫星图 | 影像底图 (img) + 地名注记 (cia) |
| **矢量地图** | 天地图矢量图 | 矢量路网 (vec) + 地名注记 (cva) |
| **高德地图** | 高德电子地图 | 已包含路网和注记 |

### 3. 地名和路网叠加

#### 天地图卫星影像模式
- **底图**: `img_w` - 卫星影像
- **注记**: `cia_w` - 中文地名注记
- 效果：卫星图 + 地名/道路名称

#### 天地图矢量模式
- **底图**: `vec_w` - 矢量路网
- **注记**: `cva_w` - 矢量注记
- 效果：道路网 + 地名/POI

#### 高德地图模式
- 已包含完整的道路网和地名注记
- 无需额外叠加

### 4. 坐标系统
- ✅ 统一使用 **GCJ-02 火星坐标系**
- ✅ 与国内地图服务（高德、腾讯、天地图）一致
- ✅ 无偏移问题

---

## 🎨 UI 改进

### 工具栏布局
```
┌─────────────────────────────────────────────────────────┐
│ [放大] [缩小] [定位] [刷新] [标记病害]                   │
│                                                          │
│ ☑ 显示病害  ☑ 显示轨迹                                   │
│ ◉ 卫星影像  ◉ 矢量地图  ◉ 高德地图                       │
└─────────────────────────────────────────────────────────┘
```

### 底图切换按钮
- 使用 `el-radio-button` 组件
- 样式统一，点击切换
- 当前选中项高亮显示

---

## 🔧 技术实现

### MapView.vue 关键代码

```typescript
// 创建天地图图层
const createTDTLayer = (type: string) => {
  return L.tileLayer(
    `https://t{s}.tianditu.gov.cn/${type}_w/wmts?...&tk=${TDT_KEY}`,
    {
      subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
      maxZoom: 18,
      minZoom: 3
    }
  )
}

// 切换底图
const changeBaseMap = (type: string) => {
  switch (type) {
    case 'img':
      baseLayer.value = createTDTLayer('img')   // 卫星影像
      annotationLayer.value = createTDTLayer('cia')  // 地名注记
      break
    case 'vec':
      baseLayer.value = createTDTLayer('vec')   // 矢量路网
      annotationLayer.value = createTDTLayer('cva')  // 矢量注记
      break
    case 'gaode':
      baseLayer.value = createGaodeLayer()      // 高德地图
      annotationLayer.value = null
      break
  }
  
  // 先添加底图，再添加注记（注记在上层）
  if (baseLayer.value) baseLayer.value.addTo(map.value)
  if (annotationLayer.value) annotationLayer.value.addTo(map.value)
}
```

### App.vue 全屏布局

```vue
<!-- 地图页面使用全屏布局 -->
<div v-if="isLoggedIn && route.path === '/map'" class="map-fullscreen">
  <router-view />
</div>

<!-- 其他页面使用标准布局 -->
<el-container v-else-if="isLoggedIn" class="app-container">
  ...
</el-container>
```

```css
.map-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: #fff;
}
```

---

## 📡 天地图图层类型

| 代码 | 类型 | 说明 | 用途 |
|------|------|------|------|
| `img` | 影像底图 | 卫星/航空影像 | 底图 |
| `cia` | 影像注记 | 中文地名标注 | 叠加在影像上 |
| `vec` | 矢量底图 | 道路/水系/绿地 | 底图 |
| `cva` | 矢量注记 | 地名/POI 标注 | 叠加在矢量上 |

---

## 🎯 使用方法

### 切换底图
1. 在地图页面右上角选择底图类型
2. 自动加载对应的底图和注记层
3. 病害标记自动显示在地图上

### 查看病害
1. 点击地图上的红色/橙色/绿色圆点
2. 查看病害详情（类型、位置、坐标、状态）
3. 可创建工单进行处理

### 标记新病害
1. 点击"标记病害"按钮
2. 在地图上点击选择位置
3. 填写病害信息（类型、严重程度、道路、桩号、描述）
4. 坐标自动记录为 GCJ-02 格式

---

## 📊 对比 leaflet.ChineseTmsProviders

| 功能 | leaflet.ChineseTmsProviders | 本系统 |
|------|---------------------------|--------|
| 天地图影像 | ✅ | ✅ |
| 天地图矢量 | ✅ | ✅ |
| 高德地图 | ✅ | ✅ |
| 百度地图 | ✅ | ❌ |
| 腾讯地图 | ✅ | ❌ |
| 地名注记叠加 | ✅ | ✅ |
| GCJ-02 坐标系 | ✅ | ✅ |
| 单选按钮切换 | ✅ | ✅ |

---

## 🚀 访问地址

- **前端**: http://172.19.27.246:5173
- **地图页面**: http://172.19.27.246:5173/map
- **测试页面**: http://172.19.27.246:5173/test-map.html

---

## 📝 相关文件

| 文件 | 说明 |
|------|------|
| `src/views/MapView.vue` | 地图主组件（已优化） |
| `src/App.vue` | 应用布局（支持地图全屏） |
| `src/utils/coordTransform.ts` | 坐标转换工具 |
| `MAP_SETUP.md` | 地图配置文档 |

---

**更新日期**: 2026-03-15  
**天地图 Key**: fcda8d00375376bff92d29990718f950  
**坐标系**: GCJ-02（火星坐标系）
