import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import FlightPlan from '../views/FlightPlan.vue'
import GeoDisaster from '../views/GeoDisaster.vue'
import AIDetection from '../views/AIDetection.vue'

import DefectView from '../views/DefectView.vue'
import WorkOrderView from '../views/WorkOrderView.vue'
import LedgerView from '../views/LedgerView.vue'
import StatisticsView from '../views/StatisticsView.vue'
import System from '../views/System.vue'
import User from '../views/User.vue'
import Login from '../views/Login.vue'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { title: '登录', requiresAuth: false }
  },
  {
    path: '/',
    name: 'Dashboard',
    component: Dashboard,
    meta: { title: '仪表盘', icon: 'DataBoard', requiresAuth: true }
  },
  {
    path: '/flight-plan',
    name: 'FlightPlan',
    component: FlightPlan,
    meta: { title: '航线规划', icon: 'MapLocation', requiresAuth: true }
  },
  {
    path: '/geo-disaster',
    name: 'GeoDisaster',
    component: GeoDisaster,
    meta: { title: '📋 巡检历史', icon: 'VideoCamera', requiresAuth: true }
  },

  {
    path: '/ai-detection',
    name: 'AIDetection',
    component: AIDetection,
    meta: { title: '🤖 AI 智能分析', icon: 'Cpu', requiresAuth: true }
  },

  {
    path: '/defect',
    name: 'Defect',
    component: DefectView,
    meta: { title: '📋 病害台账', icon: 'Document', requiresAuth: true }
  },
  {
    path: '/workorder',
    name: 'WorkOrder',
    component: WorkOrderView,
    meta: { title: '派单管理', icon: 'Tickets', requiresAuth: true }
  },
  {
    path: '/ledger',
    name: 'Ledger',
    component: LedgerView,
    meta: { title: '💰 结算管理', icon: 'Money', requiresAuth: true }
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: StatisticsView,
    meta: { title: '统计分析', icon: 'TrendCharts', requiresAuth: true }
  },
  {
    path: '/user',
    name: 'User',
    component: User,
    meta: { title: '用户管理', icon: 'User', requiresAuth: true, permission: 'system:user' }
  },
  {
    path: '/system',
    name: 'System',
    component: System,
    meta: { title: '系统设置', icon: 'Setting', requiresAuth: true, permission: 'system:setting' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title} - 无人机公路巡检系统`
  
  const token = localStorage.getItem('token')
  const requiresAuth = to.meta.requiresAuth !== false
  
  if (requiresAuth && !token) {
    next('/login')
  } else if (to.path === '/login' && token) {
    next('/')
  } else {
    next()
  }
})

export default router
