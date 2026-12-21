import { defineStore } from 'pinia'
import { ref } from 'vue'
import initialData from '@/data/page-annotations.json'
import type { AnnotationTag, PageAnnotation, PageAnnotationFile } from '@/types/annotation'

/** 仅 dev 可编辑；build 产物为只读 */
export const annotationEditable = import.meta.env.DEV

export const useAnnotationStore = defineStore('annotation', () => {
  const data = ref<PageAnnotationFile>(normalize(initialData))

  async function load() {
    if (!annotationEditable) return
    try {
      const res = await fetch('/api/page-annotations')
      if (res.ok) data.value = normalize(await res.json())
    } catch {
      // 使用打包进来的初始数据
    }
  }

  function list(pageId: string): PageAnnotation[] {
    return data.value.pages[pageId] || []
  }

  async function persist() {
    if (!annotationEditable) return
    const res = await fetch('/api/page-annotations', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data.value),
    })
    if (!res.ok) throw new Error('保存注释失败')
  }

  async function add(pageId: string, note: Omit<PageAnnotation, 'id' | 'createdAt'>) {
    if (!annotationEditable) return
    const item: PageAnnotation = {
      ...note,
      id: `n_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    }
    data.value.pages[pageId] = [...list(pageId), item]
    await persist()
  }

  async function update(pageId: string, id: string, patch: { content: string; tag?: AnnotationTag }) {
    if (!annotationEditable) return
    const items = list(pageId)
    const idx = items.findIndex((n) => n.id === id)
    if (idx === -1) return
    const updated: PageAnnotation = {
      ...items[idx],
      content: patch.content,
      tag: patch.tag || 'general',
      updatedAt: new Date().toISOString(),
    }
    const next = [...items]
    next[idx] = updated
    data.value.pages[pageId] = next
    await persist()
  }

  async function remove(pageId: string, id: string) {
    if (!annotationEditable) return
    const rest = list(pageId).filter((n) => n.id !== id)
    if (rest.length) data.value.pages[pageId] = rest
    else delete data.value.pages[pageId]
    await persist()
  }

  return { data, load, list, add, update, remove }
})

function normalize(raw: unknown): PageAnnotationFile {
  const c = raw as Partial<PageAnnotationFile> | null
  return { pages: c?.pages && typeof c.pages === 'object' ? c.pages : {} }
}
