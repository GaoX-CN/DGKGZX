<template>
  <div
    class="floating-button"
    :class="{ 'floating-button--dragging': dragging }"
    :style="positionStyle"
    @mousedown="onMouseDown"
    ref="buttonRef"
  >
    <el-icon :size="18">
      <Document />
    </el-icon>
    <span class="floating-button__label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { Document } from '@element-plus/icons-vue'

withDefaults(defineProps<{ label?: string }>(), { label: '需求说明' })

const buttonRef = ref<HTMLElement | null>(null)
/* 与交互说明球叠放在右侧，避免相互遮挡 */
const x = ref(window.innerWidth - 150)
const y = ref(window.innerHeight - 140)
const dragging = ref(false)
const dragStartX = ref(0)
const dragStartY = ref(0)
const moved = ref(false)

const positionStyle = computed(() => ({
  left: `${x.value}px`,
  top: `${y.value}px`,
}))

function onMouseDown(e: MouseEvent) {
  dragging.value = true
  moved.value = false
  dragStartX.value = e.clientX - x.value
  dragStartY.value = e.clientY - y.value
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

function onMouseMove(e: MouseEvent) {
  if (!dragging.value) return
  moved.value = true
  x.value = Math.max(0, Math.min(e.clientX - dragStartX.value, window.innerWidth - 56))
  y.value = Math.max(0, Math.min(e.clientY - dragStartY.value, window.innerHeight - 56))
}

function onMouseUp() {
  dragging.value = false
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', onMouseUp)
}

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', onMouseUp)
})
</script>

<style scoped lang="scss">
.floating-button {
  position: fixed;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 14px 0 12px;
  border-radius: 20px;
  background: $primary-color;
  color: #fff;
  font-size: 13px;
  white-space: nowrap;
  cursor: grab;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
  user-select: none;
  transition: box-shadow $transition, background $transition;

  &:hover {
    background: #66b1ff;
    box-shadow: 0 6px 16px rgba(64, 158, 255, 0.55);
  }

  &--dragging {
    cursor: grabbing;
  }

  &__label {
    line-height: 1;
  }
}
</style>
