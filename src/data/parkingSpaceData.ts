/**
 * 停车空间共享数据：车位管理（SpotManage）与车辆管理（VehicleManage）共用。
 *
 * 口径：
 *   · 停车场 → 停车区域 → 车位 三级，车位编号在停车区域内唯一；
 *   · 车辆只绑定具体车位，停车场与停车区域由车位反推；
 *   · 一个车位可分配多辆车，车位不因已有车辆而从选项中消失；
 *   · 非固定车位不绑定车位。
 */
import { ref } from 'vue'

export type SpotType = 'staff' | 'external'
export type VehicleType = 'fuel' | 'newEnergy'
export type SpotProperty = 'fixed' | 'unfixed'

export interface ParkZone {
  id: number
  parkName: string
  zoneName: string
}

export interface ParkSpot {
  id: number
  zoneId: number
  spotNo: string
  spotType: SpotType
}

export interface ParkVehicle {
  id: number
  plate: string
  owner: string
  vehicleType: VehicleType
  phone: string
  property: SpotProperty
  parkArea: string
  /** 绑定的停车区域，非固定车位为 null */
  zoneId: number | null
  /** 绑定的车位编号（区域内唯一，同一车位可被多辆车绑定），非固定车位为空 */
  spotNo: string
}

/* ---------------- 枚举 ---------------- */
export const parkNames = ['主地块行政车场', '北部区域车场']

export const spotTypes: { label: string; value: SpotType }[] = [
  { label: '员工车位', value: 'staff' },
  { label: '外部车位', value: 'external' },
]

export const vehicleTypes: { label: string; value: VehicleType }[] = [
  { label: '燃油车', value: 'fuel' },
  { label: '新能源', value: 'newEnergy' },
]

export const spotProperties: { label: string; value: SpotProperty }[] = [
  { label: '固定车位', value: 'fixed' },
  { label: '非固定车位', value: 'unfixed' },
]

export function spotTypeLabel(type: SpotType): string {
  return spotTypes.find(item => item.value === type)?.label || '-'
}

export function vehicleTypeLabel(type: VehicleType): string {
  return vehicleTypes.find(item => item.value === type)?.label || '-'
}

export function spotPropertyLabel(property: SpotProperty): string {
  return spotProperties.find(item => item.value === property)?.label || '-'
}

/* ---------------- 停车区域 ---------------- */
export const zones = ref<ParkZone[]>([
  { id: 1, parkName: '主地块行政车场', zoneName: '地面1#区域' },
  { id: 2, parkName: '主地块行政车场', zoneName: '地下车库' },
  { id: 3, parkName: '主地块行政车场', zoneName: '地面2#区域' },
  { id: 4, parkName: '北部区域车场', zoneName: '地面A区' },
  { id: 5, parkName: '北部区域车场', zoneName: '地面B区' },
])

/* ---------------- 车位 ---------------- */
function buildSpots(): ParkSpot[] {
  const plan = [
    { zoneId: 1, count: 12, externalEvery: 5 },
    { zoneId: 2, count: 16, externalEvery: 6 },
    { zoneId: 3, count: 8, externalEvery: 4 },
    { zoneId: 4, count: 10, externalEvery: 5 },
    { zoneId: 5, count: 6, externalEvery: 3 },
  ]
  const rows: ParkSpot[] = []
  let id = 1
  plan.forEach(item => {
    for (let i = 1; i <= item.count; i++) {
      rows.push({
        id: id++,
        zoneId: item.zoneId,
        spotNo: String(i).padStart(3, '0'),
        spotType: i % item.externalEvery === 0 ? 'external' : 'staff',
      })
    }
  })
  return rows
}

export const spots = ref<ParkSpot[]>(buildSpots())

/* ---------------- 车辆 ---------------- */
export const vehicles = ref<ParkVehicle[]>([
  { id: 1, plate: '粤A78SS8', owner: '张山', vehicleType: 'fuel', phone: '18822787888', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '002' },
  { id: 2, plate: '粤C23435', owner: '王五', vehicleType: 'fuel', phone: '13222223332', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '005' },
  { id: 3, plate: '粤C24435', owner: '王五', vehicleType: 'fuel', phone: '13222223332', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '005' },
  { id: 4, plate: '湘M22222', owner: '王五', vehicleType: 'fuel', phone: '13344445555', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '007' },
  { id: 5, plate: '湘M22223', owner: '陈国栋', vehicleType: 'fuel', phone: '13233322222', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '009' },
  { id: 6, plate: '京FG54321', owner: '李四', vehicleType: 'fuel', phone: '13333333333', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '001' },
  { id: 7, plate: '粤B111111', owner: '刘敏', vehicleType: 'fuel', phone: '14444445555', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '010' },
  { id: 8, plate: '川A12345', owner: '张三', vehicleType: 'fuel', phone: '13111112222', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '011' },
  { id: 9, plate: '粤S6K902', owner: '黄伟', vehicleType: 'newEnergy', phone: '13902456781', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '012' },
  { id: 10, plate: '粤L9D517', owner: '周文杰', vehicleType: 'fuel', phone: '13807651234', property: 'unfixed', parkArea: '东莞空港中心', zoneId: null, spotNo: '' },
  { id: 11, plate: '粤B7T186', owner: '吴建华', vehicleType: 'fuel', phone: '13712348890', property: 'fixed', parkArea: '东莞空港中心', zoneId: 4, spotNo: '001' },
  { id: 12, plate: '粤A5Q880', owner: '郑晓东', vehicleType: 'newEnergy', phone: '13509872345', property: 'fixed', parkArea: '东莞空港中心', zoneId: 4, spotNo: '002' },
  { id: 13, plate: '粤S3M640', owner: '何静', vehicleType: 'newEnergy', phone: '13602336677', property: 'fixed', parkArea: '东莞空港中心', zoneId: 4, spotNo: '003' },
  { id: 14, plate: '粤B8F321', owner: '梁志强', vehicleType: 'fuel', phone: '13245678890', property: 'unfixed', parkArea: '东莞空港中心', zoneId: null, spotNo: '' },
  { id: 15, plate: '粤A2N469', owner: '罗小兰', vehicleType: 'newEnergy', phone: '13399001122', property: 'fixed', parkArea: '东莞空港中心', zoneId: 4, spotNo: '004' },
  { id: 16, plate: '粤S7H238', owner: '谢文涛', vehicleType: 'fuel', phone: '13888776655', property: 'unfixed', parkArea: '东莞空港中心', zoneId: null, spotNo: '' },
  { id: 17, plate: '粤B4C916', owner: '杨春梅', vehicleType: 'newEnergy', phone: '13911223344', property: 'fixed', parkArea: '东莞空港中心', zoneId: 2, spotNo: '014' },
  { id: 18, plate: '粤A9K152', owner: '邓志远', vehicleType: 'fuel', phone: '13055667788', property: 'fixed', parkArea: '东莞空港中心', zoneId: 2, spotNo: '015' },
  /* 同一车位分配给多辆车：地面1#区域 001 由李四、张三共用，002 由张山、陈国栋共用，011 由张三、王五共用 */
  { id: 19, plate: '粤S2P703', owner: '陈国栋', vehicleType: 'fuel', phone: '13233322222', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '002' },
  { id: 20, plate: '粤B6L418', owner: '郑晓东', vehicleType: 'newEnergy', phone: '13509872345', property: 'fixed', parkArea: '东莞空港中心', zoneId: 2, spotNo: '014' },
  { id: 21, plate: '川A14521', owner: '张三', vehicleType: 'fuel', phone: '13111112222', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '011' },
  { id: 22, plate: '粤B3H690', owner: '李四', vehicleType: 'newEnergy', phone: '13333333333', property: 'fixed', parkArea: '东莞空港中心', zoneId: 1, spotNo: '001' },
])

/* ---------------- 在场车辆 ---------------- */
export type InParkKind = 'fixed' | 'unfixed' | 'temporary'

export interface InParkVehicle {
  id: number
  plate: string
  lotName: string
  /** fixed 固定车位、unfixed 非固定车位、temporary 临时车辆 */
  kind: InParkKind
  enterTime: string
}

/** 当前在场记录，供车行看板统计空车位使用 */
export const inParkVehicles = ref<InParkVehicle[]>([
  { id: 1, plate: '粤A78SS8', lotName: '主地块行政车场', kind: 'fixed', enterTime: '2026-12-09 08:12' },
  { id: 2, plate: '粤C23435', lotName: '主地块行政车场', kind: 'fixed', enterTime: '2026-12-09 08:26' },
  { id: 3, plate: '京FG54321', lotName: '主地块行政车场', kind: 'fixed', enterTime: '2026-12-09 08:41' },
  { id: 4, plate: '粤B111111', lotName: '主地块行政车场', kind: 'fixed', enterTime: '2026-12-09 09:03' },
  { id: 5, plate: '粤S6K902', lotName: '主地块行政车场', kind: 'fixed', enterTime: '2026-12-09 09:18' },
  { id: 6, plate: '湘M22222', lotName: '主地块行政车场', kind: 'fixed', enterTime: '2026-12-09 09:35' },
  { id: 7, plate: '粤L9D517', lotName: '主地块行政车场', kind: 'unfixed', enterTime: '2026-12-09 09:52' },
  { id: 8, plate: '粤S7H238', lotName: '主地块行政车场', kind: 'unfixed', enterTime: '2026-12-09 10:07' },
  { id: 9, plate: '粤S·T3312', lotName: '主地块行政车场', kind: 'temporary', enterTime: '2026-12-09 10:21' },
  { id: 10, plate: '粤B·T7745', lotName: '主地块行政车场', kind: 'temporary', enterTime: '2026-12-09 10:44' },
  { id: 11, plate: '粤A·T9021', lotName: '主地块行政车场', kind: 'temporary', enterTime: '2026-12-09 11:02' },
  { id: 12, plate: '粤B7T186', lotName: '北部区域车场', kind: 'fixed', enterTime: '2026-12-09 08:05' },
  { id: 13, plate: '粤A5Q880', lotName: '北部区域车场', kind: 'fixed', enterTime: '2026-12-09 08:33' },
  { id: 14, plate: '粤S3M640', lotName: '北部区域车场', kind: 'fixed', enterTime: '2026-12-09 09:11' },
  { id: 15, plate: '粤B8F321', lotName: '北部区域车场', kind: 'unfixed', enterTime: '2026-12-09 09:47' },
  { id: 16, plate: '粤S·T5580', lotName: '北部区域车场', kind: 'temporary', enterTime: '2026-12-09 10:15' },
  { id: 17, plate: '粤B·T2266', lotName: '北部区域车场', kind: 'temporary', enterTime: '2026-12-09 10:58' },
])

/* ---------------- 编号生成 ---------------- */
const seeds = {
  zone: zones.value.length + 1,
  spot: spots.value.length + 1,
  vehicle: vehicles.value.length + 1,
}

export function nextZoneId(): number {
  return seeds.zone++
}

export function nextSpotId(): number {
  return seeds.spot++
}

export function nextVehicleId(): number {
  return seeds.vehicle++
}

/* ---------------- 查询辅助 ---------------- */
export function zonesOfPark(parkName: string): ParkZone[] {
  if (!parkName) return []
  return zones.value.filter(zone => zone.parkName === parkName)
}

export function zoneById(zoneId: number | null): ParkZone | undefined {
  if (zoneId === null) return undefined
  return zones.value.find(zone => zone.id === zoneId)
}

/** 车位已分配的全部车牌，未分配返回空数组；exceptVehicleId 用于编辑时排除自身 */
export function vehiclesAtSpot(zoneId: number, spotNo: string, exceptVehicleId?: number): string[] {
  return vehicles.value
    .filter(
      vehicle =>
        vehicle.zoneId === zoneId &&
        vehicle.spotNo === spotNo &&
        vehicle.id !== exceptVehicleId,
    )
    .map(vehicle => vehicle.plate)
}

/** 区域内的全部车位；车位可被多车分配，不按占用过滤 */
export function spotsOfZone(zoneId: number | null): ParkSpot[] {
  if (zoneId === null) return []
  return spots.value.filter(spot => spot.zoneId === zoneId)
}

/* ---------------- 车位统计 ---------------- */
export interface SpotStats {
  /** 总车位 */
  totalSpots: number
  /** 已分配车位：被固定车位车辆占用的车位数（一个车位多车只计一次） */
  allocatedSpots: number
  /** 在场非固定车位车辆数 */
  unfixedInPark: number
  /** 在场临时车辆数 */
  temporaryInPark: number
  /** 空车位 = 总车位 - 已分配 - 在场非固定 - 在场临时 */
  freeSpots: number
  /** 当前车流量：在场车辆总数 */
  currentTraffic: number
}

/** 按停车场统计车位指标；lotName 为空表示全部车场 */
export function spotStatsOf(lotName: string): SpotStats {
  const zoneIdsOfLot = new Set(
    zones.value.filter(zone => !lotName || zone.parkName === lotName).map(zone => zone.id),
  )

  const totalSpots = spots.value.filter(spot => zoneIdsOfLot.has(spot.zoneId)).length

  /* 已分配按车位去重：同一车位分给多辆车只占一个车位 */
  const allocatedKeys = new Set(
    vehicles.value
      .filter(vehicle => vehicle.zoneId !== null && vehicle.spotNo && zoneIdsOfLot.has(vehicle.zoneId))
      .map(vehicle => `${vehicle.zoneId}-${vehicle.spotNo}`),
  )

  const inParkOfLot = inParkVehicles.value.filter(vehicle => !lotName || vehicle.lotName === lotName)
  const unfixedInPark = inParkOfLot.filter(vehicle => vehicle.kind === 'unfixed').length
  const temporaryInPark = inParkOfLot.filter(vehicle => vehicle.kind === 'temporary').length

  return {
    totalSpots,
    allocatedSpots: allocatedKeys.size,
    unfixedInPark,
    temporaryInPark,
    freeSpots: totalSpots - allocatedKeys.size - unfixedInPark - temporaryInPark,
    currentTraffic: inParkOfLot.length,
  }
}
