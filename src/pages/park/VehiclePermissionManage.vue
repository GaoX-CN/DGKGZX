<template>
  <div class="vp-page">
    <div class="vp-card">
      <!-- 搜索栏 -->
      <div class="vp-search">
        <div class="vp-search__row vp-search__row--three">
          <div class="vp-field">
            <span class="vp-field__label">车牌号</span>
            <el-input
              v-model="query.plateNo"
              placeholder="请输入"
              clearable
              class="vp-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="vp-field vp-field--select">
            <span class="vp-field__label">停车场</span>
            <el-select
              v-model="query.parkingLotId"
              placeholder="请选择"
              clearable
              class="vp-field__select"
            >
              <el-option
                v-for="lot in parkingLotCatalog"
                :key="lot.id"
                :label="lot.name"
                :value="lot.id"
              />
            </el-select>
          </div>
          <div class="vp-field">
            <span class="vp-field__label">授权通道</span>
            <el-input
              v-model="query.channelKeyword"
              placeholder="通道名称/编码"
              clearable
              class="vp-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
        </div>

        <div class="vp-search__row vp-search__row--range">
          <div class="vp-field vp-field--daterange">
            <span class="vp-field__label">时间范围</span>
            <el-date-picker
              v-model="query.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              clearable
              class="vp-field__datepicker"
            />
          </div>
          <div class="vp-field vp-field--select">
            <span class="vp-field__label">授权类型</span>
            <el-select
              v-model="query.authType"
              placeholder="请选择"
              clearable
              class="vp-field__select"
            >
              <el-option
                v-for="item in authTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
        </div>

        <div class="vp-search__row vp-search__row--last">
          <div class="vp-field">
            <span class="vp-field__label">权限说明</span>
            <el-input
              v-model="query.remark"
              placeholder="请输入"
              clearable
              class="vp-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="vp-field">
            <span class="vp-field__label">所属用户</span>
            <el-input
              v-model="query.ownerName"
              placeholder="请输入"
              clearable
              class="vp-field__input"
              @keyup.enter="handleSearch"
            />
          </div>
          <div class="vp-search__btns">
            <el-button type="primary" plain @click="handleSearch">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
        </div>
      </div>

      <!-- 操作栏 -->
      <div class="vp-actions">
        <el-button type="primary" plain :icon="Plus" @click="openCreate">新增</el-button>
        <el-button :icon="Upload" @click="handleExport">导出</el-button>
        <el-button type="danger" plain :icon="Delete" @click="handleBatchDelete">批量删除</el-button>
        <span class="vp-actions__selected">已选{{ selectedRows.length }}项</span>
        <el-button link type="primary" class="vp-actions__clear" @click="clearSelection">清空</el-button>
      </div>

      <!-- 权限管理列表 -->
      <div class="vp-table-wrap">
        <el-table
          ref="tableRef"
          :data="pagedData"
          row-key="id"
          style="width: 100%"
          class="vp-table"
          @selection-change="onSelectionChange"
        >
          <el-table-column type="selection" width="48" align="center" reserve-selection />
          <el-table-column label="授权对象" width="112">
            <template #default="{ row }">
              <span class="vp-target-tag">
                {{ row.authTarget === 'plate' ? '车牌授权' : '车牌组授权' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="车牌号" min-width="115" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.authTarget === 'plate' ? row.plateNo : row.plateGroupName }}
            </template>
          </el-table-column>
          <el-table-column label="授权类型" width="108">
            <template #default="{ row }">
              {{ formatAuthType(row.authType) }}
            </template>
          </el-table-column>
          <el-table-column label="停车场" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">
              <div class="vp-table__lots">{{ formatParkingLots(row.channelIds) }}</div>
            </template>
          </el-table-column>
          <el-table-column label="授权通道" width="110">
            <template #default="{ row }">
              <el-tooltip placement="top" :show-after="200">
                <template #content>
                  <div class="vp-channel-tooltip">
                    <div
                      v-for="group in groupChannelsByLot(row.channelIds)"
                      :key="group.lotId"
                      class="vp-channel-tooltip__group"
                    >
                      <div class="vp-channel-tooltip__lot">
                        {{ group.lotName }}（{{ group.lotCode }}）
                      </div>
                      <div
                        v-for="ch in group.channels"
                        :key="ch.id"
                        class="vp-channel-tooltip__item"
                      >
                        · {{ ch.channelName }}（{{ ch.channelCode }}）｜{{ ch.entranceName }}/{{ ch.laneName }}
                      </div>
                    </div>
                  </div>
                </template>
                <span class="vp-channel-count-badge">{{ row.channelIds.length }}个通道</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="startDate" label="开始时间" width="115" />
          <el-table-column prop="endDate" label="结束时间" width="115" />
          <el-table-column prop="remark" label="权限说明" min-width="115" show-overflow-tooltip />
          <el-table-column prop="ownerName" label="所属用户" width="96" show-overflow-tooltip />
          <el-table-column label="操作" width="115" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="vp-pagination">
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

    <!-- 新增 / 编辑车辆权限抽屉 -->
    <el-drawer
      v-model="formDrawerVisible"
      :title="isEditing ? '编辑车辆权限' : '新增车辆权限'"
      direction="rtl"
      size="min(760px, 100%)"
      :close-on-click-modal="false"
      class="vp-drawer"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="96px"
        label-position="left"
        class="vp-drawer-form"
      >
        <el-form-item label="车牌号" prop="plateNo">
          <el-select
            v-model="form.plateNo"
            placeholder="请选择"
            :clearable="!isEditing"
            :disabled="isEditing"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="item in sortedPlateOptions"
              :key="item.plateNo"
              :label="item.plateNo"
              :value="item.plateNo"
              :disabled="isPlateConfigured(item.plateNo)"
            >
              <div class="vp-plate-option">
                <span>{{ item.plateNo }}</span>
                <span
                  v-if="isPlateConfigured(item.plateNo)"
                  class="vp-plate-option__tag"
                >
                  已配置
                </span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <div class="vp-drawer-form__date-row">
          <el-form-item label="开始日期" prop="startDate" class="vp-drawer-form__date-item">
            <el-date-picker
              v-model="form.startDate"
              type="date"
              placeholder="请选择"
              value-format="YYYY-MM-DD"
              :disabled-date="disableBeforeToday"
              style="width: 100%"
            />
          </el-form-item>

          <el-form-item label="结束日期" prop="endDate" class="vp-drawer-form__date-item">
            <el-date-picker
              v-model="form.endDate"
              type="date"
              placeholder="请选择"
              value-format="YYYY-MM-DD"
              :disabled-date="disableEndDate"
              style="width: 100%"
            />
          </el-form-item>
        </div>

        <el-form-item label="权限说明" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            maxlength="100"
            show-word-limit
            placeholder="请输入"
          />
        </el-form-item>
      </el-form>

      <!-- 授权通道子表 -->
      <div class="vp-lots-section">
        <div class="vp-lots-section__title">授权通道</div>

        <div class="vp-lots-section__toolbar">
          <el-button type="primary" @click="openChannelPicker">添加授权通道</el-button>
          <el-button @click="removeSelectedFormChannels">删除</el-button>
        </div>

        <el-table
          ref="formChannelTableRef"
          :data="formChannels"
          row-key="id"
          border
          max-height="320"
          class="vp-subtable"
          empty-text="暂未配置授权通道，请点击「添加授权通道」选择"
          @selection-change="onFormChannelSelectionChange"
        >
          <el-table-column type="selection" width="44" align="center" />
          <el-table-column label="停车场" min-width="165">
            <template #default="{ row }">
              <div class="vp-cell-main">
                <el-tooltip :content="row.parkingLotName" placement="top" :show-after="300">
                  <span class="vp-cell-main__name">{{ row.parkingLotName }}</span>
                </el-tooltip>
                <span
                  v-if="row.parkingLotStatus === '禁用'"
                  class="vp-mini-tag vp-mini-tag--disabled"
                >
                  禁用
                </span>
              </div>
              <div class="vp-cell-sub">{{ row.parkingLotCode }}</div>
            </template>
          </el-table-column>
          <el-table-column label="出入口 / 车道" min-width="155">
            <template #default="{ row }">
              <div class="vp-cell-main">
                <el-tooltip :content="row.entranceName" placement="top" :show-after="300">
                  <span class="vp-cell-main__name">{{ row.entranceName }}</span>
                </el-tooltip>
              </div>
              <div class="vp-cell-sub vp-cell-sub--lane">
                <span
                  :class="[
                    'vp-lane-tag',
                    row.laneType === '入口' ? 'is-in' : 'is-out',
                  ]"
                >
                  {{ row.laneType }}
                </span>
                <span class="vp-cell-sub__text">{{ row.laneName }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="授权通道" min-width="180">
            <template #default="{ row }">
              <div class="vp-cell-main">
                <el-tooltip :content="row.channelName" placement="top" :show-after="300">
                  <span class="vp-cell-main__name">{{ row.channelName }}</span>
                </el-tooltip>
              </div>
              <div class="vp-cell-sub">{{ row.channelCode }}</div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="68" align="center" fixed="right">
            <template #default="{ row }">
              <el-button link type="danger" @click="removeFormChannel(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <div class="vp-drawer-footer">
          <el-button @click="formDrawerVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">提交</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 添加授权通道弹窗（三栏：左车场/出入口/车道树 + 中待选通道 + 右已选通道） -->
    <el-dialog
      v-model="channelPickerVisible"
      title="添加授权通道"
      width="980px"
      :close-on-click-modal="false"
      class="vp-picker-dialog"
      append-to-body
      @opened="handlePickerOpened"
    >
      <div class="vp-picker-body">
        <!-- 左栏：车场 / 出入口 / 车道筛选树 -->
        <div class="vp-picker-col vp-picker-col--tree">
          <div class="vp-picker-col__header">
            <span class="vp-picker-col__title">按车场筛选</span>
            <el-button
              v-if="pickerSelectedNodeKey"
              link
              type="primary"
              class="vp-picker-col__action"
              @click="clearPickerNodeFilter"
            >
              全部
            </el-button>
          </div>
          <div class="vp-picker-col__search">
            <el-input
              v-model="pickerTreeKeyword"
              placeholder="搜索车场/出入口/车道"
              clearable
              size="small"
              :prefix-icon="Search"
            />
          </div>
          <div class="vp-picker-col__content vp-picker-tree-wrap">
            <el-tree
              ref="pickerTreeRef"
              :data="siteTreeData"
              node-key="key"
              :props="{ label: 'label', children: 'children' }"
              :filter-node-method="filterSiteTreeNode"
              :expand-on-click-node="false"
              default-expand-all
              highlight-current
              @node-click="handleSiteNodeClick"
            >
              <template #default="{ data }">
                <div class="vp-tree-node">
                  <span class="vp-tree-node__label" :title="data.label">{{ data.label }}</span>
                  <span
                    v-if="data.nodeType === 'lot' && data.status === '禁用'"
                    class="vp-mini-tag vp-mini-tag--disabled"
                  >
                    禁用
                  </span>
                </div>
              </template>
            </el-tree>
          </div>
        </div>

        <!-- 中栏：待选通道列表 -->
        <div class="vp-picker-col vp-picker-col--candidates">
          <div class="vp-picker-col__header">
            <el-checkbox
              :model-value="false"
              :disabled="filteredPickerChannels.length === 0"
              @change="handleSelectAllFiltered"
            >
              <span class="vp-picker-col__title">待选通道列表</span>
            </el-checkbox>
            <span class="vp-picker-col__count">{{ filteredPickerChannels.length }}项</span>
          </div>
          <div class="vp-picker-col__search vp-picker-col__search--row">
            <el-input
              v-model="pickerChannelKeyword"
              placeholder="搜索通道名称/编码/车道"
              clearable
              size="small"
              :prefix-icon="Search"
              class="vp-picker-col__kw"
            />
            <el-select
              v-model="pickerLaneTypeFilter"
              placeholder="车道类型"
              clearable
              size="small"
              class="vp-picker-col__type"
            >
              <el-option label="全部" value="" />
              <el-option label="入口" value="入口" />
              <el-option label="出口" value="出口" />
            </el-select>
          </div>

          <div class="vp-picker-col__content vp-picker-list">
            <div v-if="filteredPickerChannels.length === 0" class="vp-picker-empty">
              暂无待选通道
            </div>
            <div
              v-for="ch in filteredPickerChannels"
              :key="ch.id"
              class="vp-candidate-item"
              @click="addPickerChannel(ch.id)"
            >
              <el-checkbox
                :model-value="false"
                @click.stop
                @change="addPickerChannel(ch.id)"
              />
              <div class="vp-candidate-item__body">
                <div class="vp-candidate-item__top">
                  <el-tooltip :content="ch.channelName" placement="top" :show-after="300">
                    <span class="vp-candidate-item__name">{{ ch.channelName }}</span>
                  </el-tooltip>
                  <span
                    :class="[
                      'vp-lane-tag',
                      ch.laneType === '入口' ? 'is-in' : 'is-out',
                    ]"
                  >
                    {{ ch.laneType }}
                  </span>
                </div>
                <div class="vp-candidate-item__meta">
                  <span>{{ ch.channelCode }}</span>
                  <span class="vp-meta-sep">|</span>
                  <el-tooltip :content="ch.laneName" placement="top" :show-after="300">
                    <span class="vp-candidate-item__path">{{ ch.laneName }}</span>
                  </el-tooltip>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右栏：已选通道列表 -->
        <div class="vp-picker-col vp-picker-col--selected">
          <div class="vp-picker-col__header">
            <span class="vp-picker-col__title">已选通道列表</span>
            <div class="vp-picker-col__header-right">
              <span class="vp-picker-col__count">{{ pickerSelectedChannels.length }}项</span>
              <el-button
                v-if="pickerSelectedChannels.length > 0"
                link
                type="primary"
                class="vp-picker-col__action"
                @click="clearPickerSelectedChannels"
              >
                清空
              </el-button>
            </div>
          </div>
          <div class="vp-picker-col__content vp-picker-list">
            <div v-if="pickerSelectedChannels.length === 0" class="vp-picker-empty">
              请在左侧点击添加授权通道
            </div>
            <div
              v-for="ch in pickerSelectedChannels"
              :key="ch.id"
              class="vp-selected-item"
            >
              <div class="vp-selected-item__body">
                <div class="vp-selected-item__top">
                  <el-tooltip :content="ch.channelName" placement="top" :show-after="300">
                    <span class="vp-selected-item__name">{{ ch.channelName }}</span>
                  </el-tooltip>
                  <span
                    :class="[
                      'vp-lane-tag',
                      ch.laneType === '入口' ? 'is-in' : 'is-out',
                    ]"
                  >
                    {{ ch.laneType }}
                  </span>
                </div>
                <div class="vp-candidate-item__meta">
                  <span>{{ ch.channelCode }}</span>
                  <span class="vp-meta-sep">|</span>
                  <el-tooltip :content="ch.laneName" placement="top" :show-after="300">
                    <span class="vp-candidate-item__path">{{ ch.laneName }}</span>
                  </el-tooltip>
                </div>
              </div>
              <el-button
                link
                type="danger"
                class="vp-selected-item__remove"
                @click="removePickerChannel(ch.id)"
              >
                <el-icon><Close /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="vp-picker-footer">
          <el-button @click="channelPickerVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmChannelPicker">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { Close, Delete, Plus, Search, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { ElTree, FormInstance, FormRules, TableInstance } from 'element-plus'

type AuthTarget = 'plate' | 'plateGroup'
type AuthType = 'fixed' | 'temporary'
type LaneType = '入口' | '出口'

interface ParkingLotItem {
  id: string
  code: string
  name: string
  status: '启用' | '禁用'
  parkName: string
  totalSpaces: number
  remainingSpaces: number
}

interface ChannelDeviceItem {
  id: string
  channelCode: string
  channelName: string
  parkingLotId: string
  parkingLotCode: string
  parkingLotName: string
  parkingLotStatus: '启用' | '禁用'
  entranceId: string
  entranceName: string
  laneId: string
  laneName: string
  laneType: LaneType
  deviceStatus: '在线' | '离线'
}

/** 第三方接口下发的单条场地-通道授权对象 */
interface ThirdPartyChannelPayload {
  siteCode: string
  channelCode: string
}

interface SiteTreeNode {
  key: string
  label: string
  nodeType: 'lot' | 'entrance' | 'lane'
  lotId: string
  entranceId?: string
  laneId?: string
  status?: '启用' | '禁用'
  children?: SiteTreeNode[]
}

interface PlateOption {
  plateNo: string
  ownerName: string
}

interface PlateGroupOption {
  id: string
  name: string
  ownerName: string
}

interface VehiclePermissionRecord {
  id: string
  authTarget: AuthTarget
  plateNo: string
  plateGroupId?: string
  plateGroupName?: string
  authType: AuthType
  /** 已授权通道（闸口设备）ID 集合 */
  channelIds: string[]
  /** 第三方接口下发格式：[{ siteCode, channelCode }] */
  thirdPartyChannels: ThirdPartyChannelPayload[]
  startDate: string
  endDate: string
  remark: string
  ownerName: string
}

const authTypeOptions: { label: string; value: AuthType }[] = [
  { label: '固定车授权', value: 'fixed' },
  { label: '临时车授权', value: 'temporary' },
]

// 现网全部 4 个停车场（场地）数据，补充场地编码
const parkingLotCatalog: ParkingLotItem[] = [
  {
    id: 'lot-1',
    code: 'PK-CK-001',
    name: '仓库停车场',
    status: '启用',
    parkName: '东莞空港中心',
    totalSpaces: 80,
    remainingSpaces: 80,
  },
  {
    id: 'lot-2',
    code: 'PK-MT-002',
    name: '码头停车场',
    status: '禁用',
    parkName: '东莞空港中心',
    totalSpaces: 500,
    remainingSpaces: 500,
  },
  {
    id: 'lot-3',
    code: 'PK-XZL-003',
    name: '行政楼停车场',
    status: '启用',
    parkName: '东莞空港中心',
    totalSpaces: 100,
    remainingSpaces: 100,
  },
  {
    id: 'lot-4',
    code: 'PK-ZDK-004',
    name: '主地块行政车场（真实勿删）',
    status: '启用',
    parkName: '东莞空港中心',
    totalSpaces: 475,
    remainingSpaces: 474,
  },
]

const parkingLotMap = new Map(parkingLotCatalog.map((item) => [item.id, item]))

// 通道（车道维护中各车道关联的闸口设备）目录
const channelCatalog: ChannelDeviceItem[] = [
  // 仓库停车场
  {
    id: 'ch-1',
    channelCode: 'CH-CK-01',
    channelName: '仓库北门入口1号道闸',
    parkingLotId: 'lot-1',
    parkingLotCode: 'PK-CK-001',
    parkingLotName: '仓库停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-ck-1',
    entranceName: '仓库北门出入口',
    laneId: 'lane-ck-1',
    laneName: '北门入口1号车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-2',
    channelCode: 'CH-CK-02',
    channelName: '仓库北门出口1号道闸',
    parkingLotId: 'lot-1',
    parkingLotCode: 'PK-CK-001',
    parkingLotName: '仓库停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-ck-1',
    entranceName: '仓库北门出入口',
    laneId: 'lane-ck-2',
    laneName: '北门出口1号车道',
    laneType: '出口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-3',
    channelCode: 'CH-CK-03',
    channelName: '仓库货运入口道闸',
    parkingLotId: 'lot-1',
    parkingLotCode: 'PK-CK-001',
    parkingLotName: '仓库停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-ck-2',
    entranceName: '仓库货运出入口',
    laneId: 'lane-ck-3',
    laneName: '货运入口车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-4',
    channelCode: 'CH-CK-04',
    channelName: '仓库货运出口道闸',
    parkingLotId: 'lot-1',
    parkingLotCode: 'PK-CK-001',
    parkingLotName: '仓库停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-ck-2',
    entranceName: '仓库货运出入口',
    laneId: 'lane-ck-4',
    laneName: '货运出口车道',
    laneType: '出口',
    deviceStatus: '离线',
  },
  // 码头停车场
  {
    id: 'ch-5',
    channelCode: 'CH-MT-01',
    channelName: '码头主入口1号道闸',
    parkingLotId: 'lot-2',
    parkingLotCode: 'PK-MT-002',
    parkingLotName: '码头停车场',
    parkingLotStatus: '禁用',
    entranceId: 'ent-mt-1',
    entranceName: '码头主出入口',
    laneId: 'lane-mt-1',
    laneName: '码头入口1号车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-6',
    channelCode: 'CH-MT-02',
    channelName: '码头主出口1号道闸',
    parkingLotId: 'lot-2',
    parkingLotCode: 'PK-MT-002',
    parkingLotName: '码头停车场',
    parkingLotStatus: '禁用',
    entranceId: 'ent-mt-1',
    entranceName: '码头主出入口',
    laneId: 'lane-mt-2',
    laneName: '码头出口1号车道',
    laneType: '出口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-7',
    channelCode: 'CH-MT-03',
    channelName: '码头东侧入口道闸',
    parkingLotId: 'lot-2',
    parkingLotCode: 'PK-MT-002',
    parkingLotName: '码头停车场',
    parkingLotStatus: '禁用',
    entranceId: 'ent-mt-2',
    entranceName: '码头东侧出入口',
    laneId: 'lane-mt-3',
    laneName: '东侧入口车道',
    laneType: '入口',
    deviceStatus: '离线',
  },
  // 行政楼停车场
  {
    id: 'ch-8',
    channelCode: 'CH-XZL-01',
    channelName: '行政楼南门入口道闸',
    parkingLotId: 'lot-3',
    parkingLotCode: 'PK-XZL-003',
    parkingLotName: '行政楼停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-xzl-1',
    entranceName: '行政楼南门出入口',
    laneId: 'lane-xzl-1',
    laneName: '南门入口车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-9',
    channelCode: 'CH-XZL-02',
    channelName: '行政楼南门出口道闸',
    parkingLotId: 'lot-3',
    parkingLotCode: 'PK-XZL-003',
    parkingLotName: '行政楼停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-xzl-1',
    entranceName: '行政楼南门出入口',
    laneId: 'lane-xzl-2',
    laneName: '南门出口车道',
    laneType: '出口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-10',
    channelCode: 'CH-XZL-03',
    channelName: '行政楼地库入口道闸',
    parkingLotId: 'lot-3',
    parkingLotCode: 'PK-XZL-003',
    parkingLotName: '行政楼停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-xzl-2',
    entranceName: '行政楼地库出入口',
    laneId: 'lane-xzl-3',
    laneName: '地库入口车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-11',
    channelCode: 'CH-XZL-04',
    channelName: '行政楼地库出口道闸',
    parkingLotId: 'lot-3',
    parkingLotCode: 'PK-XZL-003',
    parkingLotName: '行政楼停车场',
    parkingLotStatus: '启用',
    entranceId: 'ent-xzl-2',
    entranceName: '行政楼地库出入口',
    laneId: 'lane-xzl-4',
    laneName: '地库出口车道',
    laneType: '出口',
    deviceStatus: '在线',
  },
  // 主地块行政车场（真实勿删）
  {
    id: 'ch-12',
    channelCode: 'CH-ZDK-01',
    channelName: '主地块东门入口1号道闸',
    parkingLotId: 'lot-4',
    parkingLotCode: 'PK-ZDK-004',
    parkingLotName: '主地块行政车场（真实勿删）',
    parkingLotStatus: '启用',
    entranceId: 'ent-zdk-1',
    entranceName: '主地块东门出入口',
    laneId: 'lane-zdk-1',
    laneName: '东门入口1号车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-13',
    channelCode: 'CH-ZDK-02',
    channelName: '主地块东门入口2号道闸',
    parkingLotId: 'lot-4',
    parkingLotCode: 'PK-ZDK-004',
    parkingLotName: '主地块行政车场（真实勿删）',
    parkingLotStatus: '启用',
    entranceId: 'ent-zdk-1',
    entranceName: '主地块东门出入口',
    laneId: 'lane-zdk-2',
    laneName: '东门入口2号车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-14',
    channelCode: 'CH-ZDK-03',
    channelName: '主地块东门出口1号道闸',
    parkingLotId: 'lot-4',
    parkingLotCode: 'PK-ZDK-004',
    parkingLotName: '主地块行政车场（真实勿删）',
    parkingLotStatus: '启用',
    entranceId: 'ent-zdk-1',
    entranceName: '主地块东门出入口',
    laneId: 'lane-zdk-3',
    laneName: '东门出口1号车道',
    laneType: '出口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-15',
    channelCode: 'CH-ZDK-04',
    channelName: '主地块西门入口道闸',
    parkingLotId: 'lot-4',
    parkingLotCode: 'PK-ZDK-004',
    parkingLotName: '主地块行政车场（真实勿删）',
    parkingLotStatus: '启用',
    entranceId: 'ent-zdk-2',
    entranceName: '主地块西门出入口',
    laneId: 'lane-zdk-4',
    laneName: '西门入口车道',
    laneType: '入口',
    deviceStatus: '在线',
  },
  {
    id: 'ch-16',
    channelCode: 'CH-ZDK-05',
    channelName: '主地块西门出口道闸',
    parkingLotId: 'lot-4',
    parkingLotCode: 'PK-ZDK-004',
    parkingLotName: '主地块行政车场（真实勿删）',
    parkingLotStatus: '启用',
    entranceId: 'ent-zdk-2',
    entranceName: '主地块西门出入口',
    laneId: 'lane-zdk-5',
    laneName: '西门出口车道',
    laneType: '出口',
    deviceStatus: '在线',
  },
]

const channelMap = new Map(channelCatalog.map((item) => [item.id, item]))

function buildThirdPartyChannels(channelIds: string[]): ThirdPartyChannelPayload[] {
  return channelIds
    .map((id) => channelMap.get(id))
    .filter((item): item is ChannelDeviceItem => Boolean(item))
    .map((ch) => ({
      siteCode: ch.parkingLotCode,
      channelCode: ch.channelCode,
    }))
}

// 构造左侧「车场 → 出入口 → 车道」三级筛选树
const siteTreeData: SiteTreeNode[] = parkingLotCatalog.map((lot) => {
  const entranceMap = new Map<
    string,
    { name: string; lanes: Map<string, string> }
  >()
  channelCatalog
    .filter((ch) => ch.parkingLotId === lot.id)
    .forEach((ch) => {
      if (!entranceMap.has(ch.entranceId)) {
        entranceMap.set(ch.entranceId, { name: ch.entranceName, lanes: new Map() })
      }
      const ent = entranceMap.get(ch.entranceId)!
      if (!ent.lanes.has(ch.laneId)) {
        ent.lanes.set(ch.laneId, ch.laneName)
      }
    })
  const children: SiteTreeNode[] = Array.from(entranceMap.entries()).map(([entId, ent]) => ({
    key: `ent:${entId}`,
    label: ent.name,
    nodeType: 'entrance',
    lotId: lot.id,
    entranceId: entId,
    children: Array.from(ent.lanes.entries()).map(([laneId, laneName]) => ({
      key: `lane:${laneId}`,
      label: laneName,
      nodeType: 'lane',
      lotId: lot.id,
      entranceId: entId,
      laneId,
    })),
  }))
  return {
    key: `lot:${lot.id}`,
    label: lot.name,
    nodeType: 'lot',
    lotId: lot.id,
    status: lot.status,
    children,
  }
})

// 现网 10 个可选车牌号
const plateOptions: PlateOption[] = [
  { plateNo: '沪AB12345', ownerName: '张三' },
  { plateNo: '粤A78SS8', ownerName: '张山' },
  { plateNo: '粤C12345', ownerName: '李明' },
  { plateNo: '粤C23445', ownerName: '王五' },
  { plateNo: '粤BJH2888', ownerName: '陈强' },
  { plateNo: '粤S89SD9', ownerName: '赵敏' },
  { plateNo: '粤B88923', ownerName: '张江山' },
  { plateNo: '湘MJ1122', ownerName: '周杰' },
  { plateNo: '粤BHJ8923', ownerName: '吴磊' },
  { plateNo: '粤B892389', ownerName: '胡麻' },
]

const plateOwnerMap = new Map(plateOptions.map((item) => [item.plateNo, item.ownerName]))

// 车牌组下拉（现网当前为空）
const plateGroupOptions: PlateGroupOption[] = []

// 现网 5 条真实初始权限记录（已细化到通道级）
const records = ref<VehiclePermissionRecord[]>([
  {
    id: 'vp-1',
    authTarget: 'plate',
    plateNo: '粤B88923',
    authType: 'fixed',
    channelIds: ['ch-1', 'ch-2', 'ch-5', 'ch-6'],
    thirdPartyChannels: buildThirdPartyChannels(['ch-1', 'ch-2', 'ch-5', 'ch-6']),
    startDate: '2026-09-16',
    endDate: '2026-09-30',
    remark: '111',
    ownerName: '张江山',
  },
  {
    id: 'vp-2',
    authTarget: 'plate',
    plateNo: '沪AB12345',
    authType: 'fixed',
    channelIds: ['ch-5', 'ch-6', 'ch-12', 'ch-14'],
    thirdPartyChannels: buildThirdPartyChannels(['ch-5', 'ch-6', 'ch-12', 'ch-14']),
    startDate: '2026-09-16',
    endDate: '2026-09-30',
    remark: '11',
    ownerName: '张三',
  },
  {
    id: 'vp-3',
    authTarget: 'plate',
    plateNo: '粤A78SS8',
    authType: 'fixed',
    channelIds: ['ch-12', 'ch-13', 'ch-14'],
    thirdPartyChannels: buildThirdPartyChannels(['ch-12', 'ch-13', 'ch-14']),
    startDate: '2026-11-01',
    endDate: '2026-11-29',
    remark: '',
    ownerName: '张山',
  },
  {
    id: 'vp-4',
    authTarget: 'plate',
    plateNo: '粤C23445',
    authType: 'fixed',
    channelIds: ['ch-15', 'ch-16'],
    thirdPartyChannels: buildThirdPartyChannels(['ch-15', 'ch-16']),
    startDate: '2026-11-04',
    endDate: '2026-11-13',
    remark: '',
    ownerName: '王五',
  },
  {
    id: 'vp-5',
    authTarget: 'plate',
    plateNo: '粤B892389',
    authType: 'fixed',
    channelIds: ['ch-12', 'ch-14', 'ch-15', 'ch-16'],
    thirdPartyChannels: buildThirdPartyChannels(['ch-12', 'ch-14', 'ch-15', 'ch-16']),
    startDate: '2026-12-15',
    endDate: '2026-12-31',
    remark: '新增行政车辆',
    ownerName: '胡麻',
  },
])

// 查询条件
const query = reactive({
  plateNo: '',
  parkingLotId: '',
  channelKeyword: '',
  dateRange: null as [string, string] | null,
  authType: '' as '' | AuthType,
  remark: '',
  ownerName: '',
})

const appliedQuery = reactive({
  plateNo: '',
  parkingLotId: '',
  channelKeyword: '',
  dateRange: null as [string, string] | null,
  authType: '' as '' | AuthType,
  remark: '',
  ownerName: '',
})

const page = ref(1)
const pageSize = ref(10)
const tableRef = ref<TableInstance>()
const selectedRows = ref<VehiclePermissionRecord[]>([])

function getLotIdsFromChannels(channelIds: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  channelIds.forEach((cid) => {
    const ch = channelMap.get(cid)
    if (ch && !seen.has(ch.parkingLotId)) {
      seen.add(ch.parkingLotId)
      result.push(ch.parkingLotId)
    }
  })
  return result
}

const filteredRecords = computed(() => {
  const plateKw = appliedQuery.plateNo.trim().toLowerCase()
  const channelKw = appliedQuery.channelKeyword.trim().toLowerCase()
  const remarkKw = appliedQuery.remark.trim().toLowerCase()
  const ownerKw = appliedQuery.ownerName.trim().toLowerCase()
  const range = appliedQuery.dateRange

  return records.value.filter((item) => {
    if (plateKw) {
      const targetText =
        item.authTarget === 'plate' ? item.plateNo : item.plateGroupName || ''
      if (!targetText.toLowerCase().includes(plateKw)) return false
    }
    if (appliedQuery.parkingLotId) {
      const lotIds = getLotIdsFromChannels(item.channelIds)
      if (!lotIds.includes(appliedQuery.parkingLotId)) return false
    }
    if (channelKw) {
      const matched = item.channelIds.some((cid) => {
        const ch = channelMap.get(cid)
        if (!ch) return false
        return (
          ch.channelName.toLowerCase().includes(channelKw) ||
          ch.channelCode.toLowerCase().includes(channelKw)
        )
      })
      if (!matched) return false
    }
    if (appliedQuery.authType && item.authType !== appliedQuery.authType) {
      return false
    }
    if (remarkKw && !item.remark.toLowerCase().includes(remarkKw)) {
      return false
    }
    if (ownerKw && !item.ownerName.toLowerCase().includes(ownerKw)) {
      return false
    }
    if (range && range.length === 2) {
      const [start, end] = range
      if (item.endDate < start || item.startDate > end) return false
    }
    return true
  })
})

const pagedData = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRecords.value.slice(start, start + pageSize.value)
})

function formatAuthType(type: AuthType) {
  return type === 'fixed' ? '固定车授权' : '临时车授权'
}

function formatParkingLots(channelIds: string[]) {
  return getLotIdsFromChannels(channelIds)
    .map((lotId) => parkingLotMap.get(lotId)?.name)
    .filter(Boolean)
    .join('、')
}

function formatChannelNames(channelIds: string[]) {
  return channelIds
    .map((id) => channelMap.get(id)?.channelName)
    .filter(Boolean)
    .join('、')
}

function groupChannelsByLot(channelIds: string[]) {
  const map = new Map<
    string,
    { lotId: string; lotName: string; lotCode: string; channels: ChannelDeviceItem[] }
  >()
  channelIds.forEach((cid) => {
    const ch = channelMap.get(cid)
    if (!ch) return
    if (!map.has(ch.parkingLotId)) {
      map.set(ch.parkingLotId, {
        lotId: ch.parkingLotId,
        lotName: ch.parkingLotName,
        lotCode: ch.parkingLotCode,
        channels: [],
      })
    }
    map.get(ch.parkingLotId)!.channels.push(ch)
  })
  return Array.from(map.values())
}

function handleSearch() {
  appliedQuery.plateNo = query.plateNo
  appliedQuery.parkingLotId = query.parkingLotId
  appliedQuery.channelKeyword = query.channelKeyword
  appliedQuery.dateRange = query.dateRange ? [...query.dateRange] : null
  appliedQuery.authType = query.authType
  appliedQuery.remark = query.remark
  appliedQuery.ownerName = query.ownerName
  page.value = 1
}

function handleReset() {
  query.plateNo = ''
  query.parkingLotId = ''
  query.channelKeyword = ''
  query.dateRange = null
  query.authType = ''
  query.remark = ''
  query.ownerName = ''
  handleSearch()
}

function handleSizeChange() {
  page.value = 1
}

function onSelectionChange(rows: VehiclePermissionRecord[]) {
  selectedRows.value = rows
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

function handleExport() {
  const exportRows = selectedRows.value.length > 0 ? selectedRows.value : filteredRecords.value
  if (exportRows.length === 0) {
    ElMessage.warning('暂无可导出的数据')
    return
  }
  const headers = [
    '授权对象',
    '车牌号',
    '授权类型',
    '停车场',
    '授权通道',
    '场地编码:通道编码',
    '开始时间',
    '结束时间',
    '权限说明',
    '所属用户',
  ]
  const csvLines = [
    headers.join(','),
    ...exportRows.map((row) =>
      [
        row.authTarget === 'plate' ? '车牌授权' : '车牌组授权',
        row.authTarget === 'plate' ? row.plateNo : row.plateGroupName || '',
        formatAuthType(row.authType),
        formatParkingLots(row.channelIds),
        formatChannelNames(row.channelIds),
        row.thirdPartyChannels.map((c) => `${c.siteCode}:${c.channelCode}`).join('; '),
        row.startDate,
        row.endDate,
        row.remark,
        row.ownerName,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',')
    ),
  ]
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `车辆权限管理_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
  ElMessage.success(`已导出 ${exportRows.length} 条车辆权限记录`)
}

async function handleDelete(row: VehiclePermissionRecord) {
  try {
    await ElMessageBox.confirm(
      `确认删除车牌「${row.authTarget === 'plate' ? row.plateNo : row.plateGroupName}」的车辆权限吗？`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      }
    )
    records.value = records.value.filter((item) => item.id !== row.id)
    selectedRows.value = selectedRows.value.filter((item) => item.id !== row.id)
    if (pagedData.value.length === 0 && page.value > 1) {
      page.value -= 1
    }
    ElMessage.success('删除成功')
  } catch {
    // 用户取消
  }
}

async function handleBatchDelete() {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先勾选需要删除的权限记录')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确认删除已选中的 ${selectedRows.value.length} 条车辆权限记录吗？`,
      '批量删除确认',
      {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      }
    )
    const idSet = new Set(selectedRows.value.map((r) => r.id))
    records.value = records.value.filter((item) => !idSet.has(item.id))
    clearSelection()
    if (pagedData.value.length === 0 && page.value > 1) {
      page.value = 1
    }
    ElMessage.success('批量删除成功')
  } catch {
    // 用户取消
  }
}

// 新增 / 编辑抽屉
const formDrawerVisible = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const formRef = ref<FormInstance>()
const formChannelTableRef = ref<TableInstance>()
const selectedFormChannelIds = ref<string[]>([])

function getTodayStr(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getTodayStartTimestamp(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

function disableBeforeToday(date: Date): boolean {
  return date.getTime() < getTodayStartTimestamp()
}

function disableEndDate(date: Date): boolean {
  const minDateStr = form.startDate && form.startDate > getTodayStr() ? form.startDate : getTodayStr()
  const [y, m, d] = minDateStr.split('-').map(Number)
  const minTs = new Date(y, m - 1, d).getTime()
  return date.getTime() < minTs
}

const form = reactive({
  plateNo: '',
  startDate: getTodayStr(),
  endDate: '',
  remark: '',
  channelIds: [] as string[],
})

const configuredPlateSet = computed(() => {
  const set = new Set<string>()
  records.value.forEach((r) => {
    if (r.id === editingId.value) return
    if (r.plateNo) set.add(r.plateNo)
  })
  return set
})

function isPlateConfigured(plateNo: string): boolean {
  return configuredPlateSet.value.has(plateNo)
}

const sortedPlateOptions = computed<PlateOption[]>(() => {
  const unconfigured: PlateOption[] = []
  const configured: PlateOption[] = []
  plateOptions.forEach((item) => {
    if (isPlateConfigured(item.plateNo)) {
      configured.push(item)
    } else {
      unconfigured.push(item)
    }
  })
  return [...unconfigured, ...configured]
})

const formChannels = computed<ChannelDeviceItem[]>(() =>
  form.channelIds
    .map((id) => channelMap.get(id))
    .filter((item): item is ChannelDeviceItem => Boolean(item))
)

const formRules: FormRules = {
  plateNo: [
    {
      required: true,
      validator: (_rule, value, callback) => {
        if (!value) {
          callback(new Error('请选择车牌号'))
        } else if (isPlateConfigured(value)) {
          callback(new Error('该车牌号已配置权限，请勿重复选择'))
        } else {
          callback()
        }
      },
      trigger: 'change',
    },
  ],
  startDate: [
    { required: true, message: '请选择开始日期', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (value && value < getTodayStr()) {
          callback(new Error('开始日期不能早于当前日期'))
        } else {
          callback()
        }
      },
      trigger: 'change',
    },
  ],
  endDate: [
    { required: true, message: '请选择结束日期', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (value && form.startDate && value < form.startDate) {
          callback(new Error('结束日期不能早于开始日期'))
        } else {
          callback()
        }
      },
      trigger: 'change',
    },
  ],
}

function resetForm() {
  form.plateNo = ''
  form.startDate = getTodayStr()
  form.endDate = ''
  form.remark = ''
  form.channelIds = []
  selectedFormChannelIds.value = []
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  resetForm()
  formDrawerVisible.value = true
  nextTick(() => {
    formRef.value?.clearValidate()
  })
}

function openEdit(row: VehiclePermissionRecord) {
  isEditing.value = true
  editingId.value = row.id
  form.plateNo = row.plateNo
  form.startDate = row.startDate < getTodayStr() ? getTodayStr() : row.startDate
  form.endDate = row.endDate
  form.remark = row.remark
  form.channelIds = [...row.channelIds]
  selectedFormChannelIds.value = []
  formDrawerVisible.value = true
  nextTick(() => {
    formRef.value?.clearValidate()
  })
}

function onFormChannelSelectionChange(rows: ChannelDeviceItem[]) {
  selectedFormChannelIds.value = rows.map((r) => r.id)
}

function removeFormChannel(channelId: string) {
  form.channelIds = form.channelIds.filter((id) => id !== channelId)
  selectedFormChannelIds.value = selectedFormChannelIds.value.filter((id) => id !== channelId)
}

function removeSelectedFormChannels() {
  if (selectedFormChannelIds.value.length === 0) {
    ElMessage.warning('请先勾选需要删除的授权通道')
    return
  }
  const removeSet = new Set(selectedFormChannelIds.value)
  form.channelIds = form.channelIds.filter((id) => !removeSet.has(id))
  selectedFormChannelIds.value = []
  formChannelTableRef.value?.clearSelection()
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (form.channelIds.length === 0) {
    ElMessage.warning('请至少添加一个授权通道')
    return
  }

  const ownerName = plateOwnerMap.get(form.plateNo) || '管理员'
  const thirdPartyChannels = buildThirdPartyChannels(form.channelIds)

  if (isEditing.value && editingId.value) {
    const idx = records.value.findIndex((r) => r.id === editingId.value)
    if (idx !== -1) {
      records.value[idx] = {
        ...records.value[idx],
        plateNo: form.plateNo,
        startDate: form.startDate,
        endDate: form.endDate,
        remark: form.remark.trim(),
        channelIds: [...form.channelIds],
        thirdPartyChannels,
        ownerName,
      }
    }
    ElMessage.success('编辑成功')
  } else {
    records.value.unshift({
      id: `vp-${Date.now()}`,
      authTarget: 'plate',
      authType: 'fixed',
      plateNo: form.plateNo,
      startDate: form.startDate,
      endDate: form.endDate,
      remark: form.remark.trim(),
      channelIds: [...form.channelIds],
      thirdPartyChannels,
      ownerName,
    })
    ElMessage.success('新增成功')
  }

  formDrawerVisible.value = false
}

// 添加授权通道弹窗（三栏联动）
const channelPickerVisible = ref(false)
const pickerTreeRef = ref<InstanceType<typeof ElTree>>()
const pickerTreeKeyword = ref('')
const pickerSelectedNodeKey = ref('')
const pickerSelectedNode = ref<SiteTreeNode | null>(null)
const pickerChannelKeyword = ref('')
const pickerLaneTypeFilter = ref<'' | LaneType>('')
const pickerSelectedIds = ref<string[]>([])

watch(pickerTreeKeyword, (val) => {
  pickerTreeRef.value?.filter(val)
})

function filterSiteTreeNode(value: string, data: SiteTreeNode) {
  if (!value.trim()) return true
  return data.label.toLowerCase().includes(value.trim().toLowerCase())
}

function handleSiteNodeClick(node: SiteTreeNode) {
  if (pickerSelectedNodeKey.value === node.key) {
    clearPickerNodeFilter()
    return
  }
  pickerSelectedNodeKey.value = node.key
  pickerSelectedNode.value = node
}

function clearPickerNodeFilter() {
  pickerSelectedNodeKey.value = ''
  pickerSelectedNode.value = null
  pickerTreeRef.value?.setCurrentKey(undefined)
}

const pickerSelectedIdSet = computed(() => new Set(pickerSelectedIds.value))

const filteredPickerChannels = computed(() => {
  const kw = pickerChannelKeyword.value.trim().toLowerCase()
  const node = pickerSelectedNode.value

  return channelCatalog.filter((ch) => {
    // 已选中的通道从待选列表中移除（与人员分组添加成员弹窗交互保持一致）
    if (pickerSelectedIdSet.value.has(ch.id)) return false
    if (node) {
      if (node.nodeType === 'lot' && ch.parkingLotId !== node.lotId) return false
      if (node.nodeType === 'entrance' && ch.entranceId !== node.entranceId) return false
      if (node.nodeType === 'lane' && ch.laneId !== node.laneId) return false
    }
    if (pickerLaneTypeFilter.value && ch.laneType !== pickerLaneTypeFilter.value) {
      return false
    }
    if (kw) {
      const hit =
        ch.channelName.toLowerCase().includes(kw) ||
        ch.channelCode.toLowerCase().includes(kw) ||
        ch.laneName.toLowerCase().includes(kw)
      if (!hit) return false
    }
    return true
  })
})

const pickerSelectedChannels = computed<ChannelDeviceItem[]>(() =>
  pickerSelectedIds.value
    .map((id) => channelMap.get(id))
    .filter((item): item is ChannelDeviceItem => Boolean(item))
)

function addPickerChannel(channelId: string) {
  if (!pickerSelectedIdSet.value.has(channelId)) {
    pickerSelectedIds.value = [...pickerSelectedIds.value, channelId]
  }
}

function handleSelectAllFiltered(checked: unknown) {
  if (!checked) return
  const filteredIds = filteredPickerChannels.value.map((ch) => ch.id)
  if (filteredIds.length === 0) return
  const merged = new Set(pickerSelectedIds.value)
  filteredIds.forEach((id) => merged.add(id))
  pickerSelectedIds.value = Array.from(merged)
}

function removePickerChannel(channelId: string) {
  pickerSelectedIds.value = pickerSelectedIds.value.filter((id) => id !== channelId)
}

function clearPickerSelectedChannels() {
  pickerSelectedIds.value = []
}

function openChannelPicker() {
  pickerTreeKeyword.value = ''
  pickerChannelKeyword.value = ''
  pickerLaneTypeFilter.value = ''
  const firstLot = siteTreeData[0] || null
  pickerSelectedNodeKey.value = firstLot ? firstLot.key : ''
  pickerSelectedNode.value = firstLot
  pickerSelectedIds.value = [...form.channelIds]
  channelPickerVisible.value = true
  nextTick(() => {
    pickerTreeRef.value?.filter('')
    pickerTreeRef.value?.setCurrentKey(firstLot ? firstLot.key : undefined)
  })
}

function handlePickerOpened() {
  if (pickerSelectedNodeKey.value) {
    pickerTreeRef.value?.setCurrentKey(pickerSelectedNodeKey.value)
  }
}

function confirmChannelPicker() {
  form.channelIds = [...pickerSelectedIds.value]
  channelPickerVisible.value = false
}
</script>

<style scoped>
.vp-page {
  height: 100%;
  min-height: 100%;
  padding: 16px;
  background: #f5f7fa;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.vp-card {
  flex: 1;
  background: #ffffff;
  border-radius: 8px;
  padding: 20px 24px 16px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

/* 搜索栏（内嵌标签风格） */
.vp-search {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.vp-search__row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.vp-field {
  display: flex;
  align-items: center;
  height: 36px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #ffffff;
  padding: 0 4px 0 12px;
  width: 280px;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.vp-field:hover {
  border-color: #c0c4cc;
}

.vp-field:focus-within {
  border-color: #2f74ff;
}

.vp-field--daterange {
  width: 572px;
}

.vp-field--select {
  width: 280px;
}

.vp-field__label {
  flex-shrink: 0;
  font-size: 13px;
  color: #606266;
  margin-right: 8px;
  white-space: nowrap;
}

.vp-field__input,
.vp-field__select,
.vp-field__datepicker {
  flex: 1;
  min-width: 0;
}

.vp-field :deep(.el-input__wrapper),
.vp-field :deep(.el-select__wrapper),
.vp-field :deep(.el-range-editor.el-input__wrapper) {
  box-shadow: none !important;
  background: transparent;
  padding-left: 4px;
  padding-right: 4px;
  height: 32px;
}

.vp-field :deep(.el-range-editor .el-range-input) {
  font-size: 13px;
}

.vp-field :deep(.el-range-separator) {
  color: #303133;
  font-size: 13px;
  padding: 0 8px;
}

.vp-search__btns {
  display: flex;
  align-items: center;
  gap: 8px;
}

.vp-search__btns .el-button {
  height: 36px;
  padding: 0 18px;
}

/* 操作栏 */
.vp-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.vp-actions__selected {
  font-size: 13px;
  color: #606266;
  margin-left: 4px;
}

.vp-actions__clear {
  padding: 0;
  font-size: 13px;
}

/* 列表 */
.vp-table-wrap {
  flex: 1;
  min-height: 0;
}

.vp-table :deep(th.el-table__cell) {
  background: #f5f7fa;
  color: #303133;
  font-weight: 500;
  height: 44px;
}

.vp-table :deep(td.el-table__cell) {
  padding: 12px 0;
}

.vp-target-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 10px;
  font-size: 12px;
  line-height: 20px;
  color: #2f74ff;
  background: #edf4ff;
  border-radius: 4px;
  white-space: nowrap;
}

.vp-table__lots {
  line-height: 1.5;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-channel-count-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  font-size: 12px;
  line-height: 18px;
  color: #2f74ff;
  background: #edf4ff;
  border-radius: 10px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s;
}

.vp-channel-count-badge:hover {
  background: #dceaff;
}

.vp-plate-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.vp-plate-option__tag {
  font-size: 11px;
  color: #909399;
}

.vp-channel-tooltip {
  max-width: 380px;
  line-height: 1.6;
}

.vp-channel-tooltip__group + .vp-channel-tooltip__group {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
}

.vp-channel-tooltip__lot {
  font-weight: 600;
  margin-bottom: 2px;
}

.vp-channel-tooltip__item {
  font-size: 12px;
  opacity: 0.92;
}

/* 分页 */
.vp-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}

/* 抽屉 */
.vp-drawer-form {
  padding: 4px 8px 0;
}

.vp-drawer-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.vp-drawer-form__date-row {
  display: flex;
  gap: 16px;
}

.vp-drawer-form__date-item {
  flex: 1;
  min-width: 0;
}

.vp-lots-section {
  margin-top: 8px;
  padding: 0 8px;
}

.vp-lots-section__title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 10px;
}

.vp-lots-section__toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.vp-subtable :deep(th.el-table__cell) {
  background: #f5f7fa;
  color: #303133;
  font-weight: 500;
}

.vp-cell-main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.vp-cell-main__name {
  font-size: 13px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-cell-sub {
  margin-top: 2px;
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-cell-sub--lane {
  display: flex;
  align-items: center;
  gap: 6px;
}

.vp-cell-sub__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-mini-tag {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  height: 18px;
  font-size: 11px;
  border-radius: 3px;
}

.vp-mini-tag--disabled {
  color: #909399;
  background: #f4f4f5;
  border: 1px solid #e4e7ed;
}

.vp-lane-tag {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 0 6px;
  height: 18px;
  font-size: 11px;
  border-radius: 3px;
  line-height: 1;
}

.vp-lane-tag.is-in {
  color: #2f74ff;
  background: #edf4ff;
}

.vp-lane-tag.is-out {
  color: #e6a23c;
  background: #fdf6ec;
}

.vp-drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 添加授权通道三栏弹窗 */
.vp-picker-body {
  display: flex;
  gap: 12px;
  height: 460px;
}

.vp-picker-col {
  display: flex;
  flex-direction: column;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #ffffff;
  min-width: 0;
  overflow: hidden;
}

.vp-picker-col--tree {
  width: 245px;
  flex-shrink: 0;
}

.vp-picker-col--candidates {
  flex: 1.25;
}

.vp-picker-col--selected {
  flex: 0.95;
}

.vp-picker-col__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: #f7f8fa;
  border-bottom: 1px solid #ebeef5;
  min-height: 40px;
  box-sizing: border-box;
}

.vp-picker-col__header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.vp-picker-col__title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.vp-picker-col__count {
  font-size: 12px;
  color: #909399;
}

.vp-picker-col__action {
  padding: 0;
  font-size: 12px;
}

.vp-picker-col__search {
  padding: 10px 12px 8px;
  border-bottom: 1px solid #f0f2f5;
}

.vp-picker-col__search--row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.vp-picker-col__kw {
  flex: 1;
  min-width: 0;
}

.vp-picker-col__type {
  width: 88px;
  flex-shrink: 0;
}

.vp-picker-col__content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.vp-picker-tree-wrap {
  padding: 8px 6px;
}

.vp-tree-node {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
  padding-right: 6px;
}

.vp-tree-node__label {
  font-size: 13px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-picker-list {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.vp-picker-empty {
  height: 100%;
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #909399;
  text-align: center;
  padding: 16px;
}

.vp-candidate-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;
}

.vp-candidate-item:hover {
  background: #f5f9ff;
  border-color: #c6e2ff;
}

.vp-candidate-item__body {
  flex: 1;
  min-width: 0;
}

.vp-candidate-item__top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.vp-candidate-item__name {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-candidate-item__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  min-width: 0;
}

.vp-meta-sep {
  color: #dcdfe6;
  flex-shrink: 0;
}

.vp-candidate-item__path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-selected-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fafcff;
}

.vp-selected-item__body {
  flex: 1;
  min-width: 0;
}

.vp-selected-item__top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.vp-selected-item__name {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-selected-item__meta {
  margin-top: 3px;
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-selected-item__remove {
  flex-shrink: 0;
  padding: 2px;
}

.vp-picker-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}
</style>
