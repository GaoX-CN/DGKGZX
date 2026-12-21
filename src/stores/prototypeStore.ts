import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import initialPageMetadata from '@/data/prototype-page-metadata.json'
import initialLayout from '@/data/page-tree-layout.json'
import { buildPageTree, registeredPages } from '@/pages/registry'
import type {
  PageTreeLayout,
  PrototypeDesignStatus,
  PrototypePage,
  PrototypePageMetadata,
  PrototypePageMetadataFile,
  PrototypeVersionRecord,
} from '@/types/prototype'

export const usePrototypeStore = defineStore('prototype', () => {
  const layout = ref<PageTreeLayout>(normalizeLayout(initialLayout))
  const pages = computed<PrototypePage[]>(() => filterPagesForEnvironment(buildPageTree(layout.value)))
  const pageMetadata = ref<PrototypePageMetadataFile>(normalizeMetadata(initialPageMetadata))
  const currentPageId = ref<string>('')
  const currentModuleId = ref<string>('')

  const currentPage = computed(() =>
    findPageById(pages.value, currentPageId.value)
  )

  const currentPageName = computed(() => {
    if (!currentPageId.value || currentPageId.value === 'Welcome') return 'Prototype Workspace'
    const page = findPageById(pages.value, currentPageId.value)
    return page ? `${page.pageName}（${page.pageId}）` : 'Prototype Workspace'
  })

  function findPageById(list: PrototypePage[], id: string): PrototypePage | null {
    for (const page of list) {
      if (page.pageId === id) return page
      if (page.children) {
        const found = findPageById(page.children, id)
        if (found) return found
      }
    }
    return null
  }

  function setCurrentPage(pageId: string) {
    currentPageId.value = pageId
  }

  function setCurrentModule(moduleId: string) {
    currentModuleId.value = moduleId
  }

  function getPageMetadata(pageId: string): PrototypePageMetadata {
    const metadata = pageMetadata.value.pages[pageId]
    return {
      status: metadata?.status === 'completed' ? 'completed' : 'designing',
      versions: Array.isArray(metadata?.versions) ? metadata.versions : [],
    }
  }

  async function loadPageMetadata() {
    if (!import.meta.env.DEV) return

    try {
      const response = await fetch('/api/prototype-page-metadata')
      if (response.ok) {
        pageMetadata.value = normalizeMetadata(await response.json())
      }
    } catch {
      // The bundled metadata remains available if the development API is unavailable.
    }
  }

  async function setPageStatus(pageId: string, status: PrototypeDesignStatus) {
    const metadata = getPageMetadata(pageId)
    pageMetadata.value.pages[pageId] = { ...metadata, status }
    await savePageMetadata()
  }

  async function addVersionRecord(pageId: string, description: string) {
    const metadata = getPageMetadata(pageId)
    const nextVersion = Math.max(0, ...metadata.versions.map((record) => record.version)) + 1
    const record: PrototypeVersionRecord = {
      version: nextVersion,
      createdAt: new Date().toISOString(),
      description,
    }
    pageMetadata.value.pages[pageId] = {
      ...metadata,
      versions: [record, ...metadata.versions],
    }
    await savePageMetadata()
  }

  async function savePageMetadata() {
    if (!import.meta.env.DEV) return

    const response = await fetch('/api/prototype-page-metadata', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pageMetadata.value),
    })
    if (!response.ok) {
      throw new Error('保存页面元数据失败')
    }
  }

  /* ---------- 页面分组（仅开发模式可编辑） ---------- */
  async function saveLayout() {
    if (!import.meta.env.DEV) return
    const res = await fetch('/api/page-tree-layout', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(layout.value),
    })
    if (!res.ok) throw new Error('保存页面分组失败')
  }

  async function loadLayout() {
    if (!import.meta.env.DEV) return
    try {
      const res = await fetch('/api/page-tree-layout')
      if (res.ok) layout.value = normalizeLayout(await res.json())
    } catch {
      // 使用打包进来的初始数据
    }
  }

  const samePath = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i])
  const startsWith = (path: string[], prefix: string[]) =>
    path.length >= prefix.length && prefix.every((v, i) => path[i] === v)

  async function createFolder(parent: string[], name: string) {
    const path = [...parent, name]
    if (!layout.value.folders.some((p) => samePath(p, path))) {
      layout.value = { ...layout.value, folders: [...layout.value.folders, path] }
    }
    await saveLayout()
  }

  /** 删除用户创建的分组（含其下自定义子分组），其中的页面回到声明中的默认位置 */
  async function deleteFolder(path: string[]) {
    const placement = Object.fromEntries(
      Object.entries(layout.value.placement).filter(([, p]) => !startsWith(p, path)),
    )
    layout.value = {
      ...layout.value,
      folders: layout.value.folders.filter((p) => !startsWith(p, path)),
      placement,
    }
    await saveLayout()
  }

  /** 重命名分组（兼容自定义分组与代码声明分组），并同步更新其下所有子分组与页面归属 */
  async function renameFolder(oldPath: string[], newName: string) {
    if (oldPath.length === 0) return
    const newPath = [...oldPath.slice(0, -1), newName]
    if (samePath(oldPath, newPath)) return

    const replacePrefix = (path: string[]) =>
      startsWith(path, oldPath) ? [...newPath, ...path.slice(oldPath.length)] : path

    const folders: string[][] = []
    for (const p of layout.value.folders) {
      const updated = replacePrefix(p)
      if (!folders.some((existing) => samePath(existing, updated))) {
        folders.push(updated)
      }
    }

    const placement: Record<string, string[]> = {}
    for (const [id, p] of Object.entries(layout.value.placement)) {
      placement[id] = replacePrefix(p)
    }

    for (const page of registeredPages) {
      const effective = layout.value.placement[page.pageId] ?? page.folder ?? []
      if (startsWith(effective, oldPath)) {
        placement[page.pageId] = replacePrefix(effective)
      }
    }

    layout.value = { ...layout.value, folders, placement }
    await saveLayout()
  }

  /** 移动页面到目标分组并重排该分组内同级页面顺序 */
  async function reorderAndMovePage(
    pageId: string,
    targetFolderPath: string[],
    orderedSiblingPageIds: string[],
  ) {
    const placement = { ...layout.value.placement }
    const page = registeredPages.find((p) => p.pageId === pageId)
    const defaultFolder = page?.folder ?? []
    if (samePath(targetFolderPath, defaultFolder)) {
      delete placement[pageId]
    } else {
      placement[pageId] = [...targetFolderPath]
    }

    const order: Record<string, number> = { ...(layout.value.order ?? {}) }
    orderedSiblingPageIds.forEach((id, index) => {
      order[id] = (index + 1) * 10
    })

    layout.value = { ...layout.value, placement, order }
    await saveLayout()
  }

  async function movePage(pageId: string, path: string[]) {
    layout.value = { ...layout.value, placement: { ...layout.value.placement, [pageId]: path } }
    await saveLayout()
  }

  async function resetPage(pageId: string) {
    const placement = { ...layout.value.placement }
    delete placement[pageId]
    const order = { ...(layout.value.order ?? {}) }
    delete order[pageId]
    layout.value = { ...layout.value, placement, order }
    await saveLayout()
  }

  return {
    pages,
    currentPageId,
    currentModuleId,
    currentPage,
    currentPageName,
    pageMetadata,
    layout,
    loadLayout,
    createFolder,
    deleteFolder,
    renameFolder,
    reorderAndMovePage,
    movePage,
    resetPage,
    setCurrentPage,
    setCurrentModule,
    getPageMetadata,
    loadPageMetadata,
    setPageStatus,
    addVersionRecord,
  }
})

function normalizeLayout(data: unknown): PageTreeLayout {
  const c = data as Partial<PageTreeLayout> | null
  return {
    folders: Array.isArray(c?.folders) ? c!.folders : [],
    placement: c?.placement && typeof c.placement === 'object' && !Array.isArray(c.placement) ? c.placement : {},
    order: c?.order && typeof c.order === 'object' && !Array.isArray(c.order) ? c.order : {},
  }
}

function normalizeMetadata(data: unknown): PrototypePageMetadataFile {
  const candidate = data as Partial<PrototypePageMetadataFile> | null
  return {
    pages: candidate?.pages && typeof candidate.pages === 'object' ? candidate.pages : {},
  }
}

function filterPagesForEnvironment(sourcePages: PrototypePage[]): PrototypePage[] {
  if (import.meta.env.DEV) return sourcePages

  return sourcePages.flatMap((page) => {
    if (page.isFolder) {
      const children = filterPagesForEnvironment(page.children || [])
      return children.length > 0 ? [{ ...page, children }] : []
    }

    const metadata = initialPageMetadata.pages[page.pageId as keyof typeof initialPageMetadata.pages]
    return metadata?.status === 'completed' ? [page] : []
  })
}
