<template>
  <el-drawer
    v-model="visible"
    :title="title"
    direction="rtl"
    size="min(560px, 100%)"
    :close-on-click-modal="false"
    append-to-body
  >
    <div class="in-page">
      <div v-for="(note, noteIndex) in notes" :key="noteIndex" class="in-section">
        <div class="in-section__title">{{ note.title }}</div>

        <!-- 步骤 -->
        <div v-if="note.type === 'steps'" class="in-path">
          <div
            v-for="(step, index) in note.steps || []"
            :key="index"
            class="in-path__step"
            :class="{ 'in-path__step--final': index === (note.steps || []).length - 1 }"
          >
            <span class="in-path__no">{{ index + 1 }}</span>
            <div class="in-path__text" v-html="renderRich(step.text)"></div>
          </div>
        </div>

        <!-- 触发路径链：操作 + 具体取值，前端可照着复现 -->
        <div v-else-if="note.type === 'trigger'" class="in-trigger">
          <template v-for="(seg, index) in note.trigger || []" :key="index">
            <span v-if="index > 0" class="in-trigger__arrow">→</span>
            <div class="in-trigger__seg">
              <div class="in-trigger__label">{{ seg.action }}</div>
              <div v-if="seg.value" class="in-trigger__value">
                选 <strong>{{ seg.value }}</strong>
              </div>
            </div>
          </template>
        </div>

        <!-- 弹窗示意 -->
        <template v-else-if="note.type === 'dialog' && note.dialog">
          <div class="in-mock">
            <div class="in-mock__dialog">
              <div class="in-mock__header">
                <el-icon class="in-mock__icon" :class="`in-mock__icon--${note.dialog.tone || 'warning'}`">
                  <component :is="toneIcon(note.dialog.tone)" />
                </el-icon>
                <span>{{ note.dialog.title || '提示' }}</span>
              </div>
              <div class="in-mock__body" v-html="renderRich(note.dialog.text)"></div>
              <div class="in-mock__footer">
                <span
                  v-for="(action, index) in note.dialog.actions"
                  :key="action"
                  class="in-mock__btn"
                  :class="{ 'in-mock__btn--primary': index === note.dialog.actions.length - 1 }"
                >{{ action }}</span>
              </div>
            </div>
          </div>
          <div v-if="note.dialog.note" class="in-note">{{ note.dialog.note }}</div>
        </template>

        <!-- 分支结果 -->
        <div v-else-if="note.type === 'branches'" class="in-branch">
          <div v-for="branch in note.branches || []" :key="branch.label" class="in-branch__item">
            <div class="in-branch__label">
              <span class="in-branch__tag" :class="{ 'in-branch__tag--primary': branch.primary }">
                {{ branch.label }}
              </span>
            </div>
            <div class="in-branch__desc" v-html="renderRich(branch.desc)"></div>
          </div>
        </div>

        <!-- 规则列表 -->
        <div v-else class="in-rules">
          <div v-for="(item, index) in note.items || []" :key="index" class="in-rule">
            <span class="in-rule__dot"></span>
            <div v-html="renderRich(item)"></div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WarningFilled, InfoFilled, CircleCloseFilled } from '@element-plus/icons-vue'
import type { InteractionNote } from '@/types/interactionNote'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    notes: InteractionNote[]
  }>(),
  { title: '交互说明' },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})

const iconMap = {
  warning: WarningFilled,
  info: InfoFilled,
  error: CircleCloseFilled,
}

function toneIcon(tone?: 'warning' | 'info' | 'error') {
  return iconMap[tone || 'warning']
}

/** 仅支持 **加粗** 标记，转义其余字符后替换 */
function renderRich(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
  return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}
</script>

<style scoped lang="scss">
.in-page {
  padding: 0 4px;
}

.in-section {
  margin-bottom: 20px;

  &__title {
    margin-bottom: 12px;
    padding-left: 10px;
    border-left: 3px solid #409eff;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    line-height: 1.2;
  }
}

.in-path {
  padding: 12px 16px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;

  &__step {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px dashed #f0f2f5;

    &:last-child {
      border-bottom: none;
    }
  }

  &__no {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    margin-top: 1px;
    border-radius: 50%;
    background: #ecf5ff;
    color: #409eff;
    font-size: 12px;
    font-weight: 600;
  }

  &__step--final &__no {
    background: #fdf6ec;
    color: #e6a23c;
  }

  &__text {
    font-size: 13px;
    line-height: 1.7;
    color: #606266;

    :deep(strong) {
      font-weight: 600;
      color: #303133;
    }
  }
}

.in-trigger {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 14px 16px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;

  &__seg {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    padding: 8px 12px;
    border-radius: 4px;
    background: #f5f7fa;
  }

  &__arrow {
    flex-shrink: 0;
    color: #c0c4cc;
    font-size: 14px;
    line-height: 1;
  }

  &__label {
    font-size: 13px;
    font-weight: 600;
    color: #303133;
    white-space: nowrap;
  }

  &__value {
    font-size: 12px;
    line-height: 1.5;
    color: #909399;
    white-space: nowrap;

    strong {
      color: #e6a23c;
      font-weight: 600;
    }
  }
}

.in-mock {
  padding: 16px 12px;
  border-radius: 4px;
  background: #f5f7fa;

  &__dialog {
    max-width: 360px;
    margin: 0 auto;
    overflow: hidden;
    border-radius: 6px;
    background: #fff;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  }

  &__header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 14px 16px 0;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }

  &__icon {
    &--warning {
      color: #e6a23c;
    }

    &--info {
      color: #409eff;
    }

    &--error {
      color: #f56c6c;
    }
  }

  &__body {
    padding: 12px 16px 18px;
    font-size: 13px;
    line-height: 1.7;
    color: #606266;

    :deep(strong) {
      color: #303133;
    }
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 0 16px 14px;
  }

  &__btn {
    padding: 5px 15px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    background: #fff;
    font-size: 12px;
    color: #606266;

    &--primary {
      border-color: #409eff;
      background: #409eff;
      color: #fff;
    }
  }
}

.in-note {
  margin-top: 10px;
  font-size: 12px;
  line-height: 1.6;
  color: #909399;
}

.in-branch {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &__item {
    padding: 12px 14px;
    border-radius: 4px;
    background: #fafbfc;
  }

  &__label {
    margin-bottom: 6px;
  }

  &__tag {
    display: inline-block;
    padding: 1px 9px;
    border: 1px solid #dcdfe6;
    border-radius: 3px;
    background: #fff;
    font-size: 12px;
    color: #606266;

    &--primary {
      border-color: #b3d8ff;
      background: #ecf5ff;
      color: #409eff;
    }
  }

  &__desc {
    font-size: 13px;
    line-height: 1.7;
    color: #606266;

    :deep(strong) {
      color: #303133;
    }
  }
}

.in-rules {
  padding: 4px 16px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
}

.in-rule {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px dashed #f0f2f5;
  font-size: 13px;
  line-height: 1.7;
  color: #606266;

  &:last-child {
    border-bottom: none;
  }

  :deep(strong) {
    color: #303133;
  }

  &__dot {
    flex-shrink: 0;
    width: 5px;
    height: 5px;
    margin-top: 9px;
    border-radius: 50%;
    background: #c0c4cc;
  }
}
</style>
