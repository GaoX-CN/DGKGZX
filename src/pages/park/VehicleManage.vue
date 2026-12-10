<template>
  <div class="vm-page">
    <!-- 搜索栏 -->
    <el-form :model="query" inline class="vm-search">
      <el-form-item label="车牌号">
        <el-input v-model="query.plate" placeholder="请输入" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="姓名">
        <el-input v-model="query.owner" placeholder="请输入" clearable style="width: 140px" />
      </el-form-item>
      <el-form-item label="车辆类别">
        <el-select v-model="query.vehicleType" placeholder="全部" clearable style="width: 130px">
          <el-option v-for="item in vehicleTypes" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="query.phone" placeholder="请输入" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="车辆属性">
        <el-select v-model="query.property" placeholder="全部" clearable style="width: 130px">
          <el-option v-for="item in spotProperties" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="园区">
        <el-select v-model="query.parkArea" placeholder="全部" clearable style="width: 150px">
          <el-option v-for="name in parkAreas" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item label="停车场">
        <el-select v-model="query.lotName" placeholder="全部" clearable style="width: 160px" @change="onQueryLotChange">
          <el-option v-for="name in parkNames" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item label="停车区域">
        <el-select
          v-model="query.zoneId"
          :disabled="!query.lotName"
          :placeholder="query.lotName ? '全部' : '请先选择停车场'"
          clearable
          style="width: 150px"
          @change="onQueryZoneChange"
        >
          <el-option v-for="zone in queryZoneOptions" :key="zone.id" :label="zone.zoneName" :value="zone.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="车位号">
        <el-select
          v-model="query.spotNo"
          :disabled="query.zoneId === ''"
          :placeholder="query.zoneId === '' ? '请先选择停车区域' : '全部'"
          clearable
          style="width: 130px"
        >
          <el-option v-for="spot in querySpotOptions" :key="spot.id" :label="spot.spotNo" :value="spot.spotNo" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
        <el-button :icon="Refresh" @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作栏 -->
    <div class="vm-actions">
      <el-button type="primary" :icon="Plus" @click="openCreate">新增</el-button>
      <el-button :icon="Upload" @click="openImport">导入</el-button>
      <el-button :icon="Download" @click="handleExport">导出</el-button>
      <el-button type="danger" plain :icon="Delete" @click="handleBatchDelete">批量删除</el-button>
      <span class="vm-actions__selected">已选 {{ selectedRows.length }} 项</span>
      <el-button link type="primary" @click="clearSelection">清空</el-button>
    </div>

    <!-- 车辆列表 -->
    <el-table
      ref="tableRef"
      :data="tableData"
      row-key="id"
      border
      stripe
      style="width: 100%"
      @selection-change="onSelectionChange"
    >
      <el-table-column type="selection" width="44" align="center" reserve-selection />
      <el-table-column prop="plate" label="车牌号" width="140" />
      <el-table-column prop="owner" label="姓名" width="120" show-overflow-tooltip />
      <el-table-column label="车辆类别" width="110">
        <template #default="{ row }">{{ vehicleTypeLabel(row.vehicleType) }}</template>
      </el-table-column>
      <el-table-column prop="phone" label="手机号" width="140" />
      <el-table-column label="车辆属性" width="120">
        <template #default="{ row }">{{ spotPropertyLabel(row.property) }}</template>
      </el-table-column>
      <el-table-column label="园区" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ row.parkArea || '-' }}</template>
      </el-table-column>
      <el-table-column label="停车场" min-width="170" show-overflow-tooltip>
        <template #default="{ row }">{{ lotNameOf(row) || '-' }}</template>
      </el-table-column>
      <el-table-column label="停车区域" min-width="150" show-overflow-tooltip>
        <template #default="{ row }">{{ zoneNameOf(row) || '-' }}</template>
      </el-table-column>
      <el-table-column label="车位号" width="110">
        <template #default="{ row }">{{ row.spotNo || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="170" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" size="small" @click="openPermission(row)">权限</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="vm-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 新增 / 编辑车辆 -->
    <el-drawer
      v-model="formVisible"
      :title="isEditing ? '编辑车辆' : '新增车辆'"
      direction="rtl"
      size="min(520px, 100%)"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="88px" label-position="right">
        <div class="vm-form-group">车辆信息</div>
        <el-form-item label="车牌号" prop="plate">
          <el-input v-model="form.plate" placeholder="请输入" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="姓名" prop="owner">
          <el-input v-model="form.owner" placeholder="请输入" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="车辆类型" prop="vehicleType">
          <el-select v-model="form.vehicleType" placeholder="请选择" style="width: 100%">
            <el-option v-for="item in vehicleTypes" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号码" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入" maxlength="11" show-word-limit />
        </el-form-item>
        <el-form-item label="车辆属性" prop="property">
          <el-radio-group v-model="form.property" @change="onFormPropertyChange">
            <el-radio value="fixed">固定车位</el-radio>
            <el-radio value="unfixed">非固定车位</el-radio>
          </el-radio-group>
        </el-form-item>

        <template v-if="form.property === 'fixed'">
          <div class="vm-form-group">关联车位</div>
          <el-form-item label="所属园区" prop="parkArea">
            <el-select v-model="form.parkArea" placeholder="请选择园区" clearable style="width: 100%">
              <el-option v-for="name in parkAreas" :key="name" :label="name" :value="name" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属停车场" prop="lotName">
            <el-select
              v-model="form.lotName"
              :disabled="!form.parkArea"
              :placeholder="form.parkArea ? '请选择停车场' : '请先选择园区'"
              clearable
              style="width: 100%"
              @change="onFormLotChange"
            >
              <el-option v-for="name in parkNames" :key="name" :label="name" :value="name" />
            </el-select>
          </el-form-item>
          <el-form-item label="停车区域" prop="zoneId">
            <el-select
              v-model="form.zoneId"
              :disabled="!form.lotName"
              :placeholder="form.lotName ? '请选择停车区域' : '请先选择停车场'"
              clearable
              style="width: 100%"
              @change="onFormZoneChange"
            >
              <el-option v-for="zone in formZoneOptions" :key="zone.id" :label="zone.zoneName" :value="zone.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="车位编号" prop="spotNo">
            <el-select
              v-model="form.spotNo"
              :disabled="form.zoneId === ''"
              :placeholder="form.zoneId === '' ? '请先选择停车区域' : '请选择车位编号'"
              clearable
              filterable
              style="width: 100%"
              @change="onFormSpotChange"
            >
              <el-option v-for="spot in formSpotOptions" :key="spot.id" :label="spot.spotNo" :value="spot.spotNo" />
            </el-select>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">提交</el-button>
      </template>
    </el-drawer>

    <!-- 车辆权限 -->
    <el-drawer v-model="permissionVisible" title="车辆权限" direction="rtl" size="min(720px, 100%)">
      <el-descriptions :column="1" border class="vm-permission-base">
        <el-descriptions-item label="车牌号">{{ currentVehicle?.plate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="姓名">{{ currentVehicle?.owner || '-' }}</el-descriptions-item>
        <el-descriptions-item label="车辆属性">
          {{ currentVehicle ? spotPropertyLabel(currentVehicle.property) : '-' }}
        </el-descriptions-item>
      </el-descriptions>
      <div class="vm-permission-title">车辆权限</div>
      <el-table :data="permissionRows" border stripe style="width: 100%">
        <el-table-column prop="lotName" label="停车场名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="startDate" label="开始时间" width="130" />
        <el-table-column prop="endDate" label="结束时间" width="130" />
        <el-table-column prop="remark" label="权限说明" min-width="160" show-overflow-tooltip />
      </el-table>
      <template #footer>
        <el-button @click="permissionVisible = false">关闭</el-button>
      </template>
    </el-drawer>

    <!-- 导入 -->
    <el-dialog v-model="importVisible" title="导入" width="min(560px, 94vw)" :close-on-click-modal="false">
      <div class="vm-import-tip">
        <span>下载导入模版文件</span>
        <el-link type="primary" :underline="false" @click="downloadTemplate">车辆管理导入模板.xlsx</el-link>
      </div>
      <el-upload
        drag
        action="#"
        :auto-upload="false"
        :limit="1"
        accept=".xlsx,.xls"
        :on-change="onFileChange"
        :on-remove="onFileRemove"
        class="vm-import-upload"
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <div class="vm-import-hint">请上传xlsx/xls文件，大小不能超过10M</div>
      </el-upload>
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" :loading="importing" @click="submitImport">导入</el-button>
      </template>
    </el-dialog>

    <!-- 交互说明悬浮球 -->
    <InteractionNotes :notes="interactionNotes" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Search, Refresh, Plus, Upload, Download, Delete, UploadFilled } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules, type UploadFile } from 'element-plus'
import InteractionNotes from '@/components/common/InteractionNotes.vue'
import type { InteractionNote } from '@/types/interactionNote'
import {
  parkNames,
  zones,
  spots,
  vehicles,
  vehicleTypes,
  spotProperties,
  vehicleTypeLabel,
  spotPropertyLabel,
  zonesOfPark,
  zoneById,
  spotsOfZone,
  vehiclesAtSpot,
  nextVehicleId,
  type VehicleType,
  type SpotProperty,
  type ParkVehicle,
} from '@/data/parkingSpaceData'

interface PermissionRow {
  lotName: string
  startDate: string
  endDate: string
  remark: string
}

const parkAreas = ['东莞空港中心']

/* ---------------- 交互说明 ---------------- */
const interactionNotes: InteractionNote[] = [
  {
    title: '触发路径',
    type: 'trigger',
    trigger: [
      { action: '车辆管理 · 新增/编辑' },
      { action: '所属园区', value: '东莞空港中心' },
      { action: '所属停车场', value: '主地块行政车场' },
      { action: '停车区域', value: '地面1#区域' },
      { action: '车位编号', value: '011' },
    ],
  },
  {
    title: '操作前提',
    type: 'list',
    items: [
      '「车辆属性」需为**固定车位**；选「非固定车位」时「关联车位」整组隐藏，不会触发。',
      '所选车位上有其他车辆时才会弹出；车位空闲则直接选中，不弹框。',
    ],
  },
  {
    title: '弹窗样式',
    type: 'dialog',
    dialog: {
      title: '提示',
      tone: 'warning',
      text: '车位**001**已分配给**川A12345、川A14521**。是否继续分配？',
      actions: ['取消', '继续分配'],
      note: '确认框为居中模态，带警告图标；主按钮文案为「继续分配」，次按钮为「取消」。',
    },
  },
  {
    title: '两种选择的结果',
    type: 'branches',
    branches: [
      {
        label: '继续分配',
        primary: true,
        desc: '保留该车位选择，可继续填写并提交。保存后该车位下同时存在多辆车，属正常业务，不报错。',
      },
      {
        label: '取消',
        desc: '清空「车位编号」，抽屉保持在打开状态，其余已填内容不受影响，可重新选择其他车位。',
      },
    ],
  },
  {
    title: '规则说明',
    type: 'list',
    items: [
      '一个车位**允许**分配给多辆车，本提示只作告知，**不做拦截**，管理员确认后即可继续。',
      '提示文案中的车牌，为该车位当前已分配的全部车辆，多个车牌以顿号分隔；无车占用时不提示。',
      '编辑场景下排除当前车辆自身，不会因「自己已经占用该车位」而误提示。',
      '点「提交」时对该车位再做一次判断：本次已确认过的不重复弹窗，未经确认的仍会弹出。',
      '切换停车场、停车区域，或关闭后重新打开抽屉，确认状态重置，再次选中已分配车位会重新提示。',
    ],
  },
]

const permissionMap: Record<string, PermissionRow[]> = {
  粤A78SS8: [{ lotName: '主地块行政车场', startDate: '2026-08-01', endDate: '2026-08-31', remark: '固定车位月租' }],
  粤C23435: [{ lotName: '主地块行政车场', startDate: '2026-08-01', endDate: '2027-07-31', remark: '年度固定车位' }],
  京FG54321: [{ lotName: '主地块行政车场', startDate: '2026-12-01', endDate: '2026-12-31', remark: '短期授权' }],
  粤B7T186: [{ lotName: '北部区域车场', startDate: '2026-06-01', endDate: '2027-05-31', remark: '年度固定车位' }],
  粤A5Q880: [{ lotName: '北部区域车场', startDate: '2026-11-01', endDate: '2027-10-31', remark: '年度固定车位' }],
}

/* ---------------- 共享数据 ---------------- */
const allData = vehicles

/** 停车场由绑定车位所属区域反推，非固定车位为空 */
function lotNameOf(row: ParkVehicle): string {
  return zoneById(row.zoneId)?.parkName || ''
}

function zoneNameOf(row: ParkVehicle): string {
  return zoneById(row.zoneId)?.zoneName || ''
}

/* ---------------- 查询 ---------------- */
const query = reactive({
  plate: '',
  owner: '',
  vehicleType: '' as VehicleType | '',
  phone: '',
  property: '' as SpotProperty | '',
  parkArea: '',
  lotName: '',
  zoneId: '' as number | '',
  spotNo: '',
})

const applied = reactive({
  plate: '',
  owner: '',
  vehicleType: '' as VehicleType | '',
  phone: '',
  property: '' as SpotProperty | '',
  parkArea: '',
  lotName: '',
  zoneId: '' as number | '',
  spotNo: '',
})

const queryZoneOptions = computed(() => zonesOfPark(query.lotName))

const querySpotOptions = computed(() => {
  if (typeof query.zoneId !== 'number') return []
  return spots.value.filter(spot => spot.zoneId === query.zoneId)
})

function onQueryLotChange() {
  query.zoneId = ''
  query.spotNo = ''
}

function onQueryZoneChange() {
  query.spotNo = ''
}

const page = ref(1)
const pageSize = ref(10)

const filteredRows = computed<ParkVehicle[]>(() => {
  const plate = applied.plate.trim()
  const owner = applied.owner.trim()
  const phone = applied.phone.trim()
  return allData.value.filter(row => {
    if (plate && !row.plate.includes(plate)) return false
    if (owner && !row.owner.includes(owner)) return false
    if (phone && !row.phone.includes(phone)) return false
    if (applied.vehicleType && row.vehicleType !== applied.vehicleType) return false
    if (applied.property && row.property !== applied.property) return false
    if (applied.parkArea && row.parkArea !== applied.parkArea) return false
    if (applied.lotName && lotNameOf(row) !== applied.lotName) return false
    if (typeof applied.zoneId === 'number' && row.zoneId !== applied.zoneId) return false
    if (applied.spotNo && row.spotNo !== applied.spotNo) return false
    return true
  })
})

const total = computed(() => filteredRows.value.length)

const tableData = computed<ParkVehicle[]>(() => {
  const begin = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(begin, begin + pageSize.value)
})

function handleSearch() {
  Object.assign(applied, query)
  page.value = 1
}

function handleReset() {
  Object.assign(query, {
    plate: '',
    owner: '',
    vehicleType: '',
    phone: '',
    property: '',
    parkArea: '',
    lotName: '',
    zoneId: '',
    spotNo: '',
  })
  handleSearch()
}

function handleSizeChange() {
  page.value = 1
  clearSelection()
}

/* ---------------- 选择 ---------------- */
interface TableExpose {
  clearSelection: () => void
}

const tableRef = ref<TableExpose>()
const selectedRows = ref<ParkVehicle[]>([])

function onSelectionChange(rows: ParkVehicle[]) {
  selectedRows.value = rows
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

/* ---------------- 新增 / 编辑 ---------------- */
const formRef = ref<FormInstance>()
const formVisible = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const submitting = ref(false)

const defaultForm = () => ({
  plate: '',
  owner: '',
  vehicleType: '' as VehicleType | '',
  phone: '',
  property: 'fixed' as SpotProperty,
  parkArea: '',
  lotName: '',
  zoneId: '' as number | '',
  spotNo: '',
})

const form = reactive(defaultForm())

const formZoneOptions = computed(() => zonesOfPark(form.lotName))

/** 车位选项：所属区域下的全部车位，一个车位可分配多辆车 */
const formSpotOptions = computed(() => spotsOfZone(typeof form.zoneId === 'number' ? form.zoneId : null))

function onFormPropertyChange() {
  if (form.property === 'unfixed') {
    form.lotName = ''
    form.zoneId = ''
    form.spotNo = ''
  }
}

function onFormLotChange() {
  form.zoneId = ''
  form.spotNo = ''
  confirmedSpotKey.value = ''
  formRef.value?.clearValidate(['zoneId', 'spotNo'])
}

function onFormZoneChange() {
  form.spotNo = ''
  confirmedSpotKey.value = ''
  formRef.value?.clearValidate('spotNo')
}

/** 选中车位后，若该车位已分配给其他车辆，二次确认是否继续分配 */
const confirmedSpotKey = ref('')

function spotKeyOf(zoneId: number | '', spotNo: string): string {
  return typeof zoneId === 'number' && spotNo ? `${zoneId}-${spotNo}` : ''
}

function confirmSpotReuse(spotNo: string, occupied: string[]): Promise<boolean> {
  return ElMessageBox.confirm(
    `车位${spotNo}已分配给${occupied.join('、')}。是否继续分配？`,
    '提示',
    { confirmButtonText: '继续分配', cancelButtonText: '取消', type: 'warning' },
  )
    .then(() => {
      confirmedSpotKey.value = spotKeyOf(form.zoneId, spotNo)
      return true
    })
    .catch(() => {
      confirmedSpotKey.value = ''
      return false
    })
}

function onFormSpotChange(spotNo: string) {
  confirmedSpotKey.value = ''
  if (!spotNo || typeof form.zoneId !== 'number') return
  const occupied = vehiclesAtSpot(form.zoneId, spotNo, editingId.value ?? undefined)
  if (occupied.length === 0) return
  confirmSpotReuse(spotNo, occupied).then(accepted => {
    if (!accepted) form.spotNo = ''
  })
}

function validatePhone(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (value && !/^1\d{10}$/.test(value)) {
    callback(new Error('请输入 11 位手机号码'))
    return
  }
  callback()
}

function validatePlate(_rule: unknown, value: string, callback: (error?: Error) => void) {
  const plate = value.trim()
  if (!plate) {
    callback()
    return
  }
  const duplicated = allData.value.some(row => row.plate === plate && row.id !== editingId.value)
  if (duplicated) {
    callback(new Error('该车牌号已登记'))
    return
  }
  callback()
}

function validateSpotNo(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (form.property === 'unfixed') {
    callback()
    return
  }
  if (!value || typeof form.zoneId !== 'number') {
    callback(new Error('固定车位需选择停车区域与车位编号'))
    return
  }
  callback()
}

const formRules: FormRules = {
  plate: [
    { required: true, message: '请输入车牌号', trigger: 'blur' },
    { validator: validatePlate, trigger: 'blur' },
  ],
  owner: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  vehicleType: [{ required: true, message: '请选择车辆类型', trigger: 'change' }],
  phone: [
    { required: true, message: '请输入手机号码', trigger: 'blur' },
    { validator: validatePhone, trigger: 'blur' },
  ],
  property: [{ required: true, message: '请选择车辆属性', trigger: 'change' }],
  spotNo: [{ validator: validateSpotNo, trigger: 'change' }],
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  confirmedSpotKey.value = ''
  Object.assign(form, defaultForm())
  formVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: ParkVehicle) {
  isEditing.value = true
  editingId.value = row.id
  confirmedSpotKey.value = ''
  const zone = zoneById(row.zoneId)
  Object.assign(form, {
    plate: row.plate,
    owner: row.owner,
    vehicleType: row.vehicleType,
    phone: row.phone,
    property: row.property,
    parkArea: row.parkArea,
    lotName: zone?.parkName || '',
    zoneId: row.zoneId ?? '',
    spotNo: row.spotNo,
  })
  formVisible.value = true
  formRef.value?.clearValidate()
}

function submitForm() {
  formRef.value?.validate(async valid => {
    if (!valid) return
    if (form.property === 'fixed' && !form.spotNo) {
      ElMessage.warning('固定车位需关联车位编号')
      return
    }
    /* 兜底：提交时该车位仍分配给其他车辆且未经本次确认，再问一次 */
    if (form.property === 'fixed' && typeof form.zoneId === 'number') {
      const occupied = vehiclesAtSpot(form.zoneId, form.spotNo, editingId.value ?? undefined)
      const alreadyConfirmed = confirmedSpotKey.value === spotKeyOf(form.zoneId, form.spotNo)
      if (occupied.length > 0 && !alreadyConfirmed) {
        const accepted = await confirmSpotReuse(form.spotNo, occupied)
        if (!accepted) return
      }
    }
    submitting.value = true
    window.setTimeout(() => {
      const payload = {
        plate: form.plate.trim(),
        owner: form.owner.trim(),
        vehicleType: form.vehicleType as VehicleType,
        phone: form.phone.trim(),
        property: form.property as SpotProperty,
        parkArea: form.parkArea,
        zoneId: form.property === 'fixed' ? (form.zoneId as number) : null,
        spotNo: form.property === 'fixed' ? form.spotNo : '',
      }
      if (isEditing.value && editingId.value !== null) {
        const target = allData.value.find(row => row.id === editingId.value)
        if (target) Object.assign(target, payload)
      } else {
        allData.value.unshift({ id: nextVehicleId(), ...payload })
        page.value = 1
      }
      submitting.value = false
      formVisible.value = false
      confirmedSpotKey.value = ''
      ElMessage.success('保存成功')
    }, 300)
  })
}

/* ---------------- 车辆权限 ---------------- */
const permissionVisible = ref(false)
const currentVehicle = ref<ParkVehicle | null>(null)

const permissionRows = computed<PermissionRow[]>(() => {
  if (!currentVehicle.value) return []
  return permissionMap[currentVehicle.value.plate] || []
})

function openPermission(row: ParkVehicle) {
  currentVehicle.value = row
  permissionVisible.value = true
}

/* ---------------- 导入 ---------------- */
const importVisible = ref(false)
const importing = ref(false)
const importFile = ref<UploadFile | null>(null)

function openImport() {
  importFile.value = null
  importVisible.value = true
}

function onFileChange(file: UploadFile) {
  const sizeLimit = 10 * 1024 * 1024
  if (file.size && file.size > sizeLimit) {
    ElMessage.warning('文件大小不能超过 10M')
    importFile.value = null
    return
  }
  importFile.value = file
}

function onFileRemove() {
  importFile.value = null
}

function downloadTemplate() {
  const header = '车牌号,姓名,车辆类型,手机号码,车辆属性,所属园区,所属停车场,停车区域,车位编号\n'
  const sample = '粤A12345,张三,燃油车,13800000000,固定车位,东莞空港中心,主地块行政车场,地面1#区域,001\n'
  const blob = new Blob([`\uFEFF${header}${sample}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '车辆管理导入模板.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function submitImport() {
  if (!importFile.value) {
    ElMessage.warning('请先选择需要导入的文件')
    return
  }
  importing.value = true
  window.setTimeout(() => {
    importing.value = false
    importVisible.value = false
    ElMessage.success('导入成功，共新增 2 条车辆记录')
  }, 400)
}

/* ---------------- 删除 / 导出 ---------------- */
function handleDelete(row: ParkVehicle) {
  ElMessageBox.confirm('确认删除该车辆吗？', '删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      allData.value = allData.value.filter(item => item.id !== row.id)
      adjustPage()
      ElMessage.success('已删除')
    })
    .catch(() => undefined)
}

function handleBatchDelete() {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要删除的车辆')
    return
  }
  ElMessageBox.confirm('确认删除吗？', '删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      const ids = new Set(selectedRows.value.map(row => row.id))
      allData.value = allData.value.filter(item => !ids.has(item.id))
      clearSelection()
      adjustPage()
      ElMessage.success(`已删除 ${ids.size} 条车辆记录`)
    })
    .catch(() => undefined)
}

function adjustPage() {
  const maxPage = Math.max(1, Math.ceil(total.value / pageSize.value))
  if (page.value > maxPage) page.value = maxPage
}

function handleExport() {
  const header = '车牌号,姓名,车辆类别,手机号,车辆属性,园区,停车场,停车区域,车位号\n'
  const body = filteredRows.value
    .map(row =>
      [
        row.plate,
        row.owner,
        vehicleTypeLabel(row.vehicleType),
        row.phone,
        spotPropertyLabel(row.property),
        row.parkArea || '-',
        lotNameOf(row) || '-',
        zoneNameOf(row) || '-',
        row.spotNo || '-',
      ].join(','),
    )
    .join('\n')
  const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '车辆管理.csv'
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped lang="scss">
.vm-page {
  max-width: 1560px;
  padding: 20px;
}

.vm-search {
  padding: 16px 16px 0;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fff;
}

.vm-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;

  &__selected {
    margin-left: 4px;
    font-size: 13px;
    color: #606266;
  }
}

.vm-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}

.vm-form-group {
  margin: 4px 0 16px;
  padding-left: 10px;
  border-left: 3px solid #409eff;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1.2;
}

.vm-permission-base {
  margin-bottom: 20px;
}

.vm-permission-title {
  margin-bottom: 12px;
  padding-left: 10px;
  border-left: 3px solid #409eff;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1.2;
}

.vm-import-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  margin-bottom: 16px;
  border: 1px solid #d9ecff;
  border-radius: 4px;
  background: #f4f9ff;
  font-size: 13px;
  color: #606266;
}

.vm-import-upload {
  :deep(.el-upload-dragger) {
    padding: 24px 20px;
  }
}

.vm-import-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
}
</style>
