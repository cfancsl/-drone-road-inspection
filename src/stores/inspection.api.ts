// API 驱动的 Store - 替代模拟数据
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 请求拦截器 - 添加 Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ==================== 数据结构 ====================

export interface Defect {
  id: string
  type: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  roadCode: string
  roadName: string
  mileage: number
  location: { lat: number; lng: number }
  description: string
  area: number
  length: number
  width: number
  images: string[]
  status: 'pending' | 'dispatched' | 'accepted' | 'in_progress' | 'submitted' | 'completed'
  assignedTo?: string
  createdAt: string
  completedAt?: string
}

export interface WorkOrder {
  id: string
  defectIds: string[]
  assignee: string
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  status: string
  priority: 'low' | 'medium' | 'high'
  createdAt: string
  dueDate: string
  completedAt?: string
  notes: string
  totalArea?: number
  settlementStatus?: string
}

export interface Inspection {
  id: string
  droneId: string
  inspectionTime: string
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  distance: number
  duration: number
  defectCount: number
  hasVideo: boolean
  status: string
  trajectory?: any
  notes?: string
}

export interface AIProblem {
  id: string
  inspectionId?: string
  type: string
  roadCode: string
  roadName: string
  mileage: number
  locationLat: number
  locationLng: number
  confidence: number
  status: 'pending' | 'confirmed' | 'rejected'
  description: string
  area: number
  length: number
  width: number
  suggestedSeverity: string
  images: string[]
  reviewComment?: string
  defectId?: string
  detectTime: string
}

export interface Settlement {
  id: string
  settlementNo: string
  contractorId: string
  contractorName: string
  contractorType: string
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  workOrderIds: string[]
  totalQuantity: number
  unitPrice: number
  totalAmount: number
  paidAmount: number
  unpaidAmount: number
  status: 'unpaid' | 'partial' | 'completed'
  createdAt: string
  paidAt?: string
  notes?: string
}

// ==================== Store ====================

export const useInspectionStore = defineStore('inspection', () => {
  // 数据状态
  const defects = ref<Defect[]>([])
  const workOrders = ref<WorkOrder[]>([])
  const inspections = ref<Inspection[]>([])
  const aiProblems = ref<AIProblem[]>([])
  const settlements = ref<Settlement[]>([])
  
  // 加载状态
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ==================== 计算属性 ====================
  
  const pendingDefects = computed(() => 
    defects.value.filter(d => d.status === 'pending')
  )

  const activeWorkOrders = computed(() => 
    workOrders.value.filter(w => ['dispatched', 'accepted', 'in_progress'].includes(w.status))
  )

  const completionRate = computed(() => {
    const total = defects.value.length
    if (total === 0) return 0
    const completed = defects.value.filter(d => d.status === 'completed').length
    return Math.round((completed / total) * 100)
  })

  const statistics = computed(() => {
    const stats = {
      totalDefects: defects.value.length,
      pendingDefects: pendingDefects.value.length,
      activeWorkOrders: activeWorkOrders.value.length,
      completionRate: completionRate.value,
      defectsByType: {} as Record<string, number>,
      defectsBySeverity: {} as Record<string, number>,
      defectsByStatus: {} as Record<string, number>,
      totalSettlementAmount: settlements.value.reduce((sum, s) => sum + s.totalAmount, 0),
      unpaidAmount: settlements.value.reduce((sum, s) => sum + s.unpaidAmount, 0)
    }

    // 按类型统计
    defects.value.forEach(d => {
      stats.defectsByType[d.type] = (stats.defectsByType[d.type] || 0) + 1
    })

    // 按严重程度统计
    defects.value.forEach(d => {
      stats.defectsBySeverity[d.severity] = (stats.defectsBySeverity[d.severity] || 0) + 1
    })

    // 按状态统计
    defects.value.forEach(d => {
      stats.defectsByStatus[d.status] = (stats.defectsByStatus[d.status] || 0) + 1
    })

    return stats
  })

  // ==================== API 方法 ====================

  // 获取病害列表
  async function fetchDefects(params?: any) {
    loading.value = true
    error.value = null
    try {
      const response = await api.get('/defects', { params })
      defects.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.message
      console.error('获取病害列表失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  // 获取工单列表
  async function fetchWorkOrders(params?: any) {
    loading.value = true
    error.value = null
    try {
      const response = await api.get('/workorders', { params })
      workOrders.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.message
      console.error('获取工单列表失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  // 获取巡检记录
  async function fetchInspections(params?: any) {
    loading.value = true
    error.value = null
    try {
      const response = await api.get('/inspections', { params })
      inspections.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.message
      console.error('获取巡检记录失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  // 获取 AI 识别问题
  async function fetchAIProblems(params?: any) {
    loading.value = true
    error.value = null
    try {
      const response = await api.get('/ai-problems', { params })
      aiProblems.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.message
      console.error('获取 AI 问题列表失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  // 获取结算单列表
  async function fetchSettlements(params?: any) {
    loading.value = true
    error.value = null
    try {
      const response = await api.get('/settlements', { params })
      settlements.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.message
      console.error('获取结算单列表失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  // 创建病害
  async function createDefect(data: Partial<Defect>) {
    try {
      const response = await api.post('/defects', data)
      defects.value.unshift(response.data)
      return response.data
    } catch (err: any) {
      console.error('创建病害失败:', err)
      throw err
    }
  }

  // 更新病害状态
  async function updateDefectStatus(id: string, status: string) {
    try {
      const response = await api.put(`/defects/${id}`, { status })
      const index = defects.value.findIndex(d => d.id === id)
      if (index !== -1) {
        defects.value[index] = response.data
      }
      return response.data
    } catch (err: any) {
      console.error('更新病害状态失败:', err)
      throw err
    }
  }

  // 创建工单
  async function createWorkOrder(data: Partial<WorkOrder>) {
    try {
      const response = await api.post('/workorders', data)
      workOrders.value.unshift(response.data)
      return response.data
    } catch (err: any) {
      console.error('创建工单失败:', err)
      throw err
    }
  }

  // 更新工单状态
  async function updateWorkOrderStatus(id: string, status: string, extraData?: any) {
    try {
      const response = await api.put(`/workorders/${id}`, { status, ...extraData })
      const index = workOrders.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workOrders.value[index] = response.data
      }
      return response.data
    } catch (err: any) {
      console.error('更新工单状态失败:', err)
      throw err
    }
  }

  // 接收工单
  async function acceptWorkOrder(id: string) {
    try {
      const response = await api.post(`/workorders/${id}/accept`)
      const index = workOrders.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workOrders.value[index] = response.data.workOrder
      }
      return response.data
    } catch (err: any) {
      console.error('接收工单失败:', err)
      throw err
    }
  }

  // 开始施工
  async function startWorkOrder(id: string) {
    try {
      const response = await api.post(`/workorders/${id}/start`)
      const index = workOrders.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workOrders.value[index] = response.data.workOrder
      }
      return response.data
    } catch (err: any) {
      console.error('开始施工失败:', err)
      throw err
    }
  }

  // 提交施工记录
  async function submitWorkOrder(id: string, data: any) {
    try {
      const response = await api.post(`/workorders/${id}/submit`, data)
      const index = workOrders.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workOrders.value[index] = response.data.workOrder
      }
      return response.data
    } catch (err: any) {
      console.error('提交施工记录失败:', err)
      throw err
    }
  }

  // 验收工单
  async function approveWorkOrder(id: string, approved: boolean, notes?: string) {
    try {
      const response = await api.post(`/workorders/${id}/approve`, { approved, notes })
      const index = workOrders.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workOrders.value[index] = response.data.workOrder
      }
      return response.data
    } catch (err: any) {
      console.error('验收工单失败:', err)
      throw err
    }
  }

  // 复核 AI 问题
  async function reviewAIProblem(id: string, status: string, comment?: string, defectId?: string) {
    try {
      const response = await api.put(`/ai-problems/${id}/review`, {
        status,
        reviewComment: comment,
        defectId
      })
      const index = aiProblems.value.findIndex(p => p.id === id)
      if (index !== -1) {
        aiProblems.value[index] = response.data
      }
      return response.data
    } catch (err: any) {
      console.error('复核 AI 问题失败:', err)
      throw err
    }
  }

  // 创建结算单
  async function createSettlement(data: Partial<Settlement>) {
    try {
      const response = await api.post('/settlements', data)
      settlements.value.unshift(response.data)
      return response.data
    } catch (err: any) {
      console.error('创建结算单失败:', err)
      throw err
    }
  }

  // 初始化加载所有数据
  async function initialize() {
    try {
      await Promise.all([
        fetchDefects(),
        fetchWorkOrders(),
        fetchInspections(),
        fetchAIProblems(),
        fetchSettlements()
      ])
    } catch (err) {
      console.error('初始化数据失败:', err)
    }
  }

  return {
    // 状态
    defects,
    workOrders,
    inspections,
    aiProblems,
    settlements,
    loading,
    error,
    
    // 计算属性
    pendingDefects,
    activeWorkOrders,
    completionRate,
    statistics,
    
    // 方法
    fetchDefects,
    fetchWorkOrders,
    fetchInspections,
    fetchAIProblems,
    fetchSettlements,
    createDefect,
    updateDefectStatus,
    createWorkOrder,
    updateWorkOrderStatus,
    acceptWorkOrder,
    startWorkOrder,
    submitWorkOrder,
    approveWorkOrder,
    reviewAIProblem,
    createSettlement,
    initialize
  }
})
