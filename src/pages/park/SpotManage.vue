<template>
  <div class="sp-page">
    <!-- 搜索栏 -->
    <el-form :model="query" inline class="sp-search">
      <el-form-item label="停车场名称">
        <el-input v-model="query.parkName" placeholder="请输入" clearable style="width: 170px" />
      </el-form-item>
      <el-form-item label="停车区域">
        <el-select v-model="query.zoneId" placeholder="全部" clearable style="width: 170px">
          <el-option-group v-for="group in zoneGroups" :key="group.parkName" :label="group.parkName">
            <el-option v-for="zone in group.zones" :key="zone.id" :label="zone.zoneName" :value="zone.id" />
          </el-option-group>
        </el-select>
      </el-form-item>
      <el-form-item label="车位编号">
        <el-input v-model="query.spotNo" placeholder="请输入" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="分配状态">
        <el-select v-model="query.allocStatus" placeholder="全部" clearable style="width: 130px">
          <el-option v-for="item in allocStatuses" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作栏 -->
    <div class="sp-actions">
      <el-button type="primary" :icon="Plus" @click="openCreate">新增</el-button>
      <el-button :icon="Grid" @click="openZoneManage">区域管理</el-button>
      <el-button :icon="MagicStick" @click="openAutoGenerate">自动生成</el-button>
      <el-button :icon="Download" @click="handleExport">导出</el-button>
      <el-button type="danger" plain :icon="Delete" @click="handleBatchDelete">批量删除</el-button>
      <span class="sp-actions__selected">已选 {{ selectedRows.length }} 项</span>
      <el-button link type="primary" @click="clearSelection">清空</el-button>
    </div>

    <!-- 车位列表 -->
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
      <el-table-column prop="spotNo" label="车位编号" width="150" />
      <el-table-column prop="parkName" label="停车场名称" min-width="190" show-overflow-tooltip />
      <el-table-column prop="zoneName" label="停车区域" min-width="160" show-overflow-tooltip />
      <el-table-column label="车位类型" width="130">
        <template #default="{ row }">{{ spotTypeLabel(row.spotType) }}</template>
      </el-table-column>
      <el-table-column label="关联车辆" min-width="180">
        <template #default="{ row }">{{ row.vehiclePlates.join('、') || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="sp-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 新增 / 编辑车位 -->
    <el-drawer
      v-model="formVisible"
      :title="isEditing ? '编辑车位' : '新增车位'"
      direction="rtl"
      size="min(460px, 100%)"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="88px" label-position="right">
        <el-form-item label="停车场" prop="parkName">
          <el-select v-model="form.parkName" placeholder="请选择停车场" style="width: 100%" @change="onFormParkChange">
            <el-option v-for="name in parkNames" :key="name" :label="name" :value="name" />
          </el-select>
        </el-form-item>
        <el-form-item label="停车区域" prop="zoneId">
          <el-select
            v-model="form.zoneId"
            :disabled="!form.parkName"
            :placeholder="form.parkName ? '请选择停车区域' : '请先选择停车场'"
            style="width: 100%"
          >
            <el-option
              v-for="zone in formZoneOptions"
              :key="zone.id"
              :label="zone.zoneName"
              :value="zone.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="车位编号" prop="spotNo">
          <el-input v-model="form.spotNo" placeholder="请输入车位编号" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="车位类型" prop="spotType">
          <el-select v-model="form.spotType" placeholder="请选择车位类型" style="width: 100%">
            <el-option v-for="item in spotTypes" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">提交</el-button>
      </template>
    </el-drawer>

    <!-- 自动生成 -->
    <el-dialog
      v-model="autoVisible"
      title="自动生成"
      width="min(620px, 94vw)"
      :close-on-click-modal="false"
    >
      <el-form ref="autoFormRef" :model="autoForm" :rules="autoRules" label-width="100px" label-position="right">
        <el-form-item label="停车场名称" prop="parkName">
          <el-select v-model="autoForm.parkName" placeholder="请选择停车场名称" style="width: 100%" @change="onAutoParkChange">
            <el-option v-for="name in parkNames" :key="name" :label="name" :value="name" />
          </el-select>
        </el-form-item>
        <el-form-item label="停车区域" prop="zoneId">
          <el-select
            v-model="autoForm.zoneId"
            :disabled="!autoForm.parkName"
            :placeholder="autoForm.parkName ? '请选择停车区域' : '请先选择停车场'"
            style="width: 100%"
          >
            <el-option
              v-for="zone in autoZoneOptions"
              :key="zone.id"
              :label="zone.zoneName"
              :value="zone.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="起始编号" prop="startNo">
          <el-input v-model="autoForm.startNo" placeholder="请输入起始编号" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="车位类型" prop="spotType">
          <el-select v-model="autoForm.spotType" placeholder="请选择车位类型" style="width: 100%">
            <el-option v-for="item in spotTypes" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="数量" prop="count">
          <el-input v-model="autoForm.count" placeholder="请输入数量" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="autoVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAutoGenerate">确定</el-button>
      </template>
    </el-dialog>

    <!-- 区域管理 -->
    <el-drawer v-model="zoneDrawerVisible" title="区域管理" direction="rtl" size="min(720px, 100%)">
      <div class="sp-zone-toolbar">
        <el-select v-model="zoneParkFilter" placeholder="全部车场" clearable style="width: 200px">
          <el-option v-for="name in parkNames" :key="name" :label="name" :value="name" />
        </el-select>
        <el-button type="primary" :icon="Plus" @click="openZoneCreate">新增区域</el-button>
      </div>
      <el-table :data="zoneRows" row-key="id" border stripe style="width: 100%">
        <el-table-column prop="parkName" label="所属车场" min-width="180" show-overflow-tooltip />
        <el-table-column prop="zoneName" label="区域名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="已配车位数" width="110" align="center">
          <template #default="{ row }">{{ row.spotCount }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openZoneEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleZoneDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="zoneDrawerVisible = false">关闭</el-button>
      </template>
    </el-drawer>

    <!-- 新增 / 编辑区域 -->
    <el-dialog
      v-model="zoneFormVisible"
      :title="zoneEditingId === null ? '新增区域' : '编辑区域'"
      width="min(480px, 94vw)"
      :close-on-click-modal="false"
    >
      <el-form ref="zoneFormRef" :model="zoneForm" :rules="zoneRules" label-width="88px" label-position="right">
        <el-form-item label="所属车场" prop="parkName">
          <el-select v-model="zoneForm.parkName" placeholder="请选择所属车场" style="width: 100%">
            <el-option v-for="name in parkNames" :key="name" :label="name" :value="name" />
          </el-select>
        </el-form-item>
        <el-form-item label="区域名称" prop="zoneName">
          <el-input v-model="zoneForm.zoneName" placeholder="如：地面1#区域、地下车库" maxlength="30" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="zoneFormVisible = false">取消</el-button>
        <el-button type="primary" @click="submitZone">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Search, Plus, MagicStick, Download, Delete, Grid } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  parkNames,
  spotTypes,
  spotTypeLabel,
  zones as sharedZones,
  spots as sharedSpots,
  vehiclesAtSpot,
  nextZoneId,
  nextSpotId,
  type SpotType,
} from '@/data/parkingSpaceData'

type AllocStatus = 'allocated' | 'unallocated'

interface SpotZone {
  id: number
  parkName: string
  zoneName: string
}

interface SpotRow {
  id: number
  zoneId: number
  spotNo: string
  spotType: SpotType
}

interface SpotViewRow extends SpotRow {
  parkName: string
  zoneName: string
  vehiclePlates: string[]
}

const allocStatuses: { label: string; value: AllocStatus }[] = [
  { label: '已分配', value: 'allocated' },
  { label: '未分配', value: 'unallocated' },
]

/* ---------------- 共享数据 ---------------- */
/* 停车场 → 停车区域 → 车位，以及车辆与车位的绑定关系，与车辆管理同源 */
const zones = sharedZones
const allData = sharedSpots

const zoneMap = computed(() => new Map(zones.value.map(zone => [zone.id, zone])))

const zoneGroups = computed(() =>
  parkNames
    .map(name => ({ parkName: name, zones: zones.value.filter(zone => zone.parkName === name) }))
    .filter(group => group.zones.length > 0),
)

function zonesOfPark(parkName: string): SpotZone[] {
  if (!parkName) return []
  return zones.value.filter(zone => zone.parkName === parkName)
}

/* ---------------- 查询 ---------------- */
const query = reactive({
  parkName: '',
  zoneId: '' as number | '',
  spotNo: '',
  allocStatus: '' as AllocStatus | '',
})

const applied = reactive({
  parkName: '',
  zoneId: '' as number | '',
  spotNo: '',
  allocStatus: '' as AllocStatus | '',
})

const page = ref(1)
const pageSize = ref(10)

const viewRows = computed<SpotViewRow[]>(() =>
  allData.value.map(row => {
    const zone = zoneMap.value.get(row.zoneId)
    return {
      ...row,
      parkName: zone?.parkName || '-',
      zoneName: zone?.zoneName || '-',
      /* 关联车辆由车辆管理中绑定的车位反查，两页同源；一个车位可分配多辆车 */
      vehiclePlates: vehiclesAtSpot(row.zoneId, row.spotNo),
    }
  }),
)

const filteredRows = computed<SpotViewRow[]>(() => {
  const parkName = applied.parkName.trim()
  const spotNo = applied.spotNo.trim()
  return viewRows.value.filter(row => {
    if (parkName && !row.parkName.includes(parkName)) return false
    if (typeof applied.zoneId === 'number' && row.zoneId !== applied.zoneId) return false
    if (spotNo && !row.spotNo.includes(spotNo)) return false
    if (applied.allocStatus === 'allocated' && row.vehiclePlates.length === 0) return false
    if (applied.allocStatus === 'unallocated' && row.vehiclePlates.length > 0) return false
    return true
  })
})

const total = computed(() => filteredRows.value.length)

const tableData = computed<SpotViewRow[]>(() => {
  const begin = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(begin, begin + pageSize.value)
})

function handleSearch() {
  applied.parkName = query.parkName
  applied.zoneId = query.zoneId
  applied.spotNo = query.spotNo
  applied.allocStatus = query.allocStatus
  page.value = 1
}

function handleReset() {
  query.parkName = ''
  query.zoneId = ''
  query.spotNo = ''
  query.allocStatus = ''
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
const selectedRows = ref<SpotViewRow[]>([])

function onSelectionChange(rows: SpotViewRow[]) {
  selectedRows.value = rows
}

function clearSelection() {
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

/* ---------------- 新增 / 编辑车位 ---------------- */
const formRef = ref<FormInstance>()
const formVisible = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const submitting = ref(false)

const defaultForm = () => ({
  parkName: '',
  zoneId: '' as number | '',
  spotNo: '',
  spotType: '' as SpotType | '',
})

const form = reactive(defaultForm())

const formZoneOptions = computed(() => zonesOfPark(form.parkName))

function onFormParkChange() {
  form.zoneId = ''
  formRef.value?.clearValidate('zoneId')
}

function validateSpotNo(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (!value || typeof form.zoneId !== 'number') {
    callback()
    return
  }
  const duplicated = allData.value.some(
    row => row.zoneId === form.zoneId && row.spotNo === value.trim() && row.id !== editingId.value,
  )
  if (duplicated) {
    callback(new Error('该区域下已存在相同车位编号'))
    return
  }
  callback()
}

const formRules: FormRules = {
  parkName: [{ required: true, message: '请选择车场', trigger: 'change' }],
  zoneId: [{ required: true, message: '请选择停车区域', trigger: 'change' }],
  spotNo: [
    { required: true, message: '请输入车位编号', trigger: 'blur' },
    { validator: validateSpotNo, trigger: 'blur' },
  ],
  spotType: [{ required: true, message: '请选择车位类型', trigger: 'change' }],
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  Object.assign(form, defaultForm())
  formVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: SpotViewRow) {
  isEditing.value = true
  editingId.value = row.id
  const zone = zoneMap.value.get(row.zoneId)
  Object.assign(form, {
    parkName: zone?.parkName || '',
    zoneId: row.zoneId,
    spotNo: row.spotNo,
    spotType: row.spotType,
  })
  formVisible.value = true
  formRef.value?.clearValidate()
}

function submitForm() {
  formRef.value?.validate(valid => {
    if (!valid) return
    submitting.value = true
    window.setTimeout(() => {
      if (isEditing.value && editingId.value !== null) {
        const target = allData.value.find(row => row.id === editingId.value)
        if (target) {
          target.zoneId = form.zoneId as number
          target.spotNo = form.spotNo.trim()
          target.spotType = form.spotType as SpotType
        }
      } else {
        allData.value.unshift({
          id: nextSpotId(),
          zoneId: form.zoneId as number,
          spotNo: form.spotNo.trim(),
          spotType: form.spotType as SpotType,
        })
        page.value = 1
      }
      submitting.value = false
      formVisible.value = false
      ElMessage.success('保存成功')
    }, 300)
  })
}

/* ---------------- 自动生成 ---------------- */
const autoFormRef = ref<FormInstance>()
const autoVisible = ref(false)
const autoForm = reactive({
  parkName: '',
  zoneId: '' as number | '',
  startNo: '',
  spotType: '' as SpotType | '',
  count: '',
})

const autoZoneOptions = computed(() => zonesOfPark(autoForm.parkName))

function onAutoParkChange() {
  autoForm.zoneId = ''
  autoFormRef.value?.clearValidate('zoneId')
}

function openAutoGenerate() {
  Object.assign(autoForm, { parkName: '', zoneId: '', startNo: '', spotType: '', count: '' })
  autoVisible.value = true
  autoFormRef.value?.clearValidate()
}

function validateStartNo(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (value && !/\d$/.test(value.trim())) {
    callback(new Error('起始编号需以数字结尾，便于连续生成'))
    return
  }
  callback()
}

function validateCount(_rule: unknown, value: string, callback: (error?: Error) => void) {
  const count = Number(value)
  if (value === '' || Number.isNaN(count)) {
    callback(new Error('请输入数量'))
    return
  }
  if (!Number.isInteger(count) || count < 1 || count > 200) {
    callback(new Error('数量需为 1-200 的整数'))
    return
  }
  callback()
}

const autoRules: FormRules = {
  parkName: [{ required: true, message: '请选择停车场名称', trigger: 'change' }],
  zoneId: [{ required: true, message: '请选择停车区域', trigger: 'change' }],
  startNo: [
    { required: true, message: '请输入起始编号', trigger: 'blur' },
    { validator: validateStartNo, trigger: 'blur' },
  ],
  spotType: [{ required: true, message: '请选择车位类型', trigger: 'change' }],
  count: [{ validator: validateCount, trigger: 'blur' }],
}

function bumpNo(no: string, offset: number): string {
  const matched = no.match(/^(.*?)(\d+)$/)
  if (!matched) return offset === 0 ? no : `${no}${offset}`
  const prefix = matched[1]
  const digits = matched[2]
  return `${prefix}${String(Number(digits) + offset).padStart(digits.length, '0')}`
}

function submitAutoGenerate() {
  autoFormRef.value?.validate(valid => {
    if (!valid) return
    const count = Number(autoForm.count)
    const zoneId = autoForm.zoneId as number
    const startNo = autoForm.startNo.trim()
    const numbers: string[] = []
    for (let i = 0; i < count; i++) {
      numbers.push(bumpNo(startNo, i))
    }
    const existed = numbers.find(no => allData.value.some(row => row.zoneId === zoneId && row.spotNo === no))
    if (existed) {
      ElMessage.warning(`该区域下已存在车位编号 ${existed}，请更换起始编号`)
      return
    }
    const created: SpotRow[] = numbers.map(no => ({
      id: nextSpotId(),
      zoneId,
      spotNo: no,
      spotType: autoForm.spotType as SpotType,
    }))
    allData.value = [...created, ...allData.value]
    autoVisible.value = false
    page.value = 1
    ElMessage.success(`已生成 ${count} 个车位`)
  })
}

/* ---------------- 删除车位 ---------------- */
function handleDelete(row: SpotViewRow) {
  ElMessageBox.confirm('确认删除该车位吗？', '删除', {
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
    ElMessage.warning('请先选择要删除的车位')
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
      ElMessage.success(`已删除 ${ids.size} 个车位`)
    })
    .catch(() => undefined)
}

function adjustPage() {
  const maxPage = Math.max(1, Math.ceil(total.value / pageSize.value))
  if (page.value > maxPage) page.value = maxPage
}

/* ---------------- 区域管理 ---------------- */
const zoneDrawerVisible = ref(false)
const zoneParkFilter = ref('')

function spotCountOfZone(zoneId: number): number {
  return allData.value.filter(row => row.zoneId === zoneId).length
}

const zoneRows = computed(() =>
  zones.value
    .filter(zone => !zoneParkFilter.value || zone.parkName === zoneParkFilter.value)
    .map(zone => ({ ...zone, spotCount: spotCountOfZone(zone.id) })),
)

function openZoneManage() {
  zoneParkFilter.value = ''
  zoneDrawerVisible.value = true
}

const zoneFormRef = ref<FormInstance>()
const zoneFormVisible = ref(false)
const zoneEditingId = ref<number | null>(null)
const zoneForm = reactive({ parkName: '', zoneName: '' })

const zoneRules: FormRules = {
  parkName: [{ required: true, message: '请选择所属车场', trigger: 'change' }],
  zoneName: [{ required: true, message: '请输入区域名称', trigger: 'blur' }],
}

function openZoneCreate() {
  zoneEditingId.value = null
  Object.assign(zoneForm, { parkName: zoneParkFilter.value || '', zoneName: '' })
  zoneFormVisible.value = true
  zoneFormRef.value?.clearValidate()
}

function openZoneEdit(row: SpotZone) {
  zoneEditingId.value = row.id
  Object.assign(zoneForm, { parkName: row.parkName, zoneName: row.zoneName })
  zoneFormVisible.value = true
  zoneFormRef.value?.clearValidate()
}

function submitZone() {
  zoneFormRef.value?.validate(valid => {
    if (!valid) return
    const zoneName = zoneForm.zoneName.trim()
    const duplicated = zones.value.some(
      zone =>
        zone.parkName === zoneForm.parkName && zone.zoneName === zoneName && zone.id !== zoneEditingId.value,
    )
    if (duplicated) {
      ElMessage.warning('该车场下已存在同名区域')
      return
    }
    if (zoneEditingId.value !== null) {
      const target = zones.value.find(zone => zone.id === zoneEditingId.value)
      if (target) {
        target.parkName = zoneForm.parkName
        target.zoneName = zoneName
      }
    } else {
      zones.value.push({ id: nextZoneId(), parkName: zoneForm.parkName, zoneName })
    }
    zoneFormVisible.value = false
    ElMessage.success('保存成功')
  })
}

function handleZoneDelete(row: SpotZone) {
  const count = spotCountOfZone(row.id)
  if (count > 0) {
    ElMessageBox.alert(`该区域下已有 ${count} 个车位，请先移除车位后再删除`, '无法删除', {
      confirmButtonText: '知道了',
      type: 'warning',
    })
    return
  }
  ElMessageBox.confirm('确认删除该区域吗？', '删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      zones.value = zones.value.filter(zone => zone.id !== row.id)
      if (applied.zoneId === row.id) {
        applied.zoneId = ''
        query.zoneId = ''
      }
      ElMessage.success('已删除')
    })
    .catch(() => undefined)
}

/* ---------------- 导出 ---------------- */
function handleExport() {
  const header = '车位编号,停车场名称,停车区域,车位类型,关联车辆\n'
  const body = filteredRows.value
    .map(row =>
      [row.spotNo, row.parkName, row.zoneName, spotTypeLabel(row.spotType), row.vehiclePlates.join('、') || '-'].join(','),
    )
    .join('\n')
  const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '车位管理.csv'
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped lang="scss">
.sp-page {
  max-width: 1560px;
  padding: 20px;
}

.sp-search {
  padding: 16px 16px 0;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fff;
}

.sp-actions {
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

.sp-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}

.sp-zone-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
}
</style>
