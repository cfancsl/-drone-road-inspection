<template>
  <div class="defect-ledger-view">
    <!-- 状态概览卡片 -->
    <el-row :gutter="16" class="status-overview">
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === '' }" @click="statusFilter = ''">
          <div class="status-value">{{ totalDefects }}</div>
          <div class="status-label">全部病害</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === 'pending' }" @click="statusFilter = 'pending'">
          <div class="status-value" style="color: #909399">{{ pendingCount }}</div>
          <div class="status-label">待处理</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === 'dispatched' }" @click="statusFilter = 'dispatched'">
          <div class="status-value" style="color: #409EFF">{{ dispatchedCount }}</div>
          <div class="status-label">已派单</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="status-card" :class="{ active: statusFilter === 'completed' }" @click="statusFilter = 'completed'">
          <div class="status-value" style="color: #67C23A">{{ completedCount }}</div>
          <div class="status-label">已修复</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 病害列表卡片 -->
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span>📋 病害台账</span>
          <el-button type="primary" :icon="Plus" @click="showAddDialog">新增病害</el-button>
        </div>
      </template>

      <!-- 筛选工具栏 -->
      <div class="filter-toolbar">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索编号、类型、位置"
          :prefix-icon="Search"
          clearable
          @clear="applyFilters"
          style="width: 250px"
        />
        <el-select
          v-model="filters.severity"
          placeholder="严重程度"
          clearable
          style="width: 120px"
          @change="applyFilters"
        >
          <el-option label="低" value="low" />
          <el-option label="中" value="medium" />
          <el-option label="高" value="high" />
          <el-option label="严重" value="critical" />
        </el-select>
      </div>

      <!-- 病害表格 -->
      <el-table
        :data="filteredDefects"
        style="width: 100%"
        v-loading="loading"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="35" />
        <el-table-column prop="id" label="编号" width="150" sortable>
          <template #default="{ row }">
            <span style="font-family: monospace; font-size: 13px">{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag effect="plain" size="small">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="severity" label="等级" width="100" sortable>
          <template #default="{ row }">
            <el-tag :type="severityType(row.severity)" size="small">
              {{ severityText(row.severity) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="130" sortable>
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="roadCode" label="路线" width="110" sortable>
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ row.roadCode }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="roadName" label="路线名称" min-width="90" sortable>
          <template #default="{ row }">
            <span style="font-weight: 500; font-size: 13px">{{ row.roadName }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="mileage" label="桩号" width="70" sortable>
          <template #default="{ row }">
            <el-tag size="small" effect="plain">K{{ row.mileage.toFixed(1) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="area" label="面积" width="55" sortable>
          <template #default="{ row }">
            <span style="font-size: 13px">{{ row.area }}m²</span>
          </template>
        </el-table-column>
        <el-table-column prop="assignedTo" label="处理人" min-width="90" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="viewDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 'pending'"
              link
              :type="isDefectInDispatch(row) ? 'warning' : 'success'"
              size="small"
              @click="quickDispatch(row)"
            >
              {{ isDefectInDispatch(row) ? '✓ 已选' : '派单' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredDefects.length"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </el-card>

    <!-- 派工单浮动按钮（始终显示，有病害时显示数量） -->
    <transition name="zoom-fade">
      <div
        v-if="showDispatchPanel && selectedDefectsForDispatch.length > 0"
        class="dispatch-float-btn"
        @click="panelVisible = !panelVisible"
      >
        <el-badge :value="selectedDefectsForDispatch.length" :max="99" type="primary" :offset="[-5, 10]">
          <div class="float-btn-content">
            <el-icon :size="28"><Document /></el-icon>
          </div>
        </el-badge>
      </div>
    </transition>

    <!-- 派工单面板（点击图标后显示） -->
    <transition name="slide-up">
      <el-card v-if="showDispatchPanel && panelVisible && selectedDefectsForDispatch.length > 0" class="dispatch-panel">
        <template #header>
          <div class="panel-header">
            <span>📋 派工单</span>
            <el-button type="danger" size="small" circle @click="panelVisible = false">
              <el-icon><Close /></el-icon>
            </el-button>
          </div>
        </template>
        
        <div class="panel-content">
          <!-- 已选病害列表 -->
          <div class="selected-defects">
            <div class="section-header">
              <span class="section-title">已选病害 ({{ selectedDefectsForDispatch.length }} 个)</span>
              <el-button link type="danger" size="small" @click="clearSelectedDefects">清空</el-button>
            </div>
            
            <div class="defect-list">
              <div v-for="defect in selectedDefectsForDispatch" :key="defect.id" class="defect-item">
                <div class="defect-info">
                  <div class="defect-tags">
                    <el-tag size="small" type="info">{{ defect.roadCode }}</el-tag>
                    <el-tag size="small">{{ defect.type }}</el-tag>
                    <el-tag :type="severityType(defect.severity)" size="small">{{ severityText(defect.severity) }}</el-tag>
                  </div>
                  <div class="defect-location">
                    <el-icon><Location /></el-icon>
                    <span>{{ defect.roadName }} K{{ defect.mileage.toFixed(1) }}</span>
                  </div>
                  <div class="defect-area">
                    面积：<strong>{{ defect.area }} m²</strong>
                  </div>
                </div>
                <el-button type="danger" size="small" circle @click="removeDefectFromDispatch(defect)">
                  <el-icon><Close /></el-icon>
                </el-button>
              </div>
            </div>
            
            <!-- 统计信息 -->
            <div class="summary-box">
              <div class="summary-row">
                <span>病害数量</span>
                <span class="summary-value">{{ selectedDefectsForDispatch.length }} 个</span>
              </div>
              <div class="summary-row">
                <span>总面积</span>
                <span class="summary-value">{{ totalSelectedArea }} m²</span>
              </div>
            </div>
          </div>

          <el-divider />

          <!-- 派工信息 -->
          <div class="dispatch-form">
            <div class="section-title">派工信息</div>
            
            <!-- 智能匹配提示 -->
            <el-alert
              v-if="matchedContractors.length > 0"
              title="智能匹配养护单位"
              type="success"
              :closable="false"
              show-icon
              style="margin-bottom: 12px"
            >
              <template #default>
                根据病害位置，已匹配到 <strong>{{ matchedContractors.length }}</strong> 个养护单位
              </template>
            </el-alert>
            
            <el-form :model="dispatchForm" label-width="90px" size="small">
              <el-form-item label="养护单位" required>
                <el-select
                  v-model="dispatchForm.contractorId"
                  @change="selectContractor"
                  placeholder="请选择养护单位"
                  filterable
                  style="width: 100%"
                >
                  <el-option
                    v-for="c in matchedContractors"
                    :key="c.id"
                    :label="c.name"
                    :value="c.id"
                  >
                    <div class="contractor-item">
                      <div class="contractor-name">
                        <el-icon :size="16"><component :is="c.type === 'company' ? OfficeBuilding : User" /></el-icon>
                        <span>{{ c.name }}</span>
                        <el-tag :type="c.type === 'company' ? 'primary' : 'success'" size="small" style="margin-left: 8px">
                          {{ c.type === 'company' ? '公司' : '个人' }}
                        </el-tag>
                      </div>
                      <div class="contractor-roads">
                        <span v-for="(road, idx) in c.roads" :key="idx" class="road-badge">
                          {{ road.roadCode }} K{{ road.startMileage }}-K{{ road.endMileage }}
                        </span>
                      </div>
                    </div>
                  </el-option>
                </el-select>
              </el-form-item>
              
              <el-form-item label="联系人" v-if="selectedContractor">
                <span>{{ selectedContractor.contactPerson }}</span>
                <el-tag size="small" style="margin-left: 8px">{{ selectedContractor.phone }}</el-tag>
              </el-form-item>
              
              <el-form-item label="负责路段" v-if="selectedContractor">
                <div class="roads-list">
                  <div v-for="(road, idx) in selectedContractor.roads" :key="idx" class="road-item">
                    <el-icon><Location /></el-icon>
                    <span>{{ road.roadName }} K{{ road.startMileage }} - K{{ road.endMileage }}</span>
                  </div>
                </div>
              </el-form-item>
              
              <el-form-item label="优先级">
                <el-radio-group v-model="dispatchForm.priority">
                  <el-radio label="low">低</el-radio>
                  <el-radio label="medium">中</el-radio>
                  <el-radio label="high">高</el-radio>
                </el-radio-group>
              </el-form-item>
              
              <el-form-item label="截止日期">
                <el-date-picker
                  v-model="dispatchForm.dueDate"
                  type="datetime"
                  placeholder="选择日期"
                  style="width: 100%"
                />
              </el-form-item>
            </el-form>
          </div>

          <!-- 操作按钮 -->
          <div class="panel-actions">
            <el-button 
              type="primary" 
              size="large" 
              :disabled="selectedDefectsForDispatch.length === 0 || !dispatchForm.contractor" 
              @click="createDispatchOrder"
              style="width: 100%"
            >
              生成派工单
            </el-button>
          </div>
        </div>
      </el-card>
    </transition>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailDialogVisible" title="病害详情" width="900px" :close-on-click-modal="false" class="custom-dialog">
      <div v-if="selectedDefect" class="detail-container">
        <el-row :gutter="20">
          <el-col :span="12" class="map-section">
            <div class="section-title">
              <el-icon><Location /></el-icon>
              <span>病害位置</span>
              <el-tag :type="statusType(selectedDefect.status)" size="small">{{ statusText(selectedDefect.status) }}</el-tag>
            </div>
            <div ref="mapContainer" class="defect-map"></div>
            <div class="location-info">
              <el-alert title="病害位置" type="info" :closable="false" show-icon style="margin-bottom: 12px">
                <div class="location-detail">
                  <div class="location-row">
                    <el-tag size="small" type="info" style="margin-right: 8px">{{ selectedDefect.roadCode }}</el-tag>
                    <span style="font-weight: 600">{{ selectedDefect.roadName }}</span>
                  </div>
                  <div class="location-row" style="margin-top: 8px">
                    <el-icon><Location /></el-icon>
                    <span style="margin-left: 6px">桩号：<el-tag size="small" effect="plain">K{{ selectedDefect.mileage.toFixed(1) }}</el-tag></span>
                  </div>
                </div>
              </el-alert>
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="GPS 坐标">
                  {{ selectedDefect.location.lat.toFixed(6) }}, {{ selectedDefect.location.lng.toFixed(6) }}
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </el-col>

          <el-col :span="12" class="info-section">
            <div class="section-title">
              <el-icon><Document /></el-icon>
              <span>病害信息</span>
            </div>
            <el-descriptions :column="2" border size="small" class="defect-descriptions">
              <el-descriptions-item label="编号">{{ selectedDefect.id }}</el-descriptions-item>
              <el-descriptions-item label="类型">{{ selectedDefect.type }}</el-descriptions-item>
              <el-descriptions-item label="等级">
                <el-tag :type="severityType(selectedDefect.severity)" size="small">{{ severityText(selectedDefect.severity) }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="状态">
                <el-tag :type="statusType(selectedDefect.status)" size="small">{{ statusText(selectedDefect.status) }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="路线编码">
                <el-tag size="small" type="info">{{ selectedDefect.roadCode }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="路线名称">
                <span style="font-weight: 500">{{ selectedDefect.roadName }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="桩号位置">
                <el-tag size="small" effect="plain">K{{ selectedDefect.mileage.toFixed(1) }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="GPS 坐标">
                {{ selectedDefect.location.lat.toFixed(6) }}, {{ selectedDefect.location.lng.toFixed(6) }}
              </el-descriptions-item>
              <el-descriptions-item label="面积">{{ selectedDefect.area }} m²</el-descriptions-item>
              <el-descriptions-item label="长度">{{ selectedDefect.length }} m</el-descriptions-item>
              <el-descriptions-item label="宽度">{{ selectedDefect.width }} mm</el-descriptions-item>
              <el-descriptions-item label="处理人" :span="2">{{ selectedDefect.assignedTo || '-' }}</el-descriptions-item>
              <el-descriptions-item label="发现时间" :span="2">{{ formatDate(selectedDefect.createdAt) }}</el-descriptions-item>
              <el-descriptions-item label="描述" :span="2">{{ selectedDefect.description }}</el-descriptions-item>
            </el-descriptions>

            <div class="defect-photos" v-if="selectedDefect.images && selectedDefect.images.length > 0">
              <div class="section-title">
                <el-icon><Picture /></el-icon>
                <span>病害照片 ({{ selectedDefect.images.length }} 张)</span>
              </div>
              <el-row :gutter="10">
                <el-col :span="8" v-for="(img, idx) in selectedDefect.images" :key="idx">
                  <el-image 
                    :src="img" 
                    fit="cover" 
                    class="defect-photo" 
                    :preview-src-list="selectedDefect!.images" 
                    :initial-index="idx" 
                    preview-teleported
                  >
                    <template #placeholder>
                      <div class="photo-loading">
                        <el-icon><Loading /></el-icon>
                      </div>
                    </template>
                    <template #error>
                      <div class="photo-error">
                        <el-icon><PictureFilled /></el-icon>
                      </div>
                    </template>
                  </el-image>
                </el-col>
              </el-row>
            </div>

            <div class="action-buttons">
              <el-button v-if="selectedDefect.status === 'pending'" type="success" @click="quickDispatch(selectedDefect); detailDialogVisible = false">
                加入派工单
              </el-button>
              <el-button type="primary" @click="detailDialogVisible = false">关闭</el-button>
            </div>
          </el-col>
        </el-row>
      </div>
    </el-dialog>

    <!-- 新增病害对话框 -->
    <el-dialog v-model="addDialogVisible" title="新增病害" width="600px">
      <el-form :model="newDefect" label-width="100px">
        <el-form-item label="类型" required>
          <el-select v-model="newDefect.type" style="width: 100%">
            <el-option label="裂缝" value="裂缝" />
            <el-option label="坑槽" value="坑槽" />
            <el-option label="车辙" value="车辙" />
            <el-option label="剥落" value="剥落" />
            <el-option label="沉陷" value="沉陷" />
            <el-option label="拥包" value="拥包" />
          </el-select>
        </el-form-item>
        <el-form-item label="等级" required>
          <el-select v-model="newDefect.severity" style="width: 100%">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="严重" value="critical" />
          </el-select>
        </el-form-item>
        <el-form-item label="道路" required>
          <el-select v-model="newDefect.roadName" style="width: 100%">
            <el-option label="G56 杭瑞高速" value="G56 杭瑞高速" />
            <el-option label="G60 沪昆高速" value="G60 沪昆高速" />
            <el-option label="G85 银昆高速" value="G85 银昆高速" />
            <el-option label="S11 昆明绕城" value="S11 昆明绕城" />
          </el-select>
        </el-form-item>
        <el-form-item label="桩号">
          <el-input-number v-model="newDefect.mileage" :min="0" :precision="1" :step="0.1" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="newDefect.description" type="textarea" :rows="3" placeholder="请描述病害详情" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitNewDefect">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useInspectionStore, type Defect, type Contractor } from '../stores/inspection'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Document, Close, Location, Picture, PictureFilled, Loading, Search, User, OfficeBuilding } from '@element-plus/icons-vue'

const store = useInspectionStore()
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const statusFilter = ref('')
const mapContainer = ref<HTMLElement>()
const map = ref<L.Map | null>(null)
const marker = ref<L.Marker | null>(null)
const detailDialogVisible = ref(false)
const addDialogVisible = ref(false)
const showDispatchPanel = ref(false)
const panelVisible = ref(false)
const selectedDefect = ref<Defect | null>(null)
const selectedDefectsForDispatch = ref<Defect[]>([])

const dispatchForm = ref({
  contractorId: '',
  contractor: '',
  priority: 'medium',
  dueDate: new Date()
})

const matchedContractors = ref<Contractor[]>([])

watch(selectedDefectsForDispatch, (newVal) => {
  if (newVal.length > 0) {
    matchedContractors.value = store.matchContractors(newVal)
    if (dispatchForm.value.contractorId) {
      const stillMatched = matchedContractors.value.find(c => c.id === dispatchForm.value.contractorId)
      if (!stillMatched && matchedContractors.value.length > 0) {
        dispatchForm.value.contractorId = ''
        dispatchForm.value.contractor = ''
      }
    }
    if (matchedContractors.value.length > 0 && !dispatchForm.value.contractorId) {
      dispatchForm.value.contractorId = matchedContractors.value[0].id
      dispatchForm.value.contractor = matchedContractors.value[0].name
    }
  } else {
    matchedContractors.value = []
  }
}, { deep: true })

const filters = ref({
  keyword: '',
  severity: '',
  dateRange: [] as Date[]
})

const newDefect = ref({
  type: '',
  severity: 'medium',
  roadName: '',
  mileage: 0,
  description: ''
})

const totalDefects = computed(() => store.defects.length)
const pendingCount = computed(() => store.defects.filter(d => d.status === 'pending').length)
const dispatchedCount = computed(() => store.defects.filter(d => ['dispatched', 'accepted', 'in_progress'].includes(d.status)).length)
const completedCount = computed(() => store.defects.filter(d => d.status === 'completed').length)

const totalSelectedArea = computed(() => {
  return selectedDefectsForDispatch.value.reduce((sum, d) => sum + (d.area || 0), 0).toFixed(2)
})

const filteredDefects = computed(() => {
  let result = [...store.defects]
  if (statusFilter.value === 'dispatched') {
    result = result.filter(d => ['dispatched', 'accepted', 'in_progress'].includes(d.status))
  } else if (statusFilter.value) {
    result = result.filter(d => d.status === statusFilter.value)
  }
  if (filters.value.keyword) {
    const keyword = filters.value.keyword.toLowerCase()
    result = result.filter(d =>
      d.id.toLowerCase().includes(keyword) ||
      d.type.toLowerCase().includes(keyword) ||
      d.roadName.toLowerCase().includes(keyword)
    )
  }
  if (filters.value.severity) {
    result = result.filter(d => d.severity === filters.value.severity)
  }
  return result
})

const initMap = () => {
  if (!mapContainer.value) return
  if (map.value) map.value.remove()
  map.value = L.map(mapContainer.value, { center: [25.040609, 102.712251], zoom: 13, zoomControl: false })
  L.control.zoom({ position: 'bottomright' }).addTo(map.value)
  const TDT_KEY = 'fcda8d00375376bff92d29990718f950'
  L.tileLayer(`https://t{s}.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`, { subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'], attribution: '天地图' }).addTo(map.value)
  L.tileLayer(`https://t{s}.tianditu.gov.cn/cia_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=cia&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`, { subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'], attribution: '天地图' }).addTo(map.value)
}

const showDefectOnMap = (defect: Defect) => {
  if (!map.value) return
  nextTick(() => {
    if (marker.value) map.value?.removeLayer(marker.value)
    marker.value = L.marker([defect.location.lat, defect.location.lng]).addTo(map.value!).bindPopup(`<b>${defect.type}</b><br>${defect.roadName}<br>面积：${defect.area} m²`).openPopup()
    map.value?.setView([defect.location.lat, defect.location.lng], 15)
    setTimeout(() => map.value?.invalidateSize(), 300)
  })
}

const severityType = (severity: string) => ({ low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }[severity] || 'info')
const severityText = (severity: string) => ({ low: '低', medium: '中', high: '高', critical: '严重' }[severity] || severity)
const statusType = (status: string) => ({ pending: 'info', dispatched: 'warning', accepted: 'primary', in_progress: 'primary', submitted: 'warning', completed: 'success' }[status] || 'info')
const statusText = (status: string) => ({ pending: '待处理', dispatched: '已派单', accepted: '已接收', in_progress: '施工中', submitted: '待验收', completed: '已修复' }[status] || status)
const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const handleSelectionChange = (selection: Defect[]) => {
  selectedDefectsForDispatch.value = selection.filter(d => d.status === 'pending')
  if (selection.length > selectedDefectsForDispatch.value.length) ElMessage.warning('只能选择待处理的病害')
}

const clearSelectedDefects = () => { selectedDefectsForDispatch.value = [] }

const removeDefectFromDispatch = (defect: Defect) => {
  selectedDefectsForDispatch.value = selectedDefectsForDispatch.value.filter(d => d.id !== defect.id)
  ElMessage.success(`已移除 ${defect.id}`)
}

const isDefectInDispatch = (defect: Defect) => selectedDefectsForDispatch.value.some(d => d.id === defect.id)

const quickDispatch = (defect: Defect) => {
  const exists = selectedDefectsForDispatch.value.find(d => d.id === defect.id)
  if (!exists) {
    selectedDefectsForDispatch.value.push(defect)
    ElMessage.success(`已添加 ${defect.id} 到派工单`)
  } else {
    ElMessage.info('该病害已在派工单中')
  }
  showDispatchPanel.value = true
  panelVisible.value = true
}

const selectedContractor = computed(() => store.contractors.find(c => c.id === dispatchForm.value.contractorId))

const selectContractor = (contractorId: string) => {
  const contractor = store.contractors.find(c => c.id === contractorId)
  if (contractor) dispatchForm.value.contractor = contractor.name
}

const createDispatchOrder = async () => {
  if (selectedDefectsForDispatch.value.length === 0 || !dispatchForm.value.contractor) {
    return ElMessage.warning('请选择病害和派工单位')
  }
  try {
    await ElMessageBox.confirm(`确定派工给 ${dispatchForm.value.contractor}？\n\n包含 ${selectedDefectsForDispatch.value.length} 个病害`, '确认派工', { type: 'info' })
    const defectIds = selectedDefectsForDispatch.value.map(d => d.id)
    store.createWorkOrder(defectIds, dispatchForm.value.contractor, dispatchForm.value.priority as any, dispatchForm.value.dueDate.toISOString())
    selectedDefectsForDispatch.value.forEach(d => store.updateDefectStatus(d.id, 'dispatched', dispatchForm.value.contractor))
    ElMessage.success('派工单创建成功')
    selectedDefectsForDispatch.value = []
    dispatchForm.value = { contractorId: '', contractor: '', priority: 'medium', dueDate: new Date() }
    matchedContractors.value = []
    showDispatchPanel.value = false
    panelVisible.value = false
  } catch (err) {}
}

const viewDetail = (defect: Defect) => {
  selectedDefect.value = defect
  detailDialogVisible.value = true
  nextTick(() => {
    initMap()
    setTimeout(() => showDefectOnMap(defect), 100)
  })
}

const showAddDialog = () => {
  newDefect.value = { type: '', severity: 'medium', roadName: '', mileage: 0, description: '' }
  addDialogVisible.value = true
}

const submitNewDefect = () => {
  if (!newDefect.value.type || !newDefect.value.roadName) return ElMessage.warning('请填写完整信息')
  store.addDefect({
    type: newDefect.value.type,
    severity: newDefect.value.severity as any,
    roadCode: newDefect.value.roadName.split(' ')[0],
    roadName: newDefect.value.roadName,
    mileage: newDefect.value.mileage,
    location: { lat: 25.040609 + (Math.random() - 0.5) * 0.01, lng: 102.712251 + (Math.random() - 0.5) * 0.01 },
    description: newDefect.value.description,
    images: [],
    area: Math.floor(Math.random() * 50) + 10,
    length: Math.floor(Math.random() * 5) + 1,
    width: Math.floor(Math.random() * 10) + 1,
    status: 'pending'
  })
  ElMessage.success('添加成功')
  addDialogVisible.value = false
}

const applyFilters = () => { currentPage.value = 1 }

// 刷新病害数据（确保照片加载）
const refreshDefects = () => {
  if (store.defects.length === 0) {
    store.loadMockData()
  }
}

onMounted(() => {
  loading.value = true
  refreshDefects()
  setTimeout(() => loading.value = false, 500)
})
</script>

<style scoped>
.defect-ledger-view { height: 100%; padding: 20px; background: #f5f7fa; }
.status-overview { margin-bottom: 20px; }
.status-card { text-align: center; padding: 20px; cursor: pointer; transition: all 0.3s; }
.status-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.status-card.active { border: 2px solid #409EFF; box-shadow: 0 4px 16px rgba(64,158,255,0.3); }
.status-value { font-size: 32px; font-weight: 700; line-height: 1; }
.status-label { font-size: 14px; color: #909399; margin-top: 8px; }
.list-card { min-height: calc(100vh - 220px); }
.list-card :deep(.el-table) { width: 100%; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter-toolbar { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; flex-wrap: wrap; }

/* 派工单浮动按钮 */
.dispatch-float-btn {
  position: fixed;
  right: 30px;
  bottom: 30px;
  cursor: pointer;
  z-index: 9999;
  transition: all 0.3s;
}

.dispatch-float-btn :deep(.el-badge__content) {
  border: none;
  box-shadow: 0 2px 12px rgba(0,0,0,0.15);
  font-weight: 700;
  font-size: 14px;
}

.dispatch-float-btn :deep(.el-badge__content.is-fixed) {
  background: #F56C6C !important;
}

.float-btn-content {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 4px 15px rgba(102,126,234,0.5);
  transition: all 0.3s;
}

.dispatch-float-btn:hover .float-btn-content {
  transform: scale(1.15);
  box-shadow: 0 6px 25px rgba(102,126,234,0.6);
}

/* 派工单面板 */
.dispatch-panel {
  position: fixed;
  right: 30px;
  bottom: 100px;
  width: 420px;
  max-height: 650px;
  z-index: 9998;
  box-shadow: 0 8px 30px rgba(0,0,0,0.15);
  border-radius: 12px;
}

.dispatch-panel :deep(.el-card__header) {
  padding: 14px 18px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-bottom: none;
  border-radius: 12px 12px 0 0;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #fff;
  font-weight: 600;
  font-size: 16px;
}

.panel-header .el-button {
  background: rgba(255,255,255,0.2);
  border: none;
  color: #fff;
}

.panel-header .el-button:hover {
  background: rgba(255,255,255,0.3);
}

.panel-content {
  padding: 0;
  max-height: 580px;
  overflow-y: auto;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding: 12px 16px 0;
}

.section-title {
  font-weight: 600;
  color: #303133;
  font-size: 15px;
}

.defect-list {
  padding: 0 16px;
}

.defect-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 8px;
  transition: all 0.2s;
}

.defect-item:hover {
  background: #ecf5ff;
}

.defect-info { flex: 1; margin-right: 8px; }

.defect-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.defect-location {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
}

.defect-location .el-icon { color: #409EFF; }

.defect-area {
  font-size: 13px;
  color: #303133;
}

.defect-area strong { color: #F56C6C; font-weight: 600; }

.summary-box {
  background: linear-gradient(135deg, #ecf5ff 0%, #f0f9ff 100%);
  margin: 12px 16px;
  padding: 14px 16px;
  border-radius: 8px;
  border: 1px solid #d9ecff;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
}

.summary-row:last-child { margin-bottom: 0; }

.summary-value {
  font-size: 18px;
  font-weight: 600;
  color: #409EFF;
}

.dispatch-form {
  padding: 12px 16px;
}

.dispatch-form .section-title {
  margin-bottom: 12px;
}

.contractor-item {
  padding: 4px 0;
}

.contractor-name {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.contractor-roads {
  margin-left: 22px;
  font-size: 12px;
  color: #909399;
}

.road-badge {
  display: inline-block;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 4px;
  margin-right: 4px;
  margin-top: 2px;
  font-size: 11px;
}

.roads-list {
  width: 100%;
}

.road-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 4px;
  font-size: 13px;
}

.road-item .el-icon { color: #409EFF; }

.panel-actions {
  padding: 12px 16px 16px;
}

/* 详情对话框 */
.detail-container { padding: 10px 0; }
.section-title { display: flex; align-items: center; gap: 8px; font-weight: 600; color: #303133; margin-bottom: 12px; font-size: 15px; }
.map-section { border-right: 1px solid #e4e7ed; padding-right: 20px; }
.defect-map { height: 320px; border-radius: 8px; margin-bottom: 16px; border: 1px solid #e4e7ed; }
.location-info { margin-top: 12px; }
.location-detail { line-height: 1.6; }
.location-row { display: flex; align-items: center; }
.info-section { padding-left: 20px; }
.defect-descriptions { margin-bottom: 16px; }
.defect-photos { 
  margin-top: 20px; 
  margin-bottom: 16px; 
  padding-top: 16px;
  border-top: 1px solid #e4e7ed;
}
.defect-photos .section-title { 
  margin-bottom: 16px;
  color: #303133;
}
.defect-photo { 
  width: 100%; 
  height: 120px; 
  border-radius: 8px; 
  cursor: pointer; 
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
.defect-photo:hover { 
  transform: scale(1.08); 
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
}
.photo-loading, .photo-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 120px;
  background: #f5f7fa;
  border-radius: 8px;
  color: #909399;
  font-size: 24px;
}
.photo-error {
  background: #fef0f0;
  color: #f56c6c;
}
.action-buttons { margin-top: 20px; padding-top: 16px; border-top: 1px solid #e4e7ed; text-align: center; }
.action-buttons .el-button { margin: 0 8px; }

/* 统一对话框标题风格 */
.custom-dialog :deep(.el-dialog) {
  background: #fff !important;
  border-radius: 12px !important;
  overflow: hidden !important;
  box-shadow: 0 8px 30px rgba(0,0,0,0.2) !important;
  padding: 0 !important;
}

.custom-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
  padding: 18px 24px !important;
  margin: 0 !important;
  border-radius: 0 !important;
}

.custom-dialog :deep(.el-dialog__title) {
  color: #fff !important;
  font-weight: 600 !important;
  font-size: 18px !important;
}

.custom-dialog :deep(.el-dialog__headerbtn) {
  top: 18px !important;
  right: 20px !important;
}

.custom-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #fff !important;
  font-size: 20px !important;
}

.custom-dialog :deep(.el-dialog__headerbtn .el-dialog__close:hover) {
  color: rgba(255,255,255,0.8) !important;
  background: rgba(255,255,255,0.1) !important;
  border-radius: 50% !important;
}

.custom-dialog :deep(.el-dialog__body) {
  padding: 20px 24px !important;
}

.custom-dialog :deep(.el-dialog__footer) {
  padding: 12px 24px 20px !important;
  border-top: 1px solid #e4e7ed !important;
}

/* 动画 */
.zoom-fade-enter-active, .zoom-fade-leave-active { transition: all 0.3s ease; }
.zoom-fade-enter-from, .zoom-fade-leave-to { opacity: 0; transform: scale(0.8); }
.slide-up-enter-active { transition: all 0.3s ease-out; }
.slide-up-leave-active { transition: all 0.3s cubic-bezier(1, 0.5, 0.8, 1); }
.slide-up-enter-from { transform: translateY(30px); opacity: 0; }
.slide-up-leave-to { transform: translateY(30px); opacity: 0; }
</style>
