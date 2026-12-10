<template>
  <div class="vd-page">
    <!-- 搜索栏 -->
    <el-form :model="query" inline class="vd-search">
      <el-form-item label="所属园区">
        <el-select v-model="query.parkArea" placeholder="全部" clearable style="width: 170px">
          <el-option v-for="name in parkAreas" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item label="停车场">
        <el-select v-model="query.lotName" placeholder="全部" clearable style="width: 180px">
          <el-option v-for="name in lotNames" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
        <el-button :icon="Refresh" @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 指标卡 -->
    <el-row :gutter="12" class="vd-kpi">
      <el-col :span="4">
        <div class="vd-kpi-card">
          <div class="vd-kpi-card__icon vd-kpi-card__icon--primary">
            <el-icon :size="22"><Van /></el-icon>
          </div>
          <div class="vd-kpi-card__body">
            <div class="vd-kpi-card__value">{{ kpi.currentTraffic }}</div>
            <div class="vd-kpi-card__label">当前车流量（辆）</div>
          </div>
        </div>
      </el-col>
      <el-col :span="4">
        <div class="vd-kpi-card">
          <div class="vd-kpi-card__icon vd-kpi-card__icon--info">P</div>
          <div class="vd-kpi-card__body">
            <div class="vd-kpi-card__value">{{ kpi.totalSpots }}</div>
            <div class="vd-kpi-card__label">总车位（个）</div>
          </div>
        </div>
      </el-col>
      <el-col :span="4">
        <div class="vd-kpi-card">
          <div class="vd-kpi-card__icon vd-kpi-card__icon--success">P</div>
          <div class="vd-kpi-card__body">
            <div class="vd-kpi-card__value">{{ kpi.allocatedSpots }}</div>
            <div class="vd-kpi-card__label">已分配车位（个）</div>
          </div>
        </div>
      </el-col>
      <el-col :span="4">
        <div class="vd-kpi-card">
          <div class="vd-kpi-card__icon vd-kpi-card__icon--warning">
            <el-icon :size="22"><Van /></el-icon>
          </div>
          <div class="vd-kpi-card__body">
            <div class="vd-kpi-card__value">{{ kpi.unfixedInPark }}</div>
            <div class="vd-kpi-card__label">在场非固定车位车辆（辆）</div>
          </div>
        </div>
      </el-col>
      <el-col :span="4">
        <div class="vd-kpi-card">
          <div class="vd-kpi-card__icon vd-kpi-card__icon--danger">
            <el-icon :size="22"><Van /></el-icon>
          </div>
          <div class="vd-kpi-card__body">
            <div class="vd-kpi-card__value">{{ kpi.temporaryInPark }}</div>
            <div class="vd-kpi-card__label">在场临时车辆（辆）</div>
          </div>
        </div>
      </el-col>
      <el-col :span="4">
        <div class="vd-kpi-card">
          <div class="vd-kpi-card__icon vd-kpi-card__icon--free">P</div>
          <div class="vd-kpi-card__body">
            <div class="vd-kpi-card__value">{{ kpi.freeSpots }}</div>
            <div class="vd-kpi-card__label">空车位（个）</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <div class="vd-main">
      <!-- 进出场流量图 -->
      <div class="vd-panel vd-panel--traffic">
        <div class="vd-panel__title">
          <el-icon class="vd-panel__icon"><TrendCharts /></el-icon>
          <span>进出场流量图</span>
        </div>

        <div class="vd-toolbar">
          <el-radio-group v-model="granularity" class="vd-granularity" @change="handleTimeApply">
            <el-radio-button value="year">年</el-radio-button>
            <el-radio-button value="month">月</el-radio-button>
            <el-radio-button value="week">周</el-radio-button>
            <el-radio-button value="range">任意</el-radio-button>
          </el-radio-group>

          <template v-if="granularity === 'year'">
            <el-date-picker v-model="yearStart" type="year" placeholder="选择日期" value-format="YYYY" style="width: 132px" />
            <span class="vd-toolbar__sep">至</span>
            <el-date-picker v-model="yearEnd" type="year" placeholder="选择日期" value-format="YYYY" style="width: 132px" />
          </template>
          <template v-else-if="granularity === 'month'">
            <el-date-picker v-model="monthStart" type="month" placeholder="选择日期" value-format="YYYY-MM" style="width: 132px" />
            <span class="vd-toolbar__sep">至</span>
            <el-date-picker v-model="monthEnd" type="month" placeholder="选择日期" value-format="YYYY-MM" style="width: 132px" />
          </template>
          <template v-else-if="granularity === 'week'">
            <el-date-picker
              v-model="weekPick"
              type="week"
              placeholder="选择日期"
              format="YYYY-ww[周]"
              value-format="YYYY-MM-DD"
              style="width: 160px"
            />
          </template>
          <template v-else>
            <el-date-picker
              v-model="rangeStart"
              type="date"
              placeholder="选择日期"
              value-format="YYYY-MM-DD"
              style="width: 140px"
            />
            <span class="vd-toolbar__sep">至</span>
            <el-date-picker
              v-model="rangeEnd"
              type="date"
              placeholder="选择日期"
              value-format="YYYY-MM-DD"
              style="width: 140px"
            />
          </template>

          <el-button type="primary" size="default" @click="handleTimeApply">查询</el-button>
          <el-button size="default" @click="handleTimeReset">重置</el-button>
        </div>

        <TrendLineChart
          :labels="labels"
          :series="trafficSeries"
          unit="单位（车次）"
          value-suffix=" 车次"
          :height="260"
        />
      </div>

      <!-- 进出车流统计 -->
      <div class="vd-panel vd-panel--stat">
        <div class="vd-panel__title">
          <el-icon class="vd-panel__icon"><DataAnalysis /></el-icon>
          <span>进出车流统计</span>
        </div>
        <div class="vd-stat-list">
          <div class="vd-stat-item vd-stat-item--enter">
            <div class="vd-stat-item__icon">
              <el-icon :size="22"><Van /></el-icon>
            </div>
            <div class="vd-stat-item__body">
              <div class="vd-stat-item__label">进场车流</div>
              <div class="vd-stat-item__value">{{ trafficSummary.enter }} <span>辆</span></div>
            </div>
          </div>
          <div class="vd-stat-item vd-stat-item--leave">
            <div class="vd-stat-item__icon">
              <el-icon :size="22"><Van /></el-icon>
            </div>
            <div class="vd-stat-item__body">
              <div class="vd-stat-item__label">出场车流</div>
              <div class="vd-stat-item__value">{{ trafficSummary.leave }} <span>辆</span></div>
            </div>
          </div>
          <div class="vd-stat-item vd-stat-item--duration">
            <div class="vd-stat-item__icon">
              <el-icon :size="22"><Timer /></el-icon>
            </div>
            <div class="vd-stat-item__body">
              <div class="vd-stat-item__label">平均停车时长(分钟)</div>
              <div class="vd-stat-item__value">{{ trafficSummary.avgDuration }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 车位利用率 -->
    <div class="vd-panel vd-panel--usage">
      <div class="vd-panel__title">
        <el-icon class="vd-panel__icon"><PieChart /></el-icon>
        <span>车位利用率</span>
      </div>
      <TrendLineChart
        :labels="labels"
        :series="usageSeries"
        unit="单位（%）"
        value-suffix=" %"
        :height="240"
        fill
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Search, Refresh, Van, Timer, TrendCharts, DataAnalysis, PieChart } from '@element-plus/icons-vue'
import TrendLineChart from '@/components/common/TrendLineChart.vue'
import { spotStatsOf } from '@/data/parkingSpaceData'

type Granularity = 'year' | 'month' | 'week' | 'range'

const parkAreas = ['东莞空港中心']
const lotNames = ['主地块行政车场', '北部区域车场']

const query = reactive({ parkArea: '', lotName: '' })
const applied = reactive({ parkArea: '', lotName: '' })

/* ---------------- 时间维度 ---------------- */
const granularity = ref<Granularity>('range')
const yearStart = ref('2026')
const yearEnd = ref('2026')
const monthStart = ref('2026-12')
const monthEnd = ref('2026-12')
const weekPick = ref('2026-12-07')
const rangeStart = ref('2026-12-03')
const rangeEnd = ref('2026-12-09')

const appliedTime = reactive({
  granularity: 'range' as Granularity,
  yearStart: '2026',
  yearEnd: '2026',
  monthStart: '2026-12',
  monthEnd: '2026-12',
  weekPick: '2026-12-07',
  rangeStart: '2026-12-03',
  rangeEnd: '2026-12-09',
})

function handleTimeApply() {
  appliedTime.granularity = granularity.value
  appliedTime.yearStart = yearStart.value
  appliedTime.yearEnd = yearEnd.value
  appliedTime.monthStart = monthStart.value
  appliedTime.monthEnd = monthEnd.value
  appliedTime.weekPick = weekPick.value
  appliedTime.rangeStart = rangeStart.value
  appliedTime.rangeEnd = rangeEnd.value
}

function handleTimeReset() {
  yearStart.value = '2026'
  yearEnd.value = '2026'
  monthStart.value = '2026-12'
  monthEnd.value = '2026-12'
  weekPick.value = '2026-12-07'
  rangeStart.value = '2026-12-03'
  rangeEnd.value = '2026-12-09'
  granularity.value = 'range'
  handleTimeApply()
}

function handleSearch() {
  applied.parkArea = query.parkArea
  applied.lotName = query.lotName
}

function handleReset() {
  query.parkArea = ''
  query.lotName = ''
  handleSearch()
}

/* ---------------- 时间桶 ---------------- */
interface Bucket {
  key: string
  label: string
  weekday?: number
}

function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

function formatMonthDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${month}-${day}`
}

function buildBuckets(): Bucket[] {
  const time = appliedTime

  if (time.granularity === 'year') {
    const start = Number(time.yearStart) || 2026
    const end = Number(time.yearEnd) || start
    if (start === end) {
      return Array.from({ length: 12 }, (_, index) => ({
        key: `${start}-${index + 1}`,
        label: `${index + 1}月`,
      }))
    }
    const from = Math.min(start, end)
    const to = Math.max(start, end)
    return Array.from({ length: to - from + 1 }, (_, index) => ({
      key: `${from + index}`,
      label: `${from + index}年`,
    }))
  }

  if (time.granularity === 'month') {
    const startDate = parseDate(`${time.monthStart || '2026-12'}-01`)
    const endDate = parseDate(`${time.monthEnd || time.monthStart || '2026-12'}-01`)
    const sameMonth =
      startDate.getFullYear() === endDate.getFullYear() && startDate.getMonth() === endDate.getMonth()
    if (sameMonth) {
      const days = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate()
      return Array.from({ length: days }, (_, index) => {
        const date = new Date(startDate.getFullYear(), startDate.getMonth(), index + 1)
        return { key: `D${index + 1}`, label: formatMonthDay(date), weekday: date.getDay() }
      })
    }
    const from = startDate <= endDate ? startDate : endDate
    const to = startDate <= endDate ? endDate : startDate
    const buckets: Bucket[] = []
    const cursor = new Date(from.getFullYear(), from.getMonth(), 1)
    while (cursor <= to) {
      buckets.push({
        key: `${cursor.getFullYear()}-${cursor.getMonth() + 1}`,
        label: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      })
      cursor.setMonth(cursor.getMonth() + 1)
    }
    return buckets
  }

  if (time.granularity === 'week') {
    const picked = parseDate(time.weekPick || '2026-12-07')
    const offset = (picked.getDay() + 6) % 7
    const monday = new Date(picked)
    monday.setDate(picked.getDate() - offset)
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday)
      date.setDate(monday.getDate() + index)
      return { key: `W${index}`, label: formatMonthDay(date), weekday: date.getDay() }
    })
  }

  const startDate = parseDate(time.rangeStart || '2026-12-03')
  const endDate = parseDate(time.rangeEnd || time.rangeStart || '2026-12-03')
  const from = startDate <= endDate ? startDate : endDate
  const to = startDate <= endDate ? endDate : startDate
  const totalDays = Math.round((to.getTime() - from.getTime()) / 86400000) + 1

  if (totalDays > 45) {
    const buckets: Bucket[] = []
    const cursor = new Date(from.getFullYear(), from.getMonth(), 1)
    while (cursor <= to) {
      buckets.push({
        key: `R${cursor.getFullYear()}-${cursor.getMonth() + 1}`,
        label: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      })
      cursor.setMonth(cursor.getMonth() + 1)
    }
    return buckets
  }

  return Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(from)
    date.setDate(from.getDate() + index)
    return { key: `R${index}`, label: formatMonthDay(date), weekday: date.getDay() }
  })
}

const buckets = computed<Bucket[]>(() => buildBuckets())
const labels = computed(() => buckets.value.map(item => item.label))

/* ---------------- 图表数据 ---------------- */
function hashCode(text: string): number {
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

function ratio(text: string, salt: string): number {
  return (hashCode(`${text}|${salt}|${applied.parkArea}|${applied.lotName}`) % 1000) / 1000
}

const scaleFactor = computed(() => (appliedTime.granularity === 'year' ? 16 : 1))

function weekdayFactor(weekday?: number): number {
  if (weekday === undefined) return 1
  if (weekday === 0 || weekday === 6) return 0.58
  if (weekday === 5) return 0.92
  return 1.08
}

const trafficSeries = computed(() => {
  const enter: number[] = []
  const leave: number[] = []
  buckets.value.forEach(bucket => {
    const base = 68 + ratio(bucket.key, 'enter') * 46
    const enterValue = Math.round(base * weekdayFactor(bucket.weekday) * scaleFactor.value)
    const leaveValue = Math.round(
      base * weekdayFactor(bucket.weekday) * (0.86 + ratio(bucket.key, 'leave') * 0.2) * scaleFactor.value,
    )
    enter.push(enterValue)
    leave.push(leaveValue)
  })
  return [
    { name: '进场', color: '#409eff', data: enter },
    { name: '出场', color: '#e6a23c', data: leave },
  ]
})

const usageSeries = computed(() => {
  const data = buckets.value.map(bucket => {
    const base = 56 + ratio(bucket.key, 'usage') * 22
    return Math.round(base + (weekdayFactor(bucket.weekday) - 1) * 14)
  })
  return [{ name: '车位利用率', color: '#409eff', data }]
})

const trafficSummary = computed(() => {
  const enter = trafficSeries.value[0].data.reduce((sum, value) => sum + value, 0)
  const leave = trafficSeries.value[1].data.reduce((sum, value) => sum + value, 0)
  const durationMap: Record<string, number> = { 主地块行政车场: 104, 北部区域车场: 78 }
  return {
    enter,
    leave,
    avgDuration: durationMap[applied.lotName] || 96,
  }
})

/* ---------------- 指标卡 ---------------- */
/* 空车位 = 总车位 - 已分配车位 - 在场非固定车位车辆 - 在场临时车辆，数据取自共享停车空间数据 */
const kpi = computed(() => spotStatsOf(applied.lotName))
</script>

<style scoped lang="scss">
.vd-page {
  max-width: 1560px;
  padding: 20px;
}

.vd-search {
  padding: 16px 16px 0;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fff;
}

.vd-kpi {
  margin-top: 16px;
}

.vd-kpi-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 14px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.vd-kpi-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  flex-shrink: 0;
  font-size: 18px;
  font-weight: 700;
}

.vd-kpi-card__icon--primary {
  background: #ecf5ff;
  color: #409eff;
}

.vd-kpi-card__icon--success {
  background: #f0f9eb;
  color: #67c23a;
}

.vd-kpi-card__icon--warning {
  background: #fdf6ec;
  color: #e6a23c;
}

.vd-kpi-card__icon--info {
  background: #f4f4f5;
  color: #909399;
}

.vd-kpi-card__icon--danger {
  background: #fef0f0;
  color: #f56c6c;
}

.vd-kpi-card__icon--free {
  background: #ecf5ff;
  color: #409eff;
}

.vd-kpi-card__body {
  min-width: 0;
}

.vd-kpi-card__value {
  font-size: 24px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;
}

.vd-kpi-card__sub {
  margin-left: 2px;
  font-size: 15px;
  font-weight: 500;
  color: #909399;
}

.vd-kpi-card__label {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.35;
  color: #909399;
}

.vd-main {
  display: flex;
  gap: 16px;
  margin-top: 16px;
}

.vd-panel {
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.vd-panel--traffic {
  flex: 1;
  min-width: 0;
}

.vd-panel--stat {
  flex: 0 0 300px;
}

.vd-panel--usage {
  margin-top: 16px;
}

.vd-panel__title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.vd-panel__icon {
  font-size: 17px;
  color: #409eff;
}

.vd-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.vd-toolbar__sep {
  font-size: 13px;
  color: #606266;
}

.vd-granularity {
  margin-right: 4px;
}

.vd-stat-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.vd-stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 6px;
}

.vd-stat-item--enter {
  background: #ecf5ff;
}

.vd-stat-item--leave {
  background: #fdf6ec;
}

.vd-stat-item--duration {
  background: #f4f8ff;
}

.vd-stat-item__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #fff;
  color: #409eff;
  flex-shrink: 0;
}

.vd-stat-item--leave .vd-stat-item__icon {
  color: #e6a23c;
}

.vd-stat-item__label {
  font-size: 13px;
  color: #606266;
}

.vd-stat-item__value {
  margin-top: 2px;
  font-size: 22px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;

  span {
    font-size: 13px;
    font-weight: 400;
    color: #909399;
  }
}
</style>
