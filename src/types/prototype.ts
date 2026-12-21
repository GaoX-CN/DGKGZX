export interface PrototypePage {
  pageId: string
  pageName: string
  pagePath?: string
  icon?: string
  children?: PrototypePage[]
  isFolder?: boolean
  /** 分组节点的完整层级路径 */
  folderPath?: string[]
}

/** 用户在页面树中自定义的分组与页面归属 */
export interface PageTreeLayout {
  /** 用户创建的分组（完整路径，可为空分组） */
  folders: string[][]
  /** 页面 -> 所在分组路径，覆盖页面声明中的 folder */
  placement: Record<string, string[]>
  /** 页面 -> 同级排序值，覆盖页面声明中的 order */
  order?: Record<string, number>
}

/**
 * 页面声明：每个页面在同目录下放一个 `Xxx.page.ts`，默认导出 definePage({...})，
 * 同目录需存在同名 `Xxx.vue`（及可选的 `Xxx_prd.json`）。
 * 路由与页面树均由此自动生成，无需再手动维护。
 */
export interface PageDefinition {
  pageId: string
  pageName: string
  /** 路由路径，如 /park/spot-manage */
  path: string
  /** 页面树中的文件夹层级，如 ['便捷通行', '人员通行'] */
  folder?: string[]
  /** 同级排序，越小越靠前，默认 100 */
  order?: number
}

export function definePage(def: PageDefinition): PageDefinition {
  return def
}

export type PrototypeDesignStatus = 'designing' | 'completed'

export interface PrototypeVersionRecord {
  version: number
  createdAt: string
  description: string
}

export interface PrototypePageMetadata {
  status: PrototypeDesignStatus
  versions: PrototypeVersionRecord[]
}

export interface PrototypePageMetadataFile {
  pages: Record<string, Partial<PrototypePageMetadata>>
}