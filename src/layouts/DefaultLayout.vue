<template>
  <el-container class="workspace-layout">
    <el-aside
      :style="{
        width: pageTreeCollapsed || uiStore.presentationMode ? '0px' : '260px',
        borderRightWidth: pageTreeCollapsed || uiStore.presentationMode ? '0' : '1px',
      }"
      class="workspace-layout__aside"
    >
      <PageTree v-if="!pageTreeCollapsed && !uiStore.presentationMode" />
    </el-aside>
    <el-container class="workspace-layout__main-area">
      <el-header v-if="!uiStore.presentationMode" height="48px" class="workspace-layout__header">
        <div class="workspace-layout__header-left">
          <el-button
            :icon="pageTreeCollapsed ? Expand : Fold"
            text
            @click="uiStore.togglePageTree()"
          />
          <span class="workspace-layout__title">{{ prototypeStore.currentPageName }}</span>
        </div>
        <div class="workspace-layout__header-right">
          <slot name="toolbar" />
          <ScenarioPanel />
          <el-tooltip
            :content="prdModuleCount ? `PRD 需求说明（${prdModuleCount} 个模块）` : '当前页面暂无 PRD'"
            placement="bottom"
          >
            <el-badge :value="prdModuleCount" :hidden="!prdModuleCount" type="primary" :offset="[-4, 4]">
              <el-button
                size="small"
                :type="uiStore.prdPanelVisible ? 'primary' : 'default'"
                :plain="uiStore.prdPanelVisible"
                :icon="Document"
                @click="uiStore.togglePrdPanel()"
              >PRD</el-button>
            </el-badge>
          </el-tooltip>
          <el-badge :value="annotationCount" :hidden="!annotationCount" :offset="[-4, 4]">
            <el-button
              size="small"
              :type="uiStore.annotationPanelVisible ? 'primary' : 'default'"
              :plain="uiStore.annotationPanelVisible"
              :icon="ChatDotSquare"
              @click="uiStore.annotationPanelVisible = !uiStore.annotationPanelVisible"
            >注释</el-button>
          </el-badge>
          <el-tooltip :content="uiStore.annotationsVisible ? '隐藏页面小标' : '显示页面小标'" placement="bottom">
            <el-button
              size="small"
              :icon="uiStore.annotationsVisible ? View : Hide"
              :type="uiStore.annotationsVisible ? 'default' : 'info'"
              :plain="!uiStore.annotationsVisible"
              @click="uiStore.toggleAnnotationsVisible()"
            />
          </el-tooltip>
          <el-tooltip content="进入纯净演示模式（Esc 退出）" placement="bottom">
            <el-button size="small" :icon="FullScreen" @click="uiStore.enterPresentationMode()">演示</el-button>
          </el-tooltip>
        </div>
      </el-header>
      <el-main class="workspace-layout__main">
        <router-view />
        <AnnotationLayer />
      </el-main>
    </el-container>

    <div
      id="anno-aside"
      class="workspace-layout__notes"
      :style="{
        width: uiStore.annotationPanelVisible && !uiStore.presentationMode ? '320px' : '0px',
        borderLeftWidth: uiStore.annotationPanelVisible && !uiStore.presentationMode ? '1px' : '0',
      }"
    />

    <button
      v-if="uiStore.presentationMode"
      type="button"
      class="presentation-exit"
      @click="uiStore.exitPresentationMode()"
    >
      退出演示 (Esc)
    </button>

    <Transition name="prd-slide">
      <div v-if="uiStore.prdPanelVisible && !uiStore.presentationMode" class="prd-overlay" @click.self="onOverlayClick">
        <ResizablePanel
          :visible="true"
          :width="uiStore.prdPanelWidth"
          :min-width="uiStore.minPanelWidth"
          :max-width="uiStore.maxPanelWidth"
          class="prd-overlay__panel"
          @update:width="uiStore.setPrdPanelWidth"
        >
          <RequirementPanel />
        </ResizablePanel>
      </div>
    </Transition>
  </el-container>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChatDotSquare, Document, Expand, Fold, FullScreen, Hide, View } from '@element-plus/icons-vue'
import { useUiStore } from '@/stores/uiStore'
import { usePrototypeStore } from '@/stores/prototypeStore'
import { useRequirementStore } from '@/stores/requirementStore'
import PageTree from '@/components/prototype/PageTree.vue'
import ResizablePanel from '@/components/common/ResizablePanel.vue'
import RequirementPanel from '@/components/requirement/RequirementPanel.vue'
import { clearCache, loadPrd } from '@/components/requirement/PrdJsonLoader'
import AnnotationLayer from '@/components/common/AnnotationLayer.vue'
import ScenarioPanel from '@/components/common/ScenarioPanel.vue'
import { useAnnotationStore } from '@/stores/annotationStore'

const route = useRoute()
const uiStore = useUiStore()
const prototypeStore = usePrototypeStore()
const requirementStore = useRequirementStore()
const annotationStore = useAnnotationStore()
const annotationCount = computed(() => annotationStore.list(prototypeStore.currentPageId).length)
const pageTreeCollapsed = computed(() => uiStore.pageTreeCollapsed)
const prdModuleCount = computed(() =>
  requirementStore.prdLoadingState === 'loaded'
    ? (requirementStore.currentPagePrd?.modules.length ?? 0)
    : 0
)

let loadSeq = 0

async function loadCurrentPrd() {
  const seq = ++loadSeq
  const pageId = (route.name as string) || 'Welcome'
  requirementStore.resetPrd('loading')
  try {
    const data = await loadPrd(pageId)
    if (seq !== loadSeq) return
    if (data && data.modules.length > 0) {
      requirementStore.setPrdJson(data)
    } else {
      requirementStore.resetPrd('empty')
    }
  } catch {
    if (seq !== loadSeq) return
    requirementStore.resetPrd('error')
  }
}

function onOverlayClick() {
  if (uiStore.isPrdResizing) return
  uiStore.togglePrdPanel()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !uiStore.presentationMode) return
  const hasVisibleOverlay = Array.from(document.querySelectorAll('.el-overlay')).some(
    (el) => window.getComputedStyle(el).display !== 'none'
  )
  if (!hasVisibleOverlay) {
    uiStore.exitPresentationMode()
  }
}

function onPrdUpdated() {
  clearCache()
  loadCurrentPrd()
}

watch(() => route.name, () => {
  loadCurrentPrd()
}, { immediate: true })

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  if (import.meta.hot) {
    import.meta.hot.on('prd-updated', onPrdUpdated)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  if (import.meta.hot) {
    import.meta.hot.off('prd-updated', onPrdUpdated)
  }
})
</script>

<style lang="scss" scoped>
.workspace-layout {
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

.workspace-layout__aside {
  transition: width $transition;
  overflow: hidden;
  flex-shrink: 0;
  border-right: 1px solid $border-color;
  background: #fff;
}

.workspace-layout__main-area {
  flex: 1;
  min-width: 0;
}

.workspace-layout__notes {
  flex-shrink: 0;
  overflow: hidden;
  background: #fff;
  border-left: 0 solid $border-color;
  box-sizing: border-box;
  transition: width $transition;
}

.workspace-layout__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-bottom: 1px solid $border-color;
  background: #fff;
  flex-shrink: 0;
}

.workspace-layout__header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.workspace-layout__title {
  font-size: 14px;
  font-weight: 600;
  color: $text-color;
}

.workspace-layout__header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.workspace-layout__main {
  padding: 0;
  overflow: auto;
  background: $bg-color;
  position: relative;
}

.presentation-exit {
  position: fixed;
  top: 12px;
  right: 16px;
  z-index: 950;
  padding: 6px 14px;
  border: none;
  border-radius: 16px;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
  transition: background 0.2s ease;
  user-select: none;

  &:hover {
    background: rgba(0, 0, 0, 0.78);
  }
}

.prd-overlay {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  justify-content: flex-end;
}

.prd-overlay__panel {
  height: 100%;
}

.prd-slide-enter-active,
.prd-slide-leave-active {
  transition: opacity 0.25s ease;

  .prd-overlay__panel {
    transition: transform 0.25s ease;
  }
}

.prd-slide-enter-from,
.prd-slide-leave-to {
  opacity: 0;

  .prd-overlay__panel {
    transform: translateX(100%);
  }
}
</style>
