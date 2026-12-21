import type { PageDefinition, PageTreeLayout, PrototypePage } from '@/types/prototype'

const definitionModules = import.meta.glob<{ default: PageDefinition }>('./**/*.page.ts', { eager: true })
const componentModules = import.meta.glob('./**/*.vue')

export interface RegisteredPage extends PageDefinition {
  component: () => Promise<unknown>
}

/** 扫描所有 *.page.ts，并按文件名匹配同目录同名 .vue */
export const registeredPages: RegisteredPage[] = Object.entries(definitionModules).map(([file, mod]) => {
  const vueFile = file.replace(/\.page\.ts$/, '.vue')
  const component = componentModules[vueFile]
  if (!component) {
    throw new Error(`[pages] ${file} 缺少同名组件 ${vueFile}`)
  }
  return { ...mod.default, component }
})

const ids = new Set<string>()
const paths = new Set<string>()
for (const page of registeredPages) {
  if (ids.has(page.pageId)) throw new Error(`[pages] pageId 重复: ${page.pageId}`)
  if (paths.has(page.path)) throw new Error(`[pages] path 重复: ${page.path}`)
  ids.add(page.pageId)
  paths.add(page.path)
}

/**
 * 生成页面树：
 * - 默认位置由页面声明的 folder 决定；
 * - layout.placement 可覆盖某页面所在的分组；
 * - layout.folders 为用户手动创建的分组（可为空分组）。
 */
export function buildPageTree(layout?: PageTreeLayout): PrototypePage[] {
  const root: PrototypePage[] = []
  const orders = new WeakMap<PrototypePage, number>()

  const sortTree = (nodes: PrototypePage[]) => {
    nodes.sort((a, b) => {
      const diff = (orders.get(a) ?? 100) - (orders.get(b) ?? 100)
      return diff !== 0 ? diff : a.pageName.localeCompare(b.pageName, 'zh-CN')
    })
    nodes.forEach((n) => n.children && sortTree(n.children))
  }

  const ensureFolder = (path: string[], order: number): PrototypePage[] => {
    let level = root
    path.forEach((name, i) => {
      let folder = level.find((n) => n.isFolder && n.pageName === name)
      if (!folder) {
        const folderPath = path.slice(0, i + 1)
        folder = {
          pageId: `folder:${folderPath.join('/')}`,
          pageName: name,
          isFolder: true,
          folderPath,
          children: [],
        }
        orders.set(folder, order)
        level.push(folder)
      } else {
        orders.set(folder, Math.min(orders.get(folder) ?? 100, order))
      }
      level = folder.children!
    })
    return level
  }

  for (const path of layout?.folders ?? []) ensureFolder(path, 100)

  for (const page of registeredPages) {
    const order = layout?.order?.[page.pageId] ?? page.order ?? 100
    const path = layout?.placement[page.pageId] ?? page.folder ?? []
    const level = ensureFolder(path, order)
    const node: PrototypePage = { pageId: page.pageId, pageName: page.pageName, pagePath: page.path }
    orders.set(node, order)
    level.push(node)
  }
  sortTree(root)
  return root
}
