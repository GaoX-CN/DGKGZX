<template>
  <div class="pg-page">
    <div class="pg-card">
      <!-- 搜索栏 -->
      <div class="pg-search">
        <div class="pg-search__row">
          <div class="pg-field">
            <span class="pg-field__label">分组名称</span>
            <el-input
              v-model="query.groupName"
              placeholder="请输入"
              clearable
              class="pg-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="pg-field">
            <span class="pg-field__label">分组成员</span>
            <el-input
              v-model="query.memberName"
              placeholder="请输入"
              clearable
              class="pg-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="pg-field">
            <span class="pg-field__label">创建人</span>
            <el-input
              v-model="query.creator"
              placeholder="请输入"
              clearable
              class="pg-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
        </div>

        <div class="pg-search__row pg-search__row--second">
          <div class="pg-field pg-field--daterange">
            <span class="pg-field__label">创建时间</span>
            <el-date-picker
              v-model="query.createdRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              clearable
              class="pg-field__datepicker"
            />
          </div>
          <div class="pg-search__btns">
            <el-button type="primary" plain @click="handleSearch">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
        </div>
      </div>

      <!-- 操作栏 -->
      <div class="pg-actions">
        <el-button type="primary" plain :icon="Plus" @click="openCreate">新增</el-button>
        <el-button type="danger" plain :icon="Delete" @click="handleBatchDelete">批量删除</el-button>
        <span class="pg-actions__selected">已选{{ selectedRows.length }}项</span>
        <el-button link type="primary" class="pg-actions__clear" @click="clearSelection">清空</el-button>
      </div>

      <!-- 人员分组列表 -->
      <div class="pg-table-wrap">
        <el-table
          ref="tableRef"
          :data="pagedData"
          row-key="id"
          style="width: 100%"
          class="pg-table"
          @selection-change="onSelectionChange"
        >
          <el-table-column type="selection" width="48" align="center" reserve-selection />
          <el-table-column label="序号" width="80">
            <template #default="{ $index }">
              {{ (page - 1) * pageSize + $index + 1 }}
            </template>
          </el-table-column>
          <el-table-column prop="groupName" label="分组名称" min-width="160" show-overflow-tooltip />
          <el-table-column label="分组成员" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">
              {{ formatMembers(row.members) }}
            </template>
          </el-table-column>
          <el-table-column label="门禁授权配置" width="130" align="center">
            <template #default="{ row }">
              <el-tag
                size="small"
                effect="plain"
                :type="row.isAccessGrantConfigured ? 'primary' : 'info'"
              >
                {{ row.isAccessGrantConfigured ? '已配置' : '未配置' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="creator" label="创建人" width="120" show-overflow-tooltip />
          <el-table-column prop="creatorDept" label="创建部门" min-width="200" show-overflow-tooltip />
          <el-table-column prop="createdAt" label="创建时间" width="180" />
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openDetail(row)">查看</el-button>
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="pg-pagination">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredRecords.length"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- 新增 / 编辑抽屉 -->
    <el-drawer
      v-model="formDrawerVisible"
      :title="isEditing ? '编辑' : '新增'"
      direction="rtl"
      size="min(680px, 100%)"
      :close-on-click-modal="false"
      class="pg-drawer"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-position="top"
        require-asterisk-position="right"
        class="pg-drawer-form"
      >
        <el-form-item label="分组名称" prop="groupName">
          <el-input
            v-model="form.groupName"
            placeholder="请输入"
            clearable
            maxlength="50"
            style="width: 240px"
          />
        </el-form-item>

        <el-form-item label="分组成员" prop="members" class="pg-drawer-form__members">
          <div class="pg-member-section">
            <div class="pg-member-actions">
              <el-button type="primary" plain :icon="Plus" @click="openMemberPicker">新增</el-button>
              <el-button type="danger" plain :icon="Delete" @click="handleMemberBatchDelete">批量删除</el-button>
              <span class="pg-actions__selected">已选{{ selectedMemberRows.length }}项</span>
              <el-button link type="primary" class="pg-actions__clear" @click="clearMemberSelection">清空</el-button>
            </div>

            <div class="pg-member-table-wrap">
              <el-table
                ref="memberTableRef"
                :data="form.members"
                row-key="id"
                style="width: 100%"
                height="380"
                empty-text="暂无数据"
                @selection-change="onMemberSelectionChange"
              >
                <el-table-column type="selection" width="44" align="center" />
                <el-table-column prop="name" label="人员名称" min-width="104" show-overflow-tooltip />
                <el-table-column prop="employeeNo" label="人员工号" width="136" show-overflow-tooltip />
                <el-table-column prop="deptPath" label="所属部门" min-width="150" show-overflow-tooltip />
                <el-table-column v-if="isEditing" label="通行权限" width="94" align="center">
                  <template #default="{ row }">
                    <el-tag
                      size="small"
                      effect="plain"
                      :type="row.hasAccessPermission ? 'success' : 'info'"
                    >
                      {{ row.hasAccessPermission ? '已开通' : '未开通' }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="72" align="center">
                  <template #default="{ row }">
                    <el-button link type="danger" @click="removeDraftMember(row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="pg-drawer-footer">
          <el-button @click="formDrawerVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 详情抽屉 -->
    <el-drawer
      v-model="detailDrawerVisible"
      title="详情"
      direction="rtl"
      size="min(680px, 100%)"
      class="pg-drawer"
    >
      <div v-if="detailRow" class="pg-detail">
        <div class="pg-detail__row">
          <span class="pg-detail__label">分组名称</span>
          <span class="pg-detail__value">{{ detailRow.groupName }}</span>
        </div>
        <div class="pg-detail__row">
          <span class="pg-detail__label">门禁授权配置</span>
          <el-tag
            size="small"
            effect="plain"
            :type="detailRow.isAccessGrantConfigured ? 'primary' : 'info'"
          >
            {{ detailRow.isAccessGrantConfigured ? '已配置' : '未配置' }}
          </el-tag>
        </div>
        <div class="pg-detail__row">
          <span class="pg-detail__label">创建部门</span>
          <span class="pg-detail__value">{{ detailRow.creatorDept }}</span>
        </div>

        <div class="pg-detail__section-title">人员分组</div>
        <div class="pg-detail__table-wrap">
          <el-table :data="detailRow.members" style="width: 100%" height="440" empty-text="暂无数据">
            <el-table-column prop="name" label="人员名称" min-width="110" show-overflow-tooltip />
            <el-table-column prop="employeeNo" label="人员工号" width="140" show-overflow-tooltip />
            <el-table-column prop="deptPath" label="所属部门" min-width="180" show-overflow-tooltip />
            <el-table-column label="通行权限" width="100" align="center">
              <template #default="{ row }">
                <el-tag
                  size="small"
                  effect="plain"
                  :type="row.hasAccessPermission ? 'success' : 'info'"
                >
                  {{ row.hasAccessPermission ? '已开通' : '未开通' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>

      <template #footer>
        <div class="pg-drawer-footer">
          <el-button @click="detailDrawerVisible = false">返回</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 添加成员弹窗 -->
    <el-dialog
      v-model="pickerVisible"
      title="添加成员"
      width="min(880px, 94vw)"
      :close-on-click-modal="false"
      class="pg-picker-dialog"
      @opened="handlePickerOpened"
      @closed="handleOverflowLeave"
    >
      <div class="pg-transfer">
        <!-- 左侧：部门筛选树 -->
        <div class="pg-transfer__panel pg-transfer__panel--dept">
          <div class="pg-transfer__header">
            <span class="pg-transfer__title">按部门筛选</span>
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

          <div class="pg-transfer__search">
            <el-input
              v-model="pickerDeptKeyword"
              placeholder="搜索部门名称"
              :prefix-icon="Search"
              clearable
            />
          </div>

          <div class="pg-transfer__tree-wrap" @scroll="handleOverflowLeave">
            <el-tree
              ref="deptTreeRef"
              :data="deptTreeData"
              node-key="id"
              :props="{ label: 'label', children: 'children' }"
              :filter-node-method="filterDeptNode"
              default-expand-all
              highlight-current
              :expand-on-click-node="false"
              class="pg-dept-tree"
              @node-click="handleDeptNodeClick"
            >
              <template #default="{ data }">
                <div class="pg-dept-node">
                  <span
                    class="pg-dept-node__label"
                    @mouseenter="handleOverflowEnter($event, data.label)"
                    @mouseleave="handleOverflowLeave"
                  >
                    {{ data.label }}
                  </span>
                </div>
              </template>
            </el-tree>
          </div>
        </div>

        <!-- 中间：待选人员列表 -->
        <div class="pg-transfer__panel">
          <div class="pg-transfer__header">
            <el-checkbox
              :model-value="isAllCandidatesSelected"
              :disabled="filteredCandidates.length === 0"
              @change="handleSelectAllCandidates"
            >
              <span class="pg-transfer__title">待选人员列表</span>
            </el-checkbox>
            <span class="pg-transfer__count">
              <template v-if="pickerDeptPath || pickerKeyword.trim()">
                {{ filteredCandidates.length }} / {{ availableCandidates.length }}项
              </template>
              <template v-else>
                {{ availableCandidates.length }}项
              </template>
            </span>
          </div>

          <div class="pg-transfer__search">
            <el-input
              v-model="pickerKeyword"
              placeholder="请输入人员名称或工号"
              :prefix-icon="Search"
              clearable
            />
            <div v-if="pickerDeptPath" class="pg-transfer__dept-filter-bar">
              <span
                class="pg-transfer__dept-filter-text"
                @mouseenter="handleOverflowEnter($event, pickerDeptPath)"
                @mouseleave="handleOverflowLeave"
              >
                部门：{{ pickerDeptPath }}
              </span>
              <el-button link type="primary" size="small" @click="resetPickerDept">清除</el-button>
            </div>
          </div>

          <div class="pg-transfer__list" @scroll="handleOverflowLeave">
            <template v-if="filteredCandidates.length > 0">
              <div
                v-for="person in filteredCandidates"
                :key="person.id"
                class="pg-transfer__item pg-transfer__item--clickable"
                @click="addCandidate(person)"
              >
                <el-checkbox :model-value="false" @click.stop @change="addCandidate(person)" />
                <div class="pg-transfer__person-info">
                  <div class="pg-transfer__person-top">
                    <span
                      class="pg-transfer__item-name"
                      @mouseenter="handleOverflowEnter($event, person.name)"
                      @mouseleave="handleOverflowLeave"
                    >
                      {{ person.name }}
                    </span>
                    <span
                      class="pg-transfer__item-no"
                      @mouseenter="handleOverflowEnter($event, person.employeeNo)"
                      @mouseleave="handleOverflowLeave"
                    >
                      {{ person.employeeNo }}
                    </span>
                  </div>
                  <div
                    class="pg-transfer__person-dept"
                    @mouseenter="handleOverflowEnter($event, person.deptPath)"
                    @mouseleave="handleOverflowLeave"
                  >
                    {{ person.deptPath }}
                  </div>
                </div>
              </div>
            </template>
            <div v-else class="pg-transfer__empty">
              {{ pickerDeptPath || pickerKeyword.trim() ? '当前筛选条件下暂无待选人员' : '无数据' }}
            </div>
          </div>
        </div>

        <!-- 右侧：已选人员列表 -->
        <div class="pg-transfer__panel">
          <div class="pg-transfer__header">
            <span class="pg-transfer__title">已选人员列表</span>
            <span class="pg-transfer__count">{{ pickerSelected.length }}项</span>
          </div>

          <div class="pg-transfer__list pg-transfer__list--selected" @scroll="handleOverflowLeave">
            <template v-if="pickerSelected.length > 0">
              <div
                v-for="person in pickerSelected"
                :key="person.id"
                class="pg-transfer__item pg-transfer__item--selected"
              >
                <div class="pg-transfer__person-info">
                  <div class="pg-transfer__person-top">
                    <span
                      class="pg-transfer__item-name"
                      @mouseenter="handleOverflowEnter($event, person.name)"
                      @mouseleave="handleOverflowLeave"
                    >
                      {{ person.name }}
                    </span>
                    <span
                      class="pg-transfer__item-no"
                      @mouseenter="handleOverflowEnter($event, person.employeeNo)"
                      @mouseleave="handleOverflowLeave"
                    >
                      {{ person.employeeNo }}
                    </span>
                    <el-tag
                      v-if="isEditing && person.hasAccessPermission"
                      size="small"
                      type="success"
                      effect="plain"
                      class="pg-transfer__perm-tag"
                    >
                      已开通
                    </el-tag>
                  </div>
                  <div
                    class="pg-transfer__person-dept"
                    @mouseenter="handleOverflowEnter($event, person.deptPath)"
                    @mouseleave="handleOverflowLeave"
                  >
                    {{ person.deptPath }}
                  </div>
                </div>
                <button
                  type="button"
                  class="pg-transfer__remove-btn"
                  title="移除"
                  @click="removeCandidate(person)"
                >
                  <el-icon><Delete /></el-icon>
                </button>
              </div>
            </template>
            <div v-else class="pg-transfer__empty">无数据</div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="pg-picker-footer">
          <el-button @click="pickerVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmMemberPicker">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 截断文本悬停完整展示 -->
    <el-tooltip
      v-model:visible="overflowTipVisible"
      :content="overflowTipContent"
      :virtual-ref="overflowTipRef ?? undefined"
      virtual-triggering
      placement="top"
      :show-after="200"
      :enterable="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { ElTree, FormInstance, FormRules, TableInstance } from 'element-plus'
import { Delete, Plus, Search } from '@element-plus/icons-vue'

interface StaffMember {
  id: string
  name: string
  employeeNo: string
  /** 所属部门全路径，层级间以「/」分隔，如「物业公司/运维部/机电一班」 */
  deptPath: string
  /** 后端返回：该成员在当前人员组内是否已开通通行权限 */
  hasAccessPermission?: boolean
}

interface DeptTreeNode {
  id: string
  label: string
  /** 部门全路径 */
  path: string
  children?: DeptTreeNode[]
}

interface PersonnelGroupRecord {
  id: string
  groupName: string
  members: StaffMember[]
  /** 后端返回：该人员组是否已在门禁授权配置中被配置 */
  isAccessGrantConfigured: boolean
  creator: string
  /** 创建人所属部门全路径，层级间以「/」分隔，如「物业公司/行政部」 */
  creatorDept: string
  createdAt: string
}

/* ---------------- 候选人员库（复刻现网人员列表并采用真实工号格式与部门全路径） ---------------- */
const allStaffList: StaffMember[] = [
  { id: '2039982132313010178', name: '张豆', employeeNo: 'BA2133048491476590592', deptPath: '物业公司/保洁部' },
  { id: '2054488073586003970', name: '刘显清', employeeNo: 'BA2133048491476590593', deptPath: '物业公司/运维部/机电设备运行维护二班' },
  { id: '2044682960198377474', name: '李劲松', employeeNo: 'BA2133048491476590594', deptPath: '物业公司/运维部/机电一班' },
  { id: '2075151294189592577', name: '张强（消控）', employeeNo: 'BA2133048491476590595', deptPath: '物业公司/安保部/消控班' },
  { id: '2097526426239021057', name: '张江山', employeeNo: 'BA2133048491476590596', deptPath: '物业公司/运维部/机电一班' },
  { id: '2075151476272717826', name: '韩磊磊', employeeNo: 'BA2133048491476590597', deptPath: '物业公司/安保部/消控班' },
  { id: '1', name: '超级管理员', employeeNo: 'BA2133048491476590501', deptPath: '物业公司/行政部' },
  { id: '2038550517261000706', name: '李春梅', employeeNo: 'BA2133048491476590598', deptPath: '物业公司/行政部' },
  { id: '2075151662432706561', name: '李磊', employeeNo: 'BA2133048491476590599', deptPath: '物业公司/安保部/巡逻班' },
  { id: '2067504751324098562', name: '黄荣顺', employeeNo: 'BA2133048491476590600', deptPath: '物业公司/运维部/机电设备运行维护二班' },
  { id: '2108099098407931906', name: 'panwenjie', employeeNo: 'BA2133048491476590601', deptPath: '园区综合运营管理有限公司/数字化与信息安全管理中心' },
  { id: '2109899326795329537', name: '江珊', employeeNo: 'BA2133048491476590602', deptPath: '物业公司/行政部' },
  { id: '2115722921760329730', name: '接口用户', employeeNo: 'BA2133048491476590603', deptPath: '园区综合运营管理有限公司/数字化与信息安全管理中心' },
  { id: '2097527879111610370', name: '黄仁向', employeeNo: 'BA2133048491476590604', deptPath: '物业公司/安保部/巡逻班' },
  { id: '2097527551449149442', name: '姜文章', employeeNo: 'BA2133048491476590605', deptPath: '物业公司/保洁部' },
  { id: '180', name: '安全智能体', employeeNo: 'BA2133048491476590606', deptPath: '园区综合运营管理有限公司/数字化与信息安全管理中心' },
]

/* ---------------- 初始人员分组数据（复刻现网数据） ---------------- */
const records = ref<PersonnelGroupRecord[]>([
  {
    id: 'pg-1',
    groupName: '机房管理组',
    members: [
      {
        id: '2044682960198377474',
        name: '李劲松',
        employeeNo: 'BA2133048491476590594',
        deptPath: '物业公司/运维部/机电一班',
        hasAccessPermission: true,
      },
      {
        id: '2097526426239021057',
        name: '张江山',
        employeeNo: 'BA2133048491476590596',
        deptPath: '物业公司/运维部/机电一班',
        hasAccessPermission: false,
      },
    ],
    isAccessGrantConfigured: true,
    creator: '超级管理员',
    creatorDept: '物业公司/运维部/机电一班',
    createdAt: '2026-11-19 17:39:25',
  },
  {
    id: 'pg-2',
    groupName: '保洁组',
    members: [
      {
        id: '2039982132313010178',
        name: '张豆',
        employeeNo: 'BA2133048491476590592',
        deptPath: '物业公司/保洁部',
        hasAccessPermission: false,
      },
      {
        id: '2044682960198377474',
        name: '李劲松',
        employeeNo: 'BA2133048491476590594',
        deptPath: '物业公司/运维部/机电一班',
        hasAccessPermission: false,
      },
      {
        id: '2097526426239021057',
        name: '张江山',
        employeeNo: 'BA2133048491476590596',
        deptPath: '物业公司/运维部/机电一班',
        hasAccessPermission: false,
      },
    ],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    creatorDept: '物业公司/行政部',
    createdAt: '2026-11-19 17:39:15',
  },
])

/* ---------------- 查询条件 ---------------- */
const query = reactive({
  groupName: '',
  memberName: '',
  creator: '',
  createdRange: null as [string, string] | null,
})

const appliedQuery = reactive({
  groupName: '',
  memberName: '',
  creator: '',
  createdRange: null as [string, string] | null,
})

const page = ref(1)
const pageSize = ref(10)
const tableRef = ref<TableInstance>()
const selectedRows = ref<PersonnelGroupRecord[]>([])

const filteredRecords = computed(() => {
  const gName = appliedQuery.groupName.trim().toLowerCase()
  const mName = appliedQuery.memberName.trim().toLowerCase()
  const creator = appliedQuery.creator.trim().toLowerCase()
  const range = appliedQuery.createdRange

  return records.value.filter(row => {
    if (gName && !row.groupName.toLowerCase().includes(gName)) return false
    if (mName) {
      const matchedMember = row.members.some(
        m => m.name.toLowerCase().includes(mName) || m.employeeNo.toLowerCase().includes(mName)
      )
      if (!matchedMember) return false
    }
    if (creator && !row.creator.toLowerCase().includes(creator)) return false
    if (range && range.length === 2) {
      const datePart = row.createdAt.slice(0, 10)
      if (datePart < range[0] || datePart > range[1]) return false
    }
    return true
  })
})

const pagedData = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRecords.value.slice(start, start + pageSize.value)
})

function formatMembers(members: StaffMember[]): string {
  return members.map(m => m.name).join('、') || '-'
}

function handleSearch() {
  appliedQuery.groupName = query.groupName
  appliedQuery.memberName = query.memberName
  appliedQuery.creator = query.creator
  appliedQuery.createdRange = query.createdRange ? [...query.createdRange] as [string, string] : null
  page.value = 1
}

function handleReset() {
  query.groupName = ''
  query.memberName = ''
  query.creator = ''
  query.createdRange = null
  handleSearch()
}

function handleSizeChange() {
  page.value = 1
}

function onSelectionChange(rows: PersonnelGroupRecord[]) {
  selectedRows.value = rows
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

/* ---------------- 删除 / 批量删除 ---------------- */
async function handleDelete(row: PersonnelGroupRecord) {
  if (row.isAccessGrantConfigured) {
    try {
      await ElMessageBox.alert(
        `人员分组「${row.groupName}」已在门禁授权配置中被配置，请先在「门禁授权配置」中解除配置后再删除。`,
        '无法删除',
        {
          confirmButtonText: '我知道了',
          type: 'warning',
        }
      )
    } catch {
      // 用户点击关闭图标忽略
    }
    return
  }

  try {
    await ElMessageBox.confirm(`确认删除人员分组「${row.groupName}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }

  records.value = records.value.filter(item => item.id !== row.id)
  selectedRows.value = selectedRows.value.filter(item => item.id !== row.id)
  if ((page.value - 1) * pageSize.value >= filteredRecords.value.length && page.value > 1) {
    page.value -= 1
  }
  ElMessage.success('删除成功')
}

async function handleBatchDelete() {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择需要删除的数据')
    return
  }

  const configuredGroups = selectedRows.value.filter(item => item.isAccessGrantConfigured)
  if (configuredGroups.length > 0) {
    const names = configuredGroups.map(item => `「${item.groupName}」`).join('、')
    try {
      await ElMessageBox.alert(
        `选中的人员分组 ${names} 已在门禁授权配置中被配置，请先在「门禁授权配置」中解除配置后再删除。`,
        '无法删除',
        {
          confirmButtonText: '我知道了',
          type: 'warning',
        }
      )
    } catch {
      // 用户点击关闭图标忽略
    }
    return
  }

  try {
    await ElMessageBox.confirm(
      `确认删除已选中的 ${selectedRows.value.length} 个人员分组吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
  } catch {
    return
  }

  const removeIds = new Set(selectedRows.value.map(item => item.id))
  records.value = records.value.filter(item => !removeIds.has(item.id))
  clearSelection()
  if ((page.value - 1) * pageSize.value >= filteredRecords.value.length && page.value > 1) {
    page.value = Math.max(1, Math.ceil(filteredRecords.value.length / pageSize.value))
  }
  ElMessage.success('批量删除成功')
}

/* ---------------- 详情抽屉 ---------------- */
const detailDrawerVisible = ref(false)
const detailRow = ref<PersonnelGroupRecord | null>(null)

function openDetail(row: PersonnelGroupRecord) {
  detailRow.value = row
  detailDrawerVisible.value = true
}

/* ---------------- 新增 / 编辑抽屉 ---------------- */
const formDrawerVisible = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const formRef = ref<FormInstance>()
const memberTableRef = ref<TableInstance>()
const selectedMemberRows = ref<StaffMember[]>([])
/** 编辑时记录后端返回的原始成员权限开通状态，便于重新选回时保留状态及提交时提示 */
const initialMemberPermissionMap = ref<Map<string, boolean>>(new Map())

const form = reactive({
  groupName: '',
  members: [] as StaffMember[],
})

const formRules: FormRules = {
  groupName: [
    { required: true, message: '请输入分组名称', trigger: 'blur' },
    {
      validator: (_rule, value: string, callback) => {
        const trimmed = (value || '').trim()
        if (!trimmed) {
          callback(new Error('请输入分组名称'))
          return
        }
        const duplicated = records.value.some(
          item => item.groupName === trimmed && item.id !== editingId.value
        )
        if (duplicated) {
          callback(new Error('分组名称已存在'))
          return
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
  members: [
    {
      required: true,
      validator: (_rule, value: StaffMember[], callback) => {
        if (!value || value.length === 0) {
          callback(new Error('请至少添加一名分组成员'))
          return
        }
        callback()
      },
      trigger: 'change',
    },
  ],
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  initialMemberPermissionMap.value = new Map()
  form.groupName = ''
  form.members = []
  selectedMemberRows.value = []
  formDrawerVisible.value = true
  setTimeout(() => formRef.value?.clearValidate(), 0)
}

function openEdit(row: PersonnelGroupRecord) {
  isEditing.value = true
  editingId.value = row.id
  initialMemberPermissionMap.value = new Map(
    row.members.map(m => [m.id, Boolean(m.hasAccessPermission)])
  )
  form.groupName = row.groupName
  form.members = row.members.map(m => ({ ...m, hasAccessPermission: Boolean(m.hasAccessPermission) }))
  selectedMemberRows.value = []
  formDrawerVisible.value = true
  setTimeout(() => formRef.value?.clearValidate(), 0)
}

function onMemberSelectionChange(rows: StaffMember[]) {
  selectedMemberRows.value = rows
}

function clearMemberSelection() {
  memberTableRef.value?.clearSelection()
  selectedMemberRows.value = []
}

async function removeDraftMember(member: StaffMember) {
  if (isEditing.value && member.hasAccessPermission) {
    try {
      await ElMessageBox.confirm(
        `成员「${member.name}」已开通通行权限，若将其删除，其因当前人员组配置的那部分通行权限也会被自动关闭。是否确认删除？`,
        '删除成员提示',
        {
          confirmButtonText: '确认删除',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
    } catch {
      return
    }
  }

  form.members = form.members.filter(m => m.id !== member.id)
  selectedMemberRows.value = selectedMemberRows.value.filter(m => m.id !== member.id)
  formRef.value?.validateField('members').catch(() => {})
}

async function handleMemberBatchDelete() {
  if (selectedMemberRows.value.length === 0) {
    ElMessage.warning('请先选择需要删除的成员')
    return
  }

  const openedMembers = isEditing.value
    ? selectedMemberRows.value.filter(m => m.hasAccessPermission)
    : []
  if (openedMembers.length > 0) {
    const names = openedMembers.map(m => `「${m.name}」`).join('、')
    try {
      await ElMessageBox.confirm(
        `所选成员中 ${names} 已开通通行权限，若将其删除，其因当前人员组配置的那部分通行权限也会被自动关闭。是否确认删除所选的 ${selectedMemberRows.value.length} 名成员？`,
        '删除成员提示',
        {
          confirmButtonText: '确认删除',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
    } catch {
      return
    }
  }

  const removeIds = new Set(selectedMemberRows.value.map(m => m.id))
  form.members = form.members.filter(m => !removeIds.has(m.id))
  clearMemberSelection()
  formRef.value?.validateField('members').catch(() => {})
}

function formatNow(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

async function submitForm() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  const trimmedName = form.groupName.trim()
  const membersCopy = form.members.map(m => ({
    ...m,
    hasAccessPermission: Boolean(m.hasAccessPermission),
  }))

  if (isEditing.value && editingId.value) {
    const target = records.value.find(item => item.id === editingId.value)
    const nextIdSet = new Set(membersCopy.map(m => m.id))
    const removedOpenedMembers = (target?.members ?? []).filter(
      m => m.hasAccessPermission && !nextIdSet.has(m.id)
    )
    if (target) {
      target.groupName = trimmedName
      target.members = membersCopy
    }
    if (removedOpenedMembers.length > 0) {
      const names = removedOpenedMembers.map(m => `「${m.name}」`).join('、')
      ElMessage.success(`编辑成功，${names} 因当前人员组配置获得的通行权限将自动关闭`)
    } else {
      ElMessage.success('编辑成功')
    }
  } else {
    records.value.unshift({
      id: `pg-${Date.now()}`,
      groupName: trimmedName,
      members: membersCopy,
      isAccessGrantConfigured: false,
      creator: '超级管理员',
      creatorDept: '物业公司/行政部',
      createdAt: formatNow(),
    })
    page.value = 1
    ElMessage.success('新增成功')
  }

  formDrawerVisible.value = false
}

/* ---------------- 添加成员弹窗 ---------------- */
const pickerVisible = ref(false)
const pickerKeyword = ref('')
const pickerDeptKeyword = ref('')
const pickerDeptPath = ref('')
const pickerSelected = ref<StaffMember[]>([])
const deptTreeRef = ref<InstanceType<typeof ElTree>>()

/* 截断文本悬停提示（仅在内容超出截断时弹出） */
const overflowTipVisible = ref(false)
const overflowTipContent = ref('')
const overflowTipRef = ref<HTMLElement | null>(null)

function handleOverflowEnter(event: MouseEvent, fullText?: string) {
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  if (el.scrollWidth > el.clientWidth) {
    overflowTipRef.value = el
    overflowTipContent.value = fullText || el.textContent?.trim() || ''
    overflowTipVisible.value = true
  } else {
    overflowTipVisible.value = false
  }
}

function handleOverflowLeave() {
  overflowTipVisible.value = false
}

/** 按候选人员的所属部门全路径动态构建组织部门树（直接展示顶级组织，不包一层「全部部门」） */
const deptTreeData = computed<DeptTreeNode[]>(() => {
  const rootChildren: DeptTreeNode[] = []
  const nodeMap = new Map<string, DeptTreeNode>()

  for (const person of allStaffList) {
    const segments = person.deptPath.split('/').filter(Boolean)
    let currentPath = ''
    let parentChildren = rootChildren

    for (const seg of segments) {
      currentPath = currentPath ? `${currentPath}/${seg}` : seg
      let node = nodeMap.get(currentPath)
      if (!node) {
        node = {
          id: currentPath,
          label: seg,
          path: currentPath,
          children: [],
        }
        nodeMap.set(currentPath, node)
        parentChildren.push(node)
      }
      parentChildren = node.children!
    }
  }

  const pruneEmptyChildren = (nodes: DeptTreeNode[]): DeptTreeNode[] =>
    nodes.map(node => {
      if (node.children && node.children.length > 0) {
        return { ...node, children: pruneEmptyChildren(node.children) }
      }
      return { id: node.id, label: node.label, path: node.path }
    })

  return pruneEmptyChildren(rootChildren)
})

watch(pickerDeptKeyword, val => {
  deptTreeRef.value?.filter(val)
})

function filterDeptNode(value: string, data: DeptTreeNode): boolean {
  const kw = value.trim().toLowerCase()
  if (!kw) return true
  return data.label.toLowerCase().includes(kw) || data.path.toLowerCase().includes(kw)
}

function matchesDeptPath(memberDeptPath: string, selectedDeptPath: string): boolean {
  if (!selectedDeptPath) return true
  return memberDeptPath === selectedDeptPath || memberDeptPath.startsWith(`${selectedDeptPath}/`)
}

const selectedIdSet = computed(() => new Set(pickerSelected.value.map(item => item.id)))

const availableCandidates = computed(() =>
  allStaffList.filter(item => !selectedIdSet.value.has(item.id))
)

/** 满足当前部门与关键词条件的全部人员（含已选，用于判断全选状态） */
const matchedAllStaff = computed(() => {
  const kw = pickerKeyword.value.trim().toLowerCase()
  return allStaffList.filter(item => {
    if (!matchesDeptPath(item.deptPath, pickerDeptPath.value)) return false
    if (!kw) return true
    return item.name.toLowerCase().includes(kw) || item.employeeNo.toLowerCase().includes(kw)
  })
})

const filteredCandidates = computed(() =>
  matchedAllStaff.value.filter(item => !selectedIdSet.value.has(item.id))
)

const isAllCandidatesSelected = computed(
  () => matchedAllStaff.value.length > 0 && filteredCandidates.value.length === 0
)

function openMemberPicker() {
  pickerKeyword.value = ''
  pickerDeptKeyword.value = ''
  pickerDeptPath.value = ''
  pickerSelected.value = form.members.map(m => ({ ...m }))
  pickerVisible.value = true
}

function handlePickerOpened() {
  nextTick(() => {
    deptTreeRef.value?.filter('')
    deptTreeRef.value?.setCurrentKey(undefined)
  })
}

function handleDeptNodeClick(data: DeptTreeNode) {
  if (pickerDeptPath.value === data.path) {
    resetPickerDept()
    return
  }
  pickerDeptPath.value = data.path
}

function resetPickerDept() {
  pickerDeptPath.value = ''
  nextTick(() => {
    deptTreeRef.value?.setCurrentKey(undefined)
  })
}

function addCandidate(person: StaffMember) {
  if (selectedIdSet.value.has(person.id)) return
  pickerSelected.value.push({
    ...person,
    hasAccessPermission: isEditing.value
      ? Boolean(initialMemberPermissionMap.value.get(person.id))
      : false,
  })
}

async function removeCandidate(person: StaffMember) {
  if (isEditing.value && person.hasAccessPermission) {
    try {
      await ElMessageBox.confirm(
        `成员「${person.name}」已开通通行权限，若将其删除，其因当前人员组配置的那部分通行权限也会被自动关闭。是否确认移除？`,
        '删除成员提示',
        {
          confirmButtonText: '确认移除',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
    } catch {
      return
    }
  }
  pickerSelected.value = pickerSelected.value.filter(item => item.id !== person.id)
}

function handleSelectAllCandidates() {
  if (filteredCandidates.value.length === 0) return
  for (const person of filteredCandidates.value) {
    if (!selectedIdSet.value.has(person.id)) {
      pickerSelected.value.push({
        ...person,
        hasAccessPermission: isEditing.value
          ? Boolean(initialMemberPermissionMap.value.get(person.id))
          : false,
      })
    }
  }
}

function confirmMemberPicker() {
  form.members = pickerSelected.value.map(m => ({ ...m }))
  clearMemberSelection()
  pickerVisible.value = false
  formRef.value?.validateField('members').catch(() => {})
}
</script>

<style lang="scss" scoped>
.pg-page {
  min-height: 100%;
  padding: 16px;
  background: #f5f7fa;
}

.pg-card {
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 80px);
  padding: 20px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

/* 搜索区（复刻现网内嵌标签输入风格） */
.pg-search {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;

  &__row {
    display: grid;
    grid-template-columns: repeat(3, minmax(220px, 320px));
    gap: 14px;
    align-items: center;

    &--second {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
    }
  }

  &__btns {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

.pg-field {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 4px 0 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
  transition: border-color 0.2s;

  &:focus-within {
    border-color: #409eff;
  }

  &__label {
    flex: none;
    margin-right: 10px;
    font-size: 13px;
    color: #606266;
    white-space: nowrap;
  }

  &__input {
    flex: 1;
    min-width: 0;

    :deep(.el-input__wrapper) {
      padding: 0 8px 0 0;
      box-shadow: none !important;
      background: transparent;
    }
  }

  &--daterange {
    width: min(654px, 100%);
    padding-right: 8px;

    :deep(.el-date-editor.el-input__wrapper) {
      flex: 1;
      min-width: 0;
      height: 34px;
      padding: 0 4px;
      box-shadow: none !important;
      background: transparent;
    }

    :deep(.el-range__icon) {
      display: none;
    }

    :deep(.el-range-input) {
      text-align: left;
    }
  }
}

/* 操作栏 */
.pg-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;

  &__selected {
    margin-left: 4px;
    font-size: 13px;
    color: #606266;
  }

  &__clear {
    padding: 0 2px;
    font-size: 13px;
  }
}

/* 主表格容器 */
.pg-table-wrap {
  flex: 1;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
  background: #fff;
}

.pg-table {
  :deep(.el-table__header-wrapper th.el-table__cell) {
    background: #f5f7fa;
    color: #303133;
    font-weight: 500;
    height: 44px;
  }

  :deep(.el-table__body td.el-table__cell) {
    height: 48px;
    color: #303133;
  }

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }
}

/* 分页 */
.pg-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}

/* 抽屉内样式 */
.pg-drawer-form {
  &__members {
    margin-top: 8px;
  }
}

.pg-member-section {
  width: 100%;
}

.pg-member-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.pg-member-table-wrap {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;

  :deep(.el-table__header-wrapper th.el-table__cell) {
    background: #f5f7fa;
    color: #303133;
    font-weight: 500;
    height: 42px;
  }

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }
}

.pg-drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 详情抽屉 */
.pg-detail {
  &__row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 20px;
    font-size: 14px;
  }

  &__label {
    color: #606266;
    flex: none;
  }

  &__value {
    color: #303133;
    font-weight: 500;
  }

  &__section-title {
    margin-bottom: 10px;
    font-size: 14px;
    color: #606266;
  }

  &__table-wrap {
    border: 1px solid #ebeef5;
    border-radius: 6px;
    overflow: hidden;

    :deep(.el-table__header-wrapper th.el-table__cell) {
      background: #f5f7fa;
      color: #303133;
      font-weight: 500;
      height: 42px;
    }

    :deep(.el-table__inner-wrapper::before) {
      display: none;
    }
  }
}

/* 添加成员三栏穿梭弹窗（左：部门树，中：待选人员，右：已选人员） */
.pg-transfer {
  display: grid;
  grid-template-columns: 230px 1fr 1fr;
  gap: 14px;

  &__panel {
    display: flex;
    flex-direction: column;
    height: 440px;
    border: 1px solid #ebeef5;
    border-radius: 6px;
    overflow: hidden;
    background: #fff;
    min-width: 0;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 42px;
    padding: 0 12px;
    background: #f5f7fa;
    border-bottom: 1px solid #ebeef5;
    flex: none;
  }

  &__title {
    font-size: 14px;
    font-weight: 500;
    color: #303133;
  }

  &__count {
    font-size: 12px;
    color: #909399;
    white-space: nowrap;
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

    &--selected {
      padding-top: 8px;
    }
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 46px;
    padding: 6px 8px;
    border-radius: 4px;

    &--clickable {
      cursor: pointer;

      &:hover {
        background: #f5f7fa;
      }
    }

    &--selected {
      justify-content: space-between;

      &:hover {
        background: #f5f7fa;
      }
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
    max-width: 112px;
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

  &__perm-tag {
    flex: none;
  }

  &__remove-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    background: #fff;
    color: #606266;
    cursor: pointer;
    flex: none;
    transition: all 0.15s;

    &:hover {
      border-color: #f56c6c;
      color: #f56c6c;
      background: #fef0f0;
    }
  }

  &__empty {
    padding-top: 28px;
    text-align: center;
    font-size: 13px;
    color: #909399;
  }
}

.pg-dept-tree {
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

.pg-dept-node {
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

.pg-picker-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 1100px) {
  .pg-search__row {
    grid-template-columns: repeat(2, minmax(200px, 1fr));
  }
}

@media (max-width: 780px) {
  .pg-search__row {
    grid-template-columns: 1fr;
  }

  .pg-transfer {
    grid-template-columns: 1fr;

    &__panel {
      height: 300px;
    }
  }
}
</style>
