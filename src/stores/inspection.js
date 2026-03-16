import { defineStore } from 'pinia'
import axios from 'axios'

const API_BASE = '/api'

export const useInspectionStore = defineStore('inspection', () => {
  // State
  const defects = ref([])
  const workOrders = ref([])
  const loading = ref(false)

  // 获取病害列表
  async function fetchDefects(params = {}) {
    try {
      loading.value = true
      const response = await axios.get(`${API_BASE}/defects`, { params })
      defects.value = response.data
      return response.data
    } catch (error) {
      console.error('获取病害列表失败:', error)
      return []
    } finally {
      loading.value = false
    }
  }

  // 添加病害
  async function addDefect(defectData) {
    try {
      const response = await axios.post(`${API_BASE}/defects`, defectData)
      defects.value.unshift(response.data)
      return response.data
    } catch (error) {
      console.error('添加病害失败:', error)
      throw error
    }
  }

  // 更新病害状态
  async function updateDefectStatus(id, status, assignee) {
    try {
      const response = await axios.put(`${API_BASE}/defects/${id}`, { status, assignedTo: assignee })
      const index = defects.value.findIndex(d => d.id === id)
      if (index !== -1) {
        defects.value[index] = response.data
      }
      return response.data
    } catch (error) {
      console.error('更新病害状态失败:', error)
      throw error
    }
  }

  // 获取工单列表
  async function fetchWorkOrders(params = {}) {
    try {
      loading.value = true
      const response = await axios.get(`${API_BASE}/workorders`, { params })
      workOrders.value = response.data
      return response.data
    } catch (error) {
      console.error('获取工单列表失败:', error)
      return []
    } finally {
      loading.value = false
    }
  }

  // 创建工单
  async function createWorkOrder(defectIds, assignee, priority, dueDate, notes) {
    try {
      const response = await axios.post(`${API_BASE}/workorders`, {
        defectIds,
        assignee,
        priority,
        dueDate,
        notes
      })
      workOrders.value.unshift(response.data)
      return response.data
    } catch (error) {
      console.error('创建工单失败:', error)
      throw error
    }
  }

  // 更新工单状态
  async function updateWorkOrderStatus(id, status) {
    try {
      const response = await axios.put(`${API_BASE}/workorders/${id}`, { status })
      const index = workOrders.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workOrders.value[index] = response.data
      }
      return response.data
    } catch (error) {
      console.error('更新工单状态失败:', error)
      throw error
    }
  }

  // 获取统计数据
  async function fetchStatistics() {
    try {
      const [defects, workOrders] = await Promise.all([
        fetchDefects(),
        fetchWorkOrders()
      ])
      
      return {
        totalDefects: defects.length,
        pendingDefects: defects.filter(d => d.status === 'pending').length,
        completedDefects: defects.filter(d => d.status === 'completed').length,
        totalWorkOrders: workOrders.length,
        pendingWorkOrders: workOrders.filter(w => w.status === 'pending').length,
        completedWorkOrders: workOrders.filter(w => w.status === 'completed').length
      }
    } catch (error) {
      console.error('获取统计数据失败:', error)
      return {}
    }
  }

  return {
    defects,
    workOrders,
    loading,
    fetchDefects,
    addDefect,
    updateDefectStatus,
    fetchWorkOrders,
    createWorkOrder,
    updateWorkOrderStatus,
    fetchStatistics
  }
})
