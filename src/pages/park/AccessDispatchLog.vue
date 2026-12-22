<template>
  <div class="adl-page">
    <!-- 搜索栏 -->
    <el-form :model="query" inline class="adl-search">
      <el-form-item label="人员">
        <el-input v-model="query.keyword" placeholder="姓名 / 工号" clearable style="width: 180px" />
      </el-form-item>
      <el-form-item label="下发结果">
        <el-select v-model="query.result" placeholder="全部" clearable style="width: 132px">
          <el-option label="下发成功" value="success" />
          <el-option label="下发失败" value="failed" />
        </el-select>
      </el-form-item>
      <el-form-item label="下发时间">
        <el-date-picker
          v-model="query.range"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          range-separator="至"
          style="width: 250px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
        <el-button :icon="Refresh" @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作栏 -->
    <div class="adl-actions">
      <el-button :icon="Refresh" @click="handleRefresh">刷新</el-button>
    </div>

    <!-- 下发记录列表 -->
    <el-table :data="tableData" v-loading="loading" border stripe style="width: 100%">
      <el-table-column type="index" label="序号" width="56" align="center" :index="indexOf" />
      <el-table-column prop="at" label="下发时间" width="150" />
      <el-table-column label="被授权人员" width="150">
        <template #default="{ row }">{{ row.name }}</template>
      </el-table-column>
      <el-table-column label="凭证类型" width="96" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" :type="row.credentialType === 'face' ? 'primary' : 'warning'">
            {{ row.credentialType === 'face' ? '人脸' : '门禁卡' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="credentialNo" label="凭证编号" width="292" show-overflow-tooltip />
      <el-table-column prop="orgPath" label="所属机构" min-width="200" show-overflow-tooltip />
      <el-table-column label="门禁点位数" width="104" align="center">
        <template #default="{ row }">{{ row.gates.length }} 台</template>
      </el-table-column>
      <el-table-column label="下发结果" width="100" align="center">
        <template #default="{ row }">
          <el-tooltip :disabled="!row.failNote" :content="row.failNote" placement="top">
            <el-tag size="small" :type="row.result === 'success' ? 'success' : 'danger'" effect="plain">
              {{ row.result === 'success' ? '成功' : '失败' }}
            </el-tag>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="76" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
      <template #empty>
        <div class="adl-table-empty">暂无下发记录</div>
      </template>
    </el-table>

    <!-- 分页 -->
    <div class="adl-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
      />
    </div>

    <!-- 详情抽屉 -->
    <el-drawer
      v-model="detailVisible"
      title="权限下发记录详情"
      direction="rtl"
      size="min(880px, 100%)"
    >
      <template v-if="currentRow">
        <div class="adl-detail-head">
          <span class="adl-detail-head__name">{{ currentRow.name }}</span>
          <el-tag size="small" :type="currentRow.result === 'success' ? 'success' : 'danger'" effect="dark">
            {{ currentRow.result === 'success' ? '下发成功' : '下发失败' }}
          </el-tag>
        </div>

        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="所属机构" :span="2">{{ currentRow.orgPath }}</el-descriptions-item>
          <el-descriptions-item label="凭证类型">
            {{ currentRow.credentialType === 'face' ? '人脸' : '门禁卡' }}
          </el-descriptions-item>
          <el-descriptions-item label="凭证编号">{{ currentRow.credentialNo }}</el-descriptions-item>
          <el-descriptions-item label="触发方式">{{ currentRow.triggerLabel }}</el-descriptions-item>
          <el-descriptions-item label="有效期">{{ currentRow.validText }}</el-descriptions-item>
          <el-descriptions-item label="下发时间">{{ currentRow.at }}</el-descriptions-item>
          <el-descriptions-item label="生效时段" :span="2">{{ currentRow.timeText }}</el-descriptions-item>
          <el-descriptions-item label="生效星期" :span="2">{{ currentRow.weekdayText }}</el-descriptions-item>
        </el-descriptions>

        <div class="adl-section-title">门禁点位（{{ currentRow.gates.length }} 个）</div>
        <el-table :data="currentRow.gates" border stripe size="small" max-height="340">
          <el-table-column type="index" label="序号" width="52" align="center" />
          <el-table-column prop="name" label="门禁名称" min-width="220" show-overflow-tooltip />
          <el-table-column prop="pos" label="门禁位置" width="150" show-overflow-tooltip />
          <el-table-column prop="deviceNo" label="门禁编号" width="280" show-overflow-tooltip />
        </el-table>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Search, Refresh } from '@element-plus/icons-vue'
import { gateMap, personMap } from '@/data/accessControlData'
import {
  dispatchRecords,
  dispatchResultOf,
  firstFailureNote,
} from '@/data/accessFlowState'
import type { CredentialType, DispatchRecord, DispatchResult, DispatchTrigger } from '@/data/accessFlowState'

/* ---------------- 类型 ---------------- */
interface GateRow {
  gateId: string
  name: string
  pos: string
  deviceNo: string
}

interface DispatchRow {
  personKey: string
  name: string
  employeeNo: string
  orgPath: string
  credentialType: CredentialType
  credentialNo: string
  triggerLabel: string
  at: string
  weekdayText: string
  timeText: string
  validText: string
  gates: GateRow[]
  result: DispatchResult
  failNote: string
}

/* ---------------- 数据 ---------------- */
function orgPathOf(personKey: string): string {
  const person = personMap.get(personKey)
  if (!person) return '—'
  return [person.org, person.dept, person.team].filter(Boolean).join('/')
}

function gatePosOf(gateId: string): string {
  const gate = gateMap.get(gateId)
  if (!gate) return '—'
  return `${gate.building}·${gate.floor}·${gate.area}`
}

const WEEKDAY_LABEL = ['一', '二', '三', '四', '五', '六', '日']

function weekdaysText(days: number[]): string {
  const list = [...new Set(days)].sort((a, b) => a - b)
  if (list.length === 0) return '—'
  return list.map(day => `周${WEEKDAY_LABEL[day - 1]}`).join('、')
}

function timeRangesText(ranges: [string, string][]): string {
  if (ranges.length === 0) return '—'
  return ranges.map(range => `${range[0]}-${range[1]}`).join('、')
}

function validTextOf(record: DispatchRecord): string {
  if (record.validMode === 'forever') return '永久'
  return `${record.validStart} 至 ${record.validEnd}`
}

const TRIGGER_LABEL: Record<DispatchTrigger, string> = {
  open: '权限开通',
  review: '审核通过重发',
  close: '关闭权限收权',
  retry: '人工重试',
  'card-issue': '发卡自动下发',
  'card-loss': '挂失单卡收权',
  'card-unloss': '解挂自动补发',
  'card-cancel': '注销单卡收权',
}

function toRow(record: DispatchRecord): DispatchRow {
  const person = personMap.get(record.personKey)
  const gates: GateRow[] = record.gates.map(item => {
    const gate = gateMap.get(item.gateId)
    return {
      gateId: item.gateId,
      name: gate?.name || item.gateId,
      pos: gatePosOf(item.gateId),
      deviceNo: gate?.deviceNo || '—',
    }
  })
  return {
    personKey: record.personKey,
    name: person?.name || record.personKey,
    employeeNo: person?.employeeNo || '—',
    orgPath: orgPathOf(record.personKey),
    credentialType: record.credentialType,
    credentialNo: record.credentialNo,
    triggerLabel: TRIGGER_LABEL[record.trigger] || record.trigger,
    at: record.at,
    weekdayText: weekdaysText(record.weekdays),
    timeText: timeRangesText(record.timeRanges),
    validText: validTextOf(record),
    gates,
    result: dispatchResultOf(record),
    failNote: firstFailureNote(record),
  }
}

const allRows = computed<DispatchRow[]>(() => dispatchRecords.value.map(toRow))

/* ---------------- 查询 ---------------- */
const query = reactive({
  keyword: '',
  result: '' as '' | DispatchResult,
  range: [] as string[],
})

const applied = reactive({
  keyword: '',
  result: '' as '' | DispatchResult,
  range: [] as string[],
})

const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)

const filteredRows = computed<DispatchRow[]>(() => {
  const keyword = applied.keyword.trim().toLowerCase()
  const [start, end] = applied.range
  return allRows.value.filter(row => {
    if (keyword && !row.name.toLowerCase().includes(keyword) && !row.employeeNo.toLowerCase().includes(keyword)) {
      return false
    }
    if (applied.result && row.result !== applied.result) return false
    if (start && row.at.slice(0, 10) < start) return false
    if (end && row.at.slice(0, 10) > end) return false
    return true
  })
})

const total = computed(() => filteredRows.value.length)

const tableData = computed(() => {
  const begin = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(begin, begin + pageSize.value)
})

function indexOf(index: number): number {
  return (page.value - 1) * pageSize.value + index + 1
}

function handleSearch() {
  applied.keyword = query.keyword
  applied.result = query.result
  applied.range = query.range ? [...query.range] : []
  page.value = 1
}

function handleReset() {
  query.keyword = ''
  query.result = ''
  query.range = []
  handleSearch()
}

function handleRefresh() {
  loading.value = true
  window.setTimeout(() => {
    loading.value = false
  }, 300)
}

/* ---------------- 详情 ---------------- */
const detailVisible = ref(false)
const currentRow = ref<DispatchRow | null>(null)

function openDetail(row: DispatchRow) {
  currentRow.value = row
  detailVisible.value = true
}
</script>

<style scoped lang="scss">
.adl-page {
  max-width: 1560px;
  padding: 20px;
}

.adl-search {
  padding: 16px 16px 0;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fff;
}

.adl-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
}

.adl-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}

.adl-table-empty {
  padding: 18px 0;
  font-size: 13px;
  color: #909399;
}

.adl-detail-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;

  &__name {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }
}

.adl-section-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}
</style>
