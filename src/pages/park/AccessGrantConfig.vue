<template>
  <div class="agc-page">
    <!-- 搜索栏 -->
    <el-form :model="query" inline class="agc-search">
      <el-form-item label="授权类型">
        <el-select v-model="query.grantType" placeholder="全部" clearable style="width: 128px">
          <el-option label="人员" value="person" />
          <el-option label="部门" value="department" />
          <el-option label="人员组" value="personGroup" />
        </el-select>
      </el-form-item>
      <el-form-item label="授权对象">
        <el-input
          v-model="query.keyword"
          placeholder="姓名 / 部门 / 人员组"
          clearable
          style="width: 190px"
        />
      </el-form-item>
      <el-form-item label="部门">
        <el-select v-model="query.dept" placeholder="全部" clearable filterable style="width: 210px">
          <el-option-group v-for="group in deptGroups" :key="group.org" :label="group.org">
            <el-option
              v-for="dept in group.items"
              :key="dept.key"
              :label="dept.label"
              :value="dept.key"
            />
          </el-option-group>
        </el-select>
      </el-form-item>
      <el-form-item label="授权园区">
        <el-select v-model="query.park" placeholder="全部" clearable style="width: 150px">
          <el-option v-for="park in parkOptions" :key="park" :label="park" :value="park" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
        <el-button :icon="Refresh" @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作栏 -->
    <div class="agc-actions">
      <el-button type="primary" :icon="Plus" @click="openCreate">新增授权配置</el-button>

      <!-- 快速跳转指引 -->
      <div class="agc-guide">
        <el-icon class="agc-guide__icon"><InfoFilled /></el-icon>
        <span class="agc-guide__text">授权配置完成后，还需为人员开通通行权限</span>
        <el-button link type="primary" class="agc-guide__link" @click="goOpening">
          去开通通行权限
          <el-icon class="el-icon--right"><ArrowRight /></el-icon>
        </el-button>
      </div>
    </div>

    <!-- 授权配置列表 -->
    <el-table :data="tableData" v-loading="loading" border stripe style="width: 100%">
      <el-table-column type="index" label="序号" width="56" align="center" />
      <el-table-column label="授权类型" width="94" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" :type="grantTypeTag(row.grantType)">
            {{ grantTypeLabel(row.grantType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="授权对象" min-width="210" show-overflow-tooltip>
        <template #default="{ row }">{{ row.targetText }}</template>
      </el-table-column>
      <el-table-column label="部门" min-width="210" show-overflow-tooltip>
        <template #default="{ row }">{{ row.deptText }}</template>
      </el-table-column>
      <el-table-column prop="park" label="授权园区" width="124" show-overflow-tooltip />
      <el-table-column label="门禁组" min-width="270">
        <template #default="{ row }">
          <div class="agc-tags">
            <el-tag
              v-for="groupName in row.groupPreview"
              :key="groupName"
              size="small"
              effect="plain"
              class="agc-tags__item"
              :title="groupName"
            >{{ groupName }}</el-tag>
            <el-popover
              v-if="row.groupNames.length > row.groupPreview.length"
              placement="bottom"
              :width="300"
              trigger="hover"
            >
              <template #reference>
                <span class="agc-tags__more">+{{ row.groupNames.length - row.groupPreview.length }}</span>
              </template>
              <div class="agc-pop">
                <div v-for="groupName in row.groupNames" :key="groupName" class="agc-pop__item">
                  <span class="agc-pop__dot" />{{ groupName }}
                </div>
              </div>
            </el-popover>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="operator" label="操作人" width="100" show-overflow-tooltip />
      <el-table-column prop="operatorDept" label="操作人部门" min-width="210" show-overflow-tooltip />
      <el-table-column prop="updatedAt" label="更新时间" width="148" align="center" />
      <el-table-column label="操作" width="120" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="agc-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @change="applyFilters"
      />
    </div>

    <!-- 新增 / 编辑抽屉 -->
    <el-drawer
      v-model="formVisible"
      :title="formMode === 'create' ? '新增门禁授权配置' : '编辑门禁授权配置'"
      direction="rtl"
      size="min(720px, 100%)"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="118px">
        <el-form-item prop="grantType" label="授权类型">
          <el-radio-group
            v-model="form.grantType"
            :disabled="formMode === 'edit'"
            @change="handleGrantTypeChange"
          >
            <el-radio-button label="person">人员</el-radio-button>
            <el-radio-button label="department">部门</el-radio-button>
            <el-radio-button label="personGroup">人员组</el-radio-button>
          </el-radio-group>
          <span v-if="formMode === 'edit'" class="agc-form-readonly">授权类型与授权对象不可修改</span>
        </el-form-item>

        <el-form-item prop="targetKey" label="授权对象">
          <div v-if="form.grantType === 'person'" class="agc-person-pick">
            <div class="agc-person-pick__header">
              <span class="agc-person-pick__count">已选人员（{{ selectedPersonRows.length }}）</span>
              <el-button
                size="small"
                type="primary"
                :disabled="formMode === 'edit'"
                @click="openPersonDialog"
              >选择人员</el-button>
            </div>
            <el-table
              v-if="selectedPersonRows.length > 0"
              :data="selectedPersonRows"
              border
              size="small"
              style="width: 100%"
            >
              <el-table-column prop="name" label="姓名" width="100" />
              <el-table-column prop="employeeNo" label="工号" width="120" />
              <el-table-column label="部门" min-width="200" show-overflow-tooltip>
                <template #default="{ row }">{{ personDeptPath(row) }}</template>
              </el-table-column>
              <el-table-column v-if="formMode === 'create'" label="操作" width="70" align="center">
                <template #default="{ $index }">
                  <el-button link type="danger" size="small" @click="removeSelectedPerson($index)">移除</el-button>
                </template>
              </el-table-column>
            </el-table>
            <div v-else class="agc-person-empty">暂未选择人员</div>
          </div>

          <el-cascader
            v-else-if="form.grantType === 'department'"
            v-model="deptCascaderPath"
            :options="deptCascaderOptions"
            :props="deptCascaderProps"
            :disabled="formMode === 'edit'"
            filterable
            clearable
            separator=" / "
            placeholder="按机构逐级选择"
            style="width: 100%"
          />

          <el-select
            v-else
            v-model="form.targetKey"
            filterable
            :disabled="formMode === 'edit'"
            placeholder="选择人员组"
            style="width: 100%"
          >
            <el-option
              v-for="group in personGroups"
              :key="group.key"
              :label="groupOptionLabel(group)"
              :value="group.key"
              :disabled="formMode === 'create' && occupiedGroupKeys.has(group.key)"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="授权园区">
          <el-select v-model="form.park" placeholder="选择园区" clearable style="width: 100%">
            <el-option v-for="park in parkOptions" :key="park" :label="park" :value="park" />
          </el-select>
        </el-form-item>

        <el-form-item label="通行区域">
          <el-select
            v-model="form.area"
            placeholder="可选，用于缩小门禁组范围"
            clearable
            style="width: 100%"
          >
            <el-option v-for="area in areaOptions" :key="area" :label="area" :value="area" />
          </el-select>
        </el-form-item>

        <el-form-item prop="groupIds" label="门禁组">
          <el-select
            v-model="form.groupIds"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            placeholder="选择门禁组"
            style="width: 100%"
          >
            <el-option
              v-for="group in groupOptions"
              :key="group.id"
              :label="groupOptionText(group)"
              :value="group.id"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">保存</el-button>
      </template>
    </el-drawer>

    <!-- 选择授权人员弹窗 -->
    <el-dialog
      v-model="personDialogVisible"
      title="选择授权人员"
      width="920px"
      append-to-body
      :close-on-click-modal="false"
      @opened="handlePersonDialogOpened"
    >
      <div class="agc-person-picker">
        <!-- 左侧：机构部门树 -->
        <div class="agc-person-picker__tree">
          <el-tree
            ref="personTreeRef"
            :data="personTreeData"
            node-key="id"
            :props="{ label: 'label', children: 'children' }"
            :expand-on-click-node="false"
            highlight-current
            @node-click="handlePersonTreeNodeClick"
          />
        </div>

        <!-- 右侧：部门人员 -->
        <div class="agc-person-picker__right">
          <div class="agc-person-filter">
            <el-input
              v-model="personKeyword"
              placeholder="姓名 / 工号"
              clearable
              size="small"
              :prefix-icon="Search"
              style="width: 200px"
            />
          </div>
          <el-table
            ref="personTableRef"
            :data="pagedPersons"
            border
            size="small"
            max-height="360"
            row-key="key"
            :row-class-name="personRowClass"
            @select="handlePersonSelect"
            @select-all="handlePersonSelectAll"
          >
            <el-table-column type="selection" width="45" :selectable="isPersonSelectable" />
            <el-table-column prop="name" label="姓名" width="110" />
            <el-table-column prop="employeeNo" label="工号" width="130" />
            <el-table-column prop="dept" label="部门" min-width="140" show-overflow-tooltip />
          </el-table>
          <div class="agc-person-pagination">
            <el-pagination
              v-model:current-page="personPage"
              v-model:page-size="personPageSize"
              :page-sizes="[10, 20, 50]"
              :total="sortedPersonCandidates.length"
              layout="total, sizes, prev, pager, next"
              background
            />
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="personDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmPersonSelect">确认选择</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
/**
 * 门禁授权配置
 *
 * 业务口径：
 *   · 本页只记录「授权配置」：授权对象 + 门禁组。
 *   · 一行代表一条配置（配置的是对象，不是人）。部门授权的机构与部门两级均可选，
 *     选中机构覆盖该机构全部部门人员，选中部门覆盖该部门及全部下级部门人员；
 *     人员组可跨部门且仅含本机构人员。
 *   · 配置本身没有审核态。审核与下发属于展开后的「人员-设备」结果，由「通行权限开通」页承载，
 *     本页不展示任何审核、下发状态与计数。
 *   · 配置变化后按「对象 × 门禁组」重新展开人员设备清单；未开通人员只更新清单，
 *     已开通受影响人员撤销旧待审单并按最新设备全量重判，本页只回写配置本身。
 *   · 「撤销」在本页统一称「删除」：删除即移除来源并触发按人员逐人重算，不设恢复入口。
 *   · 同一机构内，个人 / 部门 / 人员组各自只能有一条未删除配置，重复新增须拦截。
 */
import { ref, reactive, computed, nextTick, watch, h } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Search, Refresh, Plus, InfoFilled, ArrowRight } from '@element-plus/icons-vue'
import {
  accessGroups,
  deptItems,
  groupMap,
  personGroupMap,
  personGroups,
  personMap,
  persons,
} from '@/data/accessControlData'
import {
  grantConfigs as configs,
  isPersonOpened,
  personsOfConfig,
  syncAfterConfigChange,
  targetTextOfConfig,
} from '@/data/accessFlowState'
import type { GrantConfig, GrantType } from '@/data/accessFlowState'
import type { AccessGroup, DeptItem, GroupItem, PersonItem } from '@/data/accessControlData'

/* ---------------- 类型 ---------------- */
interface GrantRow extends GrantConfig {
  targetText: string
  deptText: string
  groupNames: string[]
  groupPreview: string[]
}

/* ---------------- 字典 ---------------- */
const router = useRouter()

function goOpening() {
  router.push('/park/access-permission-opening')
}

const parkOptions = ['东莞空港中心']
const areaOptions = ['主地块', '码头']

function grantTypeLabel(type: GrantType): string {
  if (type === 'person') return '人员'
  if (type === 'department') return '部门'
  return '人员组'
}

function grantTypeTag(type: GrantType): 'success' | 'warning' | 'info' {
  if (type === 'person') return 'success'
  if (type === 'department') return 'warning'
  return 'info'
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function todayText(): string {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function nowText(): string {
  const date = new Date()
  return `${todayText()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function groupOptionLabel(group: GroupItem): string {
  return group.name
}

function groupOptionText(group: AccessGroup): string {
  return `${group.name}（${group.gateIds.length} 个点位）`
}

/* ---------------- 行数据派生 ---------------- */
function deptTextOf(config: GrantConfig): string {
  if (config.grantType === 'person') {
    const person = personMap.get(config.targetKey)
    if (!person) return '—'
    const parts = [person.org, person.dept]
    if (person.team) parts.push(person.team)
    return parts.join(' / ')
  }
  return '—'
}

function toRow(config: GrantConfig): GrantRow {
  const groupNames = config.groupIds
    .map(groupId => groupMap.get(groupId)?.name)
    .filter((name): name is string => Boolean(name))
  return {
    ...config,
    targetText: targetTextOfConfig(config),
    deptText: deptTextOf(config),
    groupNames,
    groupPreview: groupNames.slice(0, 2),
  }
}

/* ---------------- 列表状态 ---------------- */
const query = reactive({
  grantType: '' as '' | GrantType,
  keyword: '',
  dept: '',
  park: '',
})

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)
const tableData = ref<GrantRow[]>([])

const filteredRows = ref<GrantRow[]>([])

function applyFilters() {
  const keyword = query.keyword.trim()
  const source = configs.value
    .filter(config => {
      const row = toRow(config)
      const matchedType = !query.grantType || config.grantType === query.grantType
      const matchedKeyword =
        !keyword ||
        row.targetText.includes(keyword) ||
        (config.grantType === 'person' && (personMap.get(config.targetKey)?.employeeNo || '').includes(keyword))
      const matchedDept =
        !query.dept ||
        (config.grantType === 'person' && personMap.get(config.targetKey)?.org === query.dept.split('/')[0] &&
          personMap.get(config.targetKey)?.dept === query.dept.split('/')[1]) ||
        (config.grantType === 'department' &&
          (config.targetKey === query.dept || config.targetKey === query.dept.split('/')[0]))
      const matchedPark = !query.park || config.park === query.park
      return matchedType && matchedKeyword && matchedDept && matchedPark
    })
    .map(toRow)

  filteredRows.value = source
  total.value = source.length
  const start = (page.value - 1) * pageSize.value
  tableData.value = source.slice(start, start + pageSize.value)
}

function handleSearch() {
  loading.value = true
  page.value = 1
  applyFilters()
  window.setTimeout(() => {
    loading.value = false
    ElMessage.success(`查询完成，共 ${total.value} 条授权配置`)
  }, 200)
}

function handleReset() {
  query.grantType = ''
  query.keyword = ''
  query.dept = ''
  query.park = ''
  page.value = 1
  applyFilters()
}

function deptGroupsOfOrg() {
  const order: string[] = []
  const bucket = new Map<string, DeptItem[]>()
  deptItems.forEach(dept => {
    if (!bucket.has(dept.org)) {
      bucket.set(dept.org, [])
      order.push(dept.org)
    }
    ;(bucket.get(dept.org) as DeptItem[]).push(dept)
  })
  return order.map(org => ({ org, items: bucket.get(org) || [] }))
}

const deptGroups = computed(() => deptGroupsOfOrg())

/* ---------------- 部门级联选择器 ---------------- */
interface DeptCascaderNode {
  value: string
  label: string
  disabled?: boolean
  children?: DeptCascaderNode[]
}

const deptCascaderProps = {
  expandTrigger: 'hover' as const,
  checkStrictly: true,
  value: 'value',
  label: 'label',
  children: 'children',
  disabled: 'disabled',
}

const deptCascaderOptions = computed<DeptCascaderNode[]>(() =>
  deptGroups.value.map(group => ({
    value: group.org,
    label: group.org,
    disabled: formMode.value === 'create' && occupiedOrgKeys.value.has(group.org),
    children: group.items.map(dept => ({
      value: dept.dept,
      label: dept.dept,
      disabled: formMode.value === 'create' && occupiedDeptKeys.value.has(dept.key),
    })),
  }))
)

// 级联选择器以路径表达：机构级为 [机构]，部门级为 [机构, 部门]，落库沿用机构名或「机构/部门」。
const deptCascaderPath = computed<string[]>({
  get() {
    if (form.grantType !== 'department' || !form.targetKey) return []
    const parts = form.targetKey.split('/')
    return parts.length > 1 ? parts.slice(0, 2) : [parts[0]]
  },
  set(path: string[]) {
    if (!path || path.length === 0) {
      form.targetKey = ''
      return
    }
    form.targetKey = path.length > 1 ? `${path[0]}/${path[1]}` : path[0]
  },
})

/* ---------------- 已占用对象 ---------------- */
const occupiedPersonKeys = computed(() => {
  return new Set(configs.value.filter(config => config.grantType === 'person').map(config => config.targetKey))
})
const occupiedOrgKeys = computed(() => {
  return new Set(
    configs.value
      .filter(config => config.grantType === 'department' && !config.targetKey.includes('/'))
      .map(config => config.targetKey)
  )
})
const occupiedDeptKeys = computed(() => {
  return new Set(
    configs.value.filter(config => config.grantType === 'department').map(config => config.targetKey)
  )
})
const occupiedGroupKeys = computed(() => {
  return new Set(
    configs.value.filter(config => config.grantType === 'personGroup').map(config => config.targetKey)
  )
})

/* ---------------- 新增 / 编辑 ---------------- */
const formVisible = ref(false)
const formMode = ref<'create' | 'edit'>('create')
const formRef = ref<FormInstance>()

const form = reactive({
  id: 0,
  grantType: 'person' as GrantType,
  targetKey: '',
  targetKeys: [] as string[],
  park: parkOptions[0],
  area: '',
  groupIds: [] as string[],
})

const formRules: FormRules = {
  targetKey: [
    {
      validator: (_rule, _value, callback) => {
        const picked = form.grantType === 'person' ? form.targetKeys.length > 0 : Boolean(form.targetKey)
        callback(picked ? undefined : new Error('请选择授权对象'))
      },
      trigger: 'change',
    },
  ],
  groupIds: [{ required: true, message: '请至少选择一个门禁组', trigger: 'change' }],
}

const groupOptions = computed<AccessGroup[]>(() => accessGroups)

const personSelectedKeys = computed<string[]>(() => {
  if (form.grantType !== 'person') return []
  return formMode.value === 'edit' ? (form.targetKey ? [form.targetKey] : []) : form.targetKeys
})

const selectedPersonRows = computed<PersonItem[]>(() =>
  personSelectedKeys.value
    .map(key => personMap.get(key))
    .filter((person): person is PersonItem => Boolean(person))
)

function personDeptPath(person: PersonItem): string {
  return `${person.org} / ${person.dept}`
}

function removeSelectedPerson(index: number) {
  form.targetKeys.splice(index, 1)
  nextTick(() => formRef.value?.clearValidate('targetKey'))
}

/* ---------------- 选择授权人员弹窗 ---------------- */
interface PersonTreeNode {
  id: string
  label: string
  level: 'org' | 'dept' | 'team'
  path: string
  children?: PersonTreeNode[]
}

const personDialogVisible = ref(false)
const personKeyword = ref('')
const selectedPersonTreeId = ref('')
const tempSelectedKeys = ref<string[]>([])
const personPage = ref(1)
const personPageSize = ref(10)
const personTreeRef = ref<{ setCurrentKey: (key?: string) => void }>()
const personTableRef = ref<{
  clearSelection: () => void
  toggleRowSelection: (row: PersonItem, selected?: boolean) => void
}>()

const personTreeData = computed<PersonTreeNode[]>(() => {
  const hasDept = (org: string, dept: string) => persons.some(p => p.org === org && p.dept === dept)
  const hasTeam = (org: string, dept: string, team: string) =>
    persons.some(p => p.org === org && p.dept === dept && p.team === team)

  return deptGroups.value
    .map<PersonTreeNode>(group => ({
      id: `org:${group.org}`,
      label: group.org,
      level: 'org',
      path: group.org,
      children: group.items
        .filter(dept => hasDept(dept.org, dept.dept))
        .map<PersonTreeNode>(dept => ({
          id: `dept:${dept.key}`,
          label: dept.dept,
          level: 'dept',
          path: dept.key,
          children: dept.teams
            .filter(team => hasTeam(dept.org, dept.dept, team))
            .map<PersonTreeNode>(team => ({
              id: `team:${dept.key}/${team}`,
              label: team,
              level: 'team',
              path: `${dept.key}/${team}`,
            })),
        })),
    }))
    .filter(node => (node.children?.length || 0) > 0)
})

function isPersonSelectable(person: PersonItem): boolean {
  return !occupiedPersonKeys.value.has(person.key)
}

const sortedPersonCandidates = computed<PersonItem[]>(() => {
  const keyword = personKeyword.value.trim()
  const scope = selectedPersonTreeId.value.slice(selectedPersonTreeId.value.indexOf(':') + 1)
  const matched = persons.filter(person => {
    if (keyword && !person.name.includes(keyword) && !person.employeeNo.includes(keyword)) return false
    if (!scope) return true
    return `${person.org}/${person.dept}/${person.team || ''}`.startsWith(scope)
  })
  return [
    ...matched.filter(person => isPersonSelectable(person)),
    ...matched.filter(person => !isPersonSelectable(person)),
  ]
})

const pagedPersons = computed<PersonItem[]>(() => {
  const start = (personPage.value - 1) * personPageSize.value
  return sortedPersonCandidates.value.slice(start, start + personPageSize.value)
})

watch([selectedPersonTreeId, personKeyword], () => {
  personPage.value = 1
})

watch(pagedPersons, () => {
  nextTick(() => syncPersonTableSelection())
})

let syncingSelection = false

function syncPersonTableSelection() {
  const table = personTableRef.value
  if (!table) return
  syncingSelection = true
  table.clearSelection()
  pagedPersons.value.forEach(row => {
    if (tempSelectedKeys.value.includes(row.key)) table.toggleRowSelection(row, true)
  })
  nextTick(() => {
    syncingSelection = false
  })
}

function handlePersonSelect(_selection: PersonItem[], row: PersonItem) {
  if (syncingSelection) return
  const index = tempSelectedKeys.value.indexOf(row.key)
  if (index >= 0) tempSelectedKeys.value.splice(index, 1)
  else tempSelectedKeys.value.push(row.key)
}

function handlePersonSelectAll(selection: PersonItem[]) {
  if (syncingSelection) return
  const pageKeys = pagedPersons.value.filter(person => isPersonSelectable(person)).map(person => person.key)
  if (selection.length === 0) {
    tempSelectedKeys.value = tempSelectedKeys.value.filter(key => !pageKeys.includes(key))
    return
  }
  pageKeys.forEach(key => {
    if (!tempSelectedKeys.value.includes(key)) tempSelectedKeys.value.push(key)
  })
}

function openPersonDialog() {
  if (formMode.value === 'edit') return
  personKeyword.value = ''
  personPage.value = 1
  tempSelectedKeys.value = [...personSelectedKeys.value]
  selectedPersonTreeId.value = personTreeData.value[0]?.id || ''
  personDialogVisible.value = true
}

function handlePersonDialogOpened() {
  if (selectedPersonTreeId.value) personTreeRef.value?.setCurrentKey(selectedPersonTreeId.value)
  syncPersonTableSelection()
}

function handlePersonTreeNodeClick(node: PersonTreeNode) {
  selectedPersonTreeId.value = node.id
}

function personRowClass({ row }: { row: PersonItem }): string {
  return occupiedPersonKeys.value.has(row.key) ? 'agc-person-row--occupied' : ''
}

function confirmPersonSelect() {
  if (tempSelectedKeys.value.length === 0) {
    ElMessage.warning('请选择授权人员')
    return
  }
  form.targetKeys = [...tempSelectedKeys.value]
  personDialogVisible.value = false
  nextTick(() => formRef.value?.clearValidate('targetKey'))
}

function resetForm() {
  form.id = 0
  form.grantType = 'person'
  form.targetKey = ''
  form.targetKeys = []
  form.park = parkOptions[0]
  form.area = ''
  form.groupIds = []
}

function handleGrantTypeChange() {
  form.targetKey = ''
  form.targetKeys = []
}

function openCreate() {
  formMode.value = 'create'
  resetForm()
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row: GrantRow) {
  formMode.value = 'edit'
  form.id = row.id
  form.grantType = row.grantType
  form.targetKey = row.targetKey
  form.targetKeys = row.grantType === 'person' ? [row.targetKey] : []
  form.park = row.park
  form.area = row.area
  form.groupIds = [...row.groupIds]
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

async function handleSubmit() {
  const instance = formRef.value
  if (!instance) return
  const valid = await instance.validate().catch(() => false)
  if (!valid) return

  const targets =
    form.grantType === 'person' && formMode.value === 'create' ? [...form.targetKeys] : [form.targetKey]

  const duplicated = targets.filter(target =>
    configs.value.some(config => {
      if (formMode.value === 'edit' && config.id === form.id) return false
      return config.grantType === form.grantType && config.targetKey === target
    })
  )
  if (duplicated.length > 0) {
    const label = grantTypeLabel(form.grantType)
    ElMessage.warning(`该${label}已有授权配置，请编辑原配置，不要重复新增`)
    return
  }

  const basePayload = {
    grantType: form.grantType,
    park: form.park,
    area: form.area,
    groupIds: [...form.groupIds],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: nowText(),
  }

  const affectedPersonKeys = new Set<string>()
  if (formMode.value === 'edit') {
    const previous = configs.value.find(config => config.id === form.id)
    if (previous) personsOfConfig(previous).forEach(person => affectedPersonKeys.add(person.key))
  }

  if (formMode.value === 'create') {
    let nextId = configs.value.reduce((max, config) => (config.id > max ? config.id : max), 0)
    const created = targets.map(targetKey => {
      nextId += 1
      const config: GrantConfig = { id: nextId, ...basePayload, targetKey }
      personsOfConfig(config).forEach(person => affectedPersonKeys.add(person.key))
      return config
    })
    configs.value.unshift(...created)
    ElMessage.success(created.length > 1 ? `已新增 ${created.length} 条授权配置` : '授权配置已新增')
  } else {
    const payload: Omit<GrantConfig, 'id'> = { ...basePayload, targetKey: form.targetKey }
    personsOfConfig({ id: form.id, ...payload }).forEach(person => affectedPersonKeys.add(person.key))
    const index = configs.value.findIndex(config => config.id === form.id)
    if (index >= 0) {
      configs.value[index] = { id: form.id, ...payload }
    }
    ElMessage.success('授权配置已更新')
  }

  syncAfterConfigChange('黄志明', [...affectedPersonKeys])
  formVisible.value = false
  page.value = 1
  applyFilters()
}

/* ---------------- 删除 ---------------- */
function openedPersonsOf(config: GrantConfig): PersonItem[] {
  return personsOfConfig(config).filter(person => isPersonOpened(person.key))
}

function blockedDeleteMessage(opened: PersonItem[]) {
  return h('div', [
    h(
      'p',
      { style: 'margin: 0 0 10px' },
      `该授权配置涉及 ${opened.length} 名已开通通行权限的人员，需先到「通行权限开通」页关闭这些人员的权限，才能删除本配置。`
    ),
    h(
      'div',
      {
        style:
          'max-height: 220px; overflow: auto; padding: 8px 10px; border: 1px solid #ebeef5; border-radius: 4px; background: #fafafa',
      },
      opened.map(person =>
        h(
          'div',
          { style: 'font-size: 13px; line-height: 22px; color: #606266' },
          `${person.name}（${person.employeeNo}）· ${person.org} / ${person.dept}`
        )
      )
    ),
  ])
}

const DELETE_CONFIRM_TEXT =
  '确认删除该授权配置？删除后该配置不再提供权限，系统将按人员逐人重算；人员若无其他来源，对应设备权限将被收回。可在「通行权限开通」查看结果。'

async function handleDelete(row: GrantRow) {
  const affectedPersonKeys = personsOfConfig(row).map(person => person.key)
  const opened = openedPersonsOf(row)
  if (opened.length > 0) {
    await ElMessageBox.alert(blockedDeleteMessage(opened), '无法删除授权配置', {
      type: 'warning',
      confirmButtonText: '知道了',
    }).catch(() => false)
    return
  }

  const confirmed = await ElMessageBox.confirm(DELETE_CONFIRM_TEXT, '删除授权配置', {
    type: 'warning',
    confirmButtonText: '确认删除',
    cancelButtonText: '取消',
  }).catch(() => false)
  if (!confirmed) return

  configs.value = configs.value.filter(config => config.id !== row.id)
  syncAfterConfigChange('黄志明', affectedPersonKeys)
  if (tableData.value.length === 1 && page.value > 1) page.value -= 1
  applyFilters()
  ElMessage.success('授权配置已删除')
}

applyFilters()
</script>

<style scoped lang="scss">
.agc-page {
  max-width: 1560px;
  padding: 20px;
}

.agc-guide {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border: 1px solid #e1eaf5;
  border-radius: 4px;
  background: #f4f8fe;
  font-size: 13px;
  line-height: 22px;

  &__icon {
    font-size: 15px;
    color: #409eff;
  }

  &__text {
    color: #303133;
  }

  &__link {
    margin-left: 2px;
    height: auto;
    padding: 0;
    font-size: 13px;
  }
}

.agc-search {
  padding: 16px 16px 0;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fff;
}

.agc-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
}

.agc-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}

.agc-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;

  &__item {
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__more {
    padding: 0 4px;
    font-size: 12px;
    color: #409eff;
    cursor: pointer;
  }
}

.agc-pop {
  max-height: 260px;
  overflow: auto;

  &__item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 0;
    font-size: 12px;
    line-height: 18px;
    color: #303133;
  }

  &__dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #c0c4cc;
    flex: none;
  }
}

.agc-form-readonly {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.agc-person-pick {
  width: 100%;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  &__count {
    font-size: 13px;
    line-height: 22px;
    color: #606266;
  }
}

.agc-person-empty {
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fafbfc;
  font-size: 13px;
  color: #c0c4cc;
  text-align: center;
}

.agc-person-picker {
  display: flex;
  gap: 12px;
  align-items: flex-start;

  &__tree {
    width: 240px;
    flex: none;
    max-height: 420px;
    overflow: auto;
    padding: 8px;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    background: #fafbfc;
  }

  &__right {
    flex: 1;
    min-width: 0;
  }
}

.agc-person-filter {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.agc-person-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 10px;
}

:deep(.agc-person-row--occupied) {
  color: #c0c4cc;
  cursor: not-allowed;

  td {
    color: #c0c4cc;
  }
}

@media (max-width: 1200px) {
  .agc-page {
    padding: 14px;
  }

  .agc-actions {
    flex-wrap: wrap;
  }
}
</style>
