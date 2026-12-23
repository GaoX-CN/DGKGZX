<template>
  <template v-if="!uiStore.presentationMode">
    <el-dropdown
      v-if="hasMultiplePresets"
      trigger="click"
      @command="handleCommand"
    >
      <el-button
        class="quick-fill-btn"
        type="warning"
        plain
        :size="size"
        :icon="MagicStick"
      >
        {{ label }}
        <el-icon class="el-icon--right"><ArrowDown /></el-icon>
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item
            v-for="(preset, index) in presets"
            :key="preset.label"
            :command="index"
          >
            <div class="quick-fill-item">
              <div class="quick-fill-item__head">
                <span class="quick-fill-item__label">{{ preset.label }}</span>
                <span
                  v-if="preset.kind"
                  class="quick-fill-item__tag"
                  :class="`quick-fill-item__tag--${preset.kind}`"
                >{{ preset.kind === 'valid' ? '有效' : '异常' }}</span>
              </div>
              <div v-if="preset.desc" class="quick-fill-item__desc">{{ preset.desc }}</div>
            </div>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>

    <el-button
      v-else
      class="quick-fill-btn"
      type="warning"
      plain
      :size="size"
      :icon="MagicStick"
      @click="handleSingleClick"
    >
      {{ singleLabel }}
    </el-button>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDown, MagicStick } from '@element-plus/icons-vue'
import { useUiStore } from '@/stores/uiStore'
import type { QuickFillPreset } from '@/types/scenario'

const props = withDefaults(
  defineProps<{
    label?: string
    presets?: QuickFillPreset[]
    size?: 'small' | 'default' | 'large'
  }>(),
  {
    label: '一键填充',
    presets: () => [],
    size: 'default',
  },
)

const emit = defineEmits<{
  fill: []
}>()

const uiStore = useUiStore()

const hasMultiplePresets = computed(() => props.presets.length >= 2)
const singleLabel = computed(() => (props.presets.length === 1 ? props.presets[0].label : props.label))

async function handleCommand(index: number) {
  const preset = props.presets[index]
  if (preset) {
    await preset.run()
  }
}

async function handleSingleClick() {
  if (props.presets.length === 1) {
    await props.presets[0].run()
  } else {
    emit('fill')
  }
}
</script>

<style scoped lang="scss">
.quick-fill-btn {
  border-style: dashed;
}

.quick-fill-item {
  display: flex;
  flex-direction: column;
  padding: 2px 0;
  line-height: 1.4;

  &__head {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__label {
    font-size: 13px;
    color: $text-color;
  }

  &__tag {
    padding: 0 5px;
    border-radius: 3px;
    font-size: 10px;
    line-height: 1.6;
    flex-shrink: 0;

    &--valid {
      background: #f0f9eb;
      color: #529b2e;
      border: 1px solid #c2e7b0;
    }

    &--invalid {
      background: #fef0f0;
      color: #c45656;
      border: 1px solid #fbc4c4;
    }
  }

  &__desc {
    font-size: 11px;
    color: $text-secondary;
  }
}
</style>
