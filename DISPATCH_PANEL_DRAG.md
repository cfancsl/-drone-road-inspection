# ✅ 派工单面板拖动功能

## 🎯 功能说明

派工单面板现在支持鼠标拖动，可以自由移动到屏幕任意位置，不会遮挡列表中其他需要派单的数据。

---

## 📊 使用方法

### 拖动操作
1. **鼠标按下**派工单面板的标题栏（头部）
2. **拖动**到任意位置
3. **松开**鼠标即可固定位置

### 视觉反馈
- 拖动时：面板阴影加深
- 鼠标样式：变为移动图标
- 标题栏：可点击拖动区域

---

## 🎨 界面效果

```
┌─────────────────────────────┐
│ 📋 派工单              [×]  │ ← 按住这里拖动
├─────────────────────────────┤
│ 已选病害 (2 个)   [清空]     │
├─────────────────────────────┤
│ [G56] [裂缝] [高]           │
│ 📍 G56 杭瑞高速 K125.5      │
│ 面积：45 m²            [×]  │
├─────────────────────────────┤
│ 病害数量：2 个               │
│ 总面积：125 m²              │
├─────────────────────────────┤
│ ✅ 智能匹配养护单位          │
│ 养护单位：[▼]               │
│ [生成派工单]                │
└─────────────────────────────┘
    ↑
可以拖动到屏幕任意位置
```

---

## 🔧 技术实现

### 1. 添加 ref 引用

```vue
<el-card v-if="showDispatchPanel" class="dispatch-panel" ref="dispatchPanelRef">
```

### 2. 标题栏添加鼠标事件

```vue
<template #header>
  <div class="panel-header" @mousedown="startDrag">
    <el-icon><Document /></el-icon>
    <span>派工单</span>
    <el-button type="info" size="small" @click="toggleDispatchPanel">
      <el-icon><Close /></el-icon>
    </el-button>
  </div>
</template>
```

### 3. JavaScript 拖动逻辑

```typescript
const dispatchPanelRef = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const dragOffset = ref({ x: 0, y: 0 })
const panelPosition = ref({ x: 20, y: 20 })

const startDrag = (e: MouseEvent) => {
  if (!dispatchPanelRef.value) return
  isDragging.value = true
  dispatchPanelRef.value.classList.add('dragging')
  
  const rect = dispatchPanelRef.value.getBoundingClientRect()
  dragOffset.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  }
  
  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
}

const onDrag = (e: MouseEvent) => {
  if (!isDragging.value || !dispatchPanelRef.value) return
  
  const x = e.clientX - dragOffset.value.x
  const y = e.clientY - dragOffset.value.y
  
  const maxX = window.innerWidth - dispatchPanelRef.value.offsetWidth
  const maxY = window.innerHeight - dispatchPanelRef.value.offsetHeight
  
  panelPosition.value = {
    x: Math.max(0, Math.min(x, maxX)),
    y: Math.max(0, Math.min(y, maxY))
  }
  
  dispatchPanelRef.value.style.right = 'auto'
  dispatchPanelRef.value.style.bottom = 'auto'
  dispatchPanelRef.value.style.left = panelPosition.value.x + 'px'
  dispatchPanelRef.value.style.top = panelPosition.value.y + 'px'
}

const stopDrag = () => {
  isDragging.value = false
  if (dispatchPanelRef.value) {
    dispatchPanelRef.value.classList.remove('dragging')
  }
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
}
```

### 4. CSS 样式

```css
.dispatch-panel {
  position: fixed;
  right: 20px;
  bottom: 20px;
  width: 400px;
  max-height: 600px;
  z-index: 9999;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
  transition: box-shadow 0.2s;
}

.dispatch-panel.dragging {
  cursor: move;
  box-shadow: 0 8px 30px rgba(0,0,0,0.2);
}

.panel-header {
  cursor: move;
  user-select: none;
}

.panel-header:active {
  cursor: grabbing;
}
```

---

## ✅ 功能特点

- ✅ **自由拖动**: 可以移动到屏幕任意位置
- ✅ **视觉反馈**: 拖动时阴影加深
- ✅ **边界限制**: 不会拖出屏幕范围
- ✅ **不影响功能**: 拖动后所有功能正常
- ✅ **关闭重置**: 关闭后重新打开回到默认位置

---

## 🚀 验证方法

访问：http://172.19.27.246:5173/defect

1. 选择一个病害，点击"派单"
2. 右下角出现派工单面板
3. 鼠标按住面板标题栏
4. 拖动到屏幕其他位置
5. 松开鼠标，面板固定在新位置
6. 可以继续操作列表中的其他病害

---

**更新时间**: 2026-03-15 16:55  
**功能**: 派工单面板拖动  
**状态**: ✅ 已完成
