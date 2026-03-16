<template>
  <div class="user-view">
    <el-row :gutter="20">
      <!-- 组织架构树 -->
      <el-col :span="8">
        <el-card class="org-card">
          <template #header>
            <div class="card-header">
              <span>🏢 组织架构</span>
              <el-button type="primary" size="small" @click="showAddOrgDialog">
                <el-icon><Plus /></el-icon>
              </el-button>
            </div>
          </template>
          
          <el-input
            v-model="orgSearchText"
            placeholder="搜索部门..."
            :prefix-icon="Search"
            style="margin-bottom: 16px"
            clearable
          />
          
          <el-tree
            :data="orgTree"
            :props="orgProps"
            node-key="id"
            default-expand-all
            highlight-current
            @node-click="handleOrgClick"
          >
            <template #default="{ node, data }">
              <span class="org-node">
                <el-icon><OfficeBuilding /></el-icon>
                <span>{{ node.label }}</span>
                <span class="org-count" v-if="data.userCount">({{ data.userCount }}人)</span>
              </span>
            </template>
          </el-tree>
        </el-card>

        <!-- 角色列表 -->
        <el-card class="role-card" style="margin-top: 20px">
          <template #header>
            <div class="card-header">
              <span>🎭 角色管理</span>
              <el-button type="primary" size="small" @click="showAddRoleDialog">
                <el-icon><Plus /></el-icon>
              </el-button>
            </div>
          </template>
          
          <el-table :data="roles" style="width: 100%" size="small">
            <el-table-column prop="name" label="角色名称" />
            <el-table-column prop="userCount" label="人数" width="60" align="center" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editRole(row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- 用户列表 -->
      <el-col :span="16">
        <el-card class="user-card">
          <template #header>
            <div class="card-header">
              <span>👥 用户管理</span>
              <div class="header-actions">
                <el-input
                  v-model="userSearchText"
                  placeholder="搜索用户..."
                  :prefix-icon="Search"
                  style="width: 250px"
                  clearable
                />
                <el-button type="primary" @click="showAddUserDialog">
                  <el-icon><Plus /></el-icon>
                  新增用户
                </el-button>
                <el-button :icon="Upload" @click="importUsers">导入</el-button>
                <el-button :icon="Download" @click="exportUsers">导出</el-button>
              </div>
            </div>
          </template>
          
          <!-- 筛选 -->
          <el-form :inline="true" :model="userFilters" size="small" class="user-filters">
            <el-form-item label="部门">
              <el-select v-model="userFilters.department" placeholder="全部" clearable style="width: 150px">
                <el-option label="交通运输局" value="transport" />
                <el-option label="公路管理局" value="highway" />
                <el-option label="养护公司" value="maintenance" />
                <el-option label="应急中心" value="emergency" />
              </el-select>
            </el-form-item>
            <el-form-item label="角色">
              <el-select v-model="userFilters.role" placeholder="全部" clearable style="width: 120px">
                <el-option label="系统管理员" value="admin" />
                <el-option label="管理员" value="manager" />
                <el-option label="巡检员" value="inspector" />
                <el-option label="养护工" value="worker" />
              </el-select>
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="userFilters.status" placeholder="全部" clearable style="width: 100px">
                <el-option label="正常" value="active" />
                <el-option label="停用" value="inactive" />
              </el-select>
            </el-form-item>
          </el-form>
          
          <el-table :data="filteredUsers" style="width: 100%" border stripe v-loading="loading">
            <el-table-column type="selection" width="55" />
            <el-table-column prop="id" label="工号" width="100" />
            <el-table-column prop="name" label="姓名" width="100" />
            <el-table-column prop="gender" label="性别" width="60">
              <template #default="{ row }">
                <el-icon :color="row.gender === '男' ? '#409EFF' : '#F56C6C'">
                  <component :is="row.gender === '男' ? 'Male' : 'Female'" />
                </el-icon>
              </template>
            </el-table-column>
            <el-table-column prop="department" label="部门" width="120">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">{{ row.departmentName }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="role" label="角色" width="100">
              <template #default="{ row }">
                <el-tag :type="roleType(row.roleCode)" size="small">{{ row.roleName }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="phone" label="手机号" width="120" />
            <el-table-column prop="email" label="邮箱" min-width="150" />
            <el-table-column prop="lastLogin" label="最后登录" width="160" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-switch
                  v-model="row.status"
                  active-value="active"
                  inactive-value="inactive"
                  inline-prompt
                  active-text="✓"
                  inactive-text="✗"
                  @change="toggleUserStatus(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editUser(row)">编辑</el-button>
                <el-button link type="warning" size="small" @click="resetPassword(row)">重置密码</el-button>
                <el-button link type="danger" size="small" @click="deleteUser(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <!-- 分页 -->
          <div class="pagination">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="totalUsers"
              layout="total, sizes, prev, pager, next, jumper"
            />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 用户对话框 -->
    <el-dialog v-model="userDialogVisible" :title="userForm.id ? '编辑用户' : '新增用户'" width="700px">
      <el-form :model="userForm" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="工号" required>
              <el-input v-model="userForm.id" placeholder="如：U001" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="姓名" required>
              <el-input v-model="userForm.name" placeholder="请输入姓名" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="性别" required>
              <el-radio-group v-model="userForm.gender">
                <el-radio label="男">男</el-radio>
                <el-radio label="女">女</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="出生日期">
              <el-date-picker v-model="userForm.birthdate" type="date" placeholder="选择日期" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="所属部门" required>
              <el-select v-model="userForm.department" placeholder="请选择" style="width: 100%">
                <el-option label="交通运输局" value="transport" />
                <el-option label="公路管理局" value="highway" />
                <el-option label="养护公司" value="maintenance" />
                <el-option label="应急中心" value="emergency" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="角色" required>
              <el-select v-model="userForm.role" placeholder="请选择" style="width: 100%">
                <el-option label="系统管理员" value="admin" />
                <el-option label="管理员" value="manager" />
                <el-option label="巡检员" value="inspector" />
                <el-option label="养护工" value="worker" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="手机号" required>
              <el-input v-model="userForm.phone" placeholder="请输入手机号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱">
              <el-input v-model="userForm.email" placeholder="请输入邮箱" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="密码" :required="!userForm.id">
              <el-input v-model="userForm.password" type="password" placeholder="请输入密码" show-password />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="确认密码" :required="!userForm.id">
              <el-input v-model="userForm.confirmPassword" type="password" placeholder="请确认密码" show-password />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="备注">
          <el-input v-model="userForm.remarks" type="textarea" :rows="2" placeholder="备注信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitUserForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 角色权限对话框 -->
    <el-dialog v-model="roleDialogVisible" title="角色权限配置" width="800px">
      <el-form :model="roleForm" label-width="100px">
        <el-form-item label="角色名称">
          <el-input v-model="roleForm.name" placeholder="请输入角色名称" />
        </el-form-item>
        <el-form-item label="角色描述">
          <el-input v-model="roleForm.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="权限配置">
          <el-tree
            ref="permissionTreeRef"
            :data="permissionTree"
            :props="{ children: 'children', label: 'label' }"
            show-checkbox
            node-key="id"
            default-expand-all
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitRoleForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const orgSearchText = ref('')
const userSearchText = ref('')
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const userDialogVisible = ref(false)
const roleDialogVisible = ref(false)

const userFilters = ref({
  department: '',
  role: '',
  status: ''
})

const userForm = ref<any>({
  id: '',
  name: '',
  gender: '男',
  birthdate: '',
  department: '',
  role: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  remarks: ''
})

const roleForm = ref({
  name: '',
  description: '',
  permissions: []
})

// 组织架构树
const orgTree = ref([
  {
    id: 1,
    label: '交通运输局',
    userCount: 45,
    children: [
      { id: 11, label: '公路管理科', userCount: 12 },
      { id: 12, label: '安全监督科', userCount: 8 },
      { id: 13, label: '应急指挥中心', userCount: 15 }
    ]
  },
  {
    id: 2,
    label: '公路管理局',
    userCount: 38,
    children: [
      { id: 21, label: '养护管理科', userCount: 10 },
      { id: 22, label: '工程技术科', userCount: 12 },
      { id: 23, label: '路政大队', userCount: 16 }
    ]
  },
  {
    id: 3,
    label: '养护公司',
    userCount: 120,
    children: [
      { id: 31, label: '第一养护处', userCount: 45 },
      { id: 32, label: '第二养护处', userCount: 38 },
      { id: 33, label: '应急抢险队', userCount: 37 }
    ]
  }
])

const orgProps = {
  children: 'children',
  label: 'label'
}

// 角色列表
const roles = ref([
  { id: 'admin', name: '系统管理员', userCount: 3, permissions: ['all'] },
  { id: 'manager', name: '管理员', userCount: 15, permissions: ['view', 'edit', 'audit'] },
  { id: 'inspector', name: '巡检员', userCount: 45, permissions: ['view', 'inspect', 'report'] },
  { id: 'worker', name: '养护工', userCount: 120, permissions: ['view', 'work'] },
  { id: 'leader', name: '领导', userCount: 8, permissions: ['view', 'audit', 'approve'] }
])

// 用户数据
const users = ref([
  { id: 'U001', name: '张三', gender: '男', department: 'transport', departmentName: '交通运输局', role: 'admin', roleName: '系统管理员', phone: '138****1234', email: 'zhangsan@example.com', lastLogin: '2026-03-14 09:30', status: 'active' },
  { id: 'U002', name: '李四', gender: '女', department: 'highway', departmentName: '公路管理局', role: 'manager', roleName: '管理员', phone: '139****5678', email: 'lisi@example.com', lastLogin: '2026-03-14 08:45', status: 'active' },
  { id: 'U003', name: '王五', gender: '男', department: 'maintenance', departmentName: '养护公司', role: 'inspector', roleName: '巡检员', phone: '137****9012', email: 'wangwu@example.com', lastLogin: '2026-03-13 17:20', status: 'active' },
  { id: 'U004', name: '赵六', gender: '男', department: 'emergency', departmentName: '应急中心', role: 'worker', roleName: '养护工', phone: '136****3456', email: 'zhaoliu@example.com', lastLogin: '2026-03-13 16:10', status: 'active' },
  { id: 'U005', name: '钱七', gender: '女', department: 'transport', departmentName: '交通运输局', role: 'leader', roleName: '领导', phone: '135****7890', email: 'qianqi@example.com', lastLogin: '2026-03-12 10:00', status: 'inactive' }
])

// 权限树
const permissionTree = ref([
  {
    id: 'system',
    label: '系统管理',
    children: [
      { id: 'user', label: '用户管理' },
      { id: 'role', label: '角色管理' },
      { id: 'org', label: '组织管理' },
      { id: 'dict', label: '字典管理' }
    ]
  },
  {
    id: 'inspection',
    label: '巡检管理',
    children: [
      { id: 'flight-plan', label: '航线规划' },
      { id: 'map', label: '地图巡检' },
      { id: 'trajectory', label: '轨迹回放' },
      { id: 'ai-detection', label: 'AI 识别' }
    ]
  },
  {
    id: 'disaster',
    label: '灾害管理',
    children: [
      { id: 'geo-disaster', label: '地质灾害' },
      { id: 'workload', label: '工程量' },
      { id: 'emergency', label: '应急指挥' }
    ]
  },
  {
    id: 'maintenance',
    label: '养护管理',
    children: [
      { id: 'defect', label: '病害定位' },
      { id: 'workorder', label: '派单管理' },
      { id: 'ledger', label: '台账管理' }
    ]
  },
  {
    id: 'report',
    label: '统计报表',
    children: [
      { id: 'dashboard', label: '仪表盘' },
      { id: 'statistics', label: '统计分析' }
    ]
  }
])

const filteredUsers = computed(() => {
  let result = [...users.value]
  
  if (userSearchText.value) {
    result = result.filter(u => u.name.includes(userSearchText.value) || u.id.includes(userSearchText.value))
  }
  
  if (userFilters.value.department) {
    result = result.filter(u => u.department === userFilters.value.department)
  }
  
  if (userFilters.value.role) {
    result = result.filter(u => u.role === userFilters.value.role)
  }
  
  if (userFilters.value.status) {
    result = result.filter(u => u.status === userFilters.value.status)
  }
  
  return result
})

const totalUsers = computed(() => filteredUsers.value.length)

const roleType = (role: string) => {
  const map: Record<string, any> = { admin: 'danger', manager: 'warning', inspector: 'primary', worker: 'success', leader: 'info' }
  return map[role] || 'info'
}

const handleOrgClick = (data: any) => {
  ElMessage.info(`选中部门：${data.label}`)
}

const showAddOrgDialog = () => ElMessage.info('新增部门功能开发中...')
const showAddUserDialog = () => {
  userForm.value = { id: '', name: '', gender: '男', birthdate: '', department: '', role: '', phone: '', email: '', password: '', confirmPassword: '', remarks: '' }
  userDialogVisible.value = true
}
const showAddRoleDialog = () => {
  roleForm.value = { name: '', description: '', permissions: [] }
  roleDialogVisible.value = true
}

const editUser = (row: any) => {
  userForm.value = { ...row }
  userDialogVisible.value = true
}

const editRole = (row: any) => {
  roleForm.value = { ...row }
  roleDialogVisible.value = true
}

const submitUserForm = () => {
  ElMessage.success('用户已保存')
  userDialogVisible.value = false
}

const submitRoleForm = () => {
  ElMessage.success('角色已保存')
  roleDialogVisible.value = false
}

const toggleUserStatus = (row: any) => {
  ElMessage.success(`用户${row.name}已${row.status === 'active' ? '启用' : '停用'}`)
}

const resetPassword = (row: any) => {
  ElMessageBox.confirm(`确认重置用户 ${row.name} 的密码？`, '提示', { type: 'warning' }).then(() => {
    ElMessage.success('密码已重置为 123456')
  })
}

const deleteUser = (row: any) => {
  ElMessageBox.confirm(`确认删除用户 ${row.name}？`, '提示', { type: 'warning' }).then(() => {
    ElMessage.success('删除成功')
  })
}

const importUsers = () => ElMessage.info('导入功能开发中...')
const exportUsers = () => ElMessage.info('导出功能开发中...')
</script>

<style scoped>
.user-view {
  height: 100%;
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.user-filters {
  margin-bottom: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 4px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.org-node {
  display: flex;
  align-items: center;
  gap: 8px;
}

.org-count {
  color: #909399;
  font-size: 12px;
  margin-left: 4px;
}
</style>
