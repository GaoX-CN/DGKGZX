<template>
  <div class="tlc">
    <div class="tlc__head">
      <span v-if="unit" class="tlc__unit">{{ unit }}</span>
      <div v-if="series.length" class="tlc__legend">
        <span v-for="item in series" :key="item.name" class="tlc__legend-item">
          <span class="tlc__legend-dot" :style="{ background: item.color, borderColor: item.color }" />
          {{ item.name }}
        </span>
      </div>
    </div>

    <div class="tlc__body" :style="{ height: `${height}px` }">
      <div class="tlc__yaxis">
        <span v-for="tick in yTicks" :key="tick.key" class="tlc__y-label" :style="{ top: `${tick.top}%` }">
          {{ tick.label }}
        </span>
      </div>

      <div class="tlc__plot" @mouseleave="activeIndex = null">
        <div class="tlc__grid">
          <span v-for="tick in yTicks" :key="`g-${tick.key}`" class="tlc__grid-line" :style="{ top: `${tick.top}%` }" />
        </div>

        <svg class="tlc__lines" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon
            v-if="fill && series.length === 1"
            :points="areaPoints(series[0].data)"
            :fill="series[0].color"
            fill-opacity="0.12"
            stroke="none"
          />
          <polyline
            v-for="item in series"
            :key="`l-${item.name}`"
            :points="linePoints(item.data)"
            fill="none"
            :stroke="item.color"
            stroke-width="2"
            stroke-linejoin="round"
            stroke-linecap="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>

        <span
          v-for="band in bands"
          :key="`b-${band.key}`"
          class="tlc__band"
          :style="{ left: `${band.left}%`, width: `${band.width}%` }"
          @mouseenter="activeIndex = band.index"
        />

        <template v-if="labels.length === 1">
          <span
            v-for="item in series"
            :key="`s-${item.name}`"
            class="tlc__dot"
            :style="{ left: '50%', top: `${pointTop(item.data[0] ?? 0)}%`, background: item.color }"
          />
        </template>

        <template v-if="activeItem">
          <span
            v-for="(item, idx) in series"
            :key="`d-${item.name}`"
            class="tlc__dot"
            :style="{
              left: `${activeItem.left}%`,
              top: `${pointTop(item.data[activeIndex ?? 0])}%`,
              background: item.color,
            }"
          />
          <div class="tlc__tooltip" :style="tooltipStyle">
            <div class="tlc__tooltip-title">{{ activeItem.label }}</div>
            <div v-for="item in series" :key="`t-${item.name}`" class="tlc__tooltip-row">
              <span class="tlc__legend-dot" :style="{ background: item.color, borderColor: item.color }" />
              {{ item.name }}：{{ item.data[activeIndex ?? 0] }}{{ valueSuffix }}
            </div>
          </div>
        </template>

        <div class="tlc__xaxis">
          <span v-for="(label, idx) in labels" :key="`x-${idx}`" class="tlc__x-label">
            {{ showLabel(idx) ? label : '' }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

interface ChartSeries {
  name: string
  color: string
  data: number[]
}

const props = withDefaults(
  defineProps<{
    labels: string[]
    series: ChartSeries[]
    unit?: string
    valueSuffix?: string
    height?: number
    fill?: boolean
    top?: number
    bottom?: number
  }>(),
  {
    unit: '',
    valueSuffix: '',
    height: 240,
    fill: false,
    top: 8,
    bottom: 94,
  },
)

const activeIndex = ref<number | null>(null)

function niceStep(raw: number): number {
  if (raw <= 0) return 1
  const exponent = Math.floor(Math.log10(raw))
  const base = Math.pow(10, exponent)
  const ratio = raw / base
  let multiplier = 1
  if (ratio <= 1) multiplier = 1
  else if (ratio <= 2) multiplier = 2
  else if (ratio <= 2.5) multiplier = 2.5
  else if (ratio <= 5) multiplier = 5
  else multiplier = 10
  return multiplier * base
}

const maxValue = computed(() => {
  const values = props.series.flatMap(item => item.data)
  if (values.length === 0) return 4
  const max = Math.max(...values, 1)
  return niceStep(max / 4) * 4
})

const ticks = computed(() => [1, 0.75, 0.5, 0.25, 0])

const yTicks = computed(() =>
  ticks.value.map((ratio, index) => {
    const value = maxValue.value * ratio
    const top = props.top + (1 - ratio) * (props.bottom - props.top)
    return {
      key: index,
      top,
      label: Number.isInteger(value) ? String(value) : value.toFixed(1),
    }
  }),
)

function pointTop(value: number): number {
  const ratio = value / maxValue.value
  return props.top + (1 - Math.min(ratio, 1)) * (props.bottom - props.top)
}

function pointLeft(index: number): number {
  const count = props.labels.length || 1
  return ((index + 0.5) / count) * 100
}

function linePoints(data: number[]): string {
  return data.map((value, index) => `${pointLeft(index)},${pointTop(value)}`).join(' ')
}

function areaPoints(data: number[]): string {
  if (data.length === 0) return ''
  const base = props.bottom
  const points = data.map((value, index) => `${pointLeft(index)},${pointTop(value)}`)
  return [`${pointLeft(0)},${base}`, ...points, `${pointLeft(data.length - 1)},${base}`].join(' ')
}

const bands = computed(() => {
  const count = props.labels.length || 1
  const width = 100 / count
  return props.labels.map((_, index) => ({
    key: index,
    index,
    left: index * width,
    width,
  }))
})

const showLabel = (index: number) => {
  const count = props.labels.length
  if (count <= 12) return true
  const step = Math.ceil(count / 10)
  return index % step === 0
}

const activeItem = computed(() => {
  if (activeIndex.value === null) return null
  return {
    label: props.labels[activeIndex.value] || '',
    left: pointLeft(activeIndex.value),
  }
})

const tooltipStyle = computed(() => {
  if (!activeItem.value) return {}
  const left = Math.max(10, Math.min(90, activeItem.value.left))
  return { left: `${left}%` }
})
</script>

<style scoped lang="scss">
.tlc {
  width: 100%;
}

.tlc__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 20px;
  margin-bottom: 6px;
}

.tlc__unit {
  font-size: 12px;
  color: #909399;
}

.tlc__legend {
  display: flex;
  align-items: center;
  gap: 16px;
}

.tlc__legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #606266;
}

.tlc__legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid transparent;
  box-sizing: border-box;
  display: inline-block;
}

.tlc__body {
  display: flex;
  gap: 8px;
  padding-bottom: 22px;
  box-sizing: border-box;
}

.tlc__yaxis {
  position: relative;
  width: 42px;
  flex-shrink: 0;
}

.tlc__y-label {
  position: absolute;
  right: 0;
  transform: translateY(-50%);
  font-size: 11px;
  color: #909399;
  white-space: nowrap;
}

.tlc__plot {
  position: relative;
  flex: 1;
  min-width: 0;
}

.tlc__grid {
  position: absolute;
  inset: 0;
}

.tlc__grid-line {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid #ebeef5;
}

.tlc__lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.tlc__band {
  position: absolute;
  top: 0;
  bottom: 0;
  cursor: crosshair;
}

.tlc__dot {
  position: absolute;
  width: 7px;
  height: 7px;
  margin: -3.5px 0 0 -3.5px;
  border-radius: 50%;
  transform: translate(-0%, 0);
  box-shadow: 0 0 0 2px #fff;
  pointer-events: none;
  z-index: 2;
}

.tlc__tooltip {
  position: absolute;
  top: 4px;
  transform: translateX(-50%);
  min-width: 128px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(32, 33, 36, 0.92);
  color: #fff;
  font-size: 12px;
  line-height: 1.7;
  pointer-events: none;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  z-index: 3;
}

.tlc__tooltip-title {
  margin-bottom: 2px;
  color: #dcdfe6;
}

.tlc__tooltip-row {
  display: flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.tlc__xaxis {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -22px;
  display: flex;
  height: 20px;
}

.tlc__x-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-align: center;
  font-size: 11px;
  color: #909399;
  white-space: nowrap;
}
</style>
