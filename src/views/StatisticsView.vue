<template>
  <div class="statistics-view">
    <!-- 时间范围选择 -->
    <el-card class="filter-card">
      <div class="filter-header">
        <span class="filter-title">📊 统计时间范围</span>
        <el-radio-group v-model="timeRange" size="small" @change="updateTimeRange">
          <el-radio-button label="week">本周</el-radio-button>
          <el-radio-button label="month">本月</el-radio-button>
          <el-radio-button label="quarter">本季度</el-radio-button>
          <el-radio-button label="year">本年</el-radio-button>
          <el-radio-button label="custom">自定义</el-radio-button>
        </el-radio-group>
        <el-date-picker
          v-if="timeRange === 'custom'"
          v-model="customDateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          size="small"
          @change="updateTimeRange"
        />
        <el-button type="primary" size="small" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
    </el-card>

    <!-- 核心指标 -->
    <el-row :gutter="20" class="metrics-row">
      <el-col :span="6">
        <el-card class="metric-card" shadow="hover">
          <div class="metric-header">
            <span class="metric-label">病害总数</span>
            <el-tag type="primary" size="small">累计</el-tag>
          </div>
          <div class="metric-value">{{ stats.totalDefects }}</div>
          <div class="metric-trend">
            <el-icon class="trend-up"><Top /></el-icon>
            <span>+{{ stats.defectGrowth }}% 较上期</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="metric-card" shadow="hover">
          <div class="metric-header">
            <span class="metric-label">完成修复</span>
            <el-tag type="success" size="small">已闭环</el-tag>
          </div>
          <div class="metric-value">{{ stats.completedDefects }}</div>
          <div class="metric-trend success">
            <el-icon><Top /></el-icon>
            <span>{{ stats.repairRate }}% 修复率</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="metric-card" shadow="hover">
          <div class="metric-header">
            <span class="metric-label">平均修复时长</span>
            <el-tag type="warning" size="small">效率</el-tag>
          </div>
          <div class="metric-value">{{ stats.avgRepairTime }}<small>小时</small></div>
          <div class="metric-trend success">
            <el-icon class="trend-down"><Bottom /></el-icon>
            <span>-12% 较上期</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="metric-card" shadow="hover">
          <div class="metric-header">
            <span class="metric-label">维修总费用</span>
            <el-tag type="danger" size="small">成本</el-tag>
          </div>
          <div class="metric-value">¥{{ stats.totalCost.toLocaleString() }}</div>
          <div class="metric-trend">
            <el-icon class="trend-up"><Top /></el-icon>
            <span>+8% 较上期</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <!-- 病害趋势图 -->
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>📈 病害发现趋势</span>
              <el-radio-group v-model="trendType" size="small">
                <el-radio-button label="day">按日</el-radio-button>
                <el-radio-button label="week">按周</el-radio-button>
                <el-radio-button label="month">按月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="trendChartRef" class="chart"></div>
        </el-card>
      </el-col>

      <!-- 病害类型分布 -->
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>🔷 病害类型分布</span>
            </div>
          </template>
          <div ref="typeChartRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <!-- 严重程度分析 -->
      <el-col :span="8">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>⚠️ 严重程度分析</span>
            </div>
          </template>
          <div ref="severityChartRef" class="chart"></div>
        </el-card>
      </el-col>

      <!-- 道路病害排行 -->
      <el-col :span="8">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>🏆 道路病害 TOP5</span>
            </div>
          </template>
          <div ref="roadRankChartRef" class="chart"></div>
        </el-card>
      </el-col>

      <!-- 工单状态 -->
      <el-col :span="8">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>📋 工单状态分布</span>
            </div>
          </template>
          <div ref="workOrderChartRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 维修成本分析 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>💰 维修成本分析</span>
            </div>
          </template>
          <div ref="costChartRef" class="chart"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>👷 人员工作量统计</span>
            </div>
          </template>
          <div ref="workerChartRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 详细统计表格 -->
    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>📑 统计明细</span>
          <div class="header-actions">
            <el-button :icon="Download" @click="exportReport">导出报表</el-button>
            <el-button :icon="Printer" @click="printReport">打印</el-button>
          </div>
        </div>
      </template>
      <el-table :data="roadStats" style="width: 100%" border stripe>
        <el-table-column prop="roadName" label="道路名称" width="180" fixed />
        <el-table-column prop="totalDefects" label="病害总数" width="100" sortable />
        <el-table-column prop="crackCount" label="裂缝" width="80" />
        <el-table-column prop="potholeCount" label="坑槽" width="80" />
        <el-table-column prop="rutCount" label="车辙" width="80" />
        <el-table-column prop="otherCount" label="其他" width="80" />
        <el-table-column prop="completed" label="已完成" width="100" sortable />
        <el-table-column prop="repairRate" label="修复率" width="100" sortable>
          <template #default="{ row }">
            <el-progress :percentage="row.repairRate" :color="getProgressColor(row.repairRate)" />
          </template>
        </el-table-column>
        <el-table-column prop="totalCost" label="维修费用 (元)" width="130" sortable align="right">
          <template #default="{ row }">¥{{ row.totalCost.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column prop="avgRepairTime" label="平均时长 (h)" width="110" sortable align="right">
          <template #default="{ row }">{{ row.avgRepairTime }}h</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useInspectionStore } from '../stores/inspection'
import * as echarts from 'echarts'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'

const store = useInspectionStore()
const timeRange = ref('month')
const customDateRange = ref<[Date, Date]>([new Date(), new Date()])
const trendType = ref('week')

const trendChartRef = ref<HTMLElement>()
const typeChartRef = ref<HTMLElement>()
const severityChartRef = ref<HTMLElement>()
const roadRankChartRef = ref<HTMLElement>()
const workOrderChartRef = ref<HTMLElement>()
const costChartRef = ref<HTMLElement>()
const workerChartRef = ref<HTMLElement>()

// 统计数据
const stats = computed(() => {
  const defects = store.defects
  const completed = defects.filter(d => d.status === 'completed')
  const totalCost = completed.length * 3500
  
  return {
    totalDefects: defects.length,
    completedDefects: completed.length,
    repairRate: defects.length > 0 ? Math.round((completed.length / defects.length) * 100) : 0,
    avgRepairTime: 48,
    totalCost,
    defectGrowth: 15
  }
})

// 道路统计
const roadStats = computed(() => {
  const roads: Record<string, any> = {}
  
  store.defects.forEach(d => {
    const road = d.location.roadName
    if (!roads[road]) {
      roads[road] = {
        roadName: road,
        totalDefects: 0,
        crackCount: 0,
        potholeCount: 0,
        rutCount: 0,
        otherCount: 0,
        completed: 0,
        totalCost: 0,
        repairTimes: [] as number[]
      }
    }
    
    roads[road].totalDefects++
    if (d.type === '裂缝') roads[road].crackCount++
    else if (d.type === '坑槽') roads[road].potholeCount++
    else if (d.type === '车辙') roads[road].rutCount++
    else roads[road].otherCount++
    
    if (d.status === 'completed') {
      roads[road].completed++
      roads[road].totalCost += Math.random() * 3000 + 2000
      roads[road].repairTimes.push(48)
    }
  })
  
  return Object.values(roads).map(r => ({
    ...r,
    repairRate: r.totalDefects > 0 ? Math.round((r.completed / r.totalDefects) * 100) : 0,
    avgRepairTime: r.repairTimes.length > 0 
      ? Math.round(r.repairTimes.reduce((a, b) => a + b, 0) / r.repairTimes.length) 
      : 0
  })).sort((a, b) => b.totalDefects - a.totalDefects)
})

const getProgressColor = (percentage: number) => {
  if (percentage >= 80) return '#67C23A'
  if (percentage >= 50) return '#E6A23C'
  return '#F56C6C'
}

const updateTimeRange = () => {
  initCharts()
}

const refreshData = () => {
  ElMessage.success('数据已刷新')
  initCharts()
}

const initCharts = () => {
  nextTick(() => {
    initTrendChart()
    initTypeChart()
    initSeverityChart()
    initRoadRankChart()
    initWorkOrderChart()
    initCostChart()
    initWorkerChart()
  })
}

const initTrendChart = () => {
  if (!trendChartRef.value) return
  const chart = echarts.init(trendChartRef.value)
  
  const days = 7
  const dates = Array.from({ length: days }, (_, i) => 
    dayjs().subtract(days - 1 - i, 'day').format('MM-DD')
  )
  const data = Array.from({ length: days }, () => Math.floor(Math.random() * 10) + 1)
  
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: false
    },
    yAxis: { type: 'value' },
    series: [{
      name: '病害数量',
      type: 'line',
      smooth: true,
      data,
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

const initTypeChart = () => {
  if (!typeChartRef.value) return
  const chart = echarts.init(typeChartRef.value)
  
  const typeStats = store.statistics.defectsByType
  
  chart.setOption({
    tooltip: { trigger: 'item' },
    legend: { orient: 'vertical', left: 'left' },
    series: [{
      name: '病害类型',
      type: 'pie',
      radius: '60%',
      data: Object.entries(typeStats).map(([name, value]) => ({ name, value })),
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  })
}

const initSeverityChart = () => {
  if (!severityChartRef.value) return
  const chart = echarts.init(severityChartRef.value)
  
  const severityStats = store.statistics.defectsBySeverity
  
  chart.setOption({
    tooltip: { trigger: 'item' },
    series: [{
      name: '严重程度',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: { show: false, position: 'center' },
      emphasis: {
        label: { show: true, fontSize: 18, fontWeight: 'bold' }
      },
      data: [
        { name: '低', value: severityStats.low || 0, itemStyle: { color: '#67C23A' } },
        { name: '中', value: severityStats.medium || 0, itemStyle: { color: '#E6A23C' } },
        { name: '高', value: severityStats.high || 0, itemStyle: { color: '#F56C6C' } },
        { name: '严重', value: severityStats.critical || 0, itemStyle: { color: '#909399' } }
      ]
    }]
  })
}

const initRoadRankChart = () => {
  if (!roadRankChartRef.value) return
  const chart = echarts.init(roadRankChartRef.value)
  
  const top5 = roadStats.value.slice(0, 5)
  
  chart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value' },
    yAxis: {
      type: 'category',
      data: top5.map(r => r.roadName).reverse()
    },
    series: [{
      name: '病害数量',
      type: 'bar',
      data: top5.map(r => r.totalDefects).reverse(),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#83bff6' },
          { offset: 1, color: '#188df0' }
        ]),
        borderRadius: [0, 4, 4, 0]
      }
    }]
  })
}

const initWorkOrderChart = () => {
  if (!workOrderChartRef.value) return
  const chart = echarts.init(workOrderChartRef.value)
  
  const pending = store.workOrders.filter(w => w.status === 'pending').length
  const inProgress = store.workOrders.filter(w => w.status === 'in_progress').length
  const completed = store.workOrders.filter(w => w.status === 'completed').length
  
  chart.setOption({
    tooltip: { trigger: 'item' },
    series: [{
      name: '工单状态',
      type: 'pie',
      radius: ['45%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: { show: false, position: 'center' },
      emphasis: {
        label: { show: true, fontSize: 16, fontWeight: 'bold' }
      },
      data: [
        { name: '待处理', value: pending, itemStyle: { color: '#909399' } },
        { name: '进行中', value: inProgress, itemStyle: { color: '#E6A23C' } },
        { name: '已完成', value: completed, itemStyle: { color: '#67C23A' } }
      ]
    }]
  })
}

const initCostChart = () => {
  if (!costChartRef.value) return
  const chart = echarts.init(costChartRef.value)
  
  const costByType = store.defects.reduce((acc, d) => {
    const cost = d.status === 'completed' ? Math.random() * 3000 + 2000 : 0
    acc[d.type] = (acc[d.type] || 0) + cost
    return acc
  }, {} as Record<string, number>)
  
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: Object.keys(costByType)
    },
    yAxis: { type: 'value', name: '费用 (元)' },
    series: [{
      data: Object.values(costByType).map(v => Math.round(v)),
      type: 'bar',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#f093fb' },
          { offset: 1, color: '#f5576c' }
        ]),
        borderRadius: [4, 4, 0, 0]
      }
    }]
  })
}

const initWorkerChart = () => {
  if (!workerChartRef.value) return
  const chart = echarts.init(workerChartRef.value)
  
  const workerStats = store.defects.reduce((acc, d) => {
    if (d.assignedTo) {
      acc[d.assignedTo] = (acc[d.assignedTo] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)
  
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: Object.keys(workerStats)
    },
    yAxis: { type: 'value', name: '处理数量' },
    series: [{
      data: Object.values(workerStats),
      type: 'bar',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#4facfe' },
          { offset: 1, color: '#00f2fe' }
        ]),
        borderRadius: [4, 4, 0, 0]
      }
    }]
  })
}

const exportReport = () => {
  ElMessage.success('报表导出中...')
  console.log('导出报表', roadStats.value)
}

const printReport = () => {
  window.print()
}

onMounted(() => {
  initCharts()
  window.addEventListener('resize', () => {
    echarts.getInstanceByDom(trendChartRef.value!)?.resize()
    echarts.getInstanceByDom(typeChartRef.value!)?.resize()
    echarts.getInstanceByDom(severityChartRef.value!)?.resize()
    echarts.getInstanceByDom(roadRankChartRef.value!)?.resize()
    echarts.getInstanceByDom(workOrderChartRef.value!)?.resize()
    echarts.getInstanceByDom(costChartRef.value!)?.resize()
    echarts.getInstanceByDom(workerChartRef.value!)?.resize()
  })
})
</script>

<style scoped>
.statistics-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.filter-card {
  padding: 16px;
}

.filter-header {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.filter-title {
  font-weight: 600;
  font-size: 16px;
  color: #303133;
}

.metrics-row {
  margin-bottom: 10px;
}

.metric-card {
  padding: 24px;
}

.metric-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.metric-label {
  font-size: 14px;
  color: #909399;
}

.metric-value {
  font-size: 36px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
  margin-bottom: 12px;
}

.metric-value small {
  font-size: 14px;
  font-weight: 400;
  color: #909399;
  margin-left: 4px;
}

.metric-trend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #F56C6C;
}

.metric-trend.success {
  color: #67C23A;
}

.trend-up {
  color: #F56C6C;
}

.trend-down {
  color: #67C23A;
}

.charts-row {
  margin-bottom: 10px;
}

.chart-card {
  height: 380px;
}

.chart {
  height: 320px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.table-card {
  flex: 1;
}
</style>
