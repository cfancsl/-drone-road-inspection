<template>
  <div class="settlement-view">
    <!-- 结算概览 -->
    <el-row :gutter="20" class="overview-cards">
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
            <el-icon :size="32"><Money /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">¥{{ totalAmount.toLocaleString() }}</div>
            <div class="card-label">总结算金额</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
            <el-icon :size="32"><Document /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ totalSettlements }}</div>
            <div class="card-label">结算单总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
            <el-icon :size="32"><TrendCharts /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ thisMonthAmount.toLocaleString() }}</div>
            <div class="card-label">本月结算</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="overview-card" shadow="hover">
          <div class="card-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
            <el-icon :size="32"><CircleCheck /></el-icon>
          </div>
          <div class="card-info">
            <div class="card-value">{{ unpaidCount }}</div>
            <div class="card-label">待结算</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 状态筛选 -->
    <el-row :gutter="16" class="status-filters">
      <el-col :span="6">
        <el-card class="filter-card" :class="{ active: statusFilter === '' }" @click="statusFilter = ''">
          <div class="filter-value">{{ totalSettlements }}</div>
          <div class="filter-label">全部</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="filter-card" :class="{ active: statusFilter === 'unpaid' }" @click="statusFilter = 'unpaid'">
          <div class="filter-value" style="color: #909399">{{ unpaidCount }}</div>
          <div class="filter-label">待结算</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="filter-card" :class="{ active: statusFilter === 'partial' }" @click="statusFilter = 'partial'">
          <div class="filter-value" style="color: #E6A23C">{{ partialCount }}</div>
          <div class="filter-label">部分结算</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="filter-card" :class="{ active: statusFilter === 'completed' }" @click="statusFilter = 'completed'">
          <div class="filter-value" style="color: #67C23A">{{ completedCount }}</div>
          <div class="filter-label">已结清</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 结算表格 -->
    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>💰 结算管理</span>
          <div class="header-actions">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索结算单号、单位、工单号"
              :prefix-icon="Search"
              style="width: 300px"
              clearable
            />
            <el-button type="primary" :icon="Plus" @click="showCreateSettlement">新增结算</el-button>
            <el-button :icon="Download" @click="exportSettlement">导出</el-button>
          </div>
        </div>
      </template>

      <!-- 高级筛选 -->
      <el-collapse v-model="activeFilters" class="filter-collapse">
        <el-collapse-item title="高级筛选" name="1">
          <el-form :inline="true" :model="filters">
            <el-form-item label="结算单位">
              <el-select v-model="filters.contractor" placeholder="请选择" clearable style="width: 200px">
                <el-option label="云南路桥股份有限公司" value="云南路桥股份有限公司" />
                <el-option label="昆明公路工程有限公司" value="昆明公路工程有限公司" />
                <el-option label="大理道路养护中心" value="大理道路养护中心" />
                <el-option label="曲靖市政公司" value="曲靖市政公司" />
                <el-option label="张三" value="张三" />
                <el-option label="李四" value="李四" />
              </el-select>
            </el-form-item>
            <el-form-item label="道路名称">
              <el-select v-model="filters.road" placeholder="请选择" clearable style="width: 200px">
                <el-option label="G56 杭瑞高速" value="G56 杭瑞高速" />
                <el-option label="G60 沪昆高速" value="G60 沪昆高速" />
                <el-option label="G85 银昆高速" value="G85 银昆高速" />
                <el-option label="S11 昆明绕城高速" value="S11 昆明绕城高速" />
              </el-select>
            </el-form-item>
            <el-form-item label="结算状态">
              <el-select v-model="filters.status" placeholder="请选择" clearable style="width: 120px">
                <el-option label="待结算" value="unpaid" />
                <el-option label="部分结算" value="partial" />
                <el-option label="已结清" value="completed" />
              </el-select>
            </el-form-item>
            <el-form-item label="结算时间">
              <el-date-picker
                v-model="filters.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                style="width: 240px"
              />
            </el-form-item>
          </el-form>
        </el-collapse-item>
      </el-collapse>

      <!-- 数据表格 -->
      <el-table :data="filteredSettlements" style="width: 100%" v-loading="loading">
        <el-table-column prop="settlementNo" label="结算单号" width="120" />
        <el-table-column prop="contractor" label="结算单位/个人" min-width="180">
          <template #default="{ row }">
            <el-avatar :size="24" style="margin-right: 8px; vertical-align: middle">
              {{ row.contractor[0] }}
            </el-avatar>
            {{ row.contractor }}
            <el-tag v-if="row.contractorType === 'company'" type="info" size="small" style="margin-left: 8px">公司</el-tag>
            <el-tag v-else type="success" size="small" style="margin-left: 8px">个人</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="workOrderIds" label="关联工单" width="180">
          <template #default="{ row }">
            <el-tag
              v-for="woId in row.workOrderIds.slice(0, 3)"
              :key="woId"
              size="small"
              style="margin-right: 4px; margin-bottom: 4px"
            >
              {{ woId }}
            </el-tag>
            <el-tag v-if="row.workOrderIds.length > 3" size="small" type="info">
              +{{ row.workOrderIds.length - 3 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="roadName" label="道路" width="150" />
        <el-table-column prop="totalQuantity" label="结算工程量" width="100">
          <template #default="{ row }">{{ row.totalQuantity }} m²</template>
        </el-table-column>
        <el-table-column prop="unitPrice" label="单价" width="90">
          <template #default="{ row }">¥{{ row.unitPrice }}</template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="结算金额" width="120" sortable>
          <template #default="{ row }">
            <span style="color: #F56C6C; font-weight: 600">¥{{ row.totalAmount.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="settlementStatusType(row.status)" size="small">
              {{ settlementStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="settlementDate" label="结算时间" width="160" sortable>
          <template #default="{ row }">{{ formatDate(row.settlementDate) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="viewDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 'unpaid' || row.status === 'partial'"
              link
              type="success"
              size="small"
              @click="showPayment(row)"
            >
              支付
            </el-button>
            <el-button link type="danger" size="small" @click="deleteSettlement(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredSettlements.length"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </el-card>

    <!-- 新增结算对话框 -->
    <el-dialog v-model="createDialogVisible" title="新增结算单" width="800px">
      <el-form :model="newSettlement" label-width="140px">
        <el-form-item label="结算单位/个人" required>
          <el-select
            v-model="newSettlement.contractor"
            placeholder="请选择结算单位"
            filterable
            allow-create
            default-first-option
            style="width: 100%"
          >
            <el-option label="云南路桥股份有限公司" value="云南路桥股份有限公司" />
            <el-option label="昆明公路工程有限公司" value="昆明公路工程有限公司" />
            <el-option label="大理道路养护中心" value="大理道路养护中心" />
            <el-option label="曲靖市政公司" value="曲靖市政公司" />
            <el-option label="张三" value="张三" />
            <el-option label="李四" value="李四" />
            <el-option label="王五" value="王五" />
          </el-select>
          <el-radio-group v-model="newSettlement.contractorType" style="margin-left: 20px">
            <el-radio label="company">公司</el-radio>
            <el-radio label="individual">个人</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="选择工单" required>
          <el-select
            v-model="newSettlement.workOrderIds"
            multiple
            filterable
            placeholder="请选择已完成的工单（可多选）"
            style="width: 100%"
            @change="selectWorkOrders"
          >
            <el-option
              v-for="wo in unsettledWorkOrders"
              :key="wo.id"
              :label="`${wo.id} - ${wo.roadName || ''} - ${wo.assignee} - ${wo.totalArea || 0}m²`"
              :value="wo.id"
            >
              <div style="display: flex; justify-content: space-between; align-items: center">
                <span>{{ wo.id }} - {{ wo.roadName || '' }}</span>
                <el-tag size="small">{{ wo.assignee }}</el-tag>
                <span style="color: #909399; font-size: 12px">{{ wo.totalArea || 0 }} m²</span>
              </div>
            </el-option>
          </el-select>
          <div class="form-tip">提示：只能选择已完成且未完全结算的工单</div>
        </el-form-item>

        <el-form-item label="主要道路">
          <el-input v-model="newSettlement.roadName" placeholder="自动选择或手动输入" style="width: 300px" />
        </el-form-item>

        <el-form-item label="结算工程量" required>
          <el-input-number v-model="newSettlement.totalQuantity" :min="0" :precision="2" :step="0.1" style="width: 200px" />
          <span class="unit">m²</span>
          <div class="form-tip">自动计算所选工单的总面积：{{ calculatedArea }} m²</div>
        </el-form-item>

        <el-form-item label="单价" required>
          <el-input-number v-model="newSettlement.unitPrice" :min="0" :precision="2" :step="1" style="width: 200px" />
          <span class="unit">元/m²</span>
        </el-form-item>

        <el-form-item label="结算金额">
          <el-input :value="settlementAmount" disabled style="width: 200px">
            <template #prefix>¥</template>
          </el-input>
          <span class="form-tip">= 工程量 × 单价</span>
        </el-form-item>

        <el-form-item label="结算时间" required>
          <el-date-picker
            v-model="newSettlement.settlementDate"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="newSettlement.notes" type="textarea" :rows="3" placeholder="请输入备注信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitSettlement">创建结算单</el-button>
      </template>
    </el-dialog>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailDialogVisible" title="结算单详情" width="900px">
      <div v-if="selectedSettlement" class="settlement-detail">
        <el-descriptions :column="3" border>
          <el-descriptions-item label="结算单号" :span="1">{{ selectedSettlement.settlementNo }}</el-descriptions-item>
          <el-descriptions-item label="结算时间" :span="2">{{ formatDate(selectedSettlement.settlementDate) }}</el-descriptions-item>
          <el-descriptions-item label="结算单位/个人" :span="3">
            <el-avatar :size="28" style="margin-right: 8px; vertical-align: middle">
              {{ selectedSettlement.contractor[0] }}
            </el-avatar>
            {{ selectedSettlement.contractor }}
            <el-tag v-if="selectedSettlement.contractorType === 'company'" type="info" size="small" style="margin-left: 8px">公司</el-tag>
            <el-tag v-else type="success" size="small" style="margin-left: 8px">个人</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="结算状态" :span="1">
            <el-tag :type="settlementStatusType(selectedSettlement.status)" size="large">
              {{ settlementStatusText(selectedSettlement.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="关联工单" :span="2">{{ selectedSettlement.workOrderIds.length }} 个</el-descriptions-item>
          <el-descriptions-item label="道路名称" :span="3">{{ selectedSettlement.roadName }}</el-descriptions-item>
          <el-descriptions-item label="结算工程量" :span="1">{{ selectedSettlement.totalQuantity }} m²</el-descriptions-item>
          <el-descriptions-item label="单价" :span="1">¥{{ selectedSettlement.unitPrice }}/m²</el-descriptions-item>
          <el-descriptions-item label="结算金额" :span="1">
            <span style="color: #F56C6C; font-size: 20px; font-weight: 600">
              ¥{{ selectedSettlement.totalAmount.toLocaleString() }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="已支付" :span="1">
            <span style="color: #67C23A; font-weight: 600">¥{{ selectedSettlement.paidAmount?.toLocaleString() || 0 }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="未支付" :span="1">
            <span style="color: #F56C6C; font-weight: 600">¥{{ selectedSettlement.unpaidAmount?.toLocaleString() || selectedSettlement.totalAmount }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="3">{{ selectedSettlement.notes || '-' }}</el-descriptions-item>
        </el-descriptions>

        <!-- 关联工单列表 -->
        <div class="related-workorders">
          <h4>📋 关联工单列表 ({{ selectedSettlement.workOrderIds.length }} 个)</h4>
          <el-table :data="getWorkOrderDetails()" style="width: 100%" max-height="300">
            <el-table-column prop="id" label="工单号" width="100" />
            <el-table-column prop="assignee" label="处理人" width="100" />
            <el-table-column prop="roadName" label="道路" width="150" />
            <el-table-column prop="defectIds" label="病害数量" width="100">
              <template #default="{ row }">{{ row.defectIds?.length || 0 }} 个</template>
            </el-table-column>
            <el-table-column prop="totalArea" label="工程量" width="100">{{ row.totalArea }} m²</el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 关联病害 -->
        <div class="related-defects" v-if="selectedSettlement.defects && selectedSettlement.defects.length > 0">
          <h4>⚠️ 关联病害列表 ({{ selectedSettlement.defects.length }} 个)</h4>
          <el-table :data="selectedSettlement.defects" style="width: 100%" max-height="200">
            <el-table-column prop="id" label="病害编号" width="100" />
            <el-table-column prop="type" label="类型" width="100" />
            <el-table-column prop="severity" label="严重程度" width="100">
              <template #default="{ row }">
                <el-tag :type="severityType(row.severity)" size="small">{{ severityText(row.severity) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="location.roadName" label="位置" />
            <el-table-column prop="location.mileage" label="里程" width="100" />
            <el-table-column prop="area" label="面积" width="80">{{ row.area }} m²</el-table-column>
          </el-table>
        </div>

        <!-- 修复照片 -->
        <div class="repair-photos" v-if="hasAfterImages()">
          <h4>📸 修复后照片</h4>
          <el-row :gutter="12">
            <el-col :span="6" v-for="(img, idx) in getAllAfterImages()" :key="idx">
              <el-image
                :src="img"
                fit="cover"
                class="repair-photo"
                :preview-src-list="getAllAfterImages()"
                :initial-index="idx"
                preview-teleported
              />
            </el-col>
          </el-row>
        </div>
      </div>
    </el-dialog>

    <!-- 支付对话框 -->
    <el-dialog v-model="paymentDialogVisible" title="支付结算款" width="500px">
      <el-form :model="paymentForm" label-width="100px">
        <el-form-item label="结算单号">{{ selectedSettlement?.settlementNo }}</el-form-item>
        <el-form-item label="结算单位">{{ selectedSettlement?.contractor }}</el-form-item>
        <el-form-item label="结算金额">¥{{ selectedSettlement?.totalAmount.toLocaleString() }}</el-form-item>
        <el-form-item label="已支付">¥{{ selectedSettlement?.paidAmount?.toLocaleString() || 0 }}</el-form-item>
        <el-form-item label="待支付">
          <span style="color: #F56C6C; font-weight: 600">
            ¥{{ (selectedSettlement?.unpaidAmount || selectedSettlement?.totalAmount || 0).toLocaleString() }}
          </span>
        </el-form-item>
        <el-form-item label="支付金额" required>
          <el-input-number
            v-model="paymentForm.amount"
            :min="1"
            :max="selectedSettlement?.unpaidAmount || selectedSettlement?.totalAmount"
            :precision="2"
            style="width: 200px"
          />
          <span class="unit">元</span>
        </el-form-item>
        <el-form-item label="支付时间" required>
          <el-date-picker
            v-model="paymentForm.paymentDate"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="paymentForm.notes" type="textarea" :rows="2" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="paymentDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPayment">确认支付</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useInspectionStore, type Settlement } from '../stores/inspection'
import dayjs from 'dayjs'
import { Search, Plus, Download, Money, Document, TrendCharts, CircleCheck } from '@element-plus/icons-vue'

const store = useInspectionStore()
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const searchKeyword = ref('')
const activeFilters = ref([])
const createDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const paymentDialogVisible = ref(false)
const statusFilter = ref('')

const selectedSettlement = ref<Settlement | null>(null)

const newSettlement = ref({
  contractor: '',
  contractorType: 'company' as 'company' | 'individual',
  workOrderIds: [] as string[],
  roadName: '',
  totalQuantity: 0,
  unitPrice: 150,
  settlementDate: new Date(),
  notes: ''
})

const paymentForm = ref({
  amount: 0,
  paymentDate: new Date(),
  notes: ''
})

const filters = ref({
  contractor: '',
  road: '',
  status: '',
  dateRange: [] as Date[]
})

// 模拟结算数据
const settlements = ref<Settlement[]>([
  {
    id: '1',
    settlementNo: 'SET-202603-001',
    contractor: '云南路桥股份有限公司',
    contractorType: 'company',
    workOrderIds: ['WO-003', 'WO-006'],
    roadName: 'G56 杭瑞高速',
    totalQuantity: 225.5,
    unitPrice: 180,
    totalAmount: 40590,
    paidAmount: 40590,
    unpaidAmount: 0,
    status: 'completed',
    settlementDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    paymentDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: '管理员',
    notes: '已完成路面修复，质量合格，款项已结清',
    attachments: [],
    defects: []
  },
  {
    id: '2',
    settlementNo: 'SET-202603-002',
    contractor: '昆明公路工程有限公司',
    contractorType: 'company',
    workOrderIds: ['WO-001', 'WO-004', 'WO-007'],
    roadName: 'G60 沪昆高速',
    totalQuantity: 185.3,
    unitPrice: 150,
    totalAmount: 27795,
    paidAmount: 15000,
    unpaidAmount: 12795,
    status: 'partial',
    settlementDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: '管理员',
    notes: '部分结算，剩余待验收后支付',
    attachments: [],
    defects: []
  },
  {
    id: '3',
    settlementNo: 'SET-202603-003',
    contractor: '张三',
    contractorType: 'individual',
    workOrderIds: ['WO-005'],
    roadName: 'G85 银昆高速',
    totalQuantity: 45.8,
    unitPrice: 120,
    totalAmount: 5496,
    paidAmount: 0,
    unpaidAmount: 5496,
    status: 'unpaid',
    settlementDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    createdBy: '管理员',
    notes: '待结算',
    attachments: [],
    defects: []
  }
])

// 计算属性
const totalSettlements = computed(() => settlements.value.length)
const totalAmount = computed(() => settlements.value.reduce((sum, s) => sum + s.totalAmount, 0))
const thisMonthAmount = computed(() => {
  const now = new Date()
  return settlements.value
    .filter(s => {
      const date = new Date(s.settlementDate)
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
    })
    .reduce((sum, s) => sum + s.totalAmount, 0)
})
const unpaidCount = computed(() => settlements.value.filter(s => s.status === 'unpaid').length)
const partialCount = computed(() => settlements.value.filter(s => s.status === 'partial').length)
const completedCount = computed(() => settlements.value.filter(s => s.status === 'completed').length)

// 获取可结算的工单（已完成且未完全结算）
const unsettledWorkOrders = computed(() => {
  return store.workOrders.filter(w => 
    w.status === 'completed' && 
    w.settlementStatus !== 'settled'
  )
})

// 计算所选工单的总面积
const calculatedArea = computed(() => {
  const total = newSettlement.value.workOrderIds.reduce((sum, woId) => {
    const wo = store.workOrders.find(w => w.id === woId)
    return sum + (wo?.totalArea || 0)
  }, 0)
  return total.toFixed(2)
})

const settlementAmount = computed(() => {
  return (newSettlement.value.totalQuantity * newSettlement.value.unitPrice).toFixed(2)
})

const filteredSettlements = computed(() => {
  let result = [...settlements.value]
  
  if (statusFilter.value) {
    result = result.filter(s => s.status === statusFilter.value)
  }
  
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(s =>
      s.settlementNo.toLowerCase().includes(keyword) ||
      s.contractor.toLowerCase().includes(keyword) ||
      s.workOrderIds.some(id => id.toLowerCase().includes(keyword))
    )
  }
  
  if (filters.value.contractor) {
    result = result.filter(s => s.contractor === filters.value.contractor)
  }
  if (filters.value.road) {
    result = result.filter(s => s.roadName === filters.value.road)
  }
  if (filters.value.status) {
    result = result.filter(s => s.status === filters.value.status)
  }
  if (filters.value.dateRange && filters.value.dateRange.length === 2) {
    const start = new Date(filters.value.dateRange[0])
    const end = new Date(filters.value.dateRange[1])
    result = result.filter(s => {
      const date = new Date(s.settlementDate)
      return date >= start && date <= end
    })
  }
  
  return result
})

const settlementStatusType = (status: string) => {
  const map: Record<string, any> = { unpaid: 'info', partial: 'warning', completed: 'success' }
  return map[status] || 'info'
}

const settlementStatusText = (status: string) => {
  const map: Record<string, string> = { unpaid: '待结算', partial: '部分结算', completed: '已结清' }
  return map[status] || status
}

const statusType = (status: string) => {
  const map: Record<string, any> = { pending: 'info', in_progress: 'primary', completed: 'success' }
  return map[status] || 'info'
}

const statusText = (status: string) => {
  const map: Record<string, string> = { pending: '待处理', in_progress: '进行中', completed: '已完成' }
  return map[status] || status
}

const severityType = (severity: string) => {
  const map: Record<string, any> = { low: 'success', medium: 'warning', high: 'danger', critical: 'danger' }
  return map[severity] || 'info'
}

const severityText = (severity: string) => {
  const map: Record<string, string> = { low: '低', medium: '中', high: '高', critical: '严重' }
  return map[severity] || severity
}

const formatDate = (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')

const showCreateSettlement = () => {
  newSettlement.value = {
    contractor: '',
    contractorType: 'company',
    workOrderIds: [],
    roadName: '',
    totalQuantity: 0,
    unitPrice: 150,
    settlementDate: new Date(),
    notes: ''
  }
  createDialogVisible.value = true
}

const selectWorkOrders = (workOrderIds: string[]) => {
  // 自动计算总面积和主要道路
  const totalArea = workOrderIds.reduce((sum, woId) => {
    const wo = store.workOrders.find(w => w.id === woId)
    return sum + (wo?.totalArea || 0)
  }, 0)
  
  newSettlement.value.totalQuantity = parseFloat(totalArea.toFixed(2))
  
  // 自动选择第一条工单的道路
  if (workOrderIds.length > 0) {
    const wo = store.workOrders.find(w => w.id === workOrderIds[0])
    if (wo?.roadName) {
      newSettlement.value.roadName = wo.roadName
    }
  }
}

const submitSettlement = () => {
  if (!newSettlement.value.contractor || newSettlement.value.workOrderIds.length === 0) {
    return alert('请填写完整信息')
  }
  
  const settlement: Settlement = {
    id: String(settlements.value.length + 1),
    settlementNo: `SET-${dayjs().format('YYYYMM')}-${String(settlements.value.length + 1).padStart(3, '0')}`,
    ...newSettlement.value,
    totalAmount: parseFloat(settlementAmount.value),
    paidAmount: 0,
    unpaidAmount: parseFloat(settlementAmount.value),
    status: 'unpaid',
    createdAt: new Date().toISOString(),
    createdBy: '管理员',
    attachments: [],
    defects: []
  }
  
  settlements.value.unshift(settlement)
  
  // 更新工单结算状态
  newSettlement.value.workOrderIds.forEach(woId => {
    const wo = store.workOrders.find(w => w.id === woId)
    if (wo) {
      wo.settlementStatus = 'settled'
    }
  })
  
  createDialogVisible.value = false
  alert('结算单创建成功')
}

const viewDetail = (settlement: Settlement) => {
  selectedSettlement.value = settlement
  detailDialogVisible.value = true
}

const getWorkOrderDetails = () => {
  if (!selectedSettlement.value) return []
  return selectedSettlement.value.workOrderIds.map(woId => 
    store.workOrders.find(w => w.id === woId)
  ).filter(Boolean)
}

const hasAfterImages = () => {
  if (!selectedSettlement.value) return false
  const allImages = getAllAfterImages()
  return allImages.length > 0
}

const getAllAfterImages = () => {
  if (!selectedSettlement.value) return []
  const images: string[] = []
  selectedSettlement.value.workOrderIds.forEach(woId => {
    const wo = store.workOrders.find(w => w.id === woId)
    if (wo?.afterImages) {
      images.push(...wo.afterImages)
    }
  })
  return images
}

const showPayment = (settlement: Settlement) => {
  selectedSettlement.value = settlement
  const unpaid = settlement.unpaidAmount || settlement.totalAmount
  paymentForm.value = {
    amount: unpaid,
    paymentDate: new Date(),
    notes: ''
  }
  paymentDialogVisible.value = true
}

const submitPayment = () => {
  if (!selectedSettlement.value || paymentForm.value.amount <= 0) {
    return alert('请输入有效支付金额')
  }
  
  const settlement = selectedSettlement.value
  settlement.paidAmount = (settlement.paidAmount || 0) + paymentForm.value.amount
  settlement.unpaidAmount = settlement.totalAmount - settlement.paidAmount
  settlement.paymentDate = paymentForm.value.paymentDate.toISOString()
  
  if (settlement.unpaidAmount <= 0) {
    settlement.status = 'completed'
  } else {
    settlement.status = 'partial'
  }
  
  paymentDialogVisible.value = false
  alert('支付成功')
}

const deleteSettlement = (settlement: Settlement) => {
  if (confirm('确定要删除此结算单吗？')) {
    settlements.value = settlements.value.filter(s => s.id !== settlement.id)
  }
}

const exportSettlement = () => {
  alert('导出功能开发中...')
}

onMounted(() => {
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 500)
})
</script>

<style scoped>
.settlement-view {
  height: 100%;
  padding: 20px;
}

.overview-cards {
  margin-bottom: 20px;
}

.overview-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
}

.card-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.card-info {
  flex: 1;
}

.card-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
}

.card-label {
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.status-filters {
  margin-bottom: 20px;
}

.filter-card {
  text-align: center;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.filter-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.filter-card.active {
  border: 2px solid #409EFF;
  box-shadow: 0 4px 16px rgba(64,158,255,0.3);
}

.filter-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}

.filter-label {
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.table-card {
  min-height: 500px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.header-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.filter-collapse {
  margin-bottom: 16px;
}

.unit {
  margin-left: 8px;
  color: #909399;
}

.form-tip {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.settlement-detail {
  padding: 10px 0;
}

.related-workorders,
.related-defects,
.repair-photos {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

.related-workorders h4,
.related-defects h4,
.repair-photos h4 {
  margin-bottom: 16px;
  color: #303133;
  font-size: 16px;
}

.repair-photo {
  width: 100%;
  height: 120px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  cursor: pointer;
  transition: transform 0.3s;
}

.repair-photo:hover {
  transform: scale(1.05);
}
</style>
