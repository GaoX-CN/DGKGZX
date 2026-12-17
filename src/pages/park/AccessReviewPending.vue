<template>
  <div class="arp-page">
    <!-- 搜索栏 -->
    <el-form :model="query" inline class="arp-search">
      <el-form-item label="被授权人员">
        <el-input v-model="query.keyword" placeholder="请输入姓名/工号" clearable style="width: 190px" />
      </el-form-item>
      <el-form-item label="所属机构">
        <el-select v-model="query.org" placeholder="全部" clearable style="width: 200px">
          <el-option v-for="org in orgOptions" :key="org" :label="org" :value="org" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
        <el-button :icon="Refresh" @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 页签 -->
    <el-tabs v-model="activeTab" class="arp-tabs" @tab-change="handleTabChange">
      <el-tab-pane name="pending">
        <template #label>
          待审核<span class="arp-tabs__count">{{ pendingCount }}</span>
        </template>
      </el-tab-pane>
      <el-tab-pane name="reviewed">
        <template #label>
          已处理<span class="arp-tabs__count">{{ reviewedCount }}</span>
        </template>
      </el-tab-pane>
    </el-tabs>

    <!-- 操作栏 -->
    <div v-if="activeTab === 'pending'" class="arp-actions">
      <el-button type="primary" :disabled="selection.length === 0" @click="openBatchReview">批量审核</el-button>
      <span v-if="selection.length > 0" class="arp-actions__count">已选 {{ selection.length }} 人</span>
    </div>

    <!-- 审核记录列表 -->
    <el-table
      ref="tableRef"
      :data="tableData"
      v-loading="loading"
      border
      stripe
      style="width: 100%"
      row-key="id"
      @selection-change="handleSelectionChange"
    >
      <el-table-column v-if="activeTab === 'pending'" type="selection" width="45" reserve-selection fixed />
      <el-table-column type="index" label="序号" width="56" align="center" />
      <el-table-column prop="personName" label="被授权人员" width="120" show-overflow-tooltip />
      <el-table-column prop="orgPath" label="所属机构" min-width="210" show-overflow-tooltip />
      <el-table-column label="申请门禁点位" min-width="260">
        <template #default="{ row }">
          <div class="arp-gates">
            <el-tag
              v-for="gateId in row.gatePreviewIds"
              :key="gateId"
              size="small"
              effect="plain"
              class="arp-gates__tag"
              :title="gateNameOf(gateId)"
            >{{ gateNameOf(gateId) }}</el-tag>
            <el-popover
              v-if="row.gateCount > row.gatePreviewIds.length"
              placement="bottom"
              :width="300"
              trigger="hover"
            >
              <template #reference>
                <span class="arp-gates__more">+{{ row.gateCount - row.gatePreviewIds.length }}</span>
              </template>
              <div class="arp-gates__pop">
                <div v-for="item in row.gates" :key="item.gateId" class="arp-gates__pop-item">{{ item.name }}</div>
              </div>
            </el-popover>
          </div>
        </template>
      </el-table-column>
      <el-table-column v-if="activeTab === 'pending'" prop="submittedBy" label="提交人" width="120" show-overflow-tooltip />
      <el-table-column v-if="activeTab === 'pending'" prop="submittedAt" label="提交时间" width="150" />
      <el-table-column v-if="activeTab === 'reviewed'" label="审核结果" width="96" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" :type="resultTagType(row.state)">{{ resultLabel(row.state) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="activeTab === 'reviewed'" prop="reviewedBy" label="处理人" width="110" show-overflow-tooltip />
      <el-table-column v-if="activeTab === 'reviewed'" prop="reviewedAt" label="处理时间" width="150" />
      <el-table-column label="操作" width="96" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openReview(row)">
            {{ activeTab === 'pending' ? '审核' : '详情' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="arp-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
      />
    </div>

    <!-- 审核抽屉 -->
    <el-drawer
      v-model="reviewVisible"
      :title="isReviewed ? '门禁授权审核详情' : '门禁授权审核'"
      direction="rtl"
      size="min(880px, 100%)"
      :close-on-click-modal="false"
    >
      <template v-if="currentRow">
        <div class="arp-detail-head">
          <span class="arp-detail-head__name">{{ currentRow.personName }}</span>
          <el-tag
            size="small"
            :type="isReviewed ? resultTagType(currentRow.state) : 'warning'"
            :effect="isReviewed ? 'plain' : 'dark'"
          >
            {{ isReviewed ? resultLabel(currentRow.state) : '待审核' }}
          </el-tag>
        </div>

        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="所属机构">{{ currentRow.orgPath }}</el-descriptions-item>
          <el-descriptions-item label="提交人">{{ currentRow.submittedBy }}</el-descriptions-item>
          <el-descriptions-item label="提交时间" :span="2">{{ currentRow.submittedAt }}</el-descriptions-item>
          <el-descriptions-item v-if="isReviewed" :label="currentRow.state === 'canceled' ? '撤销人' : '审核人'">{{ currentRow.reviewedBy }}</el-descriptions-item>
          <el-descriptions-item v-if="isReviewed" :label="currentRow.state === 'canceled' ? '撤销时间' : '审核时间'">{{ currentRow.reviewedAt }}</el-descriptions-item>
          <el-descriptions-item v-if="isReviewed" label="审核意见" :span="2">
            {{ currentRow.reviewRemark || '—' }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="arp-section-title">申请门禁点位（{{ currentRow.gateCount }} 个）</div>
        <el-table :data="currentGates" border stripe size="small" max-height="320">
          <el-table-column type="index" label="序号" width="48" align="center" />
          <el-table-column prop="name" label="门禁点位" min-width="196" show-overflow-tooltip />
          <el-table-column prop="pos" label="门禁位置" width="150" show-overflow-tooltip />
          <el-table-column prop="weekdayText" label="开放周期" width="124" show-overflow-tooltip />
          <el-table-column prop="timeText" label="开放时段" width="106" align="center" />
          <el-table-column prop="validText" label="有效期" min-width="150" show-overflow-tooltip />
        </el-table>

        <template v-if="!isReviewed">
          <div class="arp-section-title">审核意见</div>
          <el-input
            v-model="reviewRemark"
            type="textarea"
            :rows="3"
            maxlength="80"
            show-word-limit
            placeholder="选填；选择不同意时须填写原因"
          />
        </template>
      </template>

      <template #footer>
        <el-button @click="reviewVisible = false">{{ isReviewed ? '关闭' : '取消' }}</el-button>
        <template v-if="!isReviewed">
          <el-button type="danger" @click="submitReview('reject')">不同意</el-button>
          <el-button type="primary" @click="submitReview('approve')">同意</el-button>
        </template>
      </template>
    </el-drawer>

    <!-- 批量审核 -->
    <el-dialog
      v-model="batchVisible"
      title="批量审核"
      width="960px"
      top="10vh"
      :close-on-click-modal="false"
      :before-close="handleBatchBeforeClose"
    >
      <template v-if="batchFailed.length === 0">
        <el-table :data="selection" border stripe size="small" max-height="280">
          <el-table-column type="index" label="序号" width="52" align="center" />
          <el-table-column prop="personName" label="被授权人员" width="110" show-overflow-tooltip />
          <el-table-column prop="orgPath" label="所属机构" min-width="160" show-overflow-tooltip />
          <el-table-column prop="weekdayText" label="开放周期" width="130" show-overflow-tooltip />
          <el-table-column label="开放时段" width="132" show-overflow-tooltip>
            <template #default="{ row }">{{ row.timeText }}</template>
          </el-table-column>
          <el-table-column prop="validText" label="授权有效期" width="170" show-overflow-tooltip />
          <el-table-column prop="gateCount" label="门禁点位数" width="96" align="center" />
        </el-table>
      </template>

      <div v-else class="arp-batch-failed">
        <el-alert
          type="warning"
          :closable="false"
          show-icon
          :title="`本轮提交 ${batchLastTotal} 人：成功 ${batchLastSucceeded} 人，${batchFailed.length} 人提交失败`"
          description="失败的单据未生效且仍在待审核列表，可点击下方「重试」按同一结论重新提交；已成功的人员无需重复操作。"
        />
        <el-table :data="batchFailed" border stripe size="small" max-height="280" class="arp-batch-failed__table">
          <el-table-column type="index" label="序号" width="52" align="center" />
          <el-table-column label="被授权人员" width="110" show-overflow-tooltip">
            <template #default="{ row }">{{ row.row.personName }}</template>
          </el-table-column>
          <el-table-column label="所属机构" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.row.orgPath }}</template>
          </el-table-column>
          <el-table-column label="门禁点位数" width="96" align="center">
            <template #default="{ row }">{{ row.row.gateCount }}</template>
          </el-table-column>
          <el-table-column label="失败原因" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.reason }}</template>
          </el-table-column>
        </el-table>
      </div>

      <div class="arp-section-title">审核意见</div>
      <el-input
        v-model="batchRemark"
        type="textarea"
        :rows="3"
        maxlength="80"
        show-word-limit
        placeholder="选填；选择不同意时须填写原因"
      />

      <template #footer>
        <template v-if="batchFailed.length === 0">
          <el-button :disabled="batchSubmitting" @click="requestClose">取消</el-button>
          <el-button type="danger" :loading="batchSubmitting && batchResult === 'reject'" @click="submitBatchReview('reject')">不同意</el-button>
          <el-button type="primary" :loading="batchSubmitting && batchResult === 'approve'" @click="submitBatchReview('approve')">同意</el-button>
        </template>
        <template v-else>
          <el-button :disabled="batchSubmitting" @click="requestClose">关闭</el-button>
          <el-button type="primary" :loading="batchSubmitting" @click="retryFailedBatch">重试（{{ batchFailed.length }} 人）</el-button>
        </template>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import { gateMap, personMap } from '@/data/accessControlData'
import {
  approveOrder,
  personCredentials,
  rejectOrder,
  reviewOrders,
  submitReviewBatch,
} from '@/data/accessFlowState'
import type { AccessSetting, ReviewOrder } from '@/data/accessFlowState'

/* ---------------- 类型 ---------------- */
type ReviewResult = 'approve' | 'reject'
/** 审核单状态：待审核 / 已通过 / 已驳回 / 已撤销 */
type ReviewState = 'pending' | 'approved' | 'rejected' | 'canceled'
/** 列表页签 */
type TabKey = 'pending' | 'reviewed'

interface PendingGateRow {
  gateId: string
  name: string
  pos: string
  weekdayText: string
  timeText: string
  validText: string
}

interface ReviewRow {
  id: number
  personKey: string
  personName: string
  /** 机构 / 部门 / 班组 全层级路径 */
  orgPath: string
  employeeNo: string
  gates: PendingGateRow[]
  /** 列表行内直接展示的门禁点位（最多 2 个） */
  gatePreviewIds: string[]
  gateCount: number
  /** 列表用：全部门禁时段一致则直接显示，否则显示首段与段数 */
  timeText: string
  /** 开放周期（生效星期），审核单级一致 */
  weekdayText: string
  /** 授权有效期，审核单级一致 */
  validText: string
  submittedBy: string
  submittedAt: string
  state: ReviewState
  reviewRemark: string
  reviewedBy: string
  reviewedAt: string
}

/* ---------------- 门禁点位 ---------------- */
const gateNameOf = (gateId: string): string => gateMap.get(gateId)?.name || gateId

/** 门禁位置：楼栋·楼层·区域，逐级拼接到具体点位 */
function gatePositionOf(gateId: string): string {
  const gate = gateMap.get(gateId)
  if (!gate) return '—'
  const parts = [gate.building, gate.floor, gate.area]
    .map(part => (part || '').trim())
    .filter(part => part && part !== '—')
    .filter((part, index, list) => index === 0 || part !== list[index - 1])
  return parts.join('·') || '—'
}

const WEEKDAY_LABEL = ['一', '二', '三', '四', '五', '六', '日']

function weekdaysText(days: number[]): string {
  const list = [...new Set(days)].sort((a, b) => a - b)
  if (list.length === 0) return '—'
  return list.map(day => `周${WEEKDAY_LABEL[day - 1]}`).join('、')
}

function validTextOf(access: AccessSetting): string {
  if (access.validMode === 'forever') return '永久'
  return `${access.validStart} 至 ${access.validEnd}`
}

function resultLabel(state: ReviewState): string {
  if (state === 'approved') return '已通过'
  if (state === 'rejected') return '已驳回'
  if (state === 'canceled') return '已撤销'
  return '待审核'
}

function resultTagType(state: ReviewState): 'success' | 'danger' | 'warning' | 'info' {
  if (state === 'approved') return 'success'
  if (state === 'rejected') return 'danger'
  if (state === 'canceled') return 'info'
  return 'warning'
}

/* ---------------- 审核单 ---------------- */
/** 当前登录的园区通行管理员，审核记录落此人 */
const REVIEWER_NAME = '周振国'

function toRow(order: ReviewOrder): ReviewRow {
  const person = personMap.get(order.personKey)
  const credential = personCredentials[order.personKey]
  const weekdayText = weekdaysText(order.access.weekdays)
  const slotText = order.access.slots.map(slot => `${slot[0]}-${slot[1]}`).join('、') || '—'
  const validText = validTextOf(order.access)
  const gates: PendingGateRow[] = order.gateIds.map(gateId => ({
    gateId,
    name: gateNameOf(gateId),
    pos: gatePositionOf(gateId),
    weekdayText,
    timeText: slotText,
    validText,
  }))
  return {
    id: order.id,
    personKey: order.personKey,
    personName: person?.name || order.personKey,
    orgPath: [person?.org, person?.dept, person?.team].filter(Boolean).join('/') || '—',
    employeeNo: person?.employeeNo || credential?.no || '—',
    gates,
    gatePreviewIds: order.gateIds.slice(0, 2),
    gateCount: gates.length,
    weekdayText,
    timeText: slotText,
    validText,
    submittedBy: order.submittedBy,
    submittedAt: order.submittedAt,
    state: order.state,
    reviewRemark: order.reviewRemark,
    reviewedBy: order.reviewedBy,
    reviewedAt: order.reviewedAt,
  }
}

/* ---------------- 列表 ---------------- */
const orgOptions = computed(() =>
  Array.from(new Set(reviewOrders.value.map(order => personMap.get(order.personKey)?.org || '').filter(Boolean)))
)

const query = reactive({
  keyword: '',
  org: '',
})

const applied = reactive({
  keyword: '',
  org: '',
})

const activeTab = ref<TabKey>('pending')
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)

const allRows = computed<ReviewRow[]>(() =>
  reviewOrders.value
    .slice()
    .sort((left, right) => (left.submittedAt < right.submittedAt ? 1 : -1))
    .map(toRow)
)

const pendingCount = computed(() => allRows.value.filter(row => row.state === 'pending').length)
const reviewedCount = computed(() => allRows.value.filter(row => row.state !== 'pending').length)

const filteredRows = computed<ReviewRow[]>(() => {
  const keyword = applied.keyword.trim().toLowerCase()
  return allRows.value.filter(row => {
    const stateMatched = activeTab.value === 'pending' ? row.state === 'pending' : row.state !== 'pending'
    if (!stateMatched) return false
    if (
      keyword &&
      !row.personName.toLowerCase().includes(keyword) &&
      !row.employeeNo.toLowerCase().includes(keyword)
    ) {
      return false
    }
    if (applied.org && row.orgPath.split('/')[0] !== applied.org) return false
    return true
  })
})

const total = computed(() => filteredRows.value.length)

const tableData = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

function handleTabChange() {
  page.value = 1
  clearSelection()
}

function handleSearch() {
  applied.keyword = query.keyword
  applied.org = query.org
  page.value = 1
}

function handleReset() {
  query.keyword = ''
  query.org = ''
  handleSearch()
}

/* ---------------- 多选 ---------------- */
const tableRef = ref()
const selection = ref<ReviewRow[]>([])

function handleSelectionChange(rows: ReviewRow[]) {
  selection.value = rows
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selection.value = []
}

/* ---------------- 详情 / 审核 ---------------- */
const reviewVisible = ref(false)
const reviewRemark = ref('')
const currentRow = ref<ReviewRow | null>(null)

const currentGates = computed<PendingGateRow[]>(() => currentRow.value?.gates || [])
/** 已审核记录只读，抽屉切到详情模式 */
const isReviewed = computed(() => (currentRow.value?.state ?? 'pending') !== 'pending')

function openReview(row: ReviewRow) {
  currentRow.value = row
  reviewRemark.value = ''
  reviewVisible.value = true
}

function applyReview(ids: number[], result: ReviewResult, opinion: string): number {
  let dispatched = 0
  ids.forEach(id => {
    if (result === 'approve') {
      dispatched += approveOrder(id, REVIEWER_NAME).dispatchedGates
    } else {
      rejectOrder(id, opinion, REVIEWER_NAME)
    }
  })
  return dispatched
}

function submitReview(result: ReviewResult) {
  const row = currentRow.value
  if (!row) return

  const opinion = reviewRemark.value.trim()
  if (result === 'reject' && !opinion) {
    ElMessage.warning('请填写不同意原因')
    return
  }

  const dispatched = applyReview([row.id], result, opinion)
  reviewVisible.value = false
  clearSelection()
  if (tableData.value.length === 0 && page.value > 1) page.value -= 1

  ElMessage.success(
    result === 'approve'
      ? `已同意「${row.personName}」的 ${row.gateCount} 个门禁点位授权，${dispatched} 个点位已重新下发`
      : `已不同意「${row.personName}」的授权申请，本次申请的门禁点位不生效`
  )
}

/* ---------------- 批量审核 ---------------- */
const batchVisible = ref(false)
const batchRemark = ref('')
/** 批量提交是否进行中（模拟网络往返） */
const batchSubmitting = ref(false)
/** 当前批次对应的审核结论（重试失败项沿用） */
const batchResult = ref<ReviewResult>('approve')
/** 本次提交失败的单据（单据状态未变更，保留供重试） */
const batchFailed = ref<Array<{ row: ReviewRow; reason: string }>>([])
/** 最近一次批量提交涉及的人员数（结果汇总用） */
const batchLastTotal = ref(0)
const batchLastSucceeded = ref(0)

function openBatchReview() {
  if (selection.value.length === 0) {
    ElMessage.warning('请先勾选需要审核的人员')
    return
  }
  batchRemark.value = ''
  resetBatchState()
  batchVisible.value = true
}

function resetBatchState() {
  batchFailed.value = []
  batchLastTotal.value = 0
  batchLastSucceeded.value = 0
  batchSubmitting.value = false
}

function submitBatchReview(result: ReviewResult) {
  if (batchSubmitting.value) return
  const rows = selection.value
  if (rows.length === 0) return
  runBatchSubmit(rows, result)
}

/** 重试：仅重新提交失败单据，沿用同一结论与审核意见 */
function retryFailedBatch() {
  if (batchSubmitting.value || batchFailed.value.length === 0) return
  runBatchSubmit(batchFailed.value.map(item => item.row), batchResult.value)
}

/**
 * 批量提交：模拟网络往返，按单返回成败。
 * 全部成功则关闭弹窗并提示；部分失败则保留弹窗切换为失败清单视图，等待重试。
 */
function runBatchSubmit(rows: ReviewRow[], result: ReviewResult) {
  const opinion = batchRemark.value.trim()
  if (result === 'reject' && !opinion) {
    ElMessage.warning('请填写不同意原因')
    return
  }

  batchResult.value = result
  batchSubmitting.value = true
  batchLastTotal.value = rows.length
  void submitReviewBatch(rows.map(row => row.id), result, opinion, REVIEWER_NAME).then(outcome => {
    batchSubmitting.value = false
    if (outcome.failed.length > 0) {
      batchFailed.value = outcome.failed.map(item => ({
        row: rows.find(row => row.id === item.orderId) as ReviewRow,
        reason: item.reason,
      }))
      batchLastSucceeded.value = outcome.succeeded
      // 成功项已处理并退出待审列表，清空主列表勾选，避免勾选状态失真
      clearSelection()
      if (tableData.value.length === 0 && page.value > 1) page.value -= 1
      ElMessage.warning(`${outcome.failed.length} 人单据提交失败，单据未生效，可点击重试`)
      return
    }

    const gateTotal = rows.reduce((sum, row) => sum + row.gateCount, 0)
    batchVisible.value = false
    resetBatchState()
    clearSelection()
    if (tableData.value.length === 0 && page.value > 1) page.value -= 1
    ElMessage.success(
      result === 'approve'
        ? `已同意 ${rows.length} 名人员的 ${gateTotal} 个门禁点位授权，${outcome.dispatchedGates} 个点位已重新下发`
        : `已不同意 ${rows.length} 名人员的授权申请，本次申请的门禁点位均不生效`
    )
  })
}

function closeBatchDialog() {
  batchVisible.value = false
  resetBatchState()
}

/** 关闭（取消/关闭按钮）：存在未处理的失败单据时先二次确认 */
function requestClose() {
  if (batchSubmitting.value) return
  if (batchFailed.value.length > 0) {
    ElMessageBox.confirm(
      `${batchFailed.value.length} 人单据提交失败且未生效，关闭后需重新勾选再提交，确定关闭？`,
      '关闭批量审核',
      { type: 'warning', confirmButtonText: '确定关闭', cancelButtonText: '继续处理' }
    )
      .then(() => closeBatchDialog())
      .catch(() => {})
    return
  }
  closeBatchDialog()
}

/** 右上角/ESC 关闭：走同一关闭确认 */
function handleBatchBeforeClose(done: () => void) {
  if (batchSubmitting.value) return
  if (batchFailed.value.length > 0) {
    requestClose()
    return
  }
  done()
}
</script>

<style scoped lang="scss">
.arp-page {
  max-width: 1560px;
  padding: 20px;
}

.arp-search {
  margin-bottom: 4px;
}

.arp-tabs :deep(.el-tabs__header) {
  margin-bottom: 8px;
}

.arp-tabs :deep(.el-tabs__content) {
  display: none;
}

.arp-tabs__count {
  margin-left: 4px;
  font-size: 12px;
  color: #909399;
}

.arp-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.arp-actions__count {
  font-size: 12px;
  color: #909399;
}

.arp-gates {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.arp-gates__tag {
  max-width: 168px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arp-gates__more {
  padding: 0 4px;
  font-size: 12px;
  color: #409eff;
  cursor: pointer;
}

.arp-gates__pop-item {
  padding: 2px 0;
  font-size: 12px;
  line-height: 1.6;
  color: #606266;
}

.arp-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}

.arp-detail-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 12px;
}

.arp-detail-head__name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.arp-section-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.arp-batch-failed {
  .el-alert {
    margin-bottom: 10px;
  }
}
</style>
