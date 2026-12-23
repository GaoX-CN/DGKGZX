<template>
  <el-popover
    v-if="scenarioStore.hasScenarios"
    v-model:visible="popoverVisible"
    placement="bottom-end"
    :width="380"
    trigger="click"
    popper-class="scenario-popover"
  >
    <template #reference>
      <el-badge
        :value="scenarioStore.activeOverrideCount"
        :hidden="!scenarioStore.activeOverrideCount"
        type="warning"
        :offset="[-4, 4]"
      >
        <el-button
          size="small"
          :type="scenarioStore.activeOverrideCount ? 'warning' : 'default'"
          :plain="scenarioStore.activeOverrideCount > 0"
          :icon="Operation"
        >场景</el-button>
      </el-badge>
    </template>

    <div class="scenario-panel">
      <div class="scenario-panel__header">
        <span class="scenario-panel__title">场景模拟</span>
        <el-button
          link
          type="primary"
          size="small"
          :disabled="!scenarioStore.activeOverrideCount"
          @click="scenarioStore.resetAll()"
        >恢复默认</el-button>
      </div>

      <!-- 区域数据状态 -->
      <div v-if="scenarioStore.regions.length" class="scenario-panel__section">
        <div class="scenario-panel__section-head">
          <span class="scenario-panel__section-title">区域数据状态</span>
          <div v-if="scenarioStore.regions.length >= 2" class="scenario-batch">
            <button type="button" class="scenario-batch__btn" @click="scenarioStore.setAllRegionsMode('normal')">全部正常</button>
            <button type="button" class="scenario-batch__btn" @click="scenarioStore.setAllRegionsMode('empty')">全部置空</button>
            <button type="button" class="scenario-batch__btn" @click="scenarioStore.setAllRegionsMode('loading')">全部加载</button>
          </div>
        </div>
        <div class="scenario-list">
          <div
            v-for="region in scenarioStore.regions"
            :key="region.key"
            class="scenario-region"
            @mouseenter="highlightTarget(region.target, `区域：${region.label}`)"
            @mouseleave="clearHighlight"
          >
            <div class="scenario-region__info">
              <el-icon v-if="region.target" class="scenario-region__aim"><Aim /></el-icon>
              <span class="scenario-region__label">{{ region.label }}</span>
            </div>
            <div class="scenario-region__modes">
              <button
                v-for="mode in region.modes ?? DEFAULT_REGION_MODES"
                :key="mode"
                type="button"
                class="scenario-mode-btn"
                :class="[
                  `scenario-mode-btn--${mode}`,
                  { 'is-active': (scenarioStore.regionValues[region.key] ?? region.defaultMode ?? 'normal') === mode },
                ]"
                @click="scenarioStore.setRegionMode(region.key, mode)"
              >{{ regionModeLabels[mode] }}</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 其他页面状态（按需注册） -->
      <div v-if="scenarioStore.states.length" class="scenario-panel__section">
        <div class="scenario-panel__section-title">其他页面状态</div>
        <div
          v-for="state in scenarioStore.states"
          :key="state.key"
          class="scenario-state"
        >
          <div class="scenario-state__label">{{ state.label }}</div>
          <div class="scenario-state__options">
            <button
              v-for="opt in state.options"
              :key="opt.value"
              type="button"
              class="scenario-option"
              :class="[
                `scenario-option--${opt.tone || 'default'}`,
                { 'is-active': (scenarioStore.values[state.key] ?? state.defaultValue) === opt.value },
              ]"
              @click="scenarioStore.setValue(state.key, opt.value)"
            >
              <span v-if="opt.tone && opt.tone !== 'default'" class="scenario-option__dot" />
              <span>{{ opt.label }}</span>
            </button>
          </div>
          <div v-if="getSelectedDesc(state)" class="scenario-state__desc">
            {{ getSelectedDesc(state) }}
          </div>
        </div>
      </div>

      <!-- 一键直达演示（按触发入口分组） -->
      <div v-if="actionGroups.length" class="scenario-panel__section">
        <div class="scenario-panel__section-title">一键直达演示</div>
        <div class="scenario-groups">
          <div v-for="group in actionGroups" :key="group.trigger" class="scenario-group">
            <div class="scenario-group__header">
              <span class="scenario-group__badge">触发入口</span>
              <span class="scenario-group__trigger">{{ group.trigger }}</span>
            </div>
            <div class="scenario-list">
              <button
                v-for="action in group.items"
                :key="action.id"
                type="button"
                class="scenario-action"
                :class="`scenario-action--${action.tone || 'default'}`"
                @mouseenter="highlightTarget(action.target, `触发入口：${action.trigger}`)"
                @mouseleave="clearHighlight"
                @click="runCallback(action.run)"
              >
                <el-icon class="scenario-action__icon"><VideoPlay /></el-icon>
                <div class="scenario-action__body">
                  <div class="scenario-action__label">{{ action.label }}</div>
                </div>
                <el-icon v-if="action.target" class="scenario-action__aim"><Aim /></el-icon>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="scenario-panel__footer">
        悬停区域或演示项可在页面中高亮定位对应模块与触发按钮。
      </div>
    </div>
  </el-popover>

  <Teleport to="body">
    <div
      v-if="highlightRect"
      class="scenario-highlight"
      :style="{
        top: `${highlightRect.top}px`,
        left: `${highlightRect.left}px`,
        width: `${highlightRect.width}px`,
        height: `${highlightRect.height}px`,
        zIndex: highlightRect.zIndex,
      }"
    >
      <span class="scenario-highlight__label">{{ highlightRect.label }}</span>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Aim, Operation, VideoPlay } from '@element-plus/icons-vue'
import { DEFAULT_REGION_MODES, useScenarioStore } from '@/stores/scenarioStore'
import type { RegionViewMode, ScenarioActionDef, ScenarioStateDef } from '@/types/scenario'

interface HighlightRect {
  top: number
  left: number
  width: number
  height: number
  label: string
  zIndex: number
}

const regionModeLabels: Record<RegionViewMode, string> = {
  normal: '正常',
  empty: '置空',
  loading: '加载',
  error: '异常',
}

const scenarioStore = useScenarioStore()
const popoverVisible = ref(false)
const highlightRect = ref<HighlightRect | null>(null)

const actionGroups = computed(() => {
  const map = new Map<string, ScenarioActionDef[]>()
  for (const action of scenarioStore.actions) {
    const list = map.get(action.trigger)
    if (list) {
      list.push(action)
    } else {
      map.set(action.trigger, [action])
    }
  }
  return Array.from(map.entries()).map(([trigger, items]) => ({ trigger, items }))
})

function getSelectedDesc(state: ScenarioStateDef): string {
  const current = scenarioStore.values[state.key] ?? state.defaultValue
  return state.options.find((opt) => opt.value === current)?.desc ?? ''
}

function resolveTargetElement(target?: string): HTMLElement | null {
  if (!target) return null
  const byNoteId = document.querySelector<HTMLElement>(`[data-note-id="${CSS.escape(target)}"]`)
  if (byNoteId) return byNoteId
  try {
    return document.querySelector<HTMLElement>(target)
  } catch {
    return null
  }
}

function highlightTarget(target: string | undefined, label: string) {
  const el = resolveTargetElement(target)
  if (!el) {
    highlightRect.value = null
    return
  }
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) {
    highlightRect.value = null
    return
  }
  const popoverEl = document.querySelector<HTMLElement>('.scenario-popover')
  const popoverZ = popoverEl ? Number.parseInt(window.getComputedStyle(popoverEl).zIndex, 10) : NaN
  const zIndex = Number.isFinite(popoverZ) ? Math.max(1000, popoverZ - 1) : 1990

  highlightRect.value = {
    top: rect.top - 2,
    left: rect.left - 2,
    width: rect.width + 4,
    height: rect.height + 4,
    label,
    zIndex,
  }
}

function clearHighlight() {
  highlightRect.value = null
}

async function runCallback(fn: () => void | Promise<void>) {
  clearHighlight()
  popoverVisible.value = false
  await nextTick()
  await fn()
}

watch(popoverVisible, (visible) => {
  if (!visible) clearHighlight()
})

onBeforeUnmount(() => {
  clearHighlight()
})
</script>

<style scoped lang="scss">
.scenario-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 75vh;
  overflow-y: auto;
}

.scenario-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 1px solid $border-color;
}

.scenario-panel__title {
  font-size: 14px;
  font-weight: 600;
  color: $text-color;
}

.scenario-panel__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.scenario-panel__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.scenario-panel__section-title {
  font-size: 12px;
  font-weight: 600;
  color: $text-secondary;
  letter-spacing: 0.2px;
}

.scenario-batch {
  display: flex;
  align-items: center;
  gap: 4px;

  &__btn {
    padding: 2px 6px;
    border: 1px solid #e4e7ed;
    border-radius: 3px;
    background: #fff;
    color: #606266;
    font-size: 11px;
    line-height: 1.3;
    cursor: pointer;
    transition: all 0.15s ease;

    &:hover {
      border-color: $primary-color;
      color: $primary-color;
      background: #f5f9ff;
    }
  }
}

.scenario-region {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 6px;
  background: #f8f9fb;
  border: 1px solid #eef0f4;
  transition: border-color 0.15s ease, background 0.15s ease;

  &:hover {
    border-color: #b3d8ff;
    background: #f4f9ff;
  }

  &__info {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  &__aim {
    font-size: 12px;
    color: $text-secondary;
    flex-shrink: 0;
  }

  &__label {
    font-size: 12px;
    font-weight: 500;
    color: $text-color;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__modes {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
}

.scenario-mode-btn {
  padding: 2px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  background: #fff;
  color: #606266;
  font-size: 11px;
  line-height: 1.5;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: $primary-color;
    color: $primary-color;
  }

  &.is-active {
    border-color: $primary-color;
    background: #ecf5ff;
    color: $primary-color;
    font-weight: 500;
  }

  &--empty.is-active {
    border-color: #e6a23c;
    background: #fdf6ec;
    color: #b88230;
  }

  &--loading.is-active {
    border-color: #909399;
    background: #f4f4f5;
    color: #606266;
  }

  &--error.is-active {
    border-color: #f56c6c;
    background: #fef0f0;
    color: #c45656;
  }
}

.scenario-state {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 6px;
  background: #f8f9fb;
  border: 1px solid #eef0f4;
}

.scenario-state__label {
  font-size: 12px;
  font-weight: 500;
  color: $text-color;
}

.scenario-state__options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.scenario-option {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
  color: #606266;
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: $primary-color;
    color: $primary-color;
  }

  &.is-active {
    border-color: $primary-color;
    background: #ecf5ff;
    color: $primary-color;
    font-weight: 500;
  }

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  &--success {
    .scenario-option__dot { background: #67c23a; }
    &.is-active { border-color: #67c23a; background: #f0f9eb; color: #529b2e; }
  }

  &--warning {
    .scenario-option__dot { background: #e6a23c; }
    &.is-active { border-color: #e6a23c; background: #fdf6ec; color: #b88230; }
  }

  &--danger {
    .scenario-option__dot { background: #f56c6c; }
    &.is-active { border-color: #f56c6c; background: #fef0f0; color: #c45656; }
  }

  &--info {
    .scenario-option__dot { background: #909399; }
    &.is-active { border-color: #909399; background: #f4f4f5; color: #606266; }
  }
}

.scenario-state__desc {
  font-size: 11px;
  line-height: 1.5;
  color: $text-secondary;
}

.scenario-groups {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.scenario-group {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &__header {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__badge {
    padding: 1px 6px;
    border-radius: 3px;
    background: #f0f2f5;
    color: #909399;
    font-size: 10px;
    line-height: 1.4;
    flex-shrink: 0;
  }

  &__trigger {
    font-size: 12px;
    font-weight: 500;
    color: $text-color;
  }
}

.scenario-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.scenario-action {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: $primary-color;
    background: #f5f9ff;

    .scenario-action__aim {
      color: $primary-color;
    }
  }

  &__icon {
    font-size: 14px;
    color: $primary-color;
    flex-shrink: 0;
  }

  &__aim {
    font-size: 13px;
    color: #c0c4cc;
    flex-shrink: 0;
    transition: color 0.15s ease;
  }

  &__body {
    min-width: 0;
    flex: 1;
  }

  &__label {
    font-size: 12px;
    font-weight: 500;
    color: $text-color;
    line-height: 1.4;
  }

  &--danger {
    .scenario-action__icon { color: #f56c6c; }
    &:hover { border-color: #f56c6c; background: #fef0f0; }
  }

  &--warning {
    .scenario-action__icon { color: #e6a23c; }
    &:hover { border-color: #e6a23c; background: #fdf6ec; }
  }

  &--success {
    .scenario-action__icon { color: #67c23a; }
    &:hover { border-color: #67c23a; background: #f0f9eb; }
  }
}

.scenario-panel__footer {
  padding-top: 8px;
  border-top: 1px dashed $border-color;
  font-size: 11px;
  line-height: 1.5;
  color: $text-secondary;
}
</style>

<style lang="scss">
.scenario-highlight {
  position: fixed;
  z-index: 1990;
  pointer-events: none;
  border: 2px dashed #409eff;
  border-radius: 6px;
  background: rgba(64, 158, 255, 0.1);
  box-sizing: border-box;
  transition: all 0.12s ease;

  &__label {
    position: absolute;
    top: -22px;
    left: -2px;
    padding: 2px 8px;
    border-radius: 4px 4px 4px 0;
    background: #409eff;
    color: #fff;
    font-size: 11px;
    line-height: 1.4;
    white-space: nowrap;
    box-shadow: 0 2px 6px rgba(64, 158, 255, 0.35);
  }
}
</style>
