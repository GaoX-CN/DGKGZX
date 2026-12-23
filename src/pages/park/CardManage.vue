<template>
  <div class="cm-page">
    <div class="cm-card">
      <!-- 搜索区 -->
      <div class="cm-search" data-note-id="cm-search">
        <div class="cm-search__field">
          <span class="cm-search__label">卡号</span>
          <el-input
            v-model="query.cardNo"
            placeholder="请输入"
            clearable
            class="cm-search__control"
            @keyup.enter="handleSearch"
          />
        </div>
        <div class="cm-search__field">
          <span class="cm-search__label">持卡人</span>
          <el-input
            v-model="query.holderKeyword"
            placeholder="姓名 / 工号"
            clearable
            class="cm-search__control"
            @keyup.enter="handleSearch"
          />
        </div>
        <div class="cm-search__btns">
          <el-button type="primary" plain @click="handleSearch">查询</el-button>
          <el-button plain @click="handleReset">重置</el-button>
        </div>
      </div>

      <!-- 工具栏 -->
      <div class="cm-actions" data-note-id="cm-actions">
        <el-button type="primary" size="small" plain data-note-id="cm-issue-btn" @click="openIssueDrawer">发卡登记</el-button>
        <el-button size="small" plain :icon="Upload" data-note-id="cm-import-btn" @click="openImportDialog">导入</el-button>
        <el-button size="small" plain :icon="Download" @click="handleExport">导出</el-button>
      </div>

      <!-- 状态分类页签 -->
      <el-tabs v-model="activeTab" class="cm-tabs" data-note-id="cm-tabs" @tab-change="handleTabChange">
        <el-tab-pane label="在用 / 已挂失" name="active" />
        <el-tab-pane label="已注销" name="canceled" />
      </el-tabs>

      <!-- 门禁卡列表 -->
      <div class="cm-table-wrap" data-note-id="cm-table">
        <el-table :data="pagedData" row-key="id" style="width: 100%" class="cm-table" empty-text="暂无数据">
          <el-table-column prop="cardNo" label="卡号" min-width="140" show-overflow-tooltip />
          <el-table-column label="持卡人" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="cm-holder-name">{{ row.holderName }}</span>
              <span class="cm-holder-no">（{{ row.employeeNo }}）</span>
            </template>
          </el-table-column>
          <el-table-column prop="deptPath" label="所属部门" min-width="180" show-overflow-tooltip />
          <el-table-column prop="issueDate" label="发卡日期" min-width="115" />
          <el-table-column label="卡片状态" min-width="95">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="light" size="default" class="cm-status-tag">
                {{ row.status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="operator" label="操作人" min-width="105" show-overflow-tooltip />
          <el-table-column prop="updatedAt" label="更新时间" min-width="150" />
          <el-table-column v-if="activeTab === 'active'" label="操作" width="175" fixed="right">
            <template #default="{ row }">
              <template v-if="row.status === '在用'">
                <el-button link type="warning" @click="handleReportLoss(row)">挂失</el-button>
                <el-button link type="danger" @click="handleCancel(row)">注销</el-button>
              </template>
              <template v-else-if="row.status === '已挂失'">
                <el-button link type="primary" @click="handleUnloss(row)">解挂</el-button>
                <el-button link type="primary" @click="openReplaceDrawer(row)">补卡</el-button>
                <el-button link type="danger" @click="handleCancel(row)">注销</el-button>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="cm-pagination" data-note-id="cm-pagination">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 30, 50]"
          :total="filteredRecords.length"
          background
          layout="total, sizes, prev, pager, next, jumper"
        />
      </div>
    </div>

    <!-- 发卡登记抽屉 -->
    <el-drawer
      v-model="issueVisible"
      title="发卡登记"
      direction="rtl"
      size="560px"
      :close-on-click-modal="false"
      destroy-on-close
      class="cm-drawer"
      data-note-id="cm-issue-drawer"
    >
      <el-form
        ref="issueFormRef"
        :model="issueForm"
        :rules="issueRules"
        label-width="100px"
        label-position="right"
        class="cm-form"
      >
        <div class="cm-section-head">
          <div class="cm-section-title cm-section-title--inline">基础信息</div>
          <QuickFillButton size="small" :presets="issueQuickFillPresets" />
        </div>
        <el-form-item label="持卡人" prop="personKey">
          <div class="cm-picker-trigger" @click="openPersonPicker">
            <span v-if="selectedIssuePerson" class="cm-picker-trigger__value">
              {{ selectedIssuePerson.name }}（{{ selectedIssuePerson.employeeNo }}）
            </span>
            <span v-else class="cm-picker-trigger__placeholder">请选择持卡人</span>
            <div class="cm-picker-trigger__actions">
              <el-icon
                v-if="selectedIssuePerson"
                class="cm-picker-trigger__clear"
                @click.stop="clearSelectedPerson"
              >
                <CircleClose />
              </el-icon>
              <el-button type="primary" link @click.stop="openPersonPicker">选择</el-button>
            </div>
          </div>
        </el-form-item>

        <el-form-item v-if="selectedIssuePerson" label="所属部门">
          <el-input :model-value="selectedIssuePerson.deptPath" disabled />
        </el-form-item>

        <el-form-item label="卡号" prop="cardNo">
          <el-input v-model="issueForm.cardNo" placeholder="设备连接电脑，刷卡自动读入" clearable>
            <template #append>
              <el-button class="cm-read-btn" @click="simulateReadCard('issue')">读卡</el-button>
            </template>
          </el-input>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="cm-drawer__footer">
          <el-button @click="issueVisible = false">取消</el-button>
          <el-button type="primary" @click="submitIssue">确定</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 选择持卡人弹窗（参照人员分组-添加成员：左侧部门树 + 右侧人员列表） -->
    <el-dialog
      v-model="personPickerVisible"
      title="选择持卡人"
      width="min(740px, 94vw)"
      :close-on-click-modal="false"
      class="cm-picker-dialog"
      data-note-id="cm-person-picker"
      @opened="handlePickerOpened"
    >
      <div class="cm-transfer">
        <!-- 左侧：部门筛选树 -->
        <div class="cm-transfer__panel cm-transfer__panel--dept">
          <div class="cm-transfer__header">
            <span class="cm-transfer__title">按部门筛选</span>
            <el-button
              v-if="pickerDeptPath"
              link
              type="primary"
              size="small"
              @click="resetPickerDept"
            >
              全部
            </el-button>
          </div>

          <div class="cm-transfer__search">
            <el-input
              v-model="pickerDeptKeyword"
              placeholder="搜索部门名称"
              :prefix-icon="Search"
              clearable
            />
          </div>

          <div class="cm-transfer__tree-wrap">
            <el-tree
              ref="deptTreeRef"
              :data="deptTreeData"
              node-key="id"
              :props="{ label: 'label', children: 'children' }"
              :filter-node-method="filterDeptNode"
              default-expand-all
              highlight-current
              :expand-on-click-node="false"
              class="cm-dept-tree"
              @node-click="handleDeptNodeClick"
            >
              <template #default="{ data }">
                <div class="cm-dept-node">
                  <span class="cm-dept-node__label" :title="data.label">{{ data.label }}</span>
                </div>
              </template>
            </el-tree>
          </div>
        </div>

        <!-- 右侧：人员列表（单选） -->
        <div class="cm-transfer__panel">
          <div class="cm-transfer__header">
            <span class="cm-transfer__title">人员列表</span>
            <span class="cm-transfer__count">
              <template v-if="pickerDeptPath || pickerKeyword.trim()">
                {{ filteredPickerPersons.length }} / {{ pickerPersons.length }}人
              </template>
              <template v-else>
                {{ pickerPersons.length }}人
              </template>
            </span>
          </div>

          <div class="cm-transfer__search">
            <el-input
              v-model="pickerKeyword"
              placeholder="请输入人员名称或工号"
              :prefix-icon="Search"
              clearable
            />
            <div v-if="pickerDeptPath" class="cm-transfer__dept-filter-bar">
              <span class="cm-transfer__dept-filter-text" :title="pickerDeptPath">
                部门：{{ pickerDeptPath }}
              </span>
              <el-button link type="primary" size="small" @click="resetPickerDept">清除</el-button>
            </div>
          </div>

          <div class="cm-transfer__list">
            <template v-if="filteredPickerPersons.length > 0">
              <div
                v-for="person in filteredPickerPersons"
                :key="person.key"
                class="cm-transfer__item"
                :class="{
                  'cm-transfer__item--clickable': !person.hasActiveCard,
                  'cm-transfer__item--active': pickerSelectedKey === person.key,
                  'cm-transfer__item--disabled': person.hasActiveCard,
                }"
                @click="selectPickerPerson(person)"
              >
                <el-radio
                  :model-value="pickerSelectedKey"
                  :value="person.key"
                  :disabled="person.hasActiveCard"
                  class="cm-transfer__radio"
                  @click.stop
                  @change="selectPickerPerson(person)"
                >
                  <span />
                </el-radio>
                <div class="cm-transfer__person-info">
                  <div class="cm-transfer__person-top">
                    <span class="cm-transfer__item-name" :title="person.name">{{ person.name }}</span>
                    <span class="cm-transfer__item-no" :title="person.employeeNo">{{ person.employeeNo }}</span>
                    <el-tag v-if="person.hasActiveCard" size="small" type="info" effect="plain">
                      已有在用卡
                    </el-tag>
                  </div>
                  <div class="cm-transfer__person-dept" :title="person.deptPath">
                    {{ person.deptPath }}
                  </div>
                </div>
              </div>
            </template>
            <div v-else class="cm-transfer__empty">
              {{ pickerDeptPath || pickerKeyword.trim() ? '当前筛选条件下暂无人员' : '无数据' }}
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="cm-dialog__footer">
          <el-button @click="personPickerVisible = false">取消</el-button>
          <el-button type="primary" :disabled="!pickerSelectedKey" @click="confirmPersonPicker">
            确定
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 挂失抽屉 -->
    <el-drawer
      v-model="lossVisible"
      title="挂失"
      direction="rtl"
      size="560px"
      :close-on-click-modal="false"
      destroy-on-close
      class="cm-drawer"
      data-note-id="cm-loss-drawer"
    >
      <template v-if="lossTarget">
        <el-form
          ref="lossFormRef"
          :model="lossForm"
          :rules="lossRules"
          label-width="100px"
          label-position="right"
          class="cm-form"
        >
          <div class="cm-section-title">挂失登记</div>
          <el-form-item label="挂失原因" prop="reason">
            <el-select
              v-model="lossForm.reason"
              placeholder="请选择"
              clearable
              style="width: 100%"
            >
              <el-option v-for="item in lossReasonOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="挂失日期" prop="date">
            <el-date-picker
              v-model="lossForm.date"
              type="datetime"
              placeholder="选择日期时间"
              format="YYYY-MM-DD HH:mm:ss"
              value-format="YYYY-MM-DD HH:mm:ss"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input
              v-model="lossForm.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入内容"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>
        </el-form>
      </template>

      <template #footer>
        <div class="cm-drawer__footer">
          <el-button @click="lossVisible = false">取消</el-button>
          <el-button type="primary" @click="submitLoss">确定</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 补卡抽屉 -->
    <el-drawer
      v-model="replaceVisible"
      title="补卡"
      direction="rtl"
      size="560px"
      :close-on-click-modal="false"
      destroy-on-close
      class="cm-drawer"
      data-note-id="cm-replace-drawer"
    >
      <template v-if="replaceTarget">
        <div class="cm-warning-banner">
          <el-icon class="cm-warning-banner__icon"><WarningFilled /></el-icon>
          <span>补卡后，原门禁卡会自动注销</span>
        </div>

        <el-form label-width="100px" label-position="right" class="cm-form">
          <div class="cm-section-title">原卡信息</div>
          <el-form-item label="原卡号">
            <el-input :model-value="replaceTarget.cardNo" disabled />
          </el-form-item>
          <el-form-item label="持卡人">
            <el-input :model-value="`${replaceTarget.holderName}（${replaceTarget.employeeNo}）`" disabled />
          </el-form-item>
          <el-form-item label="所属部门">
            <el-input :model-value="replaceTarget.deptPath" disabled />
          </el-form-item>
          <el-form-item label="原发卡日期">
            <el-input :model-value="replaceTarget.issueDate" disabled />
          </el-form-item>
        </el-form>

        <el-form
          ref="replaceFormRef"
          :model="replaceForm"
          :rules="replaceRules"
          label-width="100px"
          label-position="right"
          class="cm-form"
        >
          <div class="cm-section-head cm-section-head--spaced">
            <div class="cm-section-title cm-section-title--inline">新卡信息</div>
            <QuickFillButton size="small" :presets="replaceQuickFillPresets" />
          </div>
          <el-form-item label="新卡号" prop="newCardNo">
            <el-input v-model="replaceForm.newCardNo" placeholder="设备连接电脑，刷卡自动读入" clearable>
              <template #append>
                <el-button class="cm-read-btn" @click="simulateReadCard('replace')">读卡</el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-form>
      </template>

      <template #footer>
        <div class="cm-drawer__footer">
          <el-button @click="replaceVisible = false">取消</el-button>
          <el-button type="primary" @click="submitReplace">确定</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 导入弹窗 -->
    <el-dialog
      v-model="importVisible"
      title="导入"
      width="560px"
      :close-on-click-modal="false"
      destroy-on-close
      class="cm-import-dialog"
      data-note-id="cm-import-dialog"
    >
      <div class="cm-template-banner">
        <el-icon class="cm-template-banner__info"><InfoFilled /></el-icon>
        <span class="cm-template-banner__text">下载导入模版文件</span>
        <button type="button" class="cm-template-banner__link" @click="downloadImportTemplate">
          <el-icon><Document /></el-icon>
          <span>卡片登记导入模板.xlsx</span>
        </button>
      </div>

      <el-upload
        drag
        action="#"
        :auto-upload="false"
        :limit="1"
        accept=".xlsx,.xls"
        :file-list="importFileList"
        :on-change="handleImportFileChange"
        :on-remove="handleImportFileRemove"
        :on-exceed="handleImportExceed"
        class="cm-upload"
      >
        <el-icon class="cm-upload__icon"><DocumentAdd /></el-icon>
        <div class="cm-upload__text">
          将文件拖到此处，或 <em>点击上传</em>
        </div>
        <div class="cm-upload__tip">请上传 xlsx / xls 文件，大小不能超过 10M</div>
      </el-upload>

      <template #footer>
        <div class="cm-dialog__footer">
          <el-button @click="importVisible = false">取消</el-button>
          <el-button type="primary" @click="submitImport">导入</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 导入结果弹窗 -->
    <el-dialog
      v-model="importResultVisible"
      width="680px"
      :close-on-click-modal="false"
      class="cm-import-result-dialog"
      data-note-id="cm-import-result-dialog"
    >
      <template #header>
        <div class="cm-ir-header">导入结果</div>
      </template>

      <div class="cm-ir-body">
        <!-- 统计数字 -->
        <div class="cm-ir-stats">
          <div class="cm-ir-stat">
            <div class="cm-ir-stat__num cm-ir-stat__num--success">{{ importResult.successCount }}</div>
            <div class="cm-ir-stat__label">导入成功</div>
          </div>
          <div class="cm-ir-stat">
            <div class="cm-ir-stat__num cm-ir-stat__num--fail">{{ importResult.failedList.length }}</div>
            <div class="cm-ir-stat__label">导入失败</div>
          </div>
        </div>

        <!-- 进度条 -->
        <div class="cm-ir-progress">
          <div class="cm-ir-progress__track">
            <div
              class="cm-ir-progress__bar cm-ir-progress__bar--success"
              :style="{ width: `${importSuccessPercent}%` }"
            />
            <div
              class="cm-ir-progress__bar cm-ir-progress__bar--fail"
              :style="{ width: `${importFailPercent}%` }"
            />
          </div>
          <div class="cm-ir-progress__meta">
            <span>成功率 {{ importSuccessRate }}%</span>
            <span>共 {{ importResult.totalCount }} 条</span>
          </div>
        </div>

        <!-- 失败原因明细 -->
        <template v-if="importResult.failedList.length > 0">
          <div class="cm-ir-divider" />
          <div class="cm-ir-fail-title">失败原因</div>
          <el-table :data="importResult.failedList" max-height="240" class="cm-ir-table">
            <el-table-column prop="rowNo" label="Excel 行号" width="130" />
            <el-table-column prop="holderName" label="人员姓名" min-width="150" show-overflow-tooltip />
            <el-table-column prop="reason" label="失败原因" min-width="180" align="center" show-overflow-tooltip />
          </el-table>
        </template>
      </div>

      <template #footer>
        <div class="cm-ir-footer">
          <el-button type="primary" class="cm-ir-download-btn" @click="downloadImportResult">
            下载导入结果
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import * as XLSX from 'xlsx'
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
  type UploadFile,
  type UploadFiles,
  type UploadUserFile,
} from 'element-plus'
import {
  CircleClose,
  Document,
  DocumentAdd,
  Download,
  InfoFilled,
  Search,
  Upload,
  WarningFilled,
} from '@element-plus/icons-vue'
import QuickFillButton from '@/components/common/QuickFillButton.vue'
import { usePageScenarios } from '@/composables/usePageScenarios'
import type { QuickFillPreset } from '@/types/scenario'
import { deptGroupsByOrg, personMap, persons } from '@/data/accessControlData'
import {
  accessCards,
  activeCardOf,
  cancelCard,
  generateNextCardNo,
  issueCardForPerson,
  replaceLostCard,
  reportCardLoss,
  unlossCard,
  type AccessCardRecord,
  type CardStatus,
} from '@/data/accessFlowState'

interface CardTableRow {
  id: string
  cardNo: string
  personKey: string
  holderName: string
  employeeNo: string
  deptPath: string
  issueDate: string
  status: CardStatus
  operator: string
  updatedAt: string
}

interface DeptTreeNode {
  id: string
  label: string
  path: string
  org: string
  dept: string
  team: string
  children?: DeptTreeNode[]
}

interface PickerPersonItem {
  key: string
  name: string
  employeeNo: string
  org: string
  dept: string
  team: string
  deptPath: string
  hasActiveCard: boolean
}

function toTableRow(card: AccessCardRecord): CardTableRow {
  const person = personMap.get(card.personKey)
  const deptPath = person ? [person.org, person.dept, person.team].filter(Boolean).join(' / ') : '—'
  return {
    id: card.id,
    cardNo: card.cardNo,
    personKey: card.personKey,
    holderName: person?.name || card.personKey,
    employeeNo: person?.employeeNo || '—',
    deptPath,
    issueDate: card.issueDate,
    status: card.status,
    operator: card.operator || '—',
    updatedAt: card.updatedAt || '—',
  }
}

const allRows = computed<CardTableRow[]>(() =>
  [...accessCards.value]
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .map(toTableRow)
)

/* ---------------- 页签、查询与分页 ---------------- */
type CardTab = 'active' | 'canceled'
const activeTab = ref<CardTab>('active')

const query = reactive({
  cardNo: '',
  holderKeyword: '',
})

const appliedQuery = reactive({
  cardNo: '',
  holderKeyword: '',
})

const page = ref(1)
const pageSize = ref(10)

const filteredRecords = computed(() => {
  const cardNoKw = appliedQuery.cardNo.trim().toLowerCase()
  const holderKw = appliedQuery.holderKeyword.trim().toLowerCase()
  return allRows.value.filter(item => {
    if (activeTab.value === 'active') {
      if (item.status !== '在用' && item.status !== '已挂失') return false
    } else if (item.status !== '已注销') {
      return false
    }
    if (cardNoKw && !item.cardNo.toLowerCase().includes(cardNoKw)) return false
    if (
      holderKw &&
      !item.holderName.toLowerCase().includes(holderKw) &&
      !item.employeeNo.toLowerCase().includes(holderKw)
    ) {
      return false
    }
    return true
  })
})

const pagedData = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRecords.value.slice(start, start + pageSize.value)
})

function handleTabChange() {
  page.value = 1
}

function handleSearch() {
  Object.assign(appliedQuery, query)
  page.value = 1
}

function handleReset() {
  query.cardNo = ''
  query.holderKeyword = ''
  handleSearch()
}

function statusTagType(status: CardStatus): 'success' | 'warning' | 'info' {
  if (status === '在用') return 'success'
  if (status === '已挂失') return 'warning'
  return 'info'
}

function simulateReadCard(target: 'issue' | 'replace') {
  const code = generateNextCardNo()
  if (target === 'issue') {
    issueForm.cardNo = code
    issueFormRef.value?.clearValidate('cardNo')
  } else {
    replaceForm.newCardNo = code
    replaceFormRef.value?.clearValidate('newCardNo')
  }
  ElMessage.success(`已模拟读取卡号：${code}`)
}

/* ---------------- 发卡登记 ---------------- */
const issueVisible = ref(false)
const issueFormRef = ref<FormInstance>()

const issueForm = reactive({
  personKey: '',
  cardNo: '',
})

const selectedIssuePerson = computed(() => {
  if (!issueForm.personKey) return null
  const person = personMap.get(issueForm.personKey)
  if (!person) return null
  return {
    name: person.name,
    employeeNo: person.employeeNo,
    deptPath: [person.org, person.dept, person.team].filter(Boolean).join(' / '),
  }
})

const validateCardNoRequired = (_rule: unknown, value: string, callback: (err?: Error) => void) => {
  const trimmed = (value || '').trim()
  if (!trimmed) {
    callback(new Error('请输入或读取卡号'))
    return
  }
  callback()
}

const validateActiveCardNoUnique = (_rule: unknown, value: string, callback: (err?: Error) => void) => {
  const trimmed = (value || '').trim()
  if (!trimmed) {
    callback(new Error('请输入或读取卡号'))
    return
  }
  const dup = accessCards.value.find(item => item.cardNo === trimmed && item.status !== '已注销')
  if (dup) {
    callback(new Error(`该卡号当前处于「${dup.status}」状态，不可重复发卡`))
    return
  }
  callback()
}

const issueRules: FormRules = {
  personKey: [{ required: true, message: '请选择持卡人', trigger: 'change' }],
  cardNo: [{ required: true, validator: validateCardNoRequired, trigger: 'blur' }],
}

function openIssueDrawer() {
  issueForm.personKey = ''
  issueForm.cardNo = ''
  issueVisible.value = true
}

function clearSelectedPerson() {
  issueForm.personKey = ''
  issueFormRef.value?.validateField('personKey').catch(() => {})
}

async function submitIssue() {
  if (!issueFormRef.value) return
  try {
    await issueFormRef.value.validate()
  } catch {
    return
  }

  const trimmedCardNo = issueForm.cardNo.trim()
  const dupCard = allRows.value.find(item => item.cardNo === trimmedCardNo && item.status !== '已注销')
  if (dupCard) {
    ElMessage.warning(`当前卡号目前为${dupCard.status}状态，无法重复发卡`)
    return
  }

  const res = issueCardForPerson({
    personKey: issueForm.personKey,
    cardNo: trimmedCardNo,
    cardType: '员工卡',
  })
  if (!res.ok) {
    ElMessage.warning(res.reason || '发卡失败')
    return
  }

  issueVisible.value = false
  page.value = 1
  ElMessage.success('发卡成功')
}

/* ---------------- 选择持卡人弹窗（左侧部门树 + 右侧人员列表） ---------------- */
const personPickerVisible = ref(false)
const deptTreeRef = ref<{ filter: (val: string) => void; setCurrentKey: (key?: string) => void }>()
const pickerDeptKeyword = ref('')
const pickerKeyword = ref('')
const pickerSelectedNode = ref<DeptTreeNode | null>(null)
const pickerSelectedKey = ref('')

const deptTreeData = computed<DeptTreeNode[]>(() =>
  deptGroupsByOrg.map(group => ({
    id: `org:${group.org}`,
    label: group.org,
    path: group.org,
    org: group.org,
    dept: '',
    team: '',
    children: group.items.map(dept => ({
      id: `dept:${dept.org}/${dept.dept}`,
      label: dept.dept,
      path: `${dept.org} / ${dept.dept}`,
      org: dept.org,
      dept: dept.dept,
      team: '',
      children: dept.teams.map(team => ({
        id: `team:${dept.org}/${dept.dept}/${team}`,
        label: team,
        path: `${dept.org} / ${dept.dept} / ${team}`,
        org: dept.org,
        dept: dept.dept,
        team,
      })),
    })),
  }))
)

const pickerDeptPath = computed(() => pickerSelectedNode.value?.path || '')

const pickerPersons = computed<PickerPersonItem[]>(() =>
  persons.map(person => ({
    key: person.key,
    name: person.name,
    employeeNo: person.employeeNo,
    org: person.org,
    dept: person.dept,
    team: person.team,
    deptPath: [person.org, person.dept, person.team].filter(Boolean).join(' / '),
    hasActiveCard: Boolean(activeCardOf(person.key)),
  }))
)

const filteredPickerPersons = computed(() => {
  const kw = pickerKeyword.value.trim().toLowerCase()
  const node = pickerSelectedNode.value
  return pickerPersons.value
    .filter(person => {
      if (node) {
        if (node.org && person.org !== node.org) return false
        if (node.dept && person.dept !== node.dept) return false
        if (node.team && person.team !== node.team) return false
      }
      if (kw && !person.name.toLowerCase().includes(kw) && !person.employeeNo.toLowerCase().includes(kw)) {
        return false
      }
      return true
    })
    .sort((a, b) => Number(a.hasActiveCard) - Number(b.hasActiveCard))
})

watch(pickerDeptKeyword, val => {
  deptTreeRef.value?.filter(val)
})

function filterDeptNode(value: string, data: DeptTreeNode): boolean {
  if (!value.trim()) return true
  return data.label.toLowerCase().includes(value.trim().toLowerCase())
}

function handleDeptNodeClick(data: DeptTreeNode) {
  pickerSelectedNode.value = data
}

function resetPickerDept() {
  pickerSelectedNode.value = null
  deptTreeRef.value?.setCurrentKey(undefined)
}

function openPersonPicker() {
  pickerDeptKeyword.value = ''
  pickerKeyword.value = ''
  pickerSelectedNode.value = null
  pickerSelectedKey.value = issueForm.personKey
  personPickerVisible.value = true
}

function handlePickerOpened() {
  nextTick(() => {
    deptTreeRef.value?.setCurrentKey(undefined)
  })
}

function selectPickerPerson(person: PickerPersonItem) {
  if (person.hasActiveCard) return
  pickerSelectedKey.value = person.key
}

function confirmPersonPicker() {
  if (!pickerSelectedKey.value) return
  issueForm.personKey = pickerSelectedKey.value
  issueFormRef.value?.clearValidate('personKey')
  personPickerVisible.value = false
}

/* ---------------- 补卡 ---------------- */
const replaceVisible = ref(false)
const replaceFormRef = ref<FormInstance>()
const replaceTargetId = ref('')

const replaceTarget = computed<CardTableRow | null>(() => {
  if (!replaceTargetId.value) return null
  return allRows.value.find(item => item.id === replaceTargetId.value) || null
})

const replaceForm = reactive({
  newCardNo: '',
})

const replaceRules: FormRules = {
  newCardNo: [{ required: true, validator: validateCardNoRequired, trigger: 'blur' }],
}

function openReplaceDrawer(row: CardTableRow) {
  const existingActive = activeCardOf(row.personKey)
  if (existingActive) {
    ElMessage.warning(`「${row.holderName}」名下已有在用卡（${existingActive.cardNo}），无法再补卡`)
    return
  }
  replaceTargetId.value = row.id
  replaceForm.newCardNo = ''
  replaceVisible.value = true
}

async function submitReplace() {
  if (!replaceFormRef.value || !replaceTarget.value) return
  try {
    await replaceFormRef.value.validate()
  } catch {
    return
  }

  const trimmedCardNo = replaceForm.newCardNo.trim()
  const dupCard = allRows.value.find(item => item.cardNo === trimmedCardNo && item.status !== '已注销')
  if (dupCard) {
    ElMessage.warning(`当前卡号目前为${dupCard.status}状态，无法重复发卡`)
    return
  }

  const res = replaceLostCard(replaceTarget.value.id, trimmedCardNo)
  if (!res.ok) {
    ElMessage.warning(res.reason || '补卡失败')
    return
  }

  replaceVisible.value = false
  page.value = 1
  ElMessage.success('补卡成功')
}

/* ---------------- 行操作（挂失 / 解挂 / 注销） ---------------- */
const lossReasonOptions = ['卡片遗失', '卡片损坏', '卡片被盗', '其他']
const lossVisible = ref(false)
const lossFormRef = ref<FormInstance>()
const lossTargetId = ref('')

const lossTarget = computed<CardTableRow | null>(() => {
  if (!lossTargetId.value) return null
  return allRows.value.find(item => item.id === lossTargetId.value) || null
})

const lossForm = reactive({
  reason: '',
  date: '',
  remark: '',
})

const lossRules: FormRules = {
  reason: [{ required: true, message: '请选择挂失原因', trigger: 'change' }],
  date: [{ required: true, message: '请选择挂失日期', trigger: 'change' }],
}

function nowDateTimeText(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function handleReportLoss(row: CardTableRow) {
  lossTargetId.value = row.id
  lossForm.reason = ''
  lossForm.date = nowDateTimeText()
  lossForm.remark = ''
  lossVisible.value = true
}

async function submitLoss() {
  if (!lossFormRef.value || !lossTarget.value) return
  try {
    await lossFormRef.value.validate()
  } catch {
    return
  }

  const target = lossTarget.value
  try {
    await ElMessageBox.confirm(
      `确认挂失门禁卡「${target.cardNo}」（${target.holderName}），挂失后将无法通过该卡通行。`,
      '挂失确认',
      {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      }
    )
  } catch {
    return
  }

  const res = reportCardLoss(target.id, '园区通行管理员', {
    reason: lossForm.reason,
    date: lossForm.date,
    remark: lossForm.remark,
  })
  if (!res.ok) {
    ElMessage.warning(res.reason || '挂失失败')
    return
  }
  lossVisible.value = false
  ElMessage.success('挂失成功')
}

async function handleUnloss(row: CardTableRow) {
  const existingActive = activeCardOf(row.personKey)
  if (existingActive) {
    ElMessage.warning(`「${row.holderName}」名下已有在用卡（${existingActive.cardNo}），无法解挂此卡`)
    return
  }
  try {
    await ElMessageBox.confirm(
      `确认解除门禁卡「${row.cardNo}」（${row.holderName}）的挂失状态？解挂后将恢复该卡的通行权限。`,
      '解挂确认',
      {
        type: 'info',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      }
    )
  } catch {
    return
  }

  const res = unlossCard(row.id)
  if (!res.ok) {
    ElMessage.warning(res.reason || '解挂失败')
    return
  }
  ElMessage.success('解挂成功')
}

async function handleCancel(row: CardTableRow) {
  try {
    await ElMessageBox.confirm(
      `确认注销门禁卡「${row.cardNo}」（${row.holderName}）？注销后将无法通过该卡通行，且不可恢复。`,
      '注销确认',
      {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      }
    )
  } catch {
    return
  }

  const res = cancelCard(row.id)
  if (!res.ok) {
    ElMessage.warning(res.reason || '注销失败')
    return
  }
  ElMessage.success('注销成功')
}

/* ---------------- 导入 / 导出 ---------------- */
interface ImportFailedItem {
  rowNo: number
  holderName: string
  reason: string
}

interface ImportExportRow {
  卡号: string
  持卡人工号: string
  持卡人姓名: string
  导入结果: '成功' | '失败'
  失败原因: string
}

const importVisible = ref(false)
const importFileList = ref<UploadUserFile[]>([])
const selectedImportFile = ref<File | null>(null)

const importResultVisible = ref(false)
const importResult = reactive<{
  totalCount: number
  successCount: number
  failedList: ImportFailedItem[]
  exportRows: ImportExportRow[]
}>({
  totalCount: 0,
  successCount: 0,
  failedList: [],
  exportRows: [],
})

const importSuccessRate = computed(() => {
  if (importResult.totalCount <= 0) return 0
  return Math.round((importResult.successCount / importResult.totalCount) * 100)
})

const importSuccessPercent = computed(() => {
  if (importResult.totalCount <= 0) return 0
  return (importResult.successCount / importResult.totalCount) * 100
})

const importFailPercent = computed(() => {
  if (importResult.totalCount <= 0) return 0
  return (importResult.failedList.length / importResult.totalCount) * 100
})

function openImportDialog() {
  importFileList.value = []
  selectedImportFile.value = null
  importVisible.value = true
}

function handleImportFileChange(file: UploadFile, files: UploadFiles) {
  const raw = file.raw
  if (!raw) return
  if (raw.size > 10 * 1024 * 1024) {
    ElMessage.warning('文件大小不能超过 10M')
    importFileList.value = []
    selectedImportFile.value = null
    return
  }
  importFileList.value = files.slice(-1)
  selectedImportFile.value = raw
}

function handleImportFileRemove() {
  importFileList.value = []
  selectedImportFile.value = null
}

function handleImportExceed() {
  ElMessage.warning('单次仅支持上传一个文件')
}

function downloadImportTemplate() {
  const headers = ['卡号', '持卡人工号', '持卡人姓名']
  const samples = [
    ['MC2026000091', 'YQ0001', '张海涛'],
    ['MC2026000092', 'SF0006', '赵敏华'],
    ['MC2026000093', 'CN0007', '孙立新'],
    ['MC2026000094', '', '王五'],
  ]
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...samples])
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, '卡片登记')
  XLSX.writeFile(workbook, '卡片登记导入模板.xlsx')
}

function downloadImportResult() {
  if (importResult.exportRows.length === 0) {
    ElMessage.warning('暂无可下载的导入结果')
    return
  }
  const sheet = XLSX.utils.json_to_sheet(importResult.exportRows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, '导入结果')
  XLSX.writeFile(workbook, '门禁卡导入结果.xlsx')
}

async function submitImport() {
  if (!selectedImportFile.value) {
    ElMessage.warning('请先选择需要导入的 Excel 文件')
    return
  }
  try {
    const buffer = await selectedImportFile.value.arrayBuffer()
    const workbook = XLSX.read(buffer, { type: 'array' })
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(firstSheet, { defval: '' })
    if (rows.length === 0) {
      ElMessage.warning('未解析到有效数据行')
      return
    }

    let totalCount = 0
    let successCount = 0
    const failedList: ImportFailedItem[] = []
    const exportRows: ImportExportRow[] = []

    rows.forEach((row, index) => {
      // 若用户直接修改「导入结果 Excel」重新导入，自动跳过此前已成功的行
      if (String(row['导入结果'] || '').trim() === '成功') {
        return
      }

      totalCount += 1
      const rowNo = index + 2
      const cardNo = String(row['卡号'] || '').trim()
      const empNo = String(row['持卡人工号'] || '').trim()
      const holderName = String(row['持卡人姓名'] || row['持卡人'] || '').trim()
      const displayName = holderName || empNo || '—'

      if (!cardNo) {
        const reason = '缺少卡号'
        failedList.push({ rowNo, holderName: displayName, reason })
        exportRows.push({
          卡号: cardNo,
          持卡人工号: empNo,
          持卡人姓名: holderName,
          导入结果: '失败',
          失败原因: reason,
        })
        return
      }

      const person = persons.find(
        p => (empNo && p.employeeNo === empNo) || (!empNo && holderName && p.name === holderName)
      )
      if (!person) {
        const reason = '人员未匹配到'
        failedList.push({ rowNo, holderName: displayName, reason })
        exportRows.push({
          卡号: cardNo,
          持卡人工号: empNo,
          持卡人姓名: holderName,
          导入结果: '失败',
          失败原因: reason,
        })
        return
      }

      const existingActive = activeCardOf(person.key)
      if (existingActive) {
        const reason = '人员已有卡'
        failedList.push({ rowNo, holderName: person.name, reason })
        exportRows.push({
          卡号: cardNo,
          持卡人工号: person.employeeNo,
          持卡人姓名: person.name,
          导入结果: '失败',
          失败原因: reason,
        })
        return
      }

      const res = issueCardForPerson({ personKey: person.key, cardNo, cardType: '员工卡' })
      if (!res.ok) {
        const reason = res.reason || '校验未通过'
        failedList.push({ rowNo, holderName: person.name, reason })
        exportRows.push({
          卡号: cardNo,
          持卡人工号: person.employeeNo,
          持卡人姓名: person.name,
          导入结果: '失败',
          失败原因: reason,
        })
        return
      }

      successCount += 1
      exportRows.push({
        卡号: cardNo,
        持卡人工号: person.employeeNo,
        持卡人姓名: person.name,
        导入结果: '成功',
        失败原因: '',
      })
    })

    if (totalCount === 0) {
      ElMessage.warning('没有需要导入的新增或失败记录')
      return
    }

    importVisible.value = false
    if (successCount > 0) {
      page.value = 1
    }

    importResult.totalCount = totalCount
    importResult.successCount = successCount
    importResult.failedList = failedList
    importResult.exportRows = exportRows
    importResultVisible.value = true
  } catch {
    ElMessage.error('文件解析失败，请使用标准导入模板')
  }
}

function handleExport() {
  if (filteredRecords.value.length === 0) {
    ElMessage.warning('当前无可导出的数据')
    return
  }
  const exportRows = filteredRecords.value.map(item => ({
    卡号: item.cardNo,
    持卡人: item.holderName,
    工号: item.employeeNo,
    所属部门: item.deptPath,
    发卡日期: item.issueDate,
    卡片状态: item.status,
    操作人: item.operator,
    更新时间: item.updatedAt,
  }))
  const sheet = XLSX.utils.json_to_sheet(exportRows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, '门禁卡管理')
  XLSX.writeFile(workbook, '门禁卡管理列表.xlsx')
  ElMessage.success('导出成功')
}

/* ---------------- 表单一键填充与异常分支场景模拟 ---------------- */
function findPersonWithoutActiveCard() {
  return persons.find(p => !activeCardOf(p.key))
}

function findPersonWithActiveCard() {
  return persons.find(p => Boolean(activeCardOf(p.key)))
}

function findCardNoByStatus(status: '在用' | '已挂失'): string {
  return accessCards.value.find(c => c.status === status)?.cardNo || ''
}

function fillIssuePreset(mode: 'valid' | 'active-dup' | 'lost-dup' | 'person-dup') {
  if (mode === 'person-dup') {
    const holder = findPersonWithActiveCard()
    if (!holder) {
      ElMessage.info('当前台账暂无已有在用卡人员')
      return false
    }
    issueForm.personKey = holder.key
    issueForm.cardNo = generateNextCardNo()
  } else {
    const person = findPersonWithoutActiveCard()
    if (!person) {
      ElMessage.info('当前暂无可发卡的无卡人员')
      return false
    }
    issueForm.personKey = person.key
    if (mode === 'valid') {
      issueForm.cardNo = generateNextCardNo()
    } else {
      const targetStatus = mode === 'active-dup' ? '在用' : '已挂失'
      const cardNo = findCardNoByStatus(targetStatus)
      if (!cardNo) {
        ElMessage.info(`当前台账暂无「${targetStatus}」状态的门禁卡`)
        return false
      }
      issueForm.cardNo = cardNo
    }
  }
  issueFormRef.value?.clearValidate()
  return true
}

const issueQuickFillPresets: QuickFillPreset[] = [
  {
    label: '有效发卡数据',
    kind: 'valid',
    desc: '填充无卡人员与新卡号',
    run: () => {
      fillIssuePreset('valid')
    },
  },
  {
    label: '卡号为在用状态',
    kind: 'invalid',
    desc: '触发「当前卡号目前为在用状态，无法重复发卡」',
    run: () => {
      fillIssuePreset('active-dup')
    },
  },
  {
    label: '卡号为已挂失状态',
    kind: 'invalid',
    desc: '触发「当前卡号目前为已挂失状态，无法重复发卡」',
    run: () => {
      fillIssuePreset('lost-dup')
    },
  },
]

const replaceQuickFillPresets: QuickFillPreset[] = [
  {
    label: '可用新卡号',
    kind: 'valid',
    desc: '自动生成未占用卡号',
    run: () => {
      replaceForm.newCardNo = generateNextCardNo()
      replaceFormRef.value?.clearValidate('newCardNo')
    },
  },
  {
    label: '卡号为在用状态',
    kind: 'invalid',
    desc: '触发「当前卡号目前为在用状态，无法重复发卡」',
    run: () => {
      const cardNo = findCardNoByStatus('在用')
      if (!cardNo) {
        ElMessage.info('当前台账暂无「在用」状态的门禁卡')
        return
      }
      replaceForm.newCardNo = cardNo
      replaceFormRef.value?.clearValidate('newCardNo')
    },
  },
  {
    label: '卡号为已挂失状态',
    kind: 'invalid',
    desc: '触发「当前卡号目前为已挂失状态，无法重复发卡」',
    run: () => {
      const cardNo = findCardNoByStatus('已挂失')
      if (!cardNo) {
        ElMessage.info('当前台账暂无「已挂失」状态的门禁卡')
        return
      }
      replaceForm.newCardNo = cardNo
      replaceFormRef.value?.clearValidate('newCardNo')
    },
  },
]

async function runIssueExceptionScenario(mode: 'active-dup' | 'lost-dup' | 'person-dup') {
  openIssueDrawer()
  await nextTick()
  if (!fillIssuePreset(mode)) return
  await submitIssue()
}

async function runReplaceExceptionScenario(targetStatus: '在用' | '已挂失') {
  activeTab.value = 'active'
  page.value = 1
  const lostRow = allRows.value.find(item => item.status === '已挂失')
  if (!lostRow) {
    ElMessage.info('当前台账暂无「已挂失」记录可供补卡演示')
    return
  }
  const conflictCardNo = findCardNoByStatus(targetStatus)
  if (!conflictCardNo) {
    ElMessage.info(`当前台账暂无「${targetStatus}」状态的门禁卡`)
    return
  }
  replaceTargetId.value = lostRow.id
  replaceForm.newCardNo = conflictCardNo
  replaceVisible.value = true
  await nextTick()
  await submitReplace()
}

function runImportResultDemo() {
  importResult.totalCount = 4
  importResult.successCount = 2
  importResult.failedList = [
    { rowNo: 2, holderName: '张海涛', reason: '人员已有卡' },
    { rowNo: 5, holderName: '王五', reason: '人员未匹配到' },
  ]
  importResult.exportRows = [
    { 卡号: 'MC2026000091', 持卡人工号: 'YQ0001', 持卡人姓名: '张海涛', 导入结果: '失败', 失败原因: '人员已有卡' },
    { 卡号: 'MC2026000092', 持卡人工号: 'SF0006', 持卡人姓名: '赵敏华', 导入结果: '成功', 失败原因: '' },
    { 卡号: 'MC2026000093', 持卡人工号: 'CN0007', 持卡人姓名: '孙立新', 导入结果: '成功', 失败原因: '' },
    { 卡号: 'MC2026000094', 持卡人工号: '', 持卡人姓名: '王五', 导入结果: '失败', 失败原因: '人员未匹配到' },
  ]
  importResultVisible.value = true
}

usePageScenarios({
  actions: [
    {
      id: 'issue-card-active-dup',
      trigger: '发卡登记 → 确定',
      label: '卡号为在用状态，无法重复发卡',
      tone: 'danger',
      target: 'cm-issue-btn',
      run: () => runIssueExceptionScenario('active-dup'),
    },
    {
      id: 'issue-card-lost-dup',
      trigger: '发卡登记 → 确定',
      label: '卡号为已挂失状态，无法重复发卡',
      tone: 'warning',
      target: 'cm-issue-btn',
      run: () => runIssueExceptionScenario('lost-dup'),
    },
    {
      id: 'issue-person-dup',
      trigger: '发卡登记 → 确定',
      label: '持卡人已有在用卡，拦截重复发卡',
      tone: 'warning',
      target: 'cm-issue-btn',
      run: () => runIssueExceptionScenario('person-dup'),
    },
    {
      id: 'replace-card-active-dup',
      trigger: '补卡 → 确定',
      label: '新卡号为在用状态，无法重复发卡',
      tone: 'danger',
      target: 'cm-table',
      run: () => runReplaceExceptionScenario('在用'),
    },
    {
      id: 'replace-card-lost-dup',
      trigger: '补卡 → 确定',
      label: '新卡号为已挂失状态，无法重复发卡',
      tone: 'warning',
      target: 'cm-table',
      run: () => runReplaceExceptionScenario('已挂失'),
    },
    {
      id: 'import-partial-failed',
      trigger: '导入 → 导入',
      label: '部分失败反馈（人员已有卡 / 未匹配到）',
      tone: 'info',
      target: 'cm-import-btn',
      run: runImportResultDemo,
    },
  ],
})
</script>

<style scoped lang="scss">
.cm-page {
  min-height: 100%;
  padding: 16px;
  background: #f0f3fa;
}

.cm-card {
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 80px);
  padding: 20px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

/* 搜索区 */
.cm-search {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin-bottom: 16px;

  &__field {
    display: flex;
    align-items: center;
    width: 316px;
    max-width: 100%;
    height: 36px;
    padding: 0 4px 0 12px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    background: #fff;
    transition: border-color 0.2s;

    &:focus-within {
      border-color: #409eff;
    }
  }

  &__label {
    flex: none;
    margin-right: 10px;
    font-size: 14px;
    color: #4e5969;
    white-space: nowrap;
  }

  &__control {
    flex: 1 1 auto;
    min-width: 0;

    :deep(.el-input__wrapper),
    :deep(.el-select__wrapper) {
      box-shadow: none !important;
      background: transparent;
      padding-left: 0;
    }
  }

  &__btns {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

/* 工具栏 */
.cm-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

/* 状态分类页签 */
.cm-tabs {
  margin-bottom: 12px;

  :deep(.el-tabs__header) {
    margin-bottom: 0;
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background-color: #ebeef5;
  }

  :deep(.el-tabs__item) {
    height: 40px;
    line-height: 40px;
    font-size: 14px;
    color: #4e5969;

    &.is-active {
      color: #1975ff;
      font-weight: 500;
    }
  }
}

/* 表格 */
.cm-table-wrap {
  flex: 1 1 auto;
  min-height: 320px;
}

.cm-table {
  :deep(.el-table__header th) {
    height: 40px;
    padding: 0;
    background: #f5f6fa !important;
    color: #4e5969;
    font-size: 14px;
    font-weight: 400;
  }

  :deep(.el-table__body td) {
    height: 44px;
    padding: 0;
    color: #1d2129;
    font-size: 14px;
    font-weight: 400;
  }

  :deep(.el-table__inner-wrapper::before) {
    height: 1px;
    background: #ebeef5;
  }

  :deep(.el-table__cell .cell) {
    line-height: 40px;
  }

  :deep(.el-button.is-link) {
    padding: 0 4px;
    font-weight: 400;
  }
}

.cm-holder-name {
  color: #1d2129;
}

.cm-holder-no {
  font-size: 12px;
  color: #86909c;
}

.cm-status-tag {
  font-weight: 400;
}

/* 分页 */
.cm-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}

/* 抽屉表单 */
.cm-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;

  &--spaced {
    margin-top: 22px;
  }
}

.cm-section-title {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  font-size: 15px;
  font-weight: 600;
  color: #1d2129;

  &::before {
    content: '';
    display: inline-block;
    width: 3px;
    height: 14px;
    margin-right: 8px;
    border-radius: 2px;
    background: #1975ff;
  }

  &--inline {
    margin-bottom: 0;
  }

  &--spaced {
    margin-top: 22px;
  }
}

.cm-form {
  :deep(.el-form-item__label) {
    color: #4e5969;
  }

  :deep(.el-input-group__append) {
    padding: 0 14px;
    background: #f5f7fa;
    color: #1975ff;
  }
}

.cm-picker-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 32px;
  padding: 0 11px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.2s;

  &:hover {
    border-color: #c0c4cc;
  }

  &__value {
    font-size: 14px;
    color: #303133;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__placeholder {
    font-size: 14px;
    color: #a8abb2;
  }

  &__actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
  }

  &__clear {
    color: #a8abb2;
    font-size: 14px;

    &:hover {
      color: #606266;
    }
  }
}

.cm-read-btn {
  color: #1975ff !important;
  font-weight: 500;
}

.cm-warning-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  padding: 10px 14px;
  border-radius: 4px;
  background: #fff7e8;
  color: #ff7d00;
  font-size: 14px;

  &__icon {
    font-size: 16px;
    flex: none;
  }
}

.cm-drawer__footer,
.cm-dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 选择持卡人弹窗（参照人员分组添加成员） */
.cm-transfer {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 14px;

  &__panel {
    display: flex;
    flex-direction: column;
    height: 430px;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    background: #fff;
    overflow: hidden;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 40px;
    padding: 0 12px;
    border-bottom: 1px solid #ebeef5;
    background: #f5f7fa;
    flex: none;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: #303133;
  }

  &__count {
    font-size: 12px;
    color: #909399;
  }

  &__search {
    padding: 10px 12px 6px;
    flex: none;
  }

  &__dept-filter-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 6px;
    padding: 4px 8px;
    border-radius: 4px;
    background: #ecf5ff;
    font-size: 12px;
    color: #409eff;
  }

  &__dept-filter-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  &__tree-wrap {
    flex: 1;
    overflow-y: auto;
    padding: 4px 6px 10px;
  }

  &__list {
    flex: 1;
    overflow-y: auto;
    padding: 4px 10px 10px;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    padding: 6px 10px;
    border-radius: 4px;
    transition: background-color 0.15s;

    &--clickable {
      cursor: pointer;

      &:hover {
        background: #f5f7fa;
      }
    }

    &--active {
      background: #ecf5ff !important;
    }

    &--disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }

  &__radio {
    margin-right: 0;
    height: auto;

    :deep(.el-radio__label) {
      display: none;
    }
  }

  &__person-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }

  &__person-top {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  &__item-name {
    flex: 0 1 auto;
    max-width: 120px;
    font-size: 13px;
    font-weight: 500;
    color: #303133;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__item-no {
    flex: 1 1 0;
    min-width: 0;
    font-size: 12px;
    color: #909399;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__person-dept {
    font-size: 12px;
    color: #909399;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__empty {
    padding-top: 32px;
    text-align: center;
    font-size: 13px;
    color: #909399;
  }
}

.cm-dept-tree {
  width: 100%;

  :deep(.el-tree-node__content) {
    height: 32px;
    border-radius: 4px;
    padding-right: 8px;
    overflow: hidden;
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background: #ecf5ff;
    color: #409eff;
    font-weight: 500;
  }
}

.cm-dept-node {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;

  &__label {
    display: block;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

/* 导入弹窗 */
.cm-template-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 10px 14px;
  border: 1px solid #d4e4ff;
  border-radius: 6px;
  background: #f2f7ff;
  font-size: 13px;

  &__info {
    color: #1975ff;
    font-size: 15px;
    flex: none;
  }

  &__text {
    color: #4e5969;
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border: none;
    background: transparent;
    color: #1975ff;
    font-size: 13px;
    cursor: pointer;
    padding: 0;

    &:hover {
      text-decoration: underline;
    }
  }
}

.cm-upload {
  :deep(.el-upload-dragger) {
    padding: 36px 20px;
    border-radius: 6px;
  }

  &__icon {
    font-size: 44px;
    color: #1975ff;
    margin-bottom: 10px;
  }

  &__text {
    font-size: 14px;
    color: #1d2129;

    em {
      font-style: normal;
      color: #1975ff;
    }
  }

  &__tip {
    margin-top: 8px;
    font-size: 12px;
    color: #86909c;
  }
}

/* 导入结果弹窗 */
.cm-ir-header {
  font-size: 18px;
  font-weight: 700;
  color: #1d2129;
}

.cm-ir-stats {
  display: flex;
  align-items: flex-start;
  gap: 140px;
  margin-bottom: 18px;
}

.cm-ir-stat {
  &__num {
    font-size: 32px;
    font-weight: 700;
    line-height: 1.2;

    &--success {
      color: #0d7a36;
    }

    &--fail {
      color: #f03e3e;
    }
  }

  &__label {
    margin-top: 6px;
    font-size: 13px;
    color: #86909c;
  }
}

.cm-ir-progress {
  &__track {
    display: flex;
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background: #e5e6eb;
    overflow: hidden;
  }

  &__bar {
    height: 100%;
    transition: width 0.3s ease;

    &--success {
      background: #16a34a;
    }

    &--fail {
      background: #ef5350;
    }
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 13px;
    color: #4e5969;
  }
}

.cm-ir-divider {
  height: 1px;
  margin: 22px 0 18px;
  background: #f0f2f5;
}

.cm-ir-fail-title {
  margin-bottom: 12px;
  font-size: 16px;
  font-weight: 700;
  color: #1d2129;
}

.cm-ir-table {
  :deep(.el-table__header th) {
    background: #fff !important;
    color: #1d2129;
    font-size: 14px;
    font-weight: 600;
    border-bottom: 1px solid #f0f2f5;
  }

  :deep(.el-table__body td) {
    color: #1d2129;
    font-size: 14px;
    border-bottom: 1px solid #f0f2f5;
  }

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }
}

.cm-ir-footer {
  display: flex;
  justify-content: center;
  padding-top: 6px;
}

.cm-ir-download-btn {
  min-width: 140px;
}

@media (max-width: 780px) {
  .cm-transfer {
    grid-template-columns: 1fr;

    &__panel {
      height: 300px;
    }
  }
}
</style>
