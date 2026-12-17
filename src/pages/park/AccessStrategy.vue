<template>
  <div class="as-page">
    <div class="as-card">
      <!-- 搜索栏 -->
      <div class="as-search">
        <div class="as-search__row as-search__row--first">
          <div class="as-field">
            <span class="as-field__label">门禁组名称</span>
            <el-input
              v-model="query.groupName"
              placeholder="请输入"
              clearable
              class="as-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="as-field">
            <span class="as-field__label">门禁组设备</span>
            <el-input
              v-model="query.deviceName"
              placeholder="请输入"
              clearable
              class="as-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="as-field">
            <span class="as-field__label">创建人</span>
            <el-input
              v-model="query.creator"
              placeholder="请输入"
              clearable
              class="as-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
        </div>

        <div class="as-search__row as-search__row--second">
          <div class="as-field as-field--daterange">
            <span class="as-field__label">创建时间</span>
            <el-date-picker
              v-model="query.createdRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              clearable
              class="as-field__datepicker"
            />
          </div>
          <div class="as-field as-field--select">
            <span class="as-field__label">园区</span>
            <el-select
              v-model="query.park"
              placeholder="请选择"
              clearable
              class="as-field__select"
            >
              <el-option
                v-for="item in parkOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
          <div class="as-search__btns">
            <el-button type="primary" plain @click="handleSearch">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
        </div>
      </div>

      <!-- 操作栏 -->
      <div class="as-actions">
        <el-button type="primary" plain :icon="Plus" @click="openCreate">新增</el-button>
        <el-button type="danger" plain :icon="Delete" @click="handleBatchDelete">批量删除</el-button>
        <span class="as-actions__selected">已选{{ selectedRows.length }}项</span>
        <el-button link type="primary" class="as-actions__clear" @click="clearSelection">清空</el-button>
      </div>

      <!-- 门禁策略列表 -->
      <div class="as-table-wrap">
        <el-table
          ref="tableRef"
          :data="pagedData"
          row-key="id"
          style="width: 100%"
          class="as-table"
          @selection-change="onSelectionChange"
        >
          <el-table-column type="selection" width="48" align="center" reserve-selection />
          <el-table-column label="序号" width="80">
            <template #default="{ $index }">
              {{ (page - 1) * pageSize + $index + 1 }}
            </template>
          </el-table-column>
          <el-table-column prop="groupName" label="门禁组名称" min-width="160" show-overflow-tooltip />
          <el-table-column label="门禁组设备" min-width="320">
            <template #default="{ row }">
              <div class="as-table__devices">{{ formatDevices(row.devices) }}</div>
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
          <el-table-column prop="creator" label="创建人" width="130" show-overflow-tooltip />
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
      <div class="as-pagination">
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
      size="min(580px, 100%)"
      :close-on-click-modal="false"
      class="as-drawer"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-position="top"
        require-asterisk-position="right"
        class="as-drawer-form"
      >
        <div class="as-drawer-form__grid">
          <el-form-item label="分组名称" prop="groupName">
            <el-input
              v-model="form.groupName"
              placeholder="请输入"
              clearable
              maxlength="50"
            />
          </el-form-item>

          <el-form-item label="园区" prop="park">
            <el-select
              v-model="form.park"
              placeholder="请选择"
              clearable
              style="width: 100%"
              @change="handleParkChange"
            >
              <el-option
                v-for="item in parkOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </div>

        <el-form-item label="区域" prop="areas">
          <el-select
            v-model="form.areas"
            multiple
            placeholder="请选择"
            clearable
            style="width: 100%"
            :disabled="!form.park"
          >
            <el-option
              v-for="area in availableAreaOptions"
              :key="area"
              :label="area"
              :value="area"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="分组设备" prop="devices" class="as-drawer-form__devices">
          <div class="as-device-section">
            <div class="as-device-actions">
              <el-button type="primary" plain :icon="Plus" @click="openDevicePicker">新增</el-button>
              <el-button type="danger" plain :icon="Delete" @click="handleDeviceBatchDelete">批量删除</el-button>
              <span class="as-actions__selected">已选{{ selectedDeviceRows.length }}项</span>
              <el-button link type="primary" class="as-actions__clear" @click="clearDeviceSelection">清空</el-button>
            </div>

            <div class="as-device-table-wrap">
              <el-table
                ref="deviceTableRef"
                :data="form.devices"
                row-key="code"
                style="width: 100%"
                height="340"
                empty-text="暂无数据"
                @selection-change="onDeviceSelectionChange"
              >
                <el-table-column type="selection" width="44" align="center" />
                <el-table-column prop="name" label="设备名称" min-width="190" show-overflow-tooltip />
                <el-table-column prop="code" label="设备编码" width="140" show-overflow-tooltip />
                <el-table-column label="操作" width="76" align="center">
                  <template #default="{ row }">
                    <el-button link type="danger" @click="removeDraftDevice(row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="as-drawer-footer">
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
      size="min(580px, 100%)"
      class="as-drawer"
    >
      <div v-if="detailRow" class="as-detail">
        <div class="as-detail__row">
          <span class="as-detail__label">分组名称</span>
          <span class="as-detail__value">{{ detailRow.groupName }}</span>
        </div>
        <div class="as-detail__row">
          <span class="as-detail__label">园区</span>
          <span class="as-detail__value">{{ detailRow.park || '-' }}</span>
        </div>
        <div class="as-detail__row">
          <span class="as-detail__label">门禁授权配置</span>
          <el-tag
            size="small"
            effect="plain"
            :type="detailRow.isAccessGrantConfigured ? 'primary' : 'info'"
          >
            {{ detailRow.isAccessGrantConfigured ? '已配置' : '未配置' }}
          </el-tag>
        </div>
        <div class="as-detail__block">
          <div class="as-detail__section-title">区域</div>
          <div class="as-detail__area-value">
            {{ detailRow.areas.length > 0 ? detailRow.areas.join('、') : '-' }}
          </div>
        </div>

        <div class="as-detail__section-title">门禁组设备</div>
        <div class="as-detail__table-wrap">
          <el-table :data="detailRow.devices" style="width: 100%" height="380" empty-text="暂无数据">
            <el-table-column prop="name" label="设备名称" min-width="220" show-overflow-tooltip />
            <el-table-column prop="code" label="设备编码" width="160" show-overflow-tooltip />
          </el-table>
        </div>
      </div>

      <template #footer>
        <div class="as-drawer-footer">
          <el-button type="primary" @click="detailDrawerVisible = false">返回</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 添加设备弹窗 -->
    <el-dialog
      v-model="pickerVisible"
      title="添加设备"
      width="min(880px, 94vw)"
      :close-on-click-modal="false"
      class="as-picker-dialog"
      @opened="handlePickerOpened"
      @closed="handleOverflowLeave"
    >
      <div class="as-transfer">
        <!-- 左侧：空间筛选树 -->
        <div class="as-transfer__panel as-transfer__panel--space">
          <div class="as-transfer__header">
            <span class="as-transfer__title">按空间筛选</span>
          </div>

          <div class="as-transfer__search">
            <el-input
              v-model="pickerSpaceKeyword"
              placeholder="搜索空间名称"
              :prefix-icon="Search"
              clearable
            />
          </div>

          <div class="as-transfer__tree-wrap" @scroll="handleOverflowLeave">
            <el-tree
              ref="spaceTreeRef"
              :data="spaceTreeData"
              node-key="id"
              :props="{ label: 'label', children: 'children', disabled: 'disabled' }"
              :filter-node-method="filterSpaceNode"
              default-expand-all
              highlight-current
              :expand-on-click-node="false"
              empty-text="暂无匹配空间"
              class="as-space-tree"
              @node-click="handleSpaceNodeClick"
            >
              <template #default="{ data }">
                <div class="as-space-node" :class="{ 'is-disabled': data.disabled }">
                  <span
                    class="as-space-node__label"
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

        <!-- 中间：待选门禁列表 -->
        <div class="as-transfer__panel">
          <div class="as-transfer__header">
            <el-checkbox
              :model-value="isAllCandidatesSelected"
              :disabled="filteredCandidates.length === 0"
              @change="handleSelectAllCandidates"
            >
              <span class="as-transfer__title">待选门禁列表</span>
            </el-checkbox>
            <span class="as-transfer__count">
              <template v-if="!pickerSpacePath">
                0项
              </template>
              <template v-else-if="pickerKeyword.trim()">
                {{ filteredCandidates.length }} / {{ spaceAvailableCandidates.length }}项
              </template>
              <template v-else>
                {{ spaceAvailableCandidates.length }}项
              </template>
            </span>
          </div>

          <div class="as-transfer__search">
            <el-input
              v-model="pickerKeyword"
              placeholder="请输入门禁名称"
              :prefix-icon="Search"
              :disabled="!pickerSpacePath"
              clearable
            />
          </div>

          <div class="as-transfer__list" @scroll="handleOverflowLeave">
            <div v-if="!pickerSpacePath" class="as-transfer__empty as-transfer__empty--guide">
              请先选择左侧的空间，再查看待选设备
            </div>
            <template v-else-if="filteredCandidates.length > 0">
              <div
                v-for="device in filteredCandidates"
                :key="device.code"
                class="as-transfer__item as-transfer__item--clickable"
                @click="addCandidate(device)"
              >
                <el-checkbox :model-value="false" @click.stop @change="addCandidate(device)" />
                <span
                  class="as-transfer__item-name"
                  @mouseenter="handleOverflowEnter($event, device.pickerName)"
                  @mouseleave="handleOverflowLeave"
                >
                  {{ device.pickerName }}
                </span>
              </div>
            </template>
            <div v-else class="as-transfer__empty">
              {{ pickerKeyword.trim() ? '当前筛选条件下暂无待选门禁设备' : '当前空间下暂无待选门禁设备' }}
            </div>
          </div>
        </div>

        <!-- 右侧：已选门禁列表 -->
        <div class="as-transfer__panel">
          <div class="as-transfer__header">
            <span class="as-transfer__title">已选门禁列表</span>
            <span class="as-transfer__count">{{ pickerSelected.length }}项</span>
          </div>

          <div class="as-transfer__list as-transfer__list--selected" @scroll="handleOverflowLeave">
            <template v-if="pickerSelected.length > 0">
              <div
                v-for="device in pickerSelected"
                :key="device.code"
                class="as-transfer__item as-transfer__item--selected"
              >
                <span
                  class="as-transfer__item-name"
                  @mouseenter="handleOverflowEnter($event, device.pickerName)"
                  @mouseleave="handleOverflowLeave"
                >
                  {{ device.pickerName }}
                </span>
                <button
                  type="button"
                  class="as-transfer__remove-btn"
                  title="移除"
                  @click="removeCandidate(device)"
                >
                  <el-icon><Delete /></el-icon>
                </button>
              </div>
            </template>
            <div v-else class="as-transfer__empty">无数据</div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="as-picker-footer">
          <el-button @click="pickerVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmDevicePicker">确定</el-button>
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

interface AccessDevice {
  code: string
  /** 表格与详情展示的设备名称 */
  name: string
  /** 添加设备弹窗中展示的门禁名称 */
  pickerName: string
  park: string
  area: string
  /** 所属空间全路径，如「东莞空港中心/码头/配套用房/控制室」 */
  spacePath: string
}

interface SpaceTreeNode {
  id: string
  label: string
  /** 空间全路径 */
  path: string
  /** 是否禁止选中（如园区根节点仅用于展开层级） */
  disabled?: boolean
  children?: SpaceTreeNode[]
}

interface AccessStrategyRecord {
  id: string
  groupName: string
  park: string
  areas: string[]
  devices: AccessDevice[]
  /** 是否已在门禁授权配置中被配置 */
  isAccessGrantConfigured: boolean
  creator: string
  createdAt: string
}

/* ---------------- 园区与区域配置（复刻现网下拉选项） ---------------- */
const parkOptions = [{ label: '东莞空港中心', value: '东莞空港中心' }]

const parkAreaMap: Record<string, string[]> = {
  东莞空港中心: ['主地块', '码头'],
}

/* ---------------- 空间树配置（按园区空间层级定义，不展示节点后数字，园区节点禁止选中） ---------------- */
const fullSpaceTree: SpaceTreeNode[] = [
  {
    id: '东莞空港中心',
    label: '东莞空港中心',
    path: '东莞空港中心',
    disabled: true,
    children: [
      {
        id: '东莞空港中心/码头',
        label: '码头',
        path: '东莞空港中心/码头',
        children: [
          { id: '东莞空港中心/码头/码头室外', label: '码头室外', path: '东莞空港中心/码头/码头室外' },
          {
            id: '东莞空港中心/码头/配套用房',
            label: '配套用房',
            path: '东莞空港中心/码头/配套用房',
            children: [
              { id: '东莞空港中心/码头/配套用房/维修办公室', label: '维修办公室', path: '东莞空港中心/码头/配套用房/维修办公室' },
              { id: '东莞空港中心/码头/配套用房/控制室', label: '控制室', path: '东莞空港中心/码头/配套用房/控制室' },
              { id: '东莞空港中心/码头/配套用房/边检检查室', label: '边检检查室', path: '东莞空港中心/码头/配套用房/边检检查室' },
              { id: '东莞空港中心/码头/配套用房/钢瓶间', label: '钢瓶间', path: '东莞空港中心/码头/配套用房/钢瓶间' },
              { id: '东莞空港中心/码头/配套用房/IGV配电间', label: 'IGV配电间', path: '东莞空港中心/码头/配套用房/IGV配电间' },
              { id: '东莞空港中心/码头/配套用房/工人休息室', label: '工人休息室', path: '东莞空港中心/码头/配套用房/工人休息室' },
              { id: '东莞空港中心/码头/配套用房/女更衣室', label: '女更衣室', path: '东莞空港中心/码头/配套用房/女更衣室' },
              { id: '东莞空港中心/码头/配套用房/男更衣室', label: '男更衣室', path: '东莞空港中心/码头/配套用房/男更衣室' },
              { id: '东莞空港中心/码头/配套用房/储藏室', label: '储藏室', path: '东莞空港中心/码头/配套用房/储藏室' },
              { id: '东莞空港中心/码头/配套用房/档案室', label: '档案室', path: '东莞空港中心/码头/配套用房/档案室' },
              { id: '东莞空港中心/码头/配套用房/IT机房', label: 'IT机房', path: '东莞空港中心/码头/配套用房/IT机房' },
              { id: '东莞空港中心/码头/配套用房/女卫&淋浴间', label: '女卫&淋浴间', path: '东莞空港中心/码头/配套用房/女卫&淋浴间' },
              { id: '东莞空港中心/码头/配套用房/男卫&淋浴间', label: '男卫&淋浴间', path: '东莞空港中心/码头/配套用房/男卫&淋浴间' },
              { id: '东莞空港中心/码头/配套用房/预留室', label: '预留室', path: '东莞空港中心/码头/配套用房/预留室' },
            ],
          },
          { id: '东莞空港中心/码头/保安亭', label: '保安亭', path: '东莞空港中心/码头/保安亭' },
          { id: '东莞空港中心/码头/IGV维修车间', label: 'IGV维修车间', path: '东莞空港中心/码头/IGV维修车间' },
        ],
      },
    ],
  },
]

/* ---------------- 门禁设备库（复刻现网 16 台门禁设备并关联所属空间） ---------------- */
const allDevices: AccessDevice[] = [
  { code: 'TER-1F-ACS-13', name: '门禁-储藏室-码头', pickerName: '门禁-储藏室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/储藏室' },
  { code: 'TER-1F-ACS-04', name: '门禁-预留室-码头', pickerName: '门禁-预留室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/预留室' },
  { code: 'TER-1F-ACS-03', name: '门禁-码头控制室北-码头', pickerName: '门禁-码头控制室北-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/控制室' },
  { code: 'TER-1F-ACS-14', name: '门禁-档案室-码头', pickerName: '门禁-档案室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/档案室' },
  { code: 'TER-1F-ACS-06', name: '门禁-钢瓶间-码头', pickerName: '门禁-钢瓶间-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/钢瓶间' },
  { code: 'TER-1F-ACS-02', name: '门禁-码头控制室南-码头', pickerName: '门禁-码头控制室南-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/控制室' },
  { code: 'TER-1F-ACS-11', name: '门禁-男更衣室-码头', pickerName: '门禁-男更衣室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/男更衣室' },
  { code: 'TER-1F-ACS-16', name: '门禁-IT机房-码头', pickerName: '门禁-IT机房-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/IT机房' },
  { code: 'TER-1F-ACS-15', name: '门禁-男卫&淋浴间-码头', pickerName: '门禁-男卫&淋浴间-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/男卫&淋浴间' },
  { code: 'TER-1F-ACS-05', name: '门禁-边检物品检查室-码头', pickerName: '门禁-边检物品检查室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/边检检查室' },
  { code: 'TER-1F-ACS-08', name: '门禁-IGV配电间小门-码头', pickerName: '门禁-IGV配电间小门-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/IGV配电间' },
  { code: 'TER-1F-ACS-07', name: '门禁-IGV配电间大门-码头', pickerName: '门禁-IGV配电间大门-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/IGV配电间' },
  { code: 'TER-1F-ACS-01', name: '门禁-维修人员办公室-码头', pickerName: '门禁-维修人员办公室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/维修办公室' },
  { code: 'TER-1F-ACS-10', name: '门禁-女更衣室-码头', pickerName: '门禁-女更衣室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/女更衣室' },
  { code: 'TER-1F-ACS-12', name: '门禁-女卫&淋浴间-码头', pickerName: '门禁-女卫&淋浴间-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/女卫&淋浴间' },
  { code: 'TER-1F-ACS-09', name: '门禁-工人休息室-码头', pickerName: '门禁-工人休息室-码头', park: '东莞空港中心', area: '码头', spacePath: '东莞空港中心/码头/配套用房/工人休息室' },
]

const deviceByCode = new Map<string, AccessDevice>(allDevices.map(d => [d.code, d]))

function makeSnapshotDevice(code: string, displayName?: string): AccessDevice {
  const base = deviceByCode.get(code)!
  return {
    ...base,
    name: displayName ?? base.name,
  }
}

/* ---------------- 初始门禁策略数据（复刻现网 9 条记录） ---------------- */
const records = ref<AccessStrategyRecord[]>([
  {
    id: 'as-1',
    groupName: '门禁2组',
    park: '东莞空港中心',
    areas: ['码头'],
    devices: [makeSnapshotDevice('TER-1F-ACS-03', '门禁-码头控制室北-码头')],
    isAccessGrantConfigured: true,
    creator: '超级管理员',
    createdAt: '2026-12-08 15:05:52',
  },
  {
    id: 'as-2',
    groupName: '111',
    park: '东莞空港中心',
    areas: ['码头'],
    devices: [
      makeSnapshotDevice('TER-1F-ACS-01', '码头门禁-维修人员办公室'),
      makeSnapshotDevice('TER-1F-ACS-10', '码头门禁-女更衣室'),
      makeSnapshotDevice('TER-1F-ACS-12', '码头门禁-女卫&淋浴间'),
      makeSnapshotDevice('TER-1F-ACS-15', '码头门禁-男卫&淋浴间'),
      makeSnapshotDevice('TER-1F-ACS-09', '码头门禁-工人休息室'),
      makeSnapshotDevice('TER-1F-ACS-05', '码头门禁-边检物品检查室'),
      makeSnapshotDevice('TER-1F-ACS-03', '码头门禁-码头控制室北'),
      makeSnapshotDevice('TER-1F-ACS-13', '码头门禁-储藏室'),
      makeSnapshotDevice('TER-1F-ACS-02', '码头门禁-码头控制室南'),
      makeSnapshotDevice('TER-1F-ACS-08', '码头门禁-IGV配电间小门'),
      makeSnapshotDevice('TER-1F-ACS-14', '码头门禁-档案室'),
      makeSnapshotDevice('TER-1F-ACS-07', '码头门禁-IGV配电间大门'),
      makeSnapshotDevice('TER-1F-ACS-11', '码头门禁-男更衣室'),
      makeSnapshotDevice('TER-1F-ACS-16', '码头门禁-IT机房'),
      makeSnapshotDevice('TER-1F-ACS-04', '码头门禁-预留室'),
      makeSnapshotDevice('TER-1F-ACS-06', '码头门禁-钢瓶间'),
    ],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    createdAt: '2026-11-25 17:17:34',
  },
  {
    id: 'as-3',
    groupName: '码头门禁',
    park: '东莞空港中心',
    areas: ['码头'],
    devices: [
      makeSnapshotDevice('TER-1F-ACS-12', '码头门禁-女卫&淋浴间'),
      makeSnapshotDevice('TER-1F-ACS-10', '码头门禁-女更衣室'),
      makeSnapshotDevice('TER-1F-ACS-15', '码头门禁-男卫&淋浴间'),
      makeSnapshotDevice('TER-1F-ACS-16', '码头门禁-IT机房'),
      makeSnapshotDevice('TER-1F-ACS-11', '码头门禁-男更衣室'),
    ],
    isAccessGrantConfigured: true,
    creator: '超级管理员',
    createdAt: '2026-11-20 10:46:09',
  },
  {
    id: 'as-4',
    groupName: 'CT1机房',
    park: '东莞空港中心',
    areas: ['码头'],
    devices: [
      makeSnapshotDevice('TER-1F-ACS-02', '码头门禁-码头控制室南'),
      makeSnapshotDevice('TER-1F-ACS-08', '码头门禁-IGV配电间小门'),
    ],
    isAccessGrantConfigured: true,
    creator: '超级管理员',
    createdAt: '2026-11-19 17:40:52',
  },
  {
    id: 'as-5',
    groupName: '仓库门禁',
    park: '东莞空港中心',
    areas: [],
    devices: [],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    createdAt: '2026-09-07 15:20:45',
  },
  {
    id: 'as-6',
    groupName: '2F门禁',
    park: '东莞空港中心',
    areas: [],
    devices: [],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    createdAt: '2026-09-07 15:20:27',
  },
  {
    id: 'as-7',
    groupName: '1F门禁',
    park: '东莞空港中心',
    areas: [],
    devices: [],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    createdAt: '2026-09-07 15:20:01',
  },
  {
    id: 'as-8',
    groupName: '大门门禁',
    park: '东莞空港中心',
    areas: [],
    devices: [],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    createdAt: '2026-09-07 15:19:37',
  },
  {
    id: 'as-9',
    groupName: '门禁1组',
    park: '东莞空港中心',
    areas: [],
    devices: [],
    isAccessGrantConfigured: false,
    creator: '超级管理员',
    createdAt: '2026-08-12 15:29:03',
  },
])

/* ---------------- 查询条件 ---------------- */
const query = reactive({
  groupName: '',
  deviceName: '',
  creator: '',
  createdRange: null as [string, string] | null,
  park: '',
})

const appliedQuery = reactive({
  groupName: '',
  deviceName: '',
  creator: '',
  createdRange: null as [string, string] | null,
  park: '',
})

const page = ref(1)
const pageSize = ref(10)
const tableRef = ref<TableInstance>()
const selectedRows = ref<AccessStrategyRecord[]>([])

const filteredRecords = computed(() => {
  const gName = appliedQuery.groupName.trim().toLowerCase()
  const dName = appliedQuery.deviceName.trim().toLowerCase()
  const creator = appliedQuery.creator.trim().toLowerCase()
  const range = appliedQuery.createdRange
  const park = appliedQuery.park

  return records.value.filter(row => {
    if (gName && !row.groupName.toLowerCase().includes(gName)) return false
    if (dName) {
      const matched = row.devices.some(
        d =>
          d.name.toLowerCase().includes(dName) ||
          d.pickerName.toLowerCase().includes(dName) ||
          d.code.toLowerCase().includes(dName)
      )
      if (!matched) return false
    }
    if (creator && !row.creator.toLowerCase().includes(creator)) return false
    if (park && row.park !== park) return false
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

function formatDevices(devices: AccessDevice[]): string {
  return devices.map(d => d.name).join('、')
}

function handleSearch() {
  appliedQuery.groupName = query.groupName
  appliedQuery.deviceName = query.deviceName
  appliedQuery.creator = query.creator
  appliedQuery.createdRange = query.createdRange ? ([...query.createdRange] as [string, string]) : null
  appliedQuery.park = query.park
  page.value = 1
}

function handleReset() {
  query.groupName = ''
  query.deviceName = ''
  query.creator = ''
  query.createdRange = null
  query.park = ''
  handleSearch()
}

function handleSizeChange() {
  page.value = 1
}

function onSelectionChange(rows: AccessStrategyRecord[]) {
  selectedRows.value = rows
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

/* ---------------- 删除 / 批量删除 ---------------- */
async function handleDelete(row: AccessStrategyRecord) {
  if (row.isAccessGrantConfigured) {
    try {
      await ElMessageBox.alert(
        `门禁组「${row.groupName}」已在门禁授权配置中被配置，请先在「门禁授权配置」中解除配置后再删除。`,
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
    await ElMessageBox.confirm(`确认删除门禁组「${row.groupName}」吗？`, '提示', {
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
        `选中的门禁组 ${names} 已在门禁授权配置中被配置，请先在「门禁授权配置」中解除配置后再删除。`,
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
      `确认删除已选中的 ${selectedRows.value.length} 个门禁组吗？`,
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
const detailRow = ref<AccessStrategyRecord | null>(null)

function openDetail(row: AccessStrategyRecord) {
  detailRow.value = row
  detailDrawerVisible.value = true
}

/* ---------------- 新增 / 编辑抽屉 ---------------- */
const formDrawerVisible = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const formRef = ref<FormInstance>()
const deviceTableRef = ref<TableInstance>()
const selectedDeviceRows = ref<AccessDevice[]>([])
/** 编辑时记录该门禁组原有的设备编码，移除时用于风险二次确认及保存反馈 */
const editingOriginalDeviceCodes = ref<Set<string>>(new Set())

const form = reactive({
  groupName: '',
  park: '',
  areas: [] as string[],
  devices: [] as AccessDevice[],
})

const availableAreaOptions = computed(() => (form.park ? parkAreaMap[form.park] ?? [] : []))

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
  park: [{ required: true, message: '请选择园区', trigger: 'change' }],
  devices: [
    {
      required: true,
      validator: (_rule, value: AccessDevice[], callback) => {
        if (!value || value.length === 0) {
          callback(new Error('请至少添加一台分组设备'))
          return
        }
        callback()
      },
      trigger: 'change',
    },
  ],
}

function handleParkChange() {
  form.areas = []
  form.devices = []
  clearDeviceSelection()
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  editingOriginalDeviceCodes.value = new Set()
  form.groupName = ''
  form.park = ''
  form.areas = []
  form.devices = []
  selectedDeviceRows.value = []
  formDrawerVisible.value = true
  setTimeout(() => formRef.value?.clearValidate(), 0)
}

function openEdit(row: AccessStrategyRecord) {
  isEditing.value = true
  editingId.value = row.id
  editingOriginalDeviceCodes.value = new Set(row.devices.map(d => d.code))
  form.groupName = row.groupName
  form.park = row.park
  form.areas = [...row.areas]
  form.devices = row.devices.map(d => ({ ...d }))
  selectedDeviceRows.value = []
  formDrawerVisible.value = true
  setTimeout(() => formRef.value?.clearValidate(), 0)
}

function onDeviceSelectionChange(rows: AccessDevice[]) {
  selectedDeviceRows.value = rows
}

function clearDeviceSelection() {
  deviceTableRef.value?.clearSelection()
  selectedDeviceRows.value = []
}

async function confirmRemoveDevicesInEdit(targets: AccessDevice[]): Promise<boolean> {
  if (!isEditing.value) return true
  const existingTargets = targets.filter(d => editingOriginalDeviceCodes.value.has(d.code))
  if (existingTargets.length === 0) return true

  const message =
    '确认将选中的门禁移出当前门禁组吗？移除并保存后，已通过该门禁组关联这些门禁的通行授权将自动失效。'

  try {
    await ElMessageBox.confirm(message, '移除门禁确认', {
      confirmButtonText: '确认移除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    return true
  } catch {
    return false
  }
}

async function removeDraftDevice(device: AccessDevice) {
  const confirmed = await confirmRemoveDevicesInEdit([device])
  if (!confirmed) return
  form.devices = form.devices.filter(d => d.code !== device.code)
  selectedDeviceRows.value = selectedDeviceRows.value.filter(d => d.code !== device.code)
  formRef.value?.validateField('devices').catch(() => {})
}

async function handleDeviceBatchDelete() {
  if (selectedDeviceRows.value.length === 0) {
    ElMessage.warning('请先选择需要删除的设备')
    return
  }
  const confirmed = await confirmRemoveDevicesInEdit(selectedDeviceRows.value)
  if (!confirmed) return
  const removeCodes = new Set(selectedDeviceRows.value.map(d => d.code))
  form.devices = form.devices.filter(d => !removeCodes.has(d.code))
  clearDeviceSelection()
  formRef.value?.validateField('devices').catch(() => {})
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
  const devicesCopy = form.devices.map(d => ({ ...d }))
  const areasCopy = [...form.areas]

  if (isEditing.value && editingId.value) {
    const remainingCodes = new Set(devicesCopy.map(d => d.code))
    let removedOriginalCount = 0
    editingOriginalDeviceCodes.value.forEach(code => {
      if (!remainingCodes.has(code)) removedOriginalCount += 1
    })

    const target = records.value.find(item => item.id === editingId.value)
    if (target) {
      target.groupName = trimmedName
      target.park = form.park
      target.areas = areasCopy
      target.devices = devicesCopy
    }
    if (removedOriginalCount > 0) {
      ElMessage.success(
        `编辑成功，已移除的 ${removedOriginalCount} 台门禁相关通行授权将自动失效`
      )
    } else {
      ElMessage.success('编辑成功')
    }
  } else {
    records.value.unshift({
      id: `as-${Date.now()}`,
      groupName: trimmedName,
      park: form.park,
      areas: areasCopy,
      devices: devicesCopy,
      isAccessGrantConfigured: false,
      creator: '超级管理员',
      createdAt: formatNow(),
    })
    page.value = 1
    ElMessage.success('新增成功')
  }

  formDrawerVisible.value = false
}

/* ---------------- 添加设备弹窗 ---------------- */
const pickerVisible = ref(false)
const pickerKeyword = ref('')
const pickerSpaceKeyword = ref('')
const pickerSpacePath = ref('')
const pickerSelected = ref<AccessDevice[]>([])
const spaceTreeRef = ref<InstanceType<typeof ElTree>>()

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

/** 按当前所选园区与区域过滤空间树 */
const spaceTreeData = computed<SpaceTreeNode[]>(() => {
  if (!form.park) return []
  return fullSpaceTree
    .filter(parkNode => parkNode.label === form.park)
    .map(parkNode => {
      if (form.areas.length === 0) return parkNode
      const filteredAreas = (parkNode.children ?? []).filter(areaNode =>
        form.areas.includes(areaNode.label)
      )
      return {
        ...parkNode,
        children: filteredAreas,
      }
    })
})

watch(pickerSpaceKeyword, val => {
  spaceTreeRef.value?.filter(val)
})

function filterSpaceNode(value: string, data: SpaceTreeNode): boolean {
  const kw = value.trim().toLowerCase()
  if (!kw) return true
  return data.label.toLowerCase().includes(kw) || data.path.toLowerCase().includes(kw)
}

function matchesSpacePath(deviceSpacePath: string, selectedSpacePath: string): boolean {
  if (!selectedSpacePath) return false
  return deviceSpacePath === selectedSpacePath || deviceSpacePath.startsWith(`${selectedSpacePath}/`)
}

const scopedDevices = computed(() => {
  if (!form.park) return []
  return allDevices.filter(d => {
    if (d.park !== form.park) return false
    if (form.areas.length > 0 && !form.areas.includes(d.area)) return false
    return true
  })
})

const selectedCodeSet = computed(() => new Set(pickerSelected.value.map(d => d.code)))

/** 当前选中空间下的全部未选设备 */
const spaceAvailableCandidates = computed(() => {
  if (!pickerSpacePath.value) return []
  return scopedDevices.value.filter(
    d => matchesSpacePath(d.spacePath, pickerSpacePath.value) && !selectedCodeSet.value.has(d.code)
  )
})

/** 满足当前空间与关键字条件的全部设备（含已选，用于判断全选状态；未选空间时不展示设备） */
const matchedAllDevices = computed(() => {
  if (!pickerSpacePath.value) return []
  const kw = pickerKeyword.value.trim().toLowerCase()
  return scopedDevices.value.filter(d => {
    if (!matchesSpacePath(d.spacePath, pickerSpacePath.value)) return false
    if (!kw) return true
    return d.pickerName.toLowerCase().includes(kw) || d.name.toLowerCase().includes(kw)
  })
})

const filteredCandidates = computed(() =>
  matchedAllDevices.value.filter(d => !selectedCodeSet.value.has(d.code))
)

const isAllCandidatesSelected = computed(
  () => matchedAllDevices.value.length > 0 && filteredCandidates.value.length === 0
)

function openDevicePicker() {
  if (!form.park) {
    ElMessage.warning('请先选择园区')
    return
  }
  pickerKeyword.value = ''
  pickerSpaceKeyword.value = ''
  pickerSpacePath.value = ''
  pickerSelected.value = form.devices.map(d => ({ ...d }))
  pickerVisible.value = true
}

function handlePickerOpened() {
  nextTick(() => {
    spaceTreeRef.value?.filter('')
    spaceTreeRef.value?.setCurrentKey(undefined)
  })
}

function handleSpaceNodeClick(data: SpaceTreeNode) {
  if (data.disabled) {
    nextTick(() => {
      spaceTreeRef.value?.setCurrentKey(pickerSpacePath.value || undefined)
    })
    return
  }
  pickerSpacePath.value = data.path
}

function addCandidate(device: AccessDevice) {
  if (selectedCodeSet.value.has(device.code)) return
  pickerSelected.value.push({ ...device })
}

async function removeCandidate(device: AccessDevice) {
  const confirmed = await confirmRemoveDevicesInEdit([device])
  if (!confirmed) return
  pickerSelected.value = pickerSelected.value.filter(item => item.code !== device.code)
}

function handleSelectAllCandidates() {
  if (filteredCandidates.value.length === 0) return
  for (const device of filteredCandidates.value) {
    if (!selectedCodeSet.value.has(device.code)) {
      pickerSelected.value.push({ ...device })
    }
  }
}

function confirmDevicePicker() {
  form.devices = pickerSelected.value.map(d => ({ ...d }))
  clearDeviceSelection()
  pickerVisible.value = false
  formRef.value?.validateField('devices').catch(() => {})
}
</script>

<style lang="scss" scoped>
.as-page {
  min-height: 100%;
  padding: 16px;
  background: #f5f7fa;
}

.as-card {
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 80px);
  padding: 20px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

/* 搜索区（复刻现网内嵌标签风格） */
.as-search {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;

  &__row {
    display: grid;
    gap: 14px;
    align-items: center;

    &--first {
      grid-template-columns: repeat(3, minmax(220px, 320px));
    }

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

.as-field {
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

  &--select {
    width: min(320px, 100%);
    padding-right: 6px;

    .as-field__select {
      flex: 1;
      min-width: 0;

      :deep(.el-select__wrapper) {
        min-height: 34px;
        padding: 0 8px 0 0;
        box-shadow: none !important;
        background: transparent;
      }
    }
  }
}

/* 操作栏 */
.as-actions {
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
.as-table-wrap {
  flex: 1;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
  background: #fff;
}

.as-table {
  :deep(.el-table__header-wrapper th.el-table__cell) {
    background: #f5f7fa;
    color: #303133;
    font-weight: 500;
    height: 44px;
  }

  :deep(.el-table__body td.el-table__cell) {
    color: #303133;
    padding: 12px 0;
  }

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  &__devices {
    line-height: 1.65;
    word-break: break-all;
  }
}

/* 分页 */
.as-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}

/* 抽屉内样式 */
.as-drawer-form {
  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  &__devices {
    margin-top: 4px;
  }
}

.as-device-section {
  width: 100%;
}

.as-device-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.as-device-table-wrap {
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

.as-drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 详情抽屉 */
.as-detail {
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

  &__block {
    margin-bottom: 20px;
  }

  &__area-value {
    font-size: 14px;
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

/* 添加设备三栏穿梭弹窗（左：空间树，中：待选门禁，右：已选门禁） */
.as-transfer {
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
    min-height: 36px;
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

  &__item-name {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 13px;
    color: #303133;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
    padding: 36px 16px 0;
    text-align: center;
    font-size: 13px;
    color: #909399;
    line-height: 1.6;

    &--guide {
      padding-top: 96px;
    }
  }
}

.as-space-tree {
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

  :deep(.el-tree-node__content:has(.as-space-node.is-disabled)) {
    cursor: not-allowed;

    &:hover {
      background: transparent;
    }
  }
}

.as-space-node {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;

  &.is-disabled {
    color: #a8abb2;
    cursor: not-allowed;
  }

  &__label {
    display: block;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.as-picker-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
