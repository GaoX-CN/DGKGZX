<template>
  <div class="pap-page">
    <div class="pap-body">
      <!-- 左侧：组织部门树 -->
      <aside class="pap-tree">
        <div class="pap-tree__title">组织部门</div>
        <el-radio-group v-model="scopeMode" size="small" class="pap-tree__scope">
          <el-radio-button label="all">包含下级</el-radio-button>
          <el-radio-button label="self">只看本层级</el-radio-button>
        </el-radio-group>
        <el-input
          v-model="treeKeyword"
          size="small"
          placeholder="搜索部门"
          clearable
          :prefix-icon="Search"
          class="pap-tree__search"
        />
        <div class="pap-tree__list">
          <el-tree
            ref="treeRef"
            :data="deptTree"
            node-key="id"
            :props="{ label: 'label', children: 'children' }"
            :filter-node-method="filterTreeNode"
            :expand-on-click-node="false"
            highlight-current
            @node-click="handleNodeClick"
          >
            <template #default="{ data }">
              <span class="pap-tree-node">
                <span class="pap-tree-node__label" :title="data.label">{{ data.label }}</span>
              </span>
            </template>
          </el-tree>
        </div>
      </aside>

      <!-- 右侧：人员通行权限列表 -->
      <section class="pap-main">
        <!-- 搜索栏 -->
        <el-form :model="query" inline class="pap-search">
          <el-form-item label="人员">
            <el-input v-model="query.keyword" placeholder="姓名 / 工号" clearable style="width: 160px" />
          </el-form-item>
          <el-form-item label="权限状态">
            <el-select v-model="query.permissionStatus" placeholder="全部" clearable style="width: 120px">
              <el-option label="全部开通" value="full" />
              <el-option label="部分开通" value="partial" />
              <el-option label="未开通" value="unopened" />
            </el-select>
          </el-form-item>
          <el-form-item label="审核状态">
            <el-select v-model="query.reviewStatus" placeholder="全部" clearable style="width: 120px">
              <el-option label="审核中" value="pending" />
              <el-option label="已驳回" value="rejected" />
              <el-option label="通过" value="approved" />
              <el-option label="无需审核" value="none" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
            <el-button :icon="Refresh" @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>

        <!-- 操作栏 -->
        <div class="pap-actions">
          <el-button type="primary" :disabled="!selectedRows.length" @click="openBatch">
            批量开通
          </el-button>
          <el-button :icon="Refresh" @click="handleRefresh">刷新</el-button>
          <span class="pap-actions__hint">
            未开通权限人员：<b class="pap-actions__hint-num">{{ unopenedScopeCount }}</b> 人
          </span>
        </div>

        <!-- 人员通行权限列表 -->
        <el-table
          ref="tableRef"
          :data="tableData"
          v-loading="loading"
          border
          stripe
          row-key="personKey"
          style="width: 100%"
          @sort-change="handleSortChange"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="44" align="center" fixed :selectable="isSelectable" />
          <el-table-column type="index" label="序号" width="56" align="center" />
          <el-table-column label="人员" width="120">
            <template #default="{ row }">
              <span class="pap-person">
                <span class="pap-person__name">{{ row.name }}</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="所属部门" width="132" show-overflow-tooltip>
            <template #default="{ row }">{{ row.dept }}</template>
          </el-table-column>
          <el-table-column label="可通行设备" width="128" align="center" prop="passableCount" sortable="custom">
            <template #default="{ row }">
              <span class="pap-passable">
                <span class="pap-passable__num" title="点击查看权限详情" @click="openDrawer(row, 'detail')">
                  {{ row.passableCount }}
                </span>
                <span class="pap-passable__total">/ {{ row.totalCount }} 台</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="权限状态" width="104" align="center">
            <template #default="{ row }">
              <el-tag size="small" effect="plain" :type="permissionTagType(row.permissionStatus)">
                {{ permissionLabel(row.permissionStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="审核状态" width="104" align="center">
            <template #default="{ row }">
              <el-tag
                v-if="row.reviewStatus"
                size="small"
                effect="plain"
                :type="reviewTagType(row.reviewStatus)"
              >
                {{ reviewLabel(row.reviewStatus) }}
              </el-tag>
              <span v-else class="pap-empty">—</span>
            </template>
          </el-table-column>
          <el-table-column label="有效期" width="188">
            <template #default="{ row }">
              <span v-if="row.validText !== '—'">{{ row.validText }}</span>
              <span v-else class="pap-empty">—</span>
            </template>
          </el-table-column>
          <el-table-column label="操作人" width="100">
            <template #default="{ row }">
              <span v-if="row.operator">{{ row.operator }}</span>
              <span v-else class="pap-empty">—</span>
            </template>
          </el-table-column>
          <el-table-column label="最近更新" width="150">
            <template #default="{ row }">
              <span v-if="row.updatedAt">{{ row.updatedAt }}</span>
              <span v-else class="pap-empty">—</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="210" fixed="right" align="center" class-name="pap-op-cell">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDrawer(row, 'detail')">详情</el-button>
              <el-button
                v-if="row.permissionStatus === 'unopened'"
                link
                type="primary"
                size="small"
                @click="openDrawer(row, 'open')"
              >
                开通
              </el-button>
              <template v-else>
                <el-button
                  v-if="row.reviewStatus === 'rejected'"
                  link
                  type="warning"
                  size="small"
                  :loading="resubmittingKey === row.personKey"
                  @click="resubmitReview(row)"
                >
                  重发审核
                </el-button>
                <el-button
                  link
                  type="primary"
                  size="small"
                  :loading="retryingKey === row.personKey"
                  @click="retryAccess(row)"
                >
                  重试
                </el-button>
                <el-button link type="danger" size="small" @click="closeAccess(row)">关闭权限</el-button>
              </template>
            </template>
          </el-table-column>
          <template #empty>
            <div class="pap-table-empty">{{ emptyHint }}</div>
          </template>
        </el-table>

        <!-- 分页 -->
        <div class="pap-pagination">
          <el-pagination
            v-model:current-page="page"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50]"
            :total="total"
            layout="total, sizes, prev, pager, next, jumper"
            @change="applyFilters"
          />
        </div>
      </section>
    </div>

    <!-- 详情 / 开通 -->
    <el-drawer
      v-model="drawerVisible"
      :title="drawerMode === 'open' ? '通行权限开通' : '通行权限详情'"
      direction="rtl"
      size="min(1040px, 100%)"
    >
      <template v-if="currentRow">
        <div class="pap-detail-head">
          <span class="pap-detail-head__name">{{ currentRow.name }}</span>
          <span class="pap-detail-head__no">{{ currentRow.employeeNo }}</span>
          <el-tag size="small" effect="plain" :type="permissionTagType(currentRow.permissionStatus)">
            {{ permissionLabel(currentRow.permissionStatus) }}
          </el-tag>
          <el-tag
            v-if="currentRow.reviewStatus"
            size="small"
            effect="plain"
            :type="reviewTagType(currentRow.reviewStatus)"
          >
            {{ reviewLabel(currentRow.reviewStatus) }}
          </el-tag>
        </div>

        <el-tabs v-model="detailTab" class="pap-detail-tabs">
          <!-- 权限详情：人员通行时间与逐台设备的审核、通行结果 -->
          <el-tab-pane label="权限详情" name="detail">
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="所属机构">{{ currentRow.orgPath }}</el-descriptions-item>
              <el-descriptions-item label="最近更新">
                {{ currentRow.updatedAt || '—' }}
              </el-descriptions-item>
              <el-descriptions-item label="操作人">{{ currentRow.operator || '—' }}</el-descriptions-item>
              <el-descriptions-item label="开通时间">{{ currentRow.openedAt || '—' }}</el-descriptions-item>
              <el-descriptions-item label="有效期">{{ currentRow.validText }}</el-descriptions-item>
              <el-descriptions-item label="开放周期">{{ currentRow.weekdayText }}</el-descriptions-item>
              <el-descriptions-item label="开放时段" :span="2">{{ currentRow.timeText }}</el-descriptions-item>
              <el-descriptions-item label="已绑定有效凭证" :span="2">
                <div class="pap-cred-tags">
                  <el-tag
                    v-for="cred in currentRow.credentials"
                    :key="`${cred.type}-${cred.no}`"
                    size="small"
                    effect="plain"
                    :type="cred.type === 'face' ? 'primary' : 'warning'"
                  >
                    {{ cred.type === 'face' ? '人脸' : '门禁卡' }}：{{ cred.no }}
                  </el-tag>
                  <span v-if="!currentRow.credentials.length" class="pap-empty">暂无有效凭证</span>
                </div>
              </el-descriptions-item>
            </el-descriptions>

            <div class="pap-summary">
              <template v-if="drawerMode === 'open'">
                <span v-if="currentRow.reviewRequiredCount" class="pap-summary__item pap-summary__item--review">
                  需审核 {{ currentRow.reviewRequiredCount }} 台
                </span>
                <span class="pap-summary__item pap-summary__item--free">
                  无需审核 {{ currentRow.totalCount - currentRow.reviewRequiredCount }} 台
                </span>
              </template>
              <template v-else>
                <span v-if="currentRow.pendingCount" class="pap-summary__item pap-summary__item--pending">
                  审核中 {{ currentRow.pendingCount }} 台
                </span>
                <span v-if="currentRow.rejectedCount" class="pap-summary__item pap-summary__item--reject">
                  已驳回 {{ currentRow.rejectedCount }} 台
                </span>
              </template>
            </div>

            <el-table
              :data="currentRow.gates"
              border
              stripe
              size="small"
              row-key="gateId"
            >
              <el-table-column type="expand">
                <template #default="{ row }">
                  <div class="pap-src">
                    <div class="pap-src__title">该设备的授权来源</div>
                    <el-table :data="row.sources" border size="small">
                      <el-table-column label="来源类型" width="86" align="center">
                        <template #default="{ row: source }">
                          <el-tag size="small" effect="plain" :type="sourceTagType(source.kind)">
                            {{ sourceLabel(source.kind) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column label="来源对象" min-width="180" show-overflow-tooltip>
                        <template #default="{ row: source }">{{ source.target }}</template>
                      </el-table-column>
                      <el-table-column label="门禁组" width="130" show-overflow-tooltip>
                        <template #default="{ row: source }">{{ source.groupName }}</template>
                      </el-table-column>
                    </el-table>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="门禁设备" min-width="230" show-overflow-tooltip>
                <template #default="{ row }">{{ row.gateName }}</template>
              </el-table-column>
              <el-table-column label="门禁位置" min-width="170" show-overflow-tooltip>
                <template #default="{ row }">{{ row.gatePos }}</template>
              </el-table-column>
              <el-table-column label="审核状态" width="104" align="center">
                <template #default="{ row }">
                  <el-tag size="small" effect="plain" :type="gateReviewTagType(row.review)">
                    {{ gateReviewLabel(row.review) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="当前状态" width="104" align="center">
                <template #default="{ row }">
                  <el-tag size="small" effect="plain" :type="row.passable ? 'success' : 'info'">
                    {{ row.passable ? '可通行' : '不可通行' }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- 审核详情：以示意图占位，实际开发时嵌入审核引擎的审批单据详情页 -->
          <el-tab-pane label="审核详情" name="audit">
            <div class="pap-audit">
              <img class="pap-audit__img" src="/engine/plan-audit.png" alt="审核详情" />
            </div>
          </el-tab-pane>
        </el-tabs>

        <div v-if="drawerMode === 'open'" class="pap-open">
          <div class="pap-open__title">开通信息</div>
          <el-alert
            :title="preOpenConfirmText(currentRow)"
            :type="currentRow.reviewRequiredCount ? 'warning' : 'success'"
            :closable="false"
            show-icon
            class="pap-open__alert"
          />
          <el-form label-width="96px">
            <el-form-item label="有效期" required>
              <el-radio-group v-model="singleForm.validMode">
                <el-radio label="forever">永久</el-radio>
                <el-radio label="range">指定起止日期</el-radio>
              </el-radio-group>
              <el-date-picker
                v-if="singleForm.validMode === 'range'"
                v-model="singleForm.dates"
                type="daterange"
                value-format="YYYY-MM-DD"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                style="width: 100%; margin-top: 8px"
              />
            </el-form-item>
            <el-form-item label="开放周期" required>
              <el-checkbox-group v-model="singleForm.weekdays">
                <el-checkbox v-for="(day, index) in WEEKDAY_OPTIONS" :key="day" :label="index + 1">
                  {{ day }}
                </el-checkbox>
              </el-checkbox-group>
              <div style="width: 100%">
                <el-button link type="primary" @click="setWeekdays(singleForm, 'workday')">工作日</el-button>
                <el-button link type="primary" @click="setWeekdays(singleForm, 'everyday')">每天</el-button>
              </div>
            </el-form-item>
            <el-form-item label="开放时段" required>
              <div class="pap-slot-list">
                <div v-for="(slot, index) in singleForm.slots" :key="index" class="pap-slot">
                  <el-time-picker
                    v-model="slot.start"
                    format="HH:mm"
                    value-format="HH:mm"
                    placeholder="开始时间"
                    style="width: 130px"
                  />
                  <span>至</span>
                  <el-time-picker
                    v-model="slot.end"
                    format="HH:mm"
                    value-format="HH:mm"
                    placeholder="结束时间"
                    style="width: 130px"
                  />
                  <el-button
                    link
                    type="danger"
                    :disabled="singleForm.slots.length <= 1"
                    @click="removeSlot(singleForm, index)"
                  >
                    删除
                  </el-button>
                </div>
                <div>
                  <el-button
                    link
                    type="primary"
                    :disabled="singleForm.slots.length >= MAX_SLOTS"
                    @click="addSlot(singleForm)"
                  >
                    添加时段
                  </el-button>
                </div>
              </div>
            </el-form-item>
          </el-form>
        </div>
      </template>
      <template #footer>
        <el-button @click="drawerVisible = false">
          {{ drawerMode === 'open' ? '取消' : '关闭' }}
        </el-button>
        <el-button v-if="drawerMode === 'open'" type="primary" @click="submitSingle">确认开通</el-button>
      </template>
    </el-drawer>

    <!-- 批量开通 -->
    <el-dialog
      v-model="batchVisible"
      title="批量开通"
      width="760px"
      :close-on-click-modal="false"
    >
      <el-table :data="selectedRows" border size="small" max-height="240">
        <el-table-column type="index" label="序号" width="56" align="center" />
        <el-table-column label="人员" min-width="150">
          <template #default="{ row }">
            <span class="pap-person">
              <span class="pap-person__name">{{ row.name }}</span>
              <span class="pap-person__no">（{{ row.employeeNo }}）</span>
            </span>
          </template>
        </el-table-column>
        <el-table-column label="所属部门" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dept }}</template>
        </el-table-column>
        <el-table-column label="关联门禁设备" width="120" align="center">
          <template #default="{ row }">{{ row.totalCount }} 台</template>
        </el-table-column>
        <el-table-column label="需审核 / 无需审核" width="150" align="center">
          <template #default="{ row }">
            <span v-if="row.reviewRequiredCount" class="pap-batch-review">
              <b>{{ row.reviewRequiredCount }}</b> / {{ row.totalCount - row.reviewRequiredCount }} 台
            </span>
            <span v-else class="pap-empty">0 / {{ row.totalCount }} 台</span>
          </template>
        </el-table-column>
      </el-table>

      <el-form label-width="96px" class="pap-batch-form">
        <el-form-item label="有效期" required>
          <el-radio-group v-model="batchForm.validMode">
            <el-radio label="forever">永久</el-radio>
            <el-radio label="range">指定起止日期</el-radio>
          </el-radio-group>
          <el-date-picker
            v-if="batchForm.validMode === 'range'"
            v-model="batchForm.dates"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 100%; margin-top: 8px"
          />
        </el-form-item>
        <el-form-item label="开放周期" required>
          <el-checkbox-group v-model="batchForm.weekdays">
            <el-checkbox v-for="(day, index) in WEEKDAY_OPTIONS" :key="day" :label="index + 1">
              {{ day }}
            </el-checkbox>
          </el-checkbox-group>
          <div style="width: 100%">
            <el-button link type="primary" @click="setWeekdays(batchForm, 'workday')">工作日</el-button>
            <el-button link type="primary" @click="setWeekdays(batchForm, 'everyday')">每天</el-button>
          </div>
        </el-form-item>
        <el-form-item label="开放时段" required>
          <div class="pap-slot-list">
            <div v-for="(slot, index) in batchForm.slots" :key="index" class="pap-slot">
              <el-time-picker
                v-model="slot.start"
                format="HH:mm"
                value-format="HH:mm"
                placeholder="开始时间"
                style="width: 130px"
              />
              <span>至</span>
              <el-time-picker
                v-model="slot.end"
                format="HH:mm"
                value-format="HH:mm"
                placeholder="结束时间"
                style="width: 130px"
              />
              <el-button
                link
                type="danger"
                :disabled="batchForm.slots.length <= 1"
                @click="removeSlot(batchForm, index)"
              >
                删除
              </el-button>
            </div>
            <div>
              <el-button
                link
                type="primary"
                :disabled="batchForm.slots.length >= MAX_SLOTS"
                @click="addSlot(batchForm)"
              >
                添加时段
              </el-button>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="batchVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBatch">确认开通</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
/**
 * 通行权限开通（人员视角）
 *
 * 权限状态按可通行范围表达开通结果，审核状态表达该人员名下设备的审核结论。
 */
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { Search, Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deptGroupsByOrg, gateMap, personMap } from '@/data/accessControlData'
import {
  closeAccessFor,
  deviceIdsOf,
  gateNeedsReview,
  openAccessFor,
  outcomeOf,
  personAccess,
  personKeysWithDevices,
  resubmitReviewFor,
  retryAccessFor,
  activeCredentialsOf,
  sourcesOfGate,
} from '@/data/accessFlowState'
import type {
  AccessSetting,
  Credential,
  GateReviewState,
  GrantSource,
  TimeRange,
  Weekday,
} from '@/data/accessFlowState'

/* ---------------- 类型 ---------------- */
/** 权限状态：按可通行范围表达开通结果 */
type PermissionStatus = 'full' | 'partial' | 'unopened'
/** 审核状态：该人员名下设备的审核结论 */
type ReviewStatus = 'none' | 'pending' | 'approved' | 'rejected'
type ValidMode = 'forever' | 'range'
type SortProp = '' | 'passableCount'
type ScopeMode = 'self' | 'all'
type TreeNodeLevel = 'org' | 'dept' | 'team'
type DrawerMode = 'detail' | 'open'

interface DeptTreeNode {
  id: string
  label: string
  level: TreeNodeLevel
  org: string
  dept: string
  team: string
  selfTotal: number
  selfUnopened: number
  allTotal: number
  allUnopened: number
  children?: DeptTreeNode[]
}

interface TimeSlot {
  start: string
  end: string
}

/** 设备审核状态展示：未开通人员按是否命中审核规则预判，已开通人员按实际审核结论 */
type GateReviewView = GateReviewState | 'needsReview'

interface GateView {
  gateId: string
  /** 该设备是否命中启用中的审核规则 */
  needsReview: boolean
  /** 展示用的审核状态，未开通时为 needsReview 或 none */
  review: GateReviewView
  sources: GrantSource[]
  gateName: string
  gatePos: string
  /** 通过或无需审核且已开通才可通行 */
  passable: boolean
}

interface PermissionRow {
  personKey: string
  name: string
  employeeNo: string
  org: string
  dept: string
  team: string
  orgPath: string
  credentials: Credential[]
  gates: GateView[]
  totalCount: number
  passableCount: number
  /** 未开通时用于预告：命中启用中审核规则、开通后需审核的设备数 */
  reviewRequiredCount: number
  pendingCount: number
  rejectedCount: number
  permissionStatus: PermissionStatus
  reviewStatus: '' | ReviewStatus
  validText: string
  weekdayText: string
  timeText: string
  operator: string
  openedAt: string
  updatedAt: string
}

interface AccessForm {
  validMode: ValidMode
  dates: string[]
  weekdays: Weekday[]
  slots: TimeSlot[]
}

/* ---------------- 字典 ---------------- */
const WEEKDAY_OPTIONS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
/** 当前登录的园区通行管理员 */
const OPERATOR = '黄志明'

/* ---------------- 派生与文案 ---------------- */
const WEEKDAY_LABEL = ['一', '二', '三', '四', '五', '六', '日']

function weekdaysText(days: Weekday[]): string {
  const list = [...new Set(days)].sort((a, b) => a - b)
  if (list.length === 0) return '—'
  return list.map(day => `周${WEEKDAY_LABEL[day - 1]}`).join('、')
}

function accessValidText(access: AccessSetting | null): string {
  if (!access) return '—'
  if (access.validMode === 'forever') return '永久'
  return `${access.validStart} 至 ${access.validEnd}`
}

function accessTimeText(access: AccessSetting | null): string {
  if (!access || !access.slots.length) return '—'
  return access.slots.map(slot => `${slot[0]}-${slot[1]}`).join('、')
}

function gatePositionText(gateId: string): string {
  const point = gateMap.get(gateId)
  if (!point) return '—'
  const parts = [point.building, point.floor, point.area]
    .map(part => (part || '').trim())
    .filter(part => part && part !== '—')
    .filter((part, index, list) => index === 0 || part !== list[index - 1])
  return parts.join('·') || '—'
}

function toGateView(personKey: string, gateId: string, opened: boolean): GateView {
  const outcome = outcomeOf(personKey, gateId)
  const gatePoint = gateMap.get(gateId)
  const needsReview = gateNeedsReview(personKey, gateId)
  const reviewPassed = outcome.review === 'none' || outcome.review === 'approved'
  // 未开通人员尚无实际审核结论，按是否命中审核规则预判「需审核 / 无需审核」，
  // 避免开通前全部显示无需审核、确认后却又冒出审核单。
  const review: GateReviewView = opened ? outcome.review : needsReview ? 'needsReview' : 'none'
  return {
    gateId,
    needsReview,
    review,
    sources: sourcesOfGate(personKey, gateId),
    gateName: gatePoint?.name || gateId,
    gatePos: gatePositionText(gateId),
    passable: opened && reviewPassed,
  }
}

function toRow(personKey: string): PermissionRow {
  const person = personMap.get(personKey)
  const state = personAccess.get(personKey)
  const opened = Boolean(state)
  const access = state?.access || null
  const gates = deviceIdsOf(personKey).map(gateId => toGateView(personKey, gateId, opened))
  const passableCount = gates.filter(item => item.passable).length
  const reviewRequiredCount = gates.filter(item => item.needsReview).length
  const pendingCount = gates.filter(item => item.review === 'pending').length
  const rejectedCount = gates.filter(item => item.review === 'rejected').length
  const approvedCount = gates.filter(item => item.review === 'approved').length

  let permissionStatus: PermissionStatus = 'unopened'
  if (opened) permissionStatus = passableCount === gates.length ? 'full' : 'partial'

  let reviewStatus: '' | ReviewStatus = ''
  if (opened) {
    if (pendingCount > 0) reviewStatus = 'pending'
    else if (rejectedCount > 0) reviewStatus = 'rejected'
    else if (approvedCount > 0) reviewStatus = 'approved'
    else reviewStatus = 'none'
  }

  return {
    personKey,
    name: person?.name || personKey,
    employeeNo: person?.employeeNo || '—',
    org: person?.org || '—',
    dept: person?.dept || '—',
    team: person?.team || '',
    orgPath: [person?.org, person?.dept, person?.team].filter(Boolean).join('/') || '—',
    credentials: activeCredentialsOf(personKey),
    gates,
    totalCount: gates.length,
    passableCount,
    reviewRequiredCount,
    pendingCount,
    rejectedCount,
    permissionStatus,
    reviewStatus,
    validText: accessValidText(access),
    weekdayText: access ? weekdaysText(access.weekdays) : '—',
    timeText: accessTimeText(access),
    operator: state?.operator || '',
    openedAt: state?.openedAt || '',
    updatedAt: state?.updatedAt || '',
  }
}

const allRows = computed<PermissionRow[]>(() => personKeysWithDevices().map(toRow))

function permissionLabel(status: PermissionStatus): string {
  if (status === 'full') return '全部开通'
  if (status === 'partial') return '部分开通'
  return '未开通'
}

function permissionTagType(status: PermissionStatus): 'success' | 'warning' | 'info' {
  if (status === 'full') return 'success'
  if (status === 'partial') return 'warning'
  return 'info'
}

function reviewLabel(status: ReviewStatus): string {
  if (status === 'pending') return '审核中'
  if (status === 'rejected') return '已驳回'
  if (status === 'approved') return '通过'
  return '无需审核'
}

function reviewTagType(status: ReviewStatus): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'approved') return 'success'
  if (status === 'pending') return 'warning'
  if (status === 'rejected') return 'danger'
  return 'info'
}

/** 设备级审核状态文案：未开通人员为「需审核 / 无需审核」，已开通人员为实际结论 */
function gateReviewLabel(status: GateReviewView): string {
  if (status === 'needsReview') return '需审核'
  if (status === 'pending') return '审核中'
  if (status === 'rejected') return '已驳回'
  if (status === 'approved') return '已通过'
  return '无需审核'
}

function gateReviewTagType(status: GateReviewView): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'approved') return 'success'
  if (status === 'pending' || status === 'needsReview') return 'warning'
  if (status === 'rejected') return 'danger'
  return 'info'
}

function sourceLabel(kind: GrantSource['kind']): string {
  if (kind === 'person') return '个人'
  if (kind === 'department') return '部门'
  return '人员组'
}

function sourceTagType(kind: GrantSource['kind']): 'success' | 'warning' | 'info' {
  if (kind === 'person') return 'success'
  if (kind === 'department') return 'warning'
  return 'info'
}

/* ---------------- 组织部门树（左侧） ---------------- */
const scopeMode = ref<ScopeMode>('all')
const treeKeyword = ref('')
const selectedNodeId = ref('')
const treeRef = ref<{ filter: (value: string) => void; setCurrentKey: (key: string) => void }>()

const deptTree = computed<DeptTreeNode[]>(() => {
  const counter = new Map<string, { total: number; unopened: number }>()
  const bump = (key: string, unopened: boolean) => {
    const current = counter.get(key) || { total: 0, unopened: 0 }
    current.total += 1
    if (unopened) current.unopened += 1
    counter.set(key, current)
  }

  allRows.value.forEach(row => {
    if (row.org === '—') return
    const unopened = row.permissionStatus === 'unopened'
    const deptKey = `${row.org}/${row.dept}`
    bump(`org:${row.org}`, unopened)
    bump(`dept:${deptKey}`, unopened)
    if (row.team) bump(`team:${deptKey}/${row.team}`, unopened)
    else bump(`deptSelf:${deptKey}`, unopened)
  })

  const pick = (key: string) => counter.get(key) || { total: 0, unopened: 0 }

  return deptGroupsByOrg
    .filter(group => pick(`org:${group.org}`).total > 0)
    .map<DeptTreeNode>(group => {
      const children = group.items
        .filter(dept => pick(`dept:${dept.key}`).total > 0)
        .map<DeptTreeNode>(dept => {
          const deptAll = pick(`dept:${dept.key}`)
          const deptSelf = pick(`deptSelf:${dept.key}`)
          return {
            id: `dept:${dept.key}`,
            label: dept.dept,
            level: 'dept',
            org: dept.org,
            dept: dept.dept,
            team: '',
            selfTotal: deptSelf.total,
            selfUnopened: deptSelf.unopened,
            allTotal: deptAll.total,
            allUnopened: deptAll.unopened,
            children: dept.teams
              .map(team => ({ key: `${dept.key}/${team}`, team }))
              .filter(item => pick(`team:${item.key}`).total > 0)
              .map<DeptTreeNode>(item => {
                const teamCount = pick(`team:${item.key}`)
                return {
                  id: `team:${item.key}`,
                  label: item.team,
                  level: 'team',
                  org: dept.org,
                  dept: dept.dept,
                  team: item.team,
                  selfTotal: teamCount.total,
                  selfUnopened: teamCount.unopened,
                  allTotal: teamCount.total,
                  allUnopened: teamCount.unopened,
                }
              }),
          }
        })
      const orgAll = pick(`org:${group.org}`)
      return {
        id: `org:${group.org}`,
        label: group.org,
        level: 'org',
        org: group.org,
        dept: '',
        team: '',
        selfTotal: 0,
        selfUnopened: 0,
        allTotal: orgAll.total,
        allUnopened: orgAll.unopened,
        children,
      }
    })
})

function findTreeNode(nodes: DeptTreeNode[], id: string): DeptTreeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    const hit = node.children ? findTreeNode(node.children, id) : undefined
    if (hit) return hit
  }
  return undefined
}

const selectedNode = computed(() => findTreeNode(deptTree.value, selectedNodeId.value))

function filterTreeNode(value: string, node: DeptTreeNode): boolean {
  return !value || node.label.includes(value)
}

function handleNodeClick(node: DeptTreeNode) {
  selectedNodeId.value = node.id
  page.value = 1
  applyFilters()
}

function matchSelectedNode(row: PermissionRow): boolean {
  const id = selectedNodeId.value
  if (!id) return true
  const level = id.slice(0, id.indexOf(':'))
  const path = id.slice(id.indexOf(':') + 1)
  if (level === 'team') return `${row.org}/${row.dept}/${row.team}` === path
  if (level === 'dept') {
    if (`${row.org}/${row.dept}` !== path) return false
    return scopeMode.value === 'all' || !row.team
  }
  if (row.org !== path) return false
  return scopeMode.value === 'all' || !row.dept
}

const unopenedScopeCount = computed(
  () => allRows.value.filter(row => matchSelectedNode(row) && row.permissionStatus === 'unopened').length
)

const emptyHint = computed(() => {
  const node = selectedNode.value
  if (node && scopeMode.value === 'self') {
    if (node.level === 'org') {
      return `「${node.label}」下没有机构直属人员，切换为「包含下级」可查看该机构全部人员`
    }
    if (node.level === 'dept') {
      return `「${node.label}」下没有部门直属人员，切换为「包含下级」可查看其下级班组人员`
    }
  }
  return '没有符合条件的人员'
})

/* ---------------- 列表状态 ---------------- */
const query = reactive({
  keyword: '',
  permissionStatus: '' as '' | PermissionStatus,
  reviewStatus: '' as '' | ReviewStatus,
})

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)
const tableData = ref<PermissionRow[]>([])
const sortProp = ref<SortProp>('')
const sortOrder = ref<'ascending' | 'descending' | null>(null)
const selectedRows = ref<PermissionRow[]>([])
const tableRef = ref<{ clearSelection: () => void }>()

function isSelectable(row: PermissionRow): boolean {
  return row.permissionStatus === 'unopened'
}

function handleSelectionChange(rows: PermissionRow[]) {
  selectedRows.value = rows
}

function applyFilters() {
  const keyword = query.keyword.trim()
  const rows = allRows.value
    .filter(row => {
      const matchedKeyword =
        !keyword || row.name.includes(keyword) || row.employeeNo.toLowerCase().includes(keyword.toLowerCase())
      const matchedNode = matchSelectedNode(row)
      const matchedPermission = !query.permissionStatus || row.permissionStatus === query.permissionStatus
      const matchedReview = !query.reviewStatus || row.reviewStatus === query.reviewStatus
      return matchedKeyword && matchedNode && matchedPermission && matchedReview
    })
    .slice()

  if (sortProp.value === 'passableCount' && sortOrder.value) {
    rows.sort((a, b) => {
      const diff = a.passableCount - b.passableCount
      return sortOrder.value === 'ascending' ? diff : -diff
    })
  }

  total.value = rows.length
  const start = (page.value - 1) * pageSize.value
  tableData.value = rows.slice(start, start + pageSize.value)
}

function handleSortChange({ prop, order }: { prop: string; order: 'ascending' | 'descending' | null }) {
  sortProp.value = (prop as SortProp) || ''
  sortOrder.value = order
  applyFilters()
}

function handleSearch() {
  loading.value = true
  page.value = 1
  applyFilters()
  window.setTimeout(() => {
    loading.value = false
    ElMessage.success(`查询完成，共 ${total.value} 人`)
  }, 200)
}

function selectDefaultNode() {
  const firstOrg = deptTree.value[0]
  selectedNodeId.value = firstOrg ? firstOrg.id : ''
  nextTick(() => {
    if (selectedNodeId.value) treeRef.value?.setCurrentKey(selectedNodeId.value)
  })
}

function handleReset() {
  query.keyword = ''
  query.permissionStatus = ''
  query.reviewStatus = ''
  page.value = 1
  sortProp.value = ''
  sortOrder.value = null
  scopeMode.value = 'all'
  selectDefaultNode()
  applyFilters()
}

function handleRefresh() {
  loading.value = true
  window.setTimeout(() => {
    applyFilters()
    loading.value = false
    ElMessage.success('已刷新为最新权限')
  }, 200)
}

/* ---------------- 详情 / 开通 ---------------- */
const drawerVisible = ref(false)
const drawerMode = ref<DrawerMode>('detail')
const currentRow = ref<PermissionRow | null>(null)

/** 详情抽屉页签：权限详情 / 审核详情 */
type DetailTab = 'detail' | 'audit'
const detailTab = ref<DetailTab>('detail')

/** 开放时段最多 3 段 */
const MAX_SLOTS = 3

function emptyForm(): AccessForm {
  return {
    validMode: 'forever',
    dates: [],
    weekdays: [1, 2, 3, 4, 5],
    slots: [{ start: '08:00', end: '18:00' }],
  }
}

const singleForm = reactive<AccessForm>(emptyForm())
const batchForm = reactive<AccessForm>(emptyForm())

function resetForm(target: AccessForm) {
  Object.assign(target, emptyForm())
}

function setWeekdays(target: AccessForm, mode: 'workday' | 'everyday') {
  target.weekdays = mode === 'workday' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 7]
}

function addSlot(target: AccessForm) {
  if (target.slots.length >= MAX_SLOTS) return
  target.slots.push({ start: '08:00', end: '18:00' })
}

function removeSlot(target: AccessForm, index: number) {
  if (target.slots.length <= 1) return
  target.slots.splice(index, 1)
}

function openDrawer(row: PermissionRow, mode: DrawerMode) {
  currentRow.value = row
  drawerMode.value = mode
  detailTab.value = 'detail'
  if (mode === 'open') resetForm(singleForm)
  drawerVisible.value = true
}

function formError(target: AccessForm): string {
  if (target.validMode === 'range' && (!target.dates || target.dates.length !== 2)) {
    return '请选择有效期起止日期'
  }
  if (!target.weekdays.length) return '请选择开放周期'
  if (!target.slots.length) return '请填写开放时段'
  for (const slot of target.slots) {
    if (!slot.start || !slot.end) return '请填写完整的开放时段'
    if (slot.start >= slot.end) return '开放时段的结束时间需晚于开始时间'
  }
  return ''
}

/** 开通：一套时间作用于该人员全部关联设备，命中审核规则的设备暂缓并进入审核单 */
function openAccess(personKeys: string[], form: AccessForm) {
  const access: AccessSetting = {
    validMode: form.validMode,
    validStart: form.validMode === 'range' ? form.dates[0] : '',
    validEnd: form.validMode === 'range' ? form.dates[1] : '',
    weekdays: [...form.weekdays].sort((a, b) => a - b),
    slots: form.slots.map(slot => [slot.start, slot.end] as TimeRange),
  }

  const result = openAccessFor(personKeys, access, OPERATOR)
  applyFilters()
  selectedRows.value = []
  tableRef.value?.clearSelection()
  return result
}

function openResultText(base: string, pendingGates: number): string {
  return pendingGates > 0 ? `${base}，其中 ${pendingGates} 个门禁点位需审核，已提交审核` : base
}

/** 开通前的二次提示：让用户在确认前就知道哪些门禁要审核、哪些直接生效 */
function preOpenConfirmText(row: PermissionRow): string {
  const free = row.totalCount - row.reviewRequiredCount
  if (!row.reviewRequiredCount) {
    return `「${row.name}」名下 ${row.totalCount} 个门禁点位均无需审核，确认开通后将直接下发。`
  }
  return `「${row.name}」名下共 ${row.totalCount} 个门禁点位：无需审核 ${free} 个，确认开通后直接下发；需审核 ${row.reviewRequiredCount} 个，将暂缓下发并提交审核，审核通过后方可通行。`
}

/** 关闭权限：仅单人，二次确认后清空该人员通行时间 */
function closeAccess(row: PermissionRow) {
  ElMessageBox.confirm(`确认关闭「${row.name}」的通行权限？`, '关闭权限', {
    type: 'warning',
    confirmButtonText: '确认关闭',
    cancelButtonText: '取消',
  })
    .then(() => {
      closeAccessFor(row.personKey, OPERATOR)
      applyFilters()
      ElMessage.success(`已关闭 ${row.name} 的通行权限`)
    })
    .catch(() => {})
}

/* ---------------- 重试与重发审核 ---------------- */
/** 正在重试 / 重发审核的人员，行内按钮以此显示 loading，避免重复点击 */
const retryingKey = ref('')
const resubmittingKey = ref('')

/**
 * 重试：程序判断或下发环节出错时的手工补偿。
 * 按该人员当前的通行时间与最新设备范围再下发一次，不改动通行时间，也不重复生成审核单。
 */
function retryAccess(row: PermissionRow) {
  if (retryingKey.value) return
  const blocked = row.totalCount - row.pendingCount - row.rejectedCount
  // 全部设备都在审核中或已驳回时没有可下发点位，直接提示，不再弹出无意义的确认框
  if (!blocked) {
    ElMessage.warning(`「${row.name}」名下设备均在审核中或已驳回，没有可下发的门禁点位`)
    return
  }

  ElMessageBox.confirm(
    row.pendingCount + row.rejectedCount > 0
      ? `将按当前通行时间，为「${row.name}」重新下发 ${blocked} 个门禁点位；审核中与已驳回的设备（共 ${
          row.pendingCount + row.rejectedCount
        } 个）本次仍不下发。确认重试？`
      : `将按当前通行时间，为「${row.name}」重新下发全部 ${blocked} 个门禁点位。确认重试？`,
    '重试下发',
    {
      type: 'warning',
      confirmButtonText: '确认重试',
      cancelButtonText: '取消',
    }
  )
    .then(() => {
      retryingKey.value = row.personKey
      window.setTimeout(() => {
        const result = retryAccessFor(row.personKey, OPERATOR)
        retryingKey.value = ''
        applyFilters()
        if (!result.ok) {
          ElMessage.warning(result.reason)
          return
        }
        ElMessage.success(
          result.skippedGates > 0
            ? `已重新下发 ${result.dispatchedGates} 个门禁点位，另有 ${result.skippedGates} 个设备处于审核中或已驳回，本次跳过`
            : `已重新下发 ${result.dispatchedGates} 个门禁点位`
        )
      }, 400)
    })
    .catch(() => {})
}

/**
 * 重发审核：仅审核状态为已驳回的人员可用。
 * 把仍命中启用中审核规则的已驳回设备重新提交，原驳回结论保留为历史。
 */
function resubmitReview(row: PermissionRow) {
  if (resubmittingKey.value) return
  const rejected = row.gates.filter(gate => gate.review === 'rejected')
  if (!rejected.length) {
    ElMessage.warning(`「${row.name}」名下没有已驳回的门禁点位，无法重发审核`)
    return
  }

  ElMessageBox.confirm(
    `将把「${row.name}」已驳回的 ${rejected.length} 个门禁点位重新提交审核，原驳回结论保留为历史记录。确认重发？`,
    '重发审核',
    {
      type: 'warning',
      confirmButtonText: '确认重发',
      cancelButtonText: '取消',
    }
  )
    .then(() => {
      resubmittingKey.value = row.personKey
      window.setTimeout(() => {
        const result = resubmitReviewFor(row.personKey, OPERATOR)
        resubmittingKey.value = ''
        applyFilters()
        if (!result.ok) {
          ElMessage.warning(result.reason)
          return
        }
        ElMessage.success(`已重新提交 ${result.gateCount} 个门禁点位，现进入审核中`)
      }, 400)
    })
    .catch(() => {})
}

function submitSingle() {
  const row = currentRow.value
  if (!row) return
  const error = formError(singleForm)
  if (error) {
    ElMessage.warning(error)
    return
  }
  const result = openAccess([row.personKey], singleForm)
  drawerVisible.value = false
  ElMessage.success(openResultText(`已为 ${row.name} 开通通行权限`, result.pendingGates))
}

/* ---------------- 批量开通 ---------------- */
const batchVisible = ref(false)

function openBatch() {
  if (!selectedRows.value.length) return
  resetForm(batchForm)
  batchVisible.value = true
}

function submitBatch() {
  const error = formError(batchForm)
  if (error) {
    ElMessage.warning(error)
    return
  }
  const count = selectedRows.value.length
  const result = openAccess(selectedRows.value.map(row => row.personKey), batchForm)
  batchVisible.value = false
  ElMessage.success(openResultText(`已为 ${count} 人批量开通通行权限`, result.pendingGates))
}

/* ---------------- 初始化 ---------------- */
watch(treeKeyword, value => {
  treeRef.value?.filter(value.trim())
})

watch(scopeMode, () => {
  page.value = 1
  applyFilters()
})

onMounted(() => {
  selectDefaultNode()
  applyFilters()
})
</script>

<style scoped lang="scss">
.pap-page {
  max-width: 1560px;
  padding: 20px;
}

.pap-body {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.pap-tree {
  flex: 0 0 248px;
  width: 248px;
  padding: 10px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fafbfc;

  &__title {
    margin-bottom: 8px;
    font-size: 13px;
    font-weight: 500;
    color: #303133;
  }

  &__scope {
    display: flex;
    margin-bottom: 8px;

    :deep(.el-radio-button__inner) {
      padding: 5px 9px;
      font-size: 12px;
    }
  }

  &__search {
    margin-bottom: 8px;
  }

  &__list {
    max-height: 620px;
    overflow: auto;
  }
}

.pap-main {
  flex: 1;
  min-width: 0;
}

.pap-tree-node {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding-right: 6px;
  font-size: 13px;

  &__label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.pap-person {
  &__name {
    color: #303133;
  }

  &__no {
    font-size: 12px;
    color: #909399;
  }
}

.pap-table-empty {
  padding: 18px 0;
  font-size: 13px;
  color: #909399;
}

.pap-search {
  padding: 16px 16px 0;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fff;
}

.pap-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 0;

  &__hint {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 12px;
    background: #fdf6ec;
    font-size: 12px;
    line-height: 18px;
    color: #b88230;
  }

  &__hint-num {
    margin: 0 2px;
    font-size: 13px;
    font-weight: 600;
    color: #e6a23c;
  }
}

.pap-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}

.pap-passable {
  font-size: 13px;
  color: #606266;

  &__num {
    color: #409eff;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }

  &__total {
    margin-left: 2px;
  }
}

.pap-empty {
  font-size: 13px;
  color: #c0c4cc;
}

.pap-detail-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 12px;

  &__name {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  &__no {
    font-size: 13px;
    color: #909399;
  }
}

.pap-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 14px 0 10px;

  &__item {
    padding: 2px 10px;
    border-radius: 12px;
    font-size: 12px;
    line-height: 20px;
  }

  &__item--pending {
    color: #b88230;
    background: #fdf6ec;
  }

  &__item--reject {
    color: #c45656;
    background: #fef0f0;
  }

  &__item--review {
    color: #b88230;
    background: #fdf6ec;
  }

  &__item--free {
    color: #529b2e;
    background: #f0f9eb;
  }
}

.pap-batch-review {
  font-size: 13px;
  color: #b88230;

  b {
    font-weight: 600;
  }
}

.pap-src {
  padding: 10px 14px 14px 46px;
  background: #fafafa;

  &__title {
    margin-bottom: 8px;
    font-size: 13px;
    font-weight: 600;
    color: #303133;
  }
}

/* 详情抽屉页签：与报修管理详情一致的页签式布局 */
.pap-detail-tabs :deep(.el-tabs__header) {
  margin-bottom: 12px;
}

.pap-audit {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
  background: #fff;

  &__img {
    display: block;
    width: 100%;
    height: auto;
  }
}

.pap-open {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;

  &__title {
    margin-bottom: 14px;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }

  &__alert {
    margin-bottom: 14px;
  }
}

.pap-slot-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.pap-slot {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #606266;
}

.pap-batch-form {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}

.pap-cred-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* 操作列最多同时出现 详情 / 重发审核 / 重试 / 关闭权限 四个文字按钮，收紧间距避免换行 */
.pap-page :deep(.pap-op-cell) {
  padding-right: 4px;
  padding-left: 4px;

  .el-button {
    padding: 0;
  }

  .el-button + .el-button {
    margin-left: 7px;
  }
}
</style>
