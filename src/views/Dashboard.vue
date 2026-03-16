<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
            <el-icon :size="32"><Warning /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ store.statistics.totalDefects }}</div>
            <div class="stat-label">病害总数</div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
            <el-icon :size="32"><Clock /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ store.pendingDefects.length }}</div>
            <div class="stat-label">待处理</div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
            <el-icon :size="32"><Tickets /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ store.activeWorkOrders.length }}</div>
            <div class="stat-label">进行中工单</div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
            <el-icon :size="32"><CircleCheck /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ store.completionRate }}%</div>
            <div class="stat-label">修复完成率</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>病害类型分布</span>
            </div>
          </template>
          <div ref="typeChartRef" class="chart"></div>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>病害严重程度</span>
            </div>
          </template>
          <div ref="severityChartRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 待处理病害列表 -->
    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>待处理病害</span>
          <el-button type="primary" @click="$router.push('/defect')">查看全部</el-button>
        </div>
      </template>
      <el-table :data="store.pendingDefects.slice(0, 5)" style="width: 100%">
        <el-table-column prop="id" label="编号" width="100" />
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="severity" label="严重程度" width="100">
          <template #default="{ row }">
            <el-tag :type="severityType(row.severity)">{{ severityText(row.severity) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="location.roadName" label="位置" />
        <el-table-column prop="location.mileage" label="里程桩号" width="120" />
        <el-table-column prop="createdAt" label="发现时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useInspectionStore } from '../stores/inspection'
import * as echarts from 'echarts'
import dayjs from 'dayjs'

const store = useInspectionStore()
const typeChartRef = ref<HTMLElement>()
const severityChartRef = ref<HTMLElement>()

const severityType = (severity: string) => {
  const map: Record<string, any> = {
    low: 'success',
    medium: 'warning',
    high: 'danger',
    critical: 'danger'
  }
  return map[severity] || 'info'
}

const severityText = (severity: string) => {
  const map: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    critical: '严重'
  }
  return map[severity] || severity
}

const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const initCharts = () => {
  // 病害类型分布图
  if (typeChartRef.value) {
    const chart = echarts.init(typeChartRef.value)
    const stats = store.statistics.defectsByType
    chart.setOption({
      tooltip: { trigger: 'item' },
      legend: { top: '5%', left: 'center' },
      series: [{
        name: '病害类型',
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
          label: { show: true, fontSize: 20, fontWeight: 'bold' }
        },
        data: Object.entries(stats).map(([name, value]) => ({ name, value }))
      }]
    })
  }

  // 严重程度分布图
  if (severityChartRef.value) {
    const chart = echarts.init(severityChartRef.value)
    const stats = store.statistics.defectsBySeverity
    chart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: ['低', '中', '高', '严重']
      },
      yAxis: { type: 'value' },
      series: [{
        data: [
          stats.low || 0,
          stats.medium || 0,
          stats.high || 0,
          stats.critical || 0
        ],
        type: 'bar',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#83bff6' },
            { offset: 1, color: '#188df0' }
          ])
        }
      }]
    })
  }
}

onMounted(() => {
  initCharts()
  window.addEventListener('resize', () => {
    echarts.getInstanceByDom(typeChartRef.value!)?.resize()
    echarts.getInstanceByDom(severityChartRef.value!)?.resize()
  })
})

watch(() => store.defects.length, () => {
  initCharts()
})
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-cards {
  margin-bottom: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px;
}

.stat-icon {
  width: 80px;
  height: 80px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.charts-row {
  margin-bottom: 20px;
}

.chart-card {
  height: 400px;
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

.table-card {
  flex: 1;
}
</style>
