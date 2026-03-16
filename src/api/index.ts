import axios from 'axios'
import type { Defect, WorkOrder, Trajectory } from '../stores/inspection'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const inspectionApi = {
  // 病害相关
  getDefects(params?: any) {
    return api.get<any[]>('/defects', { params })
  },
  
  getDefect(id: string) {
    return api.get<Defect>(`/defects/${id}`)
  },
  
  createDefect(data: Partial<Defect>) {
    return api.post<Defect>('/defects', data)
  },
  
  updateDefect(id: string, data: Partial<Defect>) {
    return api.put<Defect>(`/defects/${id}`, data)
  },
  
  deleteDefect(id: string) {
    return api.delete(`/defects/${id}`)
  },
  
  // 工单相关
  getWorkOrders(params?: any) {
    return api.get<WorkOrder[]>('/workorders', { params })
  },
  
  createWorkOrder(data: Partial<WorkOrder>) {
    return api.post<WorkOrder>('/workorders', data)
  },
  
  updateWorkOrder(id: string, data: Partial<WorkOrder>) {
    return api.put<WorkOrder>(`/workorders/${id}`, data)
  },
  
  // 轨迹相关
  getTrajectories(params?: any) {
    return api.get<Trajectory[]>('/trajectories', { params })
  },
  
  getTrajectory(id: string) {
    return api.get<Trajectory>(`/trajectories/${id}`)
  },
  
  // 统计相关
  getStatistics(params?: any) {
    return api.get('/statistics', { params })
  },
  
  exportLedger(params?: any) {
    return api.get('/ledger/export', { params, responseType: 'blob' })
  },
  
  // 文件上传
  uploadImage(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

export default api
