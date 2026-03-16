# 🗺️ 地图配置说明

## ✅ 已配置底图

系统已集成以下地图源，**统一使用 GCJ-02 火星坐标系**：

| 底图名称 | 类型 | 坐标系 | 说明 |
|---------|------|--------|------|
| **天地图影像** | 卫星影像 | GCJ-02 | 国家地理信息公共服务平台，默认底图 |
| **天地图矢量** | 电子地图 | GCJ-02 | 矢量道路网 |
| **高德地图** | 电子地图 | GCJ-02 | 高德导航地图 |
| **卫星影像** | 卫星影像 | WGS84 | ESRI 卫星图（自动转换） |

---

## 🔑 天地图 Key

当前配置：
```
Key: fcda8d00375376bff92d29990718f950
```

位置：`src/views/MapView.vue`

```typescript
const TDT_KEY = 'fcda8d00375376bff92d29990718f950'
```

---

## 📐 坐标系说明

### GCJ-02（火星坐标系）
- 中国国家测绘局制定的加密坐标系
- 基于 WGS84 进行偏移加密
- **国内地图服务强制使用**
- 高德、腾讯、天地图等均采用此坐标系

### WGS84
- GPS 全球定位系统使用的坐标系
- 国际通用标准
- Google Maps（国外）使用

### 坐标转换
系统已集成坐标转换工具：`src/utils/coordTransform.ts`

```typescript
import { wgs84ToGcj02, gcj02ToWgs84 } from '@/utils/coordTransform'

// WGS84 转 GCJ02
const gcj = wgs84ToGcj02(31.2304, 121.4737)

// GCJ02 转 WGS84
const wgs = gcj02ToWgs84(31.2304, 121.4737)
```

---

## 🎯 底图切换

在地图页面右上角选择底图：

1. **天地图影像** - 卫星图 + 注记（推荐）
2. **天地图矢量** - 矢量道路图
3. **高德地图** - 高德导航地图
4. **卫星影像** - ESRI 高清卫星图

---

## 📡 天地图 WMTS 服务

### 影像图层
```
https://t{s}.tianditu.gov.cn/img_w/wmts?
SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&
LAYER=img&STYLE=default&TILEMATRIXSET=w&
FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk={KEY}
```

### 矢量图层
```
https://t{s}.tianditu.gov.cn/vec_w/wmts?
SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&
LAYER=vec&STYLE=default&TILEMATRIXSET=w&
FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk={KEY}
```

### 注记图层
```
https://t{s}.tianditu.gov.cn/cia_w/wmts?
SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&
LAYER=cia&STYLE=default&TILEMATRIXSET=w&
FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk={KEY}
```

---

## 🚀 高德地图服务

```
https://webrd0{s}.is.autonavi.com/appmaptile?
lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}
```

子域名：1, 2, 3, 4

---

## 🔧 故障排查

### 地图不显示
1. 检查天地图 Key 是否有效
2. 检查网络连接
3. 打开浏览器控制台查看错误信息

### 坐标偏移
- 确认数据使用 GCJ-02 坐标系
- 检查坐标转换函数是否正确调用
- WGS84 坐标需要使用 `wgs84ToGcj02()` 转换

### 底图加载慢
- 天地图服务器可能响应慢
- 考虑使用本地缓存
- 切换到高德地图测试

---

## 📝 使用示例

### 添加病害标记
1. 点击"标记病害"按钮
2. 在地图上点击选择位置
3. 填写病害信息
4. 坐标自动记录为 GCJ-02

### 查看病害位置
- 病害坐标显示在地图上
- 点击标记查看详情
- 坐标格式：`纬度，经度 (GCJ-02)`

---

## 📚 相关文件

| 文件 | 说明 |
|------|------|
| `src/views/MapView.vue` | 地图主组件 |
| `src/utils/coordTransform.ts` | 坐标转换工具 |
| `src/stores/inspection.ts` | 数据存储（使用 GCJ-02） |

---

**更新日期**: 2026-03-15  
**天地图 Key**: fcda8d00375376bff92d29990718f950  
**坐标系**: GCJ-02（火星坐标系）
