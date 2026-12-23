<template>
  <!-- 页面主内容区标记层 -->
  <div ref="layerRef" class="anno-layer">
    <template v-for="m in pageMarkers" :key="m.note.id">
      <div
        v-if="m.visible && showMarkers"
        class="anno-marker"
        :class="{ 'is-active': active === m.note.id, 'is-orphan': m.orphan }"
        :style="markerStyle(m)"
        :title="m.orphan ? '原绑定元素已不存在' : ''"
        @click.stop="toggleActive(m.note.id)"
        @mouseenter="hoverId = m.note.id"
        @mouseleave="onLeave(m.note.id)"
        @contextmenu.stop.prevent
      >{{ m.index }}</div>
      <div
        v-if="m.visible && showMarkers && active === m.note.id"
        class="anno-card"
        :style="cardStyle(m)"
        @click.stop
        @contextmenu.stop
      >
        <div class="anno-card__head">
          <span class="anno-badge" :style="badgeStyle(m.note.tag)">{{ m.index }}</span>
          <span class="anno-tag-pill" :style="pillStyle(m.note.tag)">{{ getAnnotationTagMeta(m.note.tag).label }}</span>
          <span class="anno-card__time">{{ fmt(m.note.createdAt) }}<template v-if="m.note.updatedAt"> · 已编辑</template></span>
          <el-icon class="anno-card__close" @click="active = ''"><Close /></el-icon>
        </div>
        <div class="anno-card__body">{{ m.note.content }}</div>
        <div v-if="editable" class="anno-card__foot">
          <el-button link type="primary" @click.stop="openEdit(m.note)">编辑</el-button>
          <el-button link type="danger" @click.stop="remove(m.note.id)">删除</el-button>
        </div>
      </div>
    </template>
  </div>

  <!-- 目标元素高亮框（同时兼容主页面与弹窗/抽屉） -->
  <Teleport to="body">
    <div v-if="highlightStyle" class="anno-highlight-box" :style="highlightStyle" />
  </Teleport>

  <!-- 弹窗 / 抽屉覆盖标记层 -->
  <Teleport to="body">
    <div class="anno-overlay-layer">
      <template v-for="m in overlayMarkers" :key="m.note.id">
        <div
          v-if="m.visible && showMarkers && !inputVisible"
          class="anno-marker is-overlay"
          :class="{ 'is-active': active === m.note.id, 'is-orphan': m.orphan }"
          :style="markerStyle(m)"
          :title="m.orphan ? '容器内原绑定元素已不存在' : ''"
          @click.stop="toggleActive(m.note.id)"
          @mouseenter="hoverId = m.note.id"
          @mouseleave="onLeave(m.note.id)"
          @contextmenu.stop.prevent
        >{{ m.index }}</div>
        <div
          v-if="m.visible && showMarkers && !inputVisible && active === m.note.id"
          class="anno-card is-overlay"
          :style="cardStyle(m)"
          @click.stop
          @contextmenu.stop
        >
          <div class="anno-card__head">
            <span class="anno-badge" :style="badgeStyle(m.note.tag)">{{ m.index }}</span>
            <span class="anno-tag-pill" :style="pillStyle(m.note.tag)">{{ getAnnotationTagMeta(m.note.tag).label }}</span>
            <span class="anno-card__time">{{ fmt(m.note.createdAt) }}<template v-if="m.note.updatedAt"> · 已编辑</template></span>
            <el-icon class="anno-card__close" @click="active = ''"><Close /></el-icon>
          </div>
          <div v-if="m.note.anchor.container" class="anno-card__container">
            {{ formatContainerLabel(m.note.anchor.container) }}
          </div>
          <div class="anno-card__body">{{ m.note.content }}</div>
          <div v-if="editable" class="anno-card__foot">
            <el-button link type="primary" @click.stop="openEdit(m.note)">编辑</el-button>
            <el-button link type="danger" @click.stop="remove(m.note.id)">删除</el-button>
          </div>
        </div>
      </template>
    </div>
  </Teleport>

  <!-- 右键菜单 -->
  <Teleport to="body">
    <div v-if="menu" class="anno-menu" :style="{ left: menu.x + 'px', top: menu.y + 'px' }" @click.stop @contextmenu.prevent>
      <div class="anno-menu__item" @click="openInput">添加注释</div>
    </div>
  </Teleport>

  <!-- 新增 / 编辑对话框 -->
  <el-dialog
    v-model="inputVisible"
    class="anno-input-dialog"
    :title="editingNoteId ? '编辑注释' : '添加注释'"
    width="440px"
    :z-index="3500"
    append-to-body
    :close-on-click-modal="false"
  >
    <div v-if="pending" class="anno-target">绑定元素：{{ formatTargetLabel(pending) }}</div>
    <div class="anno-tag-selector">
      <span class="anno-tag-selector__label">分类：</span>
      <button
        v-for="t in ANNOTATION_TAGS"
        :key="t.key"
        type="button"
        class="anno-tag-option"
        :class="{ 'is-selected': inputTag === t.key }"
        :style="inputTag === t.key ? { borderColor: t.markerBorder, backgroundColor: t.itemBg, color: '#303133' } : undefined"
        @click="inputTag = t.key"
      >
        <span class="anno-tag-dot" :style="{ backgroundColor: t.markerBg, borderColor: t.markerBorder }" />
        <span>{{ t.label }}</span>
      </button>
    </div>
    <el-input
      v-model="inputText"
      type="textarea"
      :rows="5"
      maxlength="500"
      show-word-limit
      placeholder="请输入注释内容（Ctrl+Enter 保存）"
      @keydown="onInputKeydown"
    />
    <template #footer>
      <el-button @click="inputVisible = false">取消</el-button>
      <el-button type="primary" :disabled="!inputText.trim()" @click="submit">保存</el-button>
    </template>
  </el-dialog>

  <!-- 侧边栏 -->
  <Teleport to="#anno-aside" defer>
    <div v-if="uiStore.annotationPanelVisible && !uiStore.presentationMode" class="anno-panel" @click.stop>
      <div class="anno-panel__title">
        <span>页面注释（{{ markers.length }}）</span>
        <el-icon class="anno-card__close" @click="uiStore.annotationPanelVisible = false"><Close /></el-icon>
      </div>
      <div class="anno-filter">
        <button
          type="button"
          class="anno-filter__chip"
          :class="{ 'is-active': activeTagFilter === 'all' }"
          @click="activeTagFilter = 'all'"
        >
          <span>全部</span>
          <span class="anno-filter__count">{{ markers.length }}</span>
        </button>
        <button
          v-for="t in ANNOTATION_TAGS"
          :key="t.key"
          type="button"
          class="anno-filter__chip"
          :class="{ 'is-active': activeTagFilter === t.key }"
          :style="activeTagFilter === t.key ? { borderColor: t.markerBorder, backgroundColor: t.itemBg } : undefined"
          @click="activeTagFilter = t.key"
        >
          <span class="anno-tag-dot" :style="{ backgroundColor: t.markerBg, borderColor: t.markerBorder }" />
          <span>{{ t.label }}</span>
          <span v-if="tagCounts[t.key] > 0" class="anno-filter__count">{{ tagCounts[t.key] }}</span>
        </button>
      </div>
      <div class="anno-panel__list">
        <el-empty v-if="!markers.length" description="当前页面暂无注释" />
        <el-empty v-else-if="!filteredMarkers.length" description="当前分类下暂无注释" />
        <div
          v-for="m in filteredMarkers"
          :key="m.note.id"
          class="anno-item"
          :class="{ 'is-active': active === m.note.id }"
          :style="itemStyle(m)"
          @click="locate(m)"
          @mouseenter="hoverId = m.note.id"
          @mouseleave="onLeave(m.note.id)"
        >
          <div class="anno-item__head">
            <span class="anno-badge" :style="badgeStyle(m.note.tag)">{{ m.index }}</span>
            <span class="anno-tag-pill" :style="pillStyle(m.note.tag)">{{ getAnnotationTagMeta(m.note.tag).label }}</span>
            <span class="anno-item__target">
              <template v-if="!m.containerClosed && m.orphan">（定位失效）</template>
              {{ m.note.anchor.text || '元素' }}
            </span>
            <div v-if="editable" class="anno-item__actions">
              <el-button link type="primary" @click.stop="openEdit(m.note)">编辑</el-button>
              <el-button link type="danger" @click.stop="remove(m.note.id)">删除</el-button>
            </div>
          </div>
          <div v-if="m.note.anchor.container" class="anno-item__meta">
            <span class="anno-item__container">
              {{ formatContainerLabel(m.note.anchor.container) }}
            </span>
            <span v-if="m.containerClosed" class="anno-item__closed">
              {{ m.note.anchor.container.kind === 'drawer' ? '抽屉未打开' : '弹窗未打开' }}
            </span>
          </div>
          <div class="anno-item__content">{{ m.note.content }}</div>
          <div class="anno-item__time">{{ fmt(m.note.createdAt) }}<template v-if="m.note.updatedAt"> · 已编辑</template></div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Close } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { annotationEditable, useAnnotationStore } from '@/stores/annotationStore'
import { usePrototypeStore } from '@/stores/prototypeStore'
import { useUiStore } from '@/stores/uiStore'
import {
  ANNOTATION_TAGS,
  getAnnotationTagMeta,
  type AnnotationAnchor,
  type AnnotationContainer,
  type AnnotationSemanticAnchor,
  type AnnotationTag,
  type PageAnnotation,
} from '@/types/annotation'

interface Marker {
  note: PageAnnotation
  index: number
  x: number
  y: number
  visible: boolean
  orphan: boolean
  isOverlay: boolean
  containerClosed: boolean
  zIndex: number
}

const IGNORED_CONTEXT_SELECTOR = [
  '.anno-layer',
  '.anno-overlay-layer',
  '.anno-highlight-box',
  '.anno-menu',
  '.anno-panel',
  '.anno-card',
  '.anno-input-dialog',
  '.workspace-layout__aside',
  '.workspace-layout__header',
  '#anno-aside',
  '.prd-overlay',
  '.el-message-box',
  '.page-tree-history-drawer',
  '.in-float',
  '.in-drawer',
  '.presentation-exit',
].join(', ')

const EXCLUDED_CONTAINER_SELECTOR = '.anno-input-dialog, .page-tree-history-drawer'
const SELF_MUTATION_SELECTOR = '.anno-layer, .anno-overlay-layer, .anno-highlight-box, .anno-menu, #anno-aside'

const editable = annotationEditable
const store = useAnnotationStore()
const protoStore = usePrototypeStore()
const uiStore = useUiStore()

const layerRef = ref<HTMLElement>()
const markers = ref<Marker[]>([])
const active = ref('')
const menu = ref<{ x: number; y: number } | null>(null)
const pending = ref<AnnotationAnchor | null>(null)
const editingNoteId = ref('')
const inputVisible = ref(false)
const inputText = ref('')
const inputTag = ref<AnnotationTag>('general')
const activeTagFilter = ref<'all' | AnnotationTag>('all')
const hoverId = ref('')
const flashId = ref('')
const highlightStyle = ref<Record<string, string | number> | null>(null)

const pageId = computed(() => protoStore.currentPageId)
const notes = computed(() => (pageId.value ? store.list(pageId.value) : []))
const showMarkers = computed(() => !uiStore.presentationMode && uiStore.annotationsVisible)

const pageMarkers = computed(() => markers.value.filter((m) => !m.isOverlay))
const overlayMarkers = computed(() => markers.value.filter((m) => m.isOverlay))

const tagCounts = computed<Record<AnnotationTag, number>>(() => {
  const counts: Record<AnnotationTag, number> = {
    general: 0,
    rule: 0,
    field: 0,
    pending: 0,
  }
  for (const m of markers.value) {
    const tag: AnnotationTag = m.note.tag && counts[m.note.tag] !== undefined ? m.note.tag : 'general'
    counts[tag] += 1
  }
  return counts
})

const filteredMarkers = computed(() => {
  if (activeTagFilter.value === 'all') return markers.value
  return markers.value.filter((m) => (m.note.tag || 'general') === activeTagFilter.value)
})

let main: HTMLElement | null = null
let raf = 0
let mo: MutationObserver | null = null
let ro: ResizeObserver | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null
let scrollSyncTimer: ReturnType<typeof setTimeout> | null = null

/* ---------- 样式辅助 ---------- */
function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(64, 158, 255, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function badgeStyle(tag?: AnnotationTag): Record<string, string> {
  const meta = getAnnotationTagMeta(tag)
  return {
    backgroundColor: meta.markerBg,
    color: meta.markerColor,
    borderColor: meta.markerBorder,
  }
}

function pillStyle(tag?: AnnotationTag): Record<string, string> {
  const meta = getAnnotationTagMeta(tag)
  return {
    backgroundColor: meta.itemBg,
    borderColor: meta.itemBorder,
    color: meta.key === 'general' ? '#7a6f00' : meta.markerBorder,
  }
}

function markerStyle(m: Marker): Record<string, string | number> {
  const style: Record<string, string | number> = {
    left: `${m.x}px`,
    top: `${m.y}px`,
    zIndex: m.zIndex,
  }
  if (!m.orphan) {
    const meta = getAnnotationTagMeta(m.note.tag)
    style.backgroundColor = meta.markerBg
    style.borderColor = meta.markerBorder
    style.color = meta.markerColor
  }
  return style
}

function cardStyle(m: Marker): Record<string, string | number> {
  const cardWidth = 240
  const margin = 12
  if (m.isOverlay) {
    const maxLeft = Math.max(margin, window.innerWidth - cardWidth - margin)
    const left = Math.min(Math.max(margin, m.x), maxLeft)
    return {
      left: `${left}px`,
      top: `${Math.max(margin, m.y + 4)}px`,
      zIndex: m.zIndex,
    }
  }
  const minLeft = main ? main.scrollLeft + margin : 0
  const maxLeft = main ? Math.max(minLeft, main.scrollLeft + main.clientWidth - cardWidth - margin) : m.x
  const left = Math.min(Math.max(minLeft, m.x), maxLeft)
  return {
    left: `${left}px`,
    top: `${m.y + 4}px`,
  }
}

function itemStyle(m: Marker): Record<string, string> {
  const meta = getAnnotationTagMeta(m.note.tag)
  return {
    backgroundColor: meta.itemBg,
    borderColor: active.value === m.note.id ? '#409eff' : meta.itemBorder,
  }
}

function formatContainerLabel(c?: AnnotationContainer): string {
  if (!c) return ''
  const kindLabel = c.kind === 'drawer' ? '抽屉' : '弹窗'
  return c.title ? `[${kindLabel} · ${c.title}]` : `[${kindLabel}]`
}

function formatTargetLabel(anchor: AnnotationAnchor): string {
  const base = anchor.text || anchor.selector
  if (!anchor.container) return base
  return `${formatContainerLabel(anchor.container)} ${base}`
}

/* ---------- 元素与容器定位 ---------- */
const UNSTABLE_ID = /^el-|\d{3,}/

function buildSelector(el: Element, root: Element): string {
  const parts: string[] = []
  let cur: Element | null = el
  while (cur && cur !== root) {
    const nid = cur.getAttribute('data-note-id')
    if (nid) {
      parts.unshift(`[data-note-id="${nid}"]`)
      return parts.join(' > ')
    }
    if (cur.id && !UNSTABLE_ID.test(cur.id) && root.querySelectorAll(`#${CSS.escape(cur.id)}`).length === 1) {
      parts.unshift(`#${CSS.escape(cur.id)}`)
      return parts.join(' > ')
    }
    const parent: Element | null = cur.parentElement
    const idx = parent ? Array.prototype.indexOf.call(parent.children, cur) + 1 : 1
    parts.unshift(`${cur.tagName.toLowerCase()}:nth-child(${idx})`)
    cur = parent
  }
  return ':scope > ' + parts.join(' > ')
}

function isElementVisible(el: Element): boolean {
  const cs = window.getComputedStyle(el)
  if (cs.display === 'none' || cs.visibility === 'hidden') return false
  const overlay = el.closest('.el-overlay')
  if (overlay && overlay !== el) {
    const ocs = window.getComputedStyle(overlay)
    if (ocs.display === 'none' || ocs.visibility === 'hidden') return false
  }
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

function getContainerTitle(el: Element): string {
  return (el.querySelector('.el-dialog__title, .el-drawer__title')?.textContent || '').trim()
}

function getOverlayZIndex(containerEl: Element): number {
  let maxZ = 0
  let cur: Element | null = containerEl
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const z = parseInt(window.getComputedStyle(cur).zIndex, 10)
    if (Number.isFinite(z) && z > maxZ) maxZ = z
    cur = cur.parentElement
  }
  return (maxZ > 0 ? maxZ : 2000) + 1
}

function findVisibleContainer(c: AnnotationContainer): Element | null {
  const selector = c.kind === 'dialog' ? '.el-dialog' : '.el-drawer'
  const candidates = Array.from(document.querySelectorAll(selector)).filter((el) => {
    if (el.matches(EXCLUDED_CONTAINER_SELECTOR)) return false
    return isElementVisible(el)
  })
  if (!candidates.length) return null

  if (c.noteId) {
    const byNoteId = candidates.find((el) => el.getAttribute('data-note-id') === c.noteId)
    if (byNoteId) return byNoteId
  }

  if (c.title) {
    const byTitle = candidates.find((el) => getContainerTitle(el) === c.title)
    if (byTitle) return byTitle
  }

  if (!c.title && candidates.length === 1) {
    return candidates[0]
  }

  return null
}

function normalizeLabel(raw?: string | null): string {
  return (raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\*+\s*/, '')
    .replace(/[:：]\s*$/, '')
    .trim()
}

function extractSemanticAnchor(target: Element, root: Element): AnnotationSemanticAnchor | undefined {
  const buttonEl = target.closest('button.el-button, a.el-link')
  if (buttonEl && root.contains(buttonEl)) {
    const label = normalizeLabel(buttonEl.textContent)
    if (label) return { kind: 'button', label }
  }

  const formItem = target.closest('.el-form-item')
  if (formItem && root.contains(formItem)) {
    const label = normalizeLabel(formItem.querySelector('.el-form-item__label')?.textContent)
    if (label) {
      const subSelector = target === formItem ? undefined : buildSelector(target, formItem)
      return { kind: 'form-item', label, ...(subSelector ? { subSelector } : {}) }
    }
  }

  const descCell = target.closest('.el-descriptions__cell')
  if (descCell && root.contains(descCell)) {
    if (descCell.classList.contains('el-descriptions__label')) {
      const label = normalizeLabel(descCell.textContent)
      if (label) return { kind: 'descriptions-item', label, subSelector: 'label' }
    } else if (descCell.classList.contains('el-descriptions__content')) {
      const prev = descCell.previousElementSibling
      if (prev?.classList.contains('el-descriptions__label')) {
        const label = normalizeLabel(prev.textContent)
        if (label) return { kind: 'descriptions-item', label, subSelector: 'content' }
      }
    } else {
      const innerLabel = descCell.querySelector('.el-descriptions__label')
      const label = normalizeLabel(innerLabel?.textContent)
      if (label) return { kind: 'descriptions-item', label }
    }
  }

  const tabEl = target.closest('.el-tabs__item')
  if (tabEl && root.contains(tabEl)) {
    const label = normalizeLabel(tabEl.textContent)
    if (label) return { kind: 'tab', label }
  }

  const thEl = target.closest('th.el-table__cell')
  if (thEl && root.contains(thEl)) {
    const label = normalizeLabel(thEl.textContent)
    if (label) return { kind: 'table-header', label }
  }

  return undefined
}

function findSemanticCandidates(
  root: Element,
  semantic: AnnotationSemanticAnchor,
  excludeLayer: boolean,
): Element[] {
  const filter = (el: Element) => !(excludeLayer && layerRef.value?.contains(el))
  const label = normalizeLabel(semantic.label)
  if (!label) return []

  if (semantic.kind === 'form-item') {
    return Array.from(root.querySelectorAll('.el-form-item')).filter((item) => {
      if (!filter(item)) return false
      return normalizeLabel(item.querySelector('.el-form-item__label')?.textContent) === label
    })
  }

  if (semantic.kind === 'descriptions-item') {
    const cells = Array.from(root.querySelectorAll('.el-descriptions__cell')).filter(filter)
    if (semantic.subSelector === 'label') {
      return cells.filter(
        (c) => c.classList.contains('el-descriptions__label') && normalizeLabel(c.textContent) === label,
      )
    }
    if (semantic.subSelector === 'content') {
      return cells.filter((c) => {
        if (!c.classList.contains('el-descriptions__content')) return false
        const prev = c.previousElementSibling
        return Boolean(prev?.classList.contains('el-descriptions__label') && normalizeLabel(prev.textContent) === label)
      })
    }
    return cells.filter(
      (c) => normalizeLabel(c.querySelector('.el-descriptions__label')?.textContent) === label,
    )
  }

  if (semantic.kind === 'button') {
    return Array.from(root.querySelectorAll('button.el-button, a.el-link')).filter(
      (el) => filter(el) && normalizeLabel(el.textContent) === label,
    )
  }

  if (semantic.kind === 'tab') {
    return Array.from(root.querySelectorAll('.el-tabs__item')).filter(
      (el) => filter(el) && normalizeLabel(el.textContent) === label,
    )
  }

  if (semantic.kind === 'table-header') {
    return Array.from(root.querySelectorAll('th.el-table__cell')).filter(
      (el) => filter(el) && normalizeLabel(el.textContent) === label,
    )
  }

  return []
}

function pickClosestCandidate(root: Element, candidates: Element[], anchor: AnnotationAnchor): Element {
  const rr = root.getBoundingClientRect()
  const scrollLeft = root === main ? root.scrollLeft : 0
  const scrollTop = root === main ? root.scrollTop : 0
  let best = candidates[0]
  let bestDist = Number.POSITIVE_INFINITY
  for (const el of candidates) {
    const r = el.getBoundingClientRect()
    const dx = r.left - rr.left + scrollLeft - anchor.x
    const dy = r.top - rr.top + scrollTop - anchor.y
    const dist = dx * dx + dy * dy
    if (dist < bestDist) {
      bestDist = dist
      best = el
    }
  }
  return best
}

function resolveAnchorElement(root: Element, anchor: AnnotationAnchor, excludeLayer = false): Element | null {
  // 1. 显式稳定选择器（:scope / 直接 data-note-id / 直接稳定 #id）
  if (!anchor.selector.includes(':nth-child(')) {
    return queryInRoot(root, anchor.selector, excludeLayer)
  }

  // 2. 语义化定位（表单项、描述项、按钮、标签页、表头），避免 v-if 兄弟增删引起漂移
  if (anchor.semantic) {
    const candidates = findSemanticCandidates(root, anchor.semantic, excludeLayer)
    if (candidates.length === 0) {
      // 目标语义元素当前不存在/已隐藏时，禁止退回脆弱的 nth-child，防止挂到其他字段
      return null
    }
    let chosen: Element
    if (candidates.length === 1) {
      chosen = candidates[0]
    } else {
      const selectorHit = queryInRoot(root, anchor.selector, excludeLayer)
      chosen =
        (selectorHit && candidates.find((c) => c === selectorHit || c.contains(selectorHit))) ||
        pickClosestCandidate(root, candidates, anchor)
    }

    if (anchor.semantic.kind === 'form-item' && anchor.semantic.subSelector) {
      return queryInRoot(chosen, anchor.semantic.subSelector) ?? chosen
    }
    if (anchor.semantic.kind === 'descriptions-item' && anchor.semantic.subSelector === 'content') {
      if (
        chosen.classList.contains('el-descriptions__label') &&
        chosen.nextElementSibling?.classList.contains('el-descriptions__content')
      ) {
        return chosen.nextElementSibling
      }
    }
    return chosen
  }

  // 3. 兼容旧数据（无 semantic 字段）：执行文本防漂移校验
  const el = queryInRoot(root, anchor.selector, excludeLayer)
  const expectedText = normalizeLabel(anchor.text)
  if (!el || !expectedText) return el

  const actualElText = normalizeLabel(extractText(el))
  const formItem = el.closest('.el-form-item')
  if (formItem && root.contains(formItem)) {
    const actualLabel = normalizeLabel(formItem.querySelector('.el-form-item__label')?.textContent)
    // 旧注释可能绑定在表单项内部控件上（text 存的是控件值/占位符而非 label），仅当二者都不匹配时才判定为漂移
    if (actualLabel && actualLabel !== expectedText && actualElText !== expectedText) {
      const matched = findSemanticCandidates(root, { kind: 'form-item', label: expectedText }, excludeLayer)
      if (matched.length > 0) {
        const chosen = matched.length === 1 ? matched[0] : pickClosestCandidate(root, matched, anchor)
        return chosen.querySelector('.el-form-item__content') ?? chosen
      }
      return null
    }
  }

  const buttonEl = el.closest('button.el-button, a.el-link')
  if (buttonEl && root.contains(buttonEl)) {
    const actualBtn = normalizeLabel(buttonEl.textContent)
    if (actualBtn && actualBtn !== expectedText) {
      const matched = findSemanticCandidates(root, { kind: 'button', label: expectedText }, excludeLayer)
      if (matched.length > 0) {
        return matched.length === 1 ? matched[0] : pickClosestCandidate(root, matched, anchor)
      }
      return null
    }
  }

  return el
}

function queryInRoot(root: Element, selector: string, excludeLayer = false): Element | null {
  if (selector === ':scope') return root
  try {
    const el = root.querySelector(selector)
    if (!el) return null
    if (excludeLayer && layerRef.value?.contains(el)) return null
    return el
  } catch {
    return null
  }
}

function resolveNoteTarget(note: PageAnnotation): { el: Element; zIndex: number; isOverlay: boolean } | null {
  const a = note.anchor
  if (a.container) {
    const containerEl = findVisibleContainer(a.container)
    if (!containerEl) return null
    const el = resolveAnchorElement(containerEl, a)
    if (!el) return null
    return { el, zIndex: getOverlayZIndex(containerEl), isOverlay: true }
  }
  if (!main) return null
  const el = resolveAnchorElement(main, a, true)
  if (!el) return null
  return { el, zIndex: 45, isOverlay: false }
}

function updateHighlight() {
  const targetId = hoverId.value || flashId.value
  if (!targetId || uiStore.presentationMode) {
    highlightStyle.value = null
    return
  }
  const note = notes.value.find((n) => n.id === targetId)
  if (!note) {
    highlightStyle.value = null
    return
  }
  const resolved = resolveNoteTarget(note)
  if (!resolved) {
    highlightStyle.value = null
    return
  }
  const r = resolved.el.getBoundingClientRect()
  if (r.width <= 0 && r.height <= 0) {
    highlightStyle.value = null
    return
  }
  const meta = getAnnotationTagMeta(note.tag)
  highlightStyle.value = {
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    borderColor: meta.markerBorder,
    backgroundColor: hexToRgba(meta.markerBg, 0.14),
    zIndex: resolved.zIndex,
  }
}

function compute() {
  raf = 0
  const root = main
  if (!root) return
  const mr = root.getBoundingClientRect()
  const seen = new Map<Element, number>()

  markers.value = notes.value.map((note, i) => {
    const a = note.anchor
    if (a.container) {
      const containerEl = findVisibleContainer(a.container)
      if (!containerEl) {
        return {
          note,
          index: i + 1,
          x: 0,
          y: 0,
          visible: false,
          orphan: false,
          isOverlay: true,
          containerClosed: true,
          zIndex: 2050,
        }
      }
      const zIndex = getOverlayZIndex(containerEl)
      const el = resolveAnchorElement(containerEl, a)
      if (!el) {
        const cr = containerEl.getBoundingClientRect()
        return {
          note,
          index: i + 1,
          x: cr.left + a.x,
          y: cr.top + a.y,
          visible: true,
          orphan: true,
          isOverlay: true,
          containerClosed: false,
          zIndex,
        }
      }
      const r = el.getBoundingClientRect()
      const visible = r.width > 0 || r.height > 0
      const k = seen.get(el) ?? 0
      seen.set(el, k + 1)
      return {
        note,
        index: i + 1,
        x: r.left + k * 22,
        y: r.top,
        visible,
        orphan: false,
        isOverlay: true,
        containerClosed: false,
        zIndex,
      }
    }

    const el = resolveAnchorElement(root, a, true)
    if (!el) {
      return {
        note,
        index: i + 1,
        x: a.x,
        y: a.y,
        visible: true,
        orphan: true,
        isOverlay: false,
        containerClosed: false,
        zIndex: 50,
      }
    }
    const r = el.getBoundingClientRect()
    const visible = r.width > 0 || r.height > 0
    const k = seen.get(el) ?? 0
    seen.set(el, k + 1)
    return {
      note,
      index: i + 1,
      // 小标贴在元素左上角外侧，不遮挡内容；同一元素的多个小标横向错开
      x: r.left - mr.left + root.scrollLeft + k * 22,
      y: r.top - mr.top + root.scrollTop,
      visible,
      orphan: false,
      isOverlay: false,
      containerClosed: false,
      zIndex: 50,
    }
  })

  updateHighlight()
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(compute)
}

/* ---------- 右键 / 新增 / 编辑 ---------- */
function extractText(el: Element): string {
  let raw = (el.textContent || '').replace(/\s+/g, ' ').trim()
  if (!raw) {
    const fallback =
      el.getAttribute('placeholder') ||
      el.getAttribute('aria-label') ||
      el.closest('.el-form-item')?.querySelector('.el-form-item__label')?.textContent ||
      ''
    raw = fallback.replace(/\s+/g, ' ').trim().replace(/^\*+\s*/, '')
  }
  return raw.slice(0, 30)
}

function clamp(n: number) {
  return Math.min(1, Math.max(0, n))
}

function onContextMenu(e: MouseEvent) {
  if (!editable || uiStore.presentationMode || !pageId.value) return
  if (!(e.target instanceof Element)) return
  const target = e.target
  if (target.closest(IGNORED_CONTEXT_SELECTOR)) return

  const containerEl = target.closest('.el-dialog, .el-drawer')
  if (containerEl) {
    const cr = containerEl.getBoundingClientRect()
    if (cr.width <= 0 || cr.height <= 0) return
    e.preventDefault()
    const kind: AnnotationContainer['kind'] = containerEl.classList.contains('el-drawer') ? 'drawer' : 'dialog'
    const title = getContainerTitle(containerEl)
    const noteId = containerEl.getAttribute('data-note-id') || undefined
    const r = target.getBoundingClientRect()
    const semantic = extractSemanticAnchor(target, containerEl)
    pending.value = {
      selector: target === containerEl ? ':scope' : buildSelector(target, containerEl),
      ...(semantic ? { semantic } : {}),
      text: extractText(target),
      fx: r.width ? clamp((e.clientX - r.left) / r.width) : 0,
      fy: r.height ? clamp((e.clientY - r.top) / r.height) : 0,
      x: e.clientX - cr.left,
      y: e.clientY - cr.top,
      container: { kind, title, ...(noteId ? { noteId } : {}) },
    }
    menu.value = { x: Math.min(e.clientX, window.innerWidth - 130), y: Math.min(e.clientY, window.innerHeight - 50) }
    return
  }

  if (main && main.contains(target)) {
    e.preventDefault()
    const el = target === main ? (main.firstElementChild ?? main) : target
    const r = el.getBoundingClientRect()
    const mr = main.getBoundingClientRect()
    const semantic = extractSemanticAnchor(el, main)
    pending.value = {
      selector: el === main ? ':scope' : buildSelector(el, main),
      ...(semantic ? { semantic } : {}),
      text: extractText(el),
      fx: r.width ? clamp((e.clientX - r.left) / r.width) : 0,
      fy: r.height ? clamp((e.clientY - r.top) / r.height) : 0,
      x: e.clientX - mr.left + main.scrollLeft,
      y: e.clientY - mr.top + main.scrollTop,
    }
    menu.value = { x: Math.min(e.clientX, window.innerWidth - 130), y: Math.min(e.clientY, window.innerHeight - 50) }
  }
}

function toggleActive(id: string) {
  active.value = active.value === id ? '' : id
}

function onLeave(id: string) {
  if (hoverId.value === id) hoverId.value = ''
}

function openInput() {
  menu.value = null
  active.value = ''
  hoverId.value = ''
  editingNoteId.value = ''
  inputTag.value = 'general'
  inputText.value = ''
  inputVisible.value = true
}

function openEdit(note: PageAnnotation) {
  menu.value = null
  active.value = ''
  hoverId.value = ''
  editingNoteId.value = note.id
  pending.value = note.anchor
  inputTag.value = note.tag || 'general'
  inputText.value = note.content
  inputVisible.value = true
}

function onInputKeydown(e: Event | KeyboardEvent) {
  if (e instanceof KeyboardEvent && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    void submit()
  }
}

async function submit() {
  const text = inputText.value.trim()
  if (!text) return
  try {
    if (editingNoteId.value) {
      await store.update(pageId.value, editingNoteId.value, { content: text, tag: inputTag.value })
      inputVisible.value = false
      ElMessage.success('注释已更新')
    } else {
      if (!pending.value) return
      await store.add(pageId.value, { content: text, tag: inputTag.value, anchor: pending.value })
      inputVisible.value = false
      ElMessage.success('注释已添加')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '保存失败')
  }
}

async function remove(id: string) {
  await ElMessageBox.confirm('确认删除这条注释？', '提示', { type: 'warning' })
  if (active.value === id) active.value = ''
  if (hoverId.value === id) hoverId.value = ''
  if (flashId.value === id) flashId.value = ''
  try {
    await store.remove(pageId.value, id)
  } catch (e: any) {
    ElMessage.error(e.message || '删除失败')
  }
}

/* ---------- 侧边栏定位 ---------- */
function triggerFlash(id: string) {
  flashId.value = id
  if (flashTimer) clearTimeout(flashTimer)
  flashTimer = setTimeout(() => {
    flashId.value = ''
    flashTimer = null
  }, 1600)
}

function locate(m: Marker) {
  if (m.containerClosed) {
    const c = m.note.anchor.container
    const kindLabel = c?.kind === 'drawer' ? '抽屉' : '弹窗'
    ElMessage.info(`请先打开「${c?.title || '对应'}」${kindLabel}以查看该注释`)
    return
  }
  if (!uiStore.annotationsVisible) {
    uiStore.annotationsVisible = true
    nextTick(schedule)
  }
  active.value = m.note.id
  triggerFlash(m.note.id)

  const resolved = resolveNoteTarget(m.note)
  if (resolved) {
    resolved.el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  } else if (!m.isOverlay) {
    main?.scrollTo({ top: Math.max(0, m.y - 120), behavior: 'smooth' })
  }
  schedule()
  if (scrollSyncTimer) clearTimeout(scrollSyncTimer)
  scrollSyncTimer = setTimeout(() => {
    schedule()
    scrollSyncTimer = null
  }, 320)
}

function fmt(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/* ---------- 生命周期 ---------- */
function isSelfNode(node: Node): boolean {
  const el = node instanceof Element ? node : node.parentElement
  return el ? Boolean(el.closest(SELF_MUTATION_SELECTOR)) : false
}

function isSelfMutation(mut: MutationRecord): boolean {
  if (isSelfNode(mut.target)) return true
  if (mut.type === 'childList') {
    const nodes = [...Array.from(mut.addedNodes), ...Array.from(mut.removedNodes)]
    if (nodes.length > 0 && nodes.every((n) => isSelfNode(n))) return true
  }
  return false
}

function onMainScroll() {
  menu.value = null
  schedule()
}

function closeFloating(e?: MouseEvent) {
  if (e?.target instanceof Element && e.target.closest('.anno-input-dialog')) {
    menu.value = null
    return
  }
  menu.value = null
  active.value = ''
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (inputVisible.value) return
    closeFloating()
  }
}

watch(pageId, () => {
  activeTagFilter.value = 'all'
  active.value = ''
  hoverId.value = ''
  flashId.value = ''
  menu.value = null
  nextTick(schedule)
})
watch(notes, () => nextTick(schedule), { deep: true })
watch([hoverId, flashId], () => updateHighlight())
watch(showMarkers, (visible) => {
  if (!visible) {
    active.value = ''
    menu.value = null
  }
})
watch(
  () => uiStore.presentationMode,
  (val) => {
    if (val) {
      hoverId.value = ''
      flashId.value = ''
      highlightStyle.value = null
    }
  },
)

onMounted(() => {
  main = layerRef.value?.parentElement ?? null
  if (!main) return
  void store.load()
  document.addEventListener('contextmenu', onContextMenu)
  main.addEventListener('scroll', onMainScroll, { passive: true })
  mo = new MutationObserver((muts) => {
    if (muts.some((m) => !isSelfMutation(m))) schedule()
  })
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] })
  ro = new ResizeObserver(schedule)
  ro.observe(main)
  window.addEventListener('resize', schedule)
  window.addEventListener('scroll', schedule, { capture: true, passive: true })
  window.addEventListener('click', closeFloating)
  window.addEventListener('keydown', onKey)
  schedule()
})

onBeforeUnmount(() => {
  document.removeEventListener('contextmenu', onContextMenu)
  main?.removeEventListener('scroll', onMainScroll)
  mo?.disconnect()
  ro?.disconnect()
  window.removeEventListener('resize', schedule)
  window.removeEventListener('scroll', schedule, true)
  window.removeEventListener('click', closeFloating)
  window.removeEventListener('keydown', onKey)
  if (raf) cancelAnimationFrame(raf)
  if (flashTimer) clearTimeout(flashTimer)
  if (scrollSyncTimer) clearTimeout(scrollSyncTimer)
})
</script>

<style scoped lang="scss">
.anno-layer {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  overflow: visible;
  z-index: 50;
}

.anno-overlay-layer {
  display: contents;
}

.anno-highlight-box {
  position: fixed;
  pointer-events: none;
  border: 2px solid $primary-color;
  border-radius: 3px;
  box-sizing: border-box;
  transition: all 0.12s ease;
}

.anno-badge {
  display: inline-block;
  flex-shrink: 0;
  min-width: 18px;
  height: 18px;
  line-height: 16px;
  padding: 0 4px;
  box-sizing: border-box;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: #333;
  background: #ffee00;
  border: 1px solid #d4c800;
  border-radius: 2px;
}

.anno-tag-pill {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 18px;
  padding: 0 5px;
  font-size: 11px;
  line-height: 16px;
  border: 1px solid transparent;
  border-radius: 3px;
  white-space: nowrap;
}

.anno-tag-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid transparent;
  box-sizing: border-box;
  flex-shrink: 0;
}

.anno-marker {
  position: absolute;
  transform: translate(0, -100%);
  min-width: 18px;
  height: 18px;
  line-height: 16px;
  padding: 0 4px;
  box-sizing: border-box;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: #333;
  background: #ffee00;
  border: 1px solid #d4c800;
  border-radius: 2px;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);

  &.is-overlay {
    position: fixed;
  }
  &.is-active {
    outline: 2px solid $primary-color;
  }
  &.is-orphan {
    background: #f0f0f0;
    border: 1px dashed #f56c6c;
    color: #f56c6c;
  }
}

.anno-card {
  position: absolute;
  width: 240px;
  padding: 10px 12px;
  background: #f4f4f4;
  border: 1px solid #ccc;
  border-radius: 2px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
  pointer-events: auto;
  z-index: 2;

  &.is-overlay {
    position: fixed;
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  &__time {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11px;
    color: $text-secondary;
  }
  &__close {
    flex-shrink: 0;
    cursor: pointer;
    color: #666;
  }
  &__container {
    margin-top: 6px;
    font-size: 11px;
    color: #606266;
  }
  &__body {
    margin-top: 8px;
    font-size: 13px;
    line-height: 1.6;
    color: $text-color;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 6px;

    :deep(.el-button + .el-button) {
      margin-left: 0;
    }
  }
}

.anno-menu {
  position: fixed;
  z-index: 3000;
  min-width: 110px;
  padding: 4px 0;
  background: #fff;
  border: 1px solid $border-color;
  border-radius: 4px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);

  &__item {
    padding: 8px 16px;
    font-size: 13px;
    cursor: pointer;
    &:hover {
      background: #ecf5ff;
      color: $primary-color;
    }
  }
}

.anno-target {
  margin-bottom: 10px;
  font-size: 12px;
  color: $text-secondary;
  word-break: break-all;
}

.anno-tag-selector {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;

  &__label {
    font-size: 12px;
    color: $text-secondary;
  }
}

.anno-tag-option {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 10px;
  font-size: 12px;
  color: #606266;
  background: #fff;
  border: 1px solid $border-color;
  border-radius: 13px;
  cursor: pointer;
  transition: $transition;

  &:hover {
    border-color: #c0c4cc;
  }
  &.is-selected {
    font-weight: 600;
  }
}

.anno-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #fff;

  &__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 48px;
    padding: 0 16px;
    box-sizing: border-box;
    flex-shrink: 0;
    font-size: 14px;
    font-weight: 600;
    border-bottom: 1px solid $border-color;
  }
  &__list {
    flex: 1;
    overflow: auto;
    padding: 12px;
  }
}

.anno-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 12px;
  flex-shrink: 0;
  border-bottom: 1px solid $border-color;
  background: #fafafa;

  &__chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 8px;
    font-size: 12px;
    color: #606266;
    background: #fff;
    border: 1px solid $border-color;
    border-radius: 12px;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;

    &:hover {
      border-color: #c0c4cc;
    }
    &.is-active {
      color: $text-color;
      font-weight: 600;
      border-color: $primary-color;
      background: #ecf5ff;
    }
  }
  &__count {
    font-size: 11px;
    color: $text-secondary;
  }
}

.anno-item {
  padding: 10px 12px;
  margin-bottom: 10px;
  background: #fffde7;
  border: 1px solid #f0e68c;
  border-radius: 2px;
  cursor: pointer;
  transition: border-color 0.15s ease;

  &.is-active {
    border-color: $primary-color;
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  &__target {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    color: #7a5ea0;
  }
  &__meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 5px;
    font-size: 11px;
    line-height: 1.4;
  }
  &__container {
    color: #606266;
    font-weight: 500;
  }
  &__closed {
    display: inline-flex;
    align-items: center;
    padding: 0 5px;
    border-radius: 3px;
    background: rgba(144, 147, 153, 0.14);
    color: $text-secondary;
  }
  &__actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;

    :deep(.el-button + .el-button) {
      margin-left: 0;
    }
  }
  &__content {
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__time {
    margin-top: 6px;
    font-size: 12px;
    color: $text-secondary;
  }
}
</style>
