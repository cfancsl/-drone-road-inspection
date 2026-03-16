import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// ==================== 基础数据结构 ====================

/**
 * 路线信息 - 公路管理的核心
 */
export interface Road {
  roadCode: string  // 路线编码：G56、G60、S11 等
  roadName: string  // 路线名称：杭瑞高速、沪昆高速等
  fullName: string  // 完整名称：G56 杭瑞高速
  startMileage: number  // 起点桩号
  endMileage: number  // 终点桩号
  totalLength: number  // 总长度 (km)
  region: string  // 所属地区
}

/**
 * 路段信息 - 用于划分养护责任
 */
export interface RoadSection {
  id: string
  roadCode: string  // 路线编码
  roadName: string  // 路线名称
  startMileage: number  // 起点桩号
  endMileage: number  // 终点桩号
  length: number  // 路段长度 (km)
}

/**
 * 养护单位/个人
 */
export interface Contractor {
  id: string
  name: string  // 单位名称或个人姓名
  type: 'company' | 'individual'  // 公司/个人
  contactPerson: string  // 联系人
  phone: string  // 联系电话
  roads: RoadSection[]  // 负责路段
}

/**
 * 病害 - 公路病害
 */
export interface Defect {
  id: string
  type: string  // 病害类型：裂缝、坑槽等
  severity: 'low' | 'medium' | 'high' | 'critical'  // 严重程度
  // 位置信息 - 公路管理核心
  roadCode: string  // 路线编码
  roadName: string  // 路线名称
  mileage: number  // 桩号
  location: {  // GPS 坐标（用于地图显示）
    lat: number
    lng: number
  }
  // 病害信息
  description: string
  area: number  // 面积 (m²)
  length: number  // 长度 (m)
  width: number  // 宽度 (mm)
  images: string[]  // 照片
  // 状态
  status: 'pending' | 'dispatched' | 'accepted' | 'in_progress' | 'submitted' | 'completed'
  assignedTo?: string  // 处理人/单位
  createdAt: string
  completedAt?: string
}

/**
 * 工单/任务单
 */
export interface WorkOrder {
  id: string
  defectIds: string[]  // 关联病害
  assignee: string  // 处理人/单位
  // 路线信息
  roadCode: string  // 路线编码
  roadName: string  // 路线名称
  startMileage: number  // 起点桩号
  endMileage: number  // 止点桩号
  // 工单信息
  status: 'pending' | 'dispatched' | 'accepted' | 'in_progress' | 'submitted' | 'completed'
  priority: 'low' | 'medium' | 'high'
  createdAt: string
  dueDate: string
  completedAt?: string
  notes: string
  // 施工信息
  beforeImages?: string[]
  afterImages?: string[]
  repairDescription?: string
  // 结算信息
  totalArea?: number  // 总面积
  settlementStatus?: 'unsettled' | 'partial' | 'settled'
  settledAmount?: number
}

/**
 * 巡查航线
 */
export interface FlightPlan {
  id: string
  name: string  // 航线名称
  // 路线信息
  roadCode: string  // 路线编码
  roadName: string  // 路线名称
  startMileage: number  // 起点桩号
  endMileage: number  // 止点桩号
  // 航线信息
  waypoints: Array<{
    lat: number
    lng: number
    altitude: number
    mileage?: number  // 对应桩号
  }>
  distance: number  // 距离 (km)
  duration: number  // 预计时长 (分钟)
  status: 'pending' | 'active' | 'completed'
  createdAt: string
}

/**
 * 验收单
 */
export interface AcceptanceOrder {
  id: string
  acceptanceNo: string  // 验收单号
  workOrderId: string  // 关联工单
  // 路线信息
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  // 验收信息
  inspector: string  // 验收人
  inspectDate: string  // 验收日期
  result: 'passed' | 'rejected' | 'conditional'  // 验收结果
  defects: Defect[]  // 验收的病害
  quantity: number  // 验收工程量
  notes: string
  images: string[]  // 验收照片
}

/**
 * 结算单
 */
export interface Settlement {
  id: string
  settlementNo: string  // 结算单号
  contractor: string  // 结算单位/个人
  contractorType: 'company' | 'individual'
  // 路线信息
  roadCode: string
  roadName: string
  startMileage: number
  endMileage: number
  // 工单信息
  workOrderIds: string[]
  // 结算信息
  totalQuantity: number  // 总结算工程量 (m²)
  unitPrice: number  // 单价 (元/m²)
  totalAmount: number  // 结算总金额
  paidAmount: number  // 已支付
  unpaidAmount: number  // 未支付
  status: 'unpaid' | 'partial' | 'completed'
  settlementDate: string
  paymentDate?: string
  createdAt: string
  notes: string
}

// ==================== Store ====================

export const useInspectionStore = defineStore('inspection', () => {
  // State
  const defects = ref<Defect[]>([])
  const workOrders = ref<WorkOrder[]>([])
  const flightPlans = ref<FlightPlan[]>([])
  const acceptanceOrders = ref<AcceptanceOrder[]>([])
  const settlements = ref<Settlement[]>([])
  const selectedDefect = ref<Defect | null>(null)
  const selectedWorkOrder = ref<WorkOrder | null>(null)

  // 路线基础数据
  const roads = ref<Road[]>([
    {
      roadCode: 'G56',
      roadName: '杭瑞高速',
      fullName: 'G56 杭瑞高速',
      startMileage: 0,
      endMileage: 500,
      totalLength: 500,
      region: '云南'
    },
    {
      roadCode: 'G60',
      roadName: '沪昆高速',
      fullName: 'G60 沪昆高速',
      startMileage: 0,
      endMileage: 400,
      totalLength: 400,
      region: '云南'
    },
    {
      roadCode: 'G85',
      roadName: '银昆高速',
      fullName: 'G85 银昆高速',
      startMileage: 0,
      endMileage: 450,
      totalLength: 450,
      region: '云南'
    },
    {
      roadCode: 'S11',
      roadName: '昆明绕城',
      fullName: 'S11 昆明绕城高速',
      startMileage: 0,
      endMileage: 200,
      totalLength: 200,
      region: '昆明'
    }
  ])

  // 养护单位数据
  const contractors = ref<Contractor[]>([
    {
      id: 'C001',
      name: '云南路桥股份有限公司',
      type: 'company',
      contactPerson: '张经理',
      phone: '0871-68888888',
      roads: [
        { id: 'S001', roadCode: 'G56', roadName: 'G56 杭瑞高速', startMileage: 0, endMileage: 200, length: 200 },
        { id: 'S002', roadCode: 'G85', roadName: 'G85 银昆高速', startMileage: 0, endMileage: 150, length: 150 }
      ]
    },
    {
      id: 'C002',
      name: '昆明公路工程有限公司',
      type: 'company',
      contactPerson: '李总',
      phone: '0871-67777777',
      roads: [
        { id: 'S003', roadCode: 'G60', roadName: 'G60 沪昆高速', startMileage: 0, endMileage: 180, length: 180 },
        { id: 'S004', roadCode: 'S11', roadName: 'S11 昆明绕城', startMileage: 0, endMileage: 100, length: 100 }
      ]
    },
    {
      id: 'C003',
      name: '大理道路养护中心',
      type: 'company',
      contactPerson: '王主任',
      phone: '0872-26666666',
      roads: [
        { id: 'S005', roadCode: 'G56', roadName: 'G56 杭瑞高速', startMileage: 200, endMileage: 400, length: 200 },
        { id: 'S006', roadCode: 'G85', roadName: 'G85 银昆高速', startMileage: 150, endMileage: 300, length: 150 }
      ]
    },
    {
      id: 'C004',
      name: '张三',
      type: 'individual',
      contactPerson: '张三',
      phone: '13888888888',
      roads: [
        { id: 'S007', roadCode: 'G60', roadName: 'G60 沪昆高速', startMileage: 180, endMileage: 250, length: 70 }
      ]
    },
    {
      id: 'C005',
      name: '李四',
      type: 'individual',
      contactPerson: '李四',
      phone: '13999999999',
      roads: [
        { id: 'S008', roadCode: 'S11', roadName: 'S11 昆明绕城', startMileage: 100, endMileage: 200, length: 100 }
      ]
    },
    {
      id: 'C006',
      name: '王五',
      type: 'individual',
      contactPerson: '王五',
      phone: '13777777777',
      roads: [
        { id: 'S009', roadCode: 'G85', roadName: 'G85 银昆高速', startMileage: 300, endMileage: 450, length: 150 }
      ]
    }
  ])

  // Computed
  const pendingDefects = computed(() => defects.value.filter(d => d.status === 'pending'))
  const activeWorkOrders = computed(() => workOrders.value.filter(w => w.status !== 'completed'))
  const completionRate = computed(() => {
    if (defects.value.length === 0) return 0
    const completed = defects.value.filter(d => d.status === 'completed').length
    return Math.round((completed / defects.value.length) * 100)
  })

  const statistics = computed(() => ({
    totalDefects: defects.value.length,
    defectsByType: defects.value.reduce((acc, d) => {
      acc[d.type] = (acc[d.type] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    defectsBySeverity: defects.value.reduce((acc, d) => {
      acc[d.severity] = (acc[d.severity] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    workOrdersCompleted: workOrders.value.filter(w => w.status === 'completed').length,
    repairRate: completionRate.value,
    avgRepairTime: 48
  }))

  // Actions
  function addDefect(defect: Omit<Defect, 'id' | 'status' | 'createdAt'>) {
    const newDefect: Defect = {
      ...defect,
      id: `DEF-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    }
    defects.value.push(newDefect)
    return newDefect
  }

  function updateDefectStatus(id: string, status: Defect['status'], assignee?: string) {
    const defect = defects.value.find(d => d.id === id)
    if (defect) {
      defect.status = status
      if (assignee) defect.assignedTo = assignee
      if (status === 'completed') defect.completedAt = new Date().toISOString()
    }
  }

  function createWorkOrder(defectIds: string[], assignee: string, priority: WorkOrder['priority'], dueDate: string) {
    // 从病害中提取路线信息
    const defectsWithLocation = defectIds.map(id => defects.value.find(d => d.id === id)).filter(Boolean) as Defect[]
    
    if (defectsWithLocation.length === 0) return

    // 计算路线范围
    const roadCode = defectsWithLocation[0].roadCode
    const roadName = defectsWithLocation[0].roadName
    const mileages = defectsWithLocation.map(d => d.mileage)
    const startMileage = Math.min(...mileages)
    const endMileage = Math.max(...mileages)
    const totalArea = defectsWithLocation.reduce((sum, d) => sum + (d.area || 0), 0)

    const workOrder: WorkOrder = {
      id: `WO-${Date.now()}`,
      defectIds,
      assignee,
      roadCode,
      roadName,
      startMileage,
      endMileage,
      status: 'dispatched',
      priority,
      createdAt: new Date().toISOString(),
      dueDate,
      notes: '',
      totalArea,
      settlementStatus: 'unsettled'
    }
    workOrders.value.push(workOrder)

    // 更新病害状态
    defectIds.forEach(id => {
      updateDefectStatus(id, 'dispatched', assignee)
    })

    return workOrder
  }

  function updateWorkOrderStatus(id: string, status: WorkOrder['status']) {
    const workOrder = workOrders.value.find(w => w.id === id)
    if (workOrder) {
      workOrder.status = status
      if (status === 'completed') {
        workOrder.completedAt = new Date().toISOString()
        workOrder.defectIds.forEach(defectId => {
          updateDefectStatus(defectId, 'completed')
        })
      }
    }
  }

  // 根据病害位置匹配养护单位
  function matchContractors(defects: Defect[]): Contractor[] {
    if (defects.length === 0) return []
    
    const matchedContractors: Contractor[] = []
    
    defects.forEach(defect => {
      contractors.value.forEach(contractor => {
        const isMatch = contractor.roads.some(road => 
          road.roadCode === defect.roadCode && 
          defect.mileage >= road.startMileage && 
          defect.mileage <= road.endMileage
        )
        
        if (isMatch && !matchedContractors.find(c => c.id === contractor.id)) {
          matchedContractors.push(contractor)
        }
      })
    })
    
    return matchedContractors
  }

  // 格式化位置显示
  function formatLocation(roadCode: string, roadName: string, mileage: number): string {
    return `${roadCode} ${roadName} K${mileage.toFixed(1)}`
  }

  // 格式化桩号范围
  function formatMileageRange(start: number, end: number): string {
    return `K${start.toFixed(1)} - K${end.toFixed(1)}`
  }

  // Load mock data
  function loadMockData() {
    const roadData = [
      { roadCode: 'G56', roadName: 'G56 杭瑞高速', baseLat: 25.040609, baseLng: 102.712251 },
      { roadCode: 'G60', roadName: 'G60 沪昆高速', baseLat: 25.486369, baseLng: 103.796449 },
      { roadCode: 'G85', roadName: 'G85 银昆高速', baseLat: 25.606469, baseLng: 100.267634 },
      { roadCode: 'S11', roadName: 'S11 昆明绕城', baseLat: 25.077219, baseLng: 102.666992 }
    ]

    const defectTypes = ['裂缝', '坑槽', '车辙', '剥落', '沉陷', '拥包']
    const severities: Array<'low' | 'medium' | 'high' | 'critical'> = ['low', 'medium', 'high', 'critical']
    const statuses: Array<'pending' | 'dispatched' | 'accepted' | 'in_progress' | 'submitted' | 'completed'> = 
      ['pending', 'dispatched', 'accepted', 'in_progress', 'submitted', 'completed']

    // 病害照片 URL（使用 Picsum 随机图片）
    const defectPhotos: Record<string, string[]> = {
      '裂缝': [
        'https://picsum.photos/seed/crack1/400/300',
        'https://picsum.photos/seed/crack2/400/300',
        'https://picsum.photos/seed/crack3/400/300'
      ],
      '坑槽': [
        'https://picsum.photos/seed/pothole1/400/300',
        'https://picsum.photos/seed/pothole2/400/300',
        'https://picsum.photos/seed/pothole3/400/300'
      ],
      '车辙': [
        'https://picsum.photos/seed/rut1/400/300',
        'https://picsum.photos/seed/rut2/400/300',
        'https://picsum.photos/seed/rut3/400/300'
      ],
      '剥落': [
        'https://picsum.photos/seed/spall1/400/300',
        'https://picsum.photos/seed/spall2/400/300',
        'https://picsum.photos/seed/spall3/400/300'
      ],
      '沉陷': [
        'https://picsum.photos/seed/sink1/400/300',
        'https://picsum.photos/seed/sink2/400/300',
        'https://picsum.photos/seed/sink3/400/300'
      ],
      '拥包': [
        'https://picsum.photos/seed/bump1/400/300',
        'https://picsum.photos/seed/bump2/400/300',
        'https://picsum.photos/seed/bump3/400/300'
      ]
    }

    defects.value = Array.from({ length: 20 }, (_, i) => {
      const road = roadData[Math.floor(Math.random() * roadData.length)]
      const type = defectTypes[Math.floor(Math.random() * defectTypes.length)]
      const severity = severities[Math.floor(Math.random() * severities.length)]
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      const mileage = Math.floor(Math.random() * 200) + Math.random()
      
      let area = 0
      let length = Math.floor(Math.random() * 5) + 1
      let width = Math.floor(Math.random() * 10) + 1
      switch (type) {
        case '裂缝': area = length * width * 0.1; break
        case '坑槽': area = Math.PI * Math.pow(width / 2, 2); break
        case '车辙': area = length * width * 0.5; break
        default: area = length * width * 0.8
      }

      // 为每个病害生成 2-4 张照片
      const typePhotos = defectPhotos[type] || defectPhotos['裂缝']
      const photoCount = Math.floor(Math.random() * 3) + 2
      const images = []
      for (let j = 0; j < photoCount; j++) {
        images.push(typePhotos[j % typePhotos.length])
      }

      return {
        id: `DEF-${String(i + 1).padStart(3, '0')}`,
        type,
        severity,
        roadCode: road.roadCode,
        roadName: road.roadName,
        mileage: parseFloat(mileage.toFixed(1)),
        location: {
          lat: road.baseLat + (Math.random() - 0.5) * 0.05,
          lng: road.baseLng + (Math.random() - 0.5) * 0.05
        },
        description: `${type}，长度约${length}米，宽度${width}mm，面积约${area.toFixed(2)}平方米`,
        images,
        area: parseFloat(area.toFixed(2)),
        length,
        width,
        status,
        assignedTo: status !== 'pending' ? ['云南路桥股份有限公司', '昆明公路工程有限公司', '张三'][Math.floor(Math.random() * 3)] : undefined,
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 10) * 24 * 60 * 60 * 1000).toISOString(),
        completedAt: status === 'completed' ? new Date().toISOString() : undefined
      }
    })

    // 工单数据
    workOrders.value = [
      {
        id: 'WO-001',
        defectIds: ['DEF-001'],
        assignee: '云南路桥股份有限公司',
        roadCode: 'G56',
        roadName: 'G56 杭瑞高速',
        startMileage: 100,
        endMileage: 150,
        status: 'in_progress',
        priority: 'high',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        notes: '紧急处理，注意交通安全',
        totalArea: 125.5,
        settlementStatus: 'unsettled'
      },
      {
        id: 'WO-002',
        defectIds: ['DEF-002', 'DEF-003'],
        assignee: '昆明公路工程有限公司',
        roadCode: 'G60',
        roadName: 'G60 沪昆高速',
        startMileage: 80,
        endMileage: 120,
        status: 'pending',
        priority: 'medium',
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        notes: '',
        totalArea: 85.3,
        settlementStatus: 'unsettled'
      }
    ]
  }

  return {
    defects,
    workOrders,
    flightPlans,
    acceptanceOrders,
    settlements,
    roads,
    contractors,
    selectedDefect,
    selectedWorkOrder,
    pendingDefects,
    activeWorkOrders,
    completionRate,
    statistics,
    addDefect,
    updateDefectStatus,
    createWorkOrder,
    updateWorkOrderStatus,
    matchContractors,
    formatLocation,
    formatMileageRange,
    loadMockData
  }
})
