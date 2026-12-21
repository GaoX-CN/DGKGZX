<template>
  <div class="page-tree">
    <div class="page-tree__header">
      <div class="page-tree__header-top">
        <span class="page-tree__title">页面列表</span>
        <div class="page-tree__header-actions">
          <el-tooltip :content="allExpanded ? '全部折叠' : '全部展开'" placement="top">
            <el-button link class="page-tree__tool-btn" @click="toggleExpandAll">
              <el-icon><FolderOpened v-if="allExpanded" /><Folder v-else /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip v-if="isDevelopment" content="新建分组" placement="top">
            <el-button link class="page-tree__tool-btn" @click="createFolder([])">
              <el-icon><FolderAdd /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </div>
      <el-input
        v-model="searchKeyword"
        class="page-tree__search"
        size="small"
        placeholder="搜索页面"
        clearable
        :prefix-icon="Search"
      />
      <div v-if="isDevelopment" class="page-tree__filters">
        <button
          v-for="item in statusFilterOptions"
          :key="item.value"
          type="button"
          class="page-tree__filter-chip"
          :class="{
            'page-tree__filter-chip--active': statusFilter === item.value,
            [`page-tree__filter-chip--${item.value}`]: statusFilter === item.value,
          }"
          @click="statusFilter = item.value"
        >
          <span>{{ item.label }}</span>
          <span class="page-tree__filter-count">{{ item.count }}</span>
        </button>
      </div>
    </div>
    <el-tree
      ref="treeRef"
      :data="treeData"
      node-key="pageId"
      default-expand-all
      :props="{ label: 'pageName', children: 'children' }"
      highlight-current
      :current-node-key="prototypeStore.currentPageId"
      :filter-node-method="filterNode"
      :draggable="isDevelopment"
      :allow-drag="allowDrag"
      :allow-drop="allowDrop"
      @node-drop="onNodeDrop"
      @node-click="onNodeClick"
    >
      <template #default="{ data }">
        <div
          class="page-tree__node"
          :class="{ 'page-tree__node--folder-editable': data.isFolder && isDevelopment }"
        >
          <el-icon v-if="data.icon" class="page-tree__node-icon">
            <component :is="data.icon" />
          </el-icon>
          <el-icon v-if="data.isFolder" class="page-tree__node-icon"><Folder /></el-icon>
          <span class="page-tree__node-name">{{ data.pageName }}</span>
          <template v-if="data.isFolder">
            <span
              class="page-tree__count"
              :class="{
                'page-tree__count--done':
                  isDevelopment &&
                  getFolderStats(data).total > 0 &&
                  getFolderStats(data).completed === getFolderStats(data).total,
              }"
            >
              <template v-if="isDevelopment">
                {{ getFolderStats(data).completed }}/{{ getFolderStats(data).total }}
              </template>
              <template v-else>
                {{ getFolderStats(data).total }}
              </template>
            </span>
          </template>
          <template v-if="data.isFolder && isDevelopment">
            <span class="page-tree__actions">
              <el-tooltip content="新建子分组" placement="top">
                <el-icon class="page-tree__action" @click.stop="createFolder(data.folderPath)"><Plus /></el-icon>
              </el-tooltip>
              <el-tooltip content="重命名分组" placement="top">
                <el-icon class="page-tree__action" @click.stop="renameFolder(data)"><EditPen /></el-icon>
              </el-tooltip>
              <el-tooltip v-if="isCustomFolder(data)" content="删除分组" placement="top">
                <el-icon class="page-tree__action page-tree__action--danger" @click.stop="removeFolder(data)"><Delete /></el-icon>
              </el-tooltip>
            </span>
          </template>
          <template v-if="!data.isFolder && isDevelopment && hasOverride(data.pageId)">
            <el-tooltip content="还原到默认分组" placement="top">
              <el-icon class="page-tree__action page-tree__action--reset" @click.stop="resetPage(data)"><RefreshLeft /></el-icon>
            </el-tooltip>
          </template>
          <template v-if="!data.isFolder">
            <el-tooltip :content="getStatusLabel(data.pageId)" placement="top">
              <el-icon
                class="page-tree__status"
                :class="[
                  `page-tree__status--${getPageMetadata(data.pageId).status}`,
                  { 'page-tree__status--editable': isDevelopment },
                ]"
                @click.stop="toggleStatus(data)"
              >
                <CircleCheck v-if="getPageMetadata(data.pageId).status === 'completed'" />
                <Clock v-else />
              </el-icon>
            </el-tooltip>
            <el-tooltip content="修改记录" placement="top">
              <el-button link class="page-tree__history-button" @click.stop="openHistory(data)">
                <el-icon><Document /></el-icon>
              </el-button>
            </el-tooltip>
          </template>
        </div>
      </template>
    </el-tree>

    <div class="page-tree__publish-time">
      <span>发布时间</span>
      <strong>{{ buildTime }}</strong>
    </div>

    <el-drawer v-model="historyVisible" class="page-tree-history-drawer" :title="`${historyPage?.pageName || ''} · 修改记录`" size="420px">
      <div v-if="historyPage" class="page-tree__history">
        <el-empty v-if="versions.length === 0" description="暂无修改记录" :image-size="80" />
        <el-timeline v-else>
          <el-timeline-item v-for="record in versions" :key="record.version" :timestamp="formatTime(record.createdAt)">
            <strong>v{{ record.version }}</strong>
            <p>{{ record.description }}</p>
          </el-timeline-item>
        </el-timeline>
        <template v-if="isDevelopment">
          <el-divider />
          <el-input v-model="versionDescription" type="textarea" :rows="3" placeholder="填写本次修改内容" />
          <el-button type="primary" :loading="saving" :disabled="!versionDescription.trim()" @click="addVersion">
            新增版本记录
          </el-button>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  CircleCheck,
  Clock,
  Delete,
  Document,
  EditPen,
  Folder,
  FolderAdd,
  FolderOpened,
  Plus,
  RefreshLeft,
  Search,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { usePrototypeStore } from '@/stores/prototypeStore'
import type { PrototypeDesignStatus, PrototypePage, PrototypeVersionRecord } from '@/types/prototype'

type StatusFilter = 'all' | PrototypeDesignStatus

interface FilterPayload {
  keyword: string
  status: StatusFilter
}

interface TreeNodeLike {
  level: number
  data: PrototypePage
  parent?: { data?: PrototypePage }
  expanded?: boolean
}

const prototypeStore = usePrototypeStore()
const router = useRouter()
const isDevelopment = import.meta.env.DEV
const historyVisible = ref(false)
const historyPage = ref<PrototypePage | null>(null)
const versionDescription = ref('')
const saving = ref(false)
const searchKeyword = ref('')
const statusFilter = ref<StatusFilter>('all')
const allExpanded = ref(true)
const treeRef = ref()

function cloneTree(nodes: PrototypePage[]): PrototypePage[] {
  return nodes.map((node) => ({
    ...node,
    folderPath: node.folderPath ? [...node.folderPath] : undefined,
    children: node.children ? cloneTree(node.children) : undefined,
  }))
}

const treeData = computed(() => cloneTree(prototypeStore.pages))

function countLeafPages(nodes: PrototypePage[]): { completed: number; total: number } {
  let completed = 0
  let total = 0
  for (const node of nodes) {
    if (node.isFolder) {
      const stats = countLeafPages(node.children || [])
      completed += stats.completed
      total += stats.total
    } else {
      total += 1
      if (getPageMetadata(node.pageId).status === 'completed') {
        completed += 1
      }
    }
  }
  return { completed, total }
}

function getFolderStats(node: PrototypePage): { completed: number; total: number } {
  return countLeafPages(node.children || [])
}

const pageCounts = computed(() => {
  const { completed, total } = countLeafPages(prototypeStore.pages)
  return {
    all: total,
    designing: total - completed,
    completed,
  }
})

const statusFilterOptions = computed(() => [
  { value: 'all' as StatusFilter, label: '全部', count: pageCounts.value.all },
  { value: 'designing' as StatusFilter, label: '设计中', count: pageCounts.value.designing },
  { value: 'completed' as StatusFilter, label: '已完成', count: pageCounts.value.completed },
])

function filterNode(value: FilterPayload | string, data: PrototypePage) {
  const keyword = (typeof value === 'string' ? value : value.keyword).trim().toLowerCase()
  const status: StatusFilter = typeof value === 'string' ? 'all' : value.status

  if (!keyword && status === 'all') return true

  if (data.isFolder) {
    if (status !== 'all') return false
    return data.pageName.toLowerCase().includes(keyword)
  }

  const keywordMatch =
    !keyword ||
    data.pageName.toLowerCase().includes(keyword) ||
    data.pageId.toLowerCase().includes(keyword)
  const statusMatch = status === 'all' || getPageMetadata(data.pageId).status === status
  return keywordMatch && statusMatch
}

function applyFilter() {
  treeRef.value?.filter({
    keyword: searchKeyword.value,
    status: statusFilter.value,
  } satisfies FilterPayload)
}

watch(
  [searchKeyword, statusFilter, () => prototypeStore.pageMetadata, treeData],
  () => {
    nextTick(applyFilter)
  },
  { deep: true },
)

function toggleExpandAll() {
  const next = !allExpanded.value
  const nodesMap = treeRef.value?.store?.nodesMap as Record<string, TreeNodeLike> | undefined
  if (nodesMap) {
    Object.values(nodesMap).forEach((node) => {
      if (node.data?.isFolder) {
        node.expanded = next
      }
    })
  }
  allExpanded.value = next
}

const versions = computed<PrototypeVersionRecord[]>(() =>
  historyPage.value ? prototypeStore.getPageMetadata(historyPage.value.pageId).versions : [],
)
const buildTime = new Date(__BUILD_TIME__).toLocaleString('zh-CN', { hour12: false })

onMounted(() => {
  prototypeStore.loadPageMetadata()
  prototypeStore.loadLayout()
})

/* ---------- 分组管理 ---------- */
const samePath = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i])

function isCustomFolder(data: PrototypePage) {
  return !!data.folderPath && prototypeStore.layout.folders.some((p) => samePath(p, data.folderPath!))
}

function hasOverride(pageId: string) {
  return pageId in prototypeStore.layout.placement
}

function getFolderChildren(path: string[]): PrototypePage[] {
  let level: PrototypePage[] = prototypeStore.pages
  for (const name of path) {
    const f = level.find((n) => n.isFolder && n.pageName === name)
    if (!f) return []
    level = f.children || []
  }
  return level
}

function childrenNames(parent: string[]): string[] {
  return getFolderChildren(parent).map((n) => n.pageName)
}

async function createFolder(parent: string[]) {
  try {
    const { value } = await ElMessageBox.prompt('请输入分组名称', parent.length ? `在「${parent.join(' / ')}」下新建分组` : '新建分组', {
      inputValidator: (v: string) => {
        const name = (v || '').trim()
        if (!name) return '名称不能为空'
        if (name.includes('/')) return '名称不能包含 /'
        if (childrenNames(parent).includes(name)) return '同级下已存在同名项'
        return true
      },
    })
    await prototypeStore.createFolder(parent, value.trim())
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error('分组保存失败，请确认开发服务器正在运行')
  }
}

async function renameFolder(data: PrototypePage) {
  if (!data.folderPath) return
  const parent = data.folderPath.slice(0, -1)
  try {
    const { value } = await ElMessageBox.prompt('请输入新的分组名称', '重命名分组', {
      inputValue: data.pageName,
      inputValidator: (v: string) => {
        const name = (v || '').trim()
        if (!name) return '名称不能为空'
        if (name.includes('/')) return '名称不能包含 /'
        if (name !== data.pageName && childrenNames(parent).includes(name)) return '同级下已存在同名项'
        return true
      },
    })
    const trimmed = value.trim()
    if (trimmed === data.pageName) return
    await prototypeStore.renameFolder(data.folderPath, trimmed)
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error('重命名失败，请确认开发服务器正在运行')
  }
}

async function removeFolder(data: PrototypePage) {
  try {
    await ElMessageBox.confirm(`确认删除分组「${data.pageName}」？其中的页面会回到默认位置。`, '提示', { type: 'warning' })
    await prototypeStore.deleteFolder(data.folderPath!)
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error('删除失败')
  }
}

async function resetPage(data: PrototypePage) {
  try {
    await prototypeStore.resetPage(data.pageId)
  } catch {
    ElMessage.error('保存失败')
  }
}

/** 只允许拖动页面：拖入分组内部，或放到其他页面前后以排序/跨组移动 */
function allowDrag(node: TreeNodeLike) {
  return !node.data.isFolder
}
function allowDrop(_drag: TreeNodeLike, drop: TreeNodeLike, type: string) {
  if (drop.data.isFolder) {
    return type === 'inner'
  }
  return type === 'prev' || type === 'next'
}
async function onNodeDrop(dragNode: TreeNodeLike, dropNode: TreeNodeLike, dropType: 'before' | 'after' | 'inner') {
  const dragId = dragNode.data.pageId
  const dropId = dropNode.data.pageId
  const targetFolderPath =
    dropType === 'inner'
      ? (dropNode.data.folderPath ?? [])
      : dropNode.level === 1
        ? []
        : (dropNode.parent?.data?.folderPath ?? [])

  const siblingIds = getFolderChildren(targetFolderPath)
    .filter((n) => !n.isFolder)
    .map((n) => n.pageId)
    .filter((id) => id !== dragId)

  if (dropType === 'inner') {
    siblingIds.push(dragId)
  } else {
    const idx = siblingIds.indexOf(dropId)
    if (idx === -1) {
      siblingIds.push(dragId)
    } else {
      siblingIds.splice(dropType === 'before' ? idx : idx + 1, 0, dragId)
    }
  }

  try {
    await prototypeStore.reorderAndMovePage(dragId, targetFolderPath, siblingIds)
  } catch {
    ElMessage.error('保存失败，请确认开发服务器正在运行')
  }
}

function onNodeClick(data: PrototypePage) {
  if (data.isFolder) return
  prototypeStore.setCurrentPage(data.pageId)
  if (data.pagePath) {
    router.push(data.pagePath)
  }
}

function getPageMetadata(pageId: string) {
  return prototypeStore.getPageMetadata(pageId)
}

function getStatusLabel(pageId: string) {
  return getPageMetadata(pageId).status === 'completed' ? '原型设计完成' : '原型设计中'
}

async function toggleStatus(data: PrototypePage) {
  if (!isDevelopment) return

  const status = getPageMetadata(data.pageId).status === 'completed' ? 'designing' : 'completed'
  try {
    await prototypeStore.setPageStatus(data.pageId, status)
    ElMessage.success(status === 'completed' ? '已标记为原型设计完成' : '已标记为原型设计中')
  } catch {
    ElMessage.error('状态保存失败，请确认开发服务器正在运行')
  }
}

function openHistory(data: PrototypePage) {
  historyPage.value = data
  versionDescription.value = ''
  historyVisible.value = true
}

async function addVersion() {
  if (!historyPage.value || !versionDescription.value.trim()) return

  saving.value = true
  try {
    await prototypeStore.addVersionRecord(historyPage.value.pageId, versionDescription.value.trim())
    versionDescription.value = ''
    ElMessage.success('版本记录已保存')
  } catch {
    ElMessage.error('版本记录保存失败，请确认开发服务器正在运行')
  } finally {
    saving.value = false
  }
}

function formatTime(value: string) {
  return new Date(value).toLocaleString('zh-CN', { hour12: false })
}
</script>

<style lang="scss" scoped>
.page-tree {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;

  :deep(.el-tree) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 4px 0;
  }

  :deep(.el-tree-node__content) {
    padding-right: 10px;
  }
}

.page-tree__header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid $border-color;
}

.page-tree__header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.page-tree__header-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.page-tree__title {
  font-size: 13px;
  font-weight: 600;
  color: $text-secondary;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  flex-shrink: 0;
}

.page-tree__tool-btn {
  padding: 2px;
  font-size: 16px;
  color: $text-secondary;

  &:hover {
    color: var(--el-color-primary);
  }
}

.page-tree__search {
  width: 100%;

  :deep(.el-input__wrapper) {
    padding: 0 8px;
  }
}

.page-tree__filters {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

.page-tree__filter-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 24px;
  padding: 0 4px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: var(--el-fill-color-light);
  color: $text-secondary;
  font-size: 11px;
  cursor: pointer;
  transition: $transition;
  white-space: nowrap;

  &:hover {
    color: $text-color;
    background: var(--el-fill-color);
  }

  &--active {
    font-weight: 500;
  }

  &--all {
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary-light-5);
    color: var(--el-color-primary);
  }

  &--designing {
    background: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-5);
    color: var(--el-color-warning);
  }

  &--completed {
    background: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-5);
    color: var(--el-color-success);
  }
}

.page-tree__filter-count {
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

.page-tree__node {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  width: 100%;
  min-width: 0;
}

.page-tree__node-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-tree__node-icon {
  font-size: 14px;
  color: $text-secondary;
  flex-shrink: 0;
}

.page-tree__count {
  margin-left: auto;
  flex-shrink: 0;
  padding: 0 6px;
  height: 18px;
  line-height: 18px;
  border-radius: 9px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  background: var(--el-fill-color);
  color: $text-secondary;

  &--done {
    background: var(--el-color-success-light-9);
    color: var(--el-color-success);
  }
}

.page-tree__actions {
  display: none;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}

.page-tree__action {
  font-size: 14px;
  color: $text-secondary;
  cursor: pointer;
  flex-shrink: 0;

  &:hover {
    color: var(--el-color-primary);
  }
  &--danger:hover {
    color: var(--el-color-danger);
  }
  &--reset {
    margin-left: auto;
  }
}

.page-tree__node--folder-editable:hover .page-tree__count {
  display: none;
}

.page-tree__node:hover .page-tree__actions {
  display: inline-flex;
}

.page-tree__status {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 16px;
}

.page-tree__action--reset + .page-tree__status {
  margin-left: 0;
}

.page-tree__status--designing {
  color: var(--el-color-warning);
}

.page-tree__status--completed {
  color: var(--el-color-success);
}

.page-tree__status--editable {
  cursor: pointer;
}

.page-tree__history-button {
  flex-shrink: 0;
  padding: 0;
  font-size: 16px;
}

.page-tree__publish-time {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  margin-top: auto;
  border-top: 1px solid $border-color;
  color: $text-secondary;
  font-size: 12px;

  strong {
    color: $text-color;
    font-weight: 500;
    white-space: nowrap;
  }
}

.page-tree__history {
  display: flex;
  flex-direction: column;
  min-height: 100%;

  :deep(.el-timeline) {
    padding-left: 8px;
  }

  p {
    margin: 6px 0 0;
    color: $text-secondary;
    line-height: 1.6;
    white-space: pre-wrap;
  }

  .el-button {
    align-self: flex-end;
    margin-top: 12px;
  }
}
</style>
