<template>
  <template v-if="notes.length > 0 && !uiStore.presentationMode">
    <div class="in-float" :title="label" @click="visible = true">
      <el-icon :size="18"><InfoFilled /></el-icon>
      <span class="in-float__label">{{ label }}</span>
    </div>
    <InteractionNotesDrawer v-model="visible" :title="label" :notes="notes" />
  </template>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { InfoFilled } from '@element-plus/icons-vue'
import { useUiStore } from '@/stores/uiStore'
import InteractionNotesDrawer from './InteractionNotesDrawer.vue'
import type { InteractionNote } from '@/types/interactionNote'

/**
 * 页面级交互说明入口：右下角悬浮球 + 右侧抽屉。
 * notes 为空时整体不渲染，页面无需额外判断。
 */
withDefaults(
  defineProps<{
    notes?: InteractionNote[]
    label?: string
  }>(),
  { notes: () => [], label: '交互说明' },
)

const uiStore = useUiStore()
const visible = ref(false)
</script>

<style scoped lang="scss">
.in-float {
  position: fixed;
  right: 24px;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 14px 0 12px;
  border-radius: 20px;
  background: #e6a23c;
  color: #fff;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(230, 162, 60, 0.4);
  transition: box-shadow 0.3s ease, background 0.3s ease;
  user-select: none;

  &:hover {
    background: #ebb563;
    box-shadow: 0 6px 16px rgba(230, 162, 60, 0.55);
  }

  &__label {
    line-height: 1;
  }
}
</style>
