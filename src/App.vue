<template>
  <!-- 地图页面使用全屏布局 -->
  <div v-if="isLoggedIn && route.path === '/map'" class="map-fullscreen">
    <router-view />
  </div>
  
  <!-- 其他页面使用标准布局 -->
  <el-container v-else-if="isLoggedIn" class="app-container">
    <!-- 侧边栏 -->
    <el-aside :width="collapsed ? '64px' : '240px'" class="sidebar">
      <div class="logo">
        <el-icon :size="28"><Monitor /></el-icon>
        <span v-show="!collapsed">无人机巡检系统</span>
      </div>
      
      <el-divider border-style="dashed">
        <el-tag size="small" type="success">智能巡检</el-tag>
      </el-divider>
      
      <el-menu
        :default-active="activeMenu"
        :collapse="collapsed"
        router
        background-color="#1a1a2e"
        text-color="#a0a0a0"
        active-text-color="#409EFF"
      >
        <el-menu-item
          v-for="route in menuRoutes"
          :key="route.path"
          :index="route.path"
        >
          <el-icon><component :is="route.meta.icon" /></el-icon>
          <template #title>{{ route.meta.title }}</template>
        </el-menu-item>
      </el-menu>
      
      <el-divider border-style="dashed">
        <el-tag size="small" type="warning">系统管理</el-tag>
      </el-divider>
      
      <el-menu
        :default-active="activeMenu"
        :collapse="collapsed"
        router
        background-color="#1a1a2e"
        text-color="#a0a0a0"
        active-text-color="#409EFF"
      >
        <el-menu-item index="/user">
          <el-icon><User /></el-icon>
          <template #title>👥 用户管理</template>
        </el-menu-item>
        <el-menu-item index="/system">
          <el-icon><Setting /></el-icon>
          <template #title>⚙️ 系统设置</template>
        </el-menu-item>
      </el-menu>
      
      <div class="collapse-btn" @click="collapsed = !collapsed">
        <el-icon :size="20">
          <component :is="collapsed ? 'Expand' : 'Fold'" />
        </el-icon>
      </div>
    </el-aside>

    <!-- 主内容区 -->
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-badge :value="pendingCount" :hidden="pendingCount === 0">
            <el-button :icon="Bell" circle @click="showNotifications" />
          </el-badge>
          <el-dropdown>
            <span class="user-info">
              <el-avatar :size="32" icon="User" />
              <span class="username">{{ currentUser.username }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item>
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item>
                  <el-icon><Setting /></el-icon>
                  系统设置
                </el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
  
  <router-view v-else />
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useInspectionStore } from './stores/inspection.api'
import { ElMessage } from 'element-plus'
import { User, Setting, SwitchButton, Monitor, Bell, DataBoard, MapLocation, WarningFilled, Location, Connection, Warning, Document, TrendCharts, List, Cpu } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const store = useInspectionStore()

const collapsed = ref(false)
const menuRoutes = [
  { path: '/', meta: { title: '📊 仪表盘', icon: 'DataBoard' } },
  { path: '/flight-plan', meta: { title: '🛤️ 航线规划', icon: 'MapLocation' } },
  { path: '/geo-disaster', meta: { title: '📋 巡检历史', icon: 'VideoCamera' } },
  { path: '/ai-detection', meta: { title: '🤖 AI 智能分析', icon: 'Cpu' } },
  { path: '/defect', meta: { title: '📋 病害台账', icon: 'Document' } },
  { path: '/workorder', meta: { title: '📋 派单管理', icon: 'Tickets' } },
  { path: '/ledger', meta: { title: '💰 结算管理', icon: 'Money' } },
  { path: '/statistics', meta: { title: '📈 统计分析', icon: 'TrendCharts' } }
]

const currentUser = reactive({
  username: '管理员',
  role: 'admin'
})

const activeMenu = computed(() => route.path)
const currentTitle = computed(() => route.meta.title as string || '首页')
const pendingCount = computed(() => store.pendingDefects.length)
const isLoggedIn = computed(() => !!localStorage.getItem('token'))

const showNotifications = () => {
  ElMessage.info(`您有 ${pendingCount.value} 条待处理病害`)
}

const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  ElMessage.success('已退出登录')
  router.push('/login')
}

// 初始化加载真实数据
onMounted(async () => {
  if (isLoggedIn.value) {
    try {
      await store.initialize()
      console.log('数据加载完成:', store.statistics)
    } catch (err) {
      console.error('数据加载失败:', err)
      ElMessage.warning('数据加载失败，请检查网络连接')
    }
  }
})
</script>

<style scoped>
.app-container {
  height: 100vh;
  background: #f5f7fa;
}

.sidebar {
  background: #1a1a2e;
  transition: width 0.3s;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.el-divider {
  margin: 8px 0;
  background: rgba(255,255,255,0.1);
}

.el-divider__text {
  background: #1a1a2e;
  padding: 0 8px;
}

.el-menu {
  border-right: none;
  flex: 1;
}

.collapse-btn {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a0a0a0;
  cursor: pointer;
  border-top: 1px solid rgba(255,255,255,0.1);
  transition: all 0.3s;
}

.collapse-btn:hover {
  background: rgba(255,255,255,0.05);
  color: #fff;
}

.header {
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.username {
  color: #606266;
  font-size: 14px;
}

.main-content {
  padding: 24px;
  overflow: auto;
}

.map-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: #fff;
}
</style>
