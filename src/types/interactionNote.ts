/**
 * 交互说明数据结构
 *
 * 用途：页面级「交互说明」悬浮球与右侧抽屉共用，用于承载页面内不够显眼、
 * 但前端必须知道的状态展示与交互要求（二次确认、禁用条件、分支结果等）。
 *
 * 使用方式：页面定义一份 InteractionNote[]，传给 InteractionNotes 组件。
 * 数组为空则不渲染悬浮球。
 */

/** 步骤块：按顺序描述触发该交互的操作路径 */
export interface NoteStep {
  /** 步骤文字，支持用 **文字** 标记重点 */
  text: string
}

/**
 * 触发路径链的一环：一个操作 + 该操作要选的具体值。
 * 例：{ action: '停车区域', value: '地面1#区域' }
 */
export interface TriggerSegment {
  /** 操作或字段名，如「新增/编辑」「停车区域」 */
  action: string
  /** 该操作要选定的具体取值；无取值的动作可省略，如「点击新增」 */
  value?: string
}

/** 弹窗示意块：还原确认框 / 提示框的静态样式 */
export interface NoteDialog {
  /** 标题，默认「提示」 */
  title?: string
  /** 图标语义，默认 warning */
  tone?: 'warning' | 'info' | 'error'
  /** 正文，支持用 **文字** 标记重点 */
  text: string
  /** 按钮文案，第一个为主按钮 */
  actions: string[]
  /** 图下补充说明 */
  note?: string
}

/** 分支结果块：说明不同选择带来的结果 */
export interface NoteBranch {
  /** 分支标签，如「继续分配」「取消」 */
  label: string
  /** 是否为主分支（高亮展示） */
  primary?: boolean
  /** 结果说明，支持用 **文字** 标记重点 */
  desc: string
}

/** 单条说明：一个区块 */
export interface InteractionNote {
  /** 区块标题 */
  title: string
  /** 区块类型，默认 list */
  type?: 'steps' | 'trigger' | 'dialog' | 'branches' | 'list'
  /** type=steps 时使用 */
  steps?: NoteStep[]
  /** type=trigger 时使用：一条可复现的具体路径（含实际取值） */
  trigger?: TriggerSegment[]
  /** type=dialog 时使用 */
  dialog?: NoteDialog
  /** type=branches 时使用 */
  branches?: NoteBranch[]
  /** type=list 时使用，逐条规则 */
  items?: string[]
}
