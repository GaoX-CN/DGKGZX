/** 注释分类标签 */
export type AnnotationTag = 'general' | 'rule' | 'field' | 'pending'

export interface AnnotationTagMeta {
  key: AnnotationTag
  label: string
  markerBg: string
  markerBorder: string
  markerColor: string
  itemBg: string
  itemBorder: string
}

export const ANNOTATION_TAG_META: Record<AnnotationTag, AnnotationTagMeta> = {
  general: {
    key: 'general',
    label: '通用',
    markerBg: '#ffee00',
    markerBorder: '#d4c800',
    markerColor: '#333333',
    itemBg: '#fffde7',
    itemBorder: '#f0e68c',
  },
  rule: {
    key: 'rule',
    label: '规则',
    markerBg: '#409eff',
    markerBorder: '#337ecc',
    markerColor: '#ffffff',
    itemBg: '#ecf5ff',
    itemBorder: '#b3d8ff',
  },
  field: {
    key: 'field',
    label: '字段',
    markerBg: '#67c23a',
    markerBorder: '#529b2e',
    markerColor: '#ffffff',
    itemBg: '#f0f9eb',
    itemBorder: '#c2e7b0',
  },
  pending: {
    key: 'pending',
    label: '待确认',
    markerBg: '#f56c6c',
    markerBorder: '#c45656',
    markerColor: '#ffffff',
    itemBg: '#fef0f0',
    itemBorder: '#fbc4c4',
  },
}

export const ANNOTATION_TAGS: AnnotationTagMeta[] = [
  ANNOTATION_TAG_META.general,
  ANNOTATION_TAG_META.rule,
  ANNOTATION_TAG_META.field,
  ANNOTATION_TAG_META.pending,
]

export function getAnnotationTagMeta(tag?: AnnotationTag): AnnotationTagMeta {
  return (tag && ANNOTATION_TAG_META[tag]) || ANNOTATION_TAG_META.general
}

/** 弹窗 / 抽屉容器定位信息 */
export interface AnnotationContainer {
  kind: 'dialog' | 'drawer'
  title: string
  noteId?: string
}

/** 语义化定位信息：避免 v-if 条件显隐导致 nth-child 索引偏移漂移 */
export interface AnnotationSemanticAnchor {
  kind: 'form-item' | 'descriptions-item' | 'button' | 'tab' | 'table-header'
  label: string
  subSelector?: string
}

/** 注释绑定的元素信息 */
export interface AnnotationAnchor {
  /** 相对页面内容区或容器根节点的 CSS 选择器（优先 id / data-note-id，否则 nth-child 路径） */
  selector: string
  /** 语义定位兜底（表单项 label、描述项、按钮、标签页、表头），优先于 nth-child */
  semantic?: AnnotationSemanticAnchor
  /** 被绑定元素的文本摘要，用于侧边栏展示 */
  text: string
  /** 点击位置在元素内的相对比例 0~1 */
  fx: number
  fy: number
  /** 创建时在内容区或容器中的绝对坐标，仅作元素失效时的兜底 */
  x: number
  y: number
  /** 所属弹窗或抽屉（为空表示绑定在页面主内容区） */
  container?: AnnotationContainer
}

export interface PageAnnotation {
  id: string
  content: string
  createdAt: string
  updatedAt?: string
  tag?: AnnotationTag
  anchor: AnnotationAnchor
}

export interface PageAnnotationFile {
  pages: Record<string, PageAnnotation[]>
}
