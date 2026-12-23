export type ScenarioTone = 'default' | 'success' | 'warning' | 'danger' | 'info'

export type RegionViewMode = 'normal' | 'empty' | 'loading' | 'error'

/** 页面内任意展示区域（列表、统计栏、卡片区、抽屉等）的数据状态定义 */
export interface ScenarioRegionDef<K extends string = string> {
  key: K
  label: string
  /** 该区域支持切换的状态模式，默认 ['normal', 'empty', 'loading'] */
  modes?: readonly RegionViewMode[]
  /** 默认状态，默认 'normal' */
  defaultMode?: RegionViewMode
  /** 悬停高亮定位目标：优先匹配 data-note-id，否则按 CSS 选择器查找 */
  target?: string
}

export interface ScenarioOption<T extends string = string> {
  value: T
  label: string
  /** 语义色，用于区分成功 / 失败 / 警告 / 信息等分支 */
  tone?: ScenarioTone
  /** 简短说明，如触发条件、错误码或交互规范 */
  desc?: string
}

export interface ScenarioStateDef<K extends string = string, V extends string = string> {
  key: K
  label: string
  defaultValue: V
  options: readonly ScenarioOption<V>[]
}

export interface ScenarioActionDef {
  id: string
  /** 对应触发入口 / 按钮路径，用于分组展示（如「新增 → 保存」「操作列 → 删除」） */
  trigger: string
  label: string
  tone?: ScenarioTone
  /** 悬停高亮定位目标：优先匹配 data-note-id，否则按 CSS 选择器查找 */
  target?: string
  /** 点击后执行的演示回调（如自动打开弹窗、预填数据并触发提示） */
  run: () => void | Promise<void>
}

export interface QuickFillPreset {
  label: string
  /** 预设性质：valid 有效数据 / invalid 异常或边界数据 */
  kind?: 'valid' | 'invalid'
  desc?: string
  run: () => void | Promise<void>
}

export interface PageScenarioConfig {
  regions?: readonly ScenarioRegionDef[]
  states?: readonly ScenarioStateDef[]
  actions?: readonly ScenarioActionDef[]
}
