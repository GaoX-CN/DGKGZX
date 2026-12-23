/**
 * 便捷通行 · 门禁链路共享状态
 *
 * 用途：门禁授权审核配置、门禁授权配置、通行权限开通、门禁授权审核、权限下发记录
 * 五页共用同一份状态，保证「配了什么 → 谁被展开 → 哪些设备需要审核 → 审了什么 → 下发了几次」能对上。
 *
 * 主链路：
 *   配置（对象 × 门禁组）→ 按组展开成「人员 × 设备」（未开通）
 *   → 开通（一套通行时间）→ 对每台设备判断是否命中启用中的审核规则
 *     · 未命中：直接下发
 *     · 命中且已有有效审核通过结论：直接下发（不重审）
 *     · 命中且无有效结论：该设备暂缓下发，按人员生成一条审核单（单据只含命中的设备）
 *   → 审核通过：删全部重发完整并集；驳回：本次不执行，已下发的部分保留
 *   → 关闭权限：权限归零，已审结论随之失效，未完成审核单自动终止
 *
 * 人工补偿动作（通行权限开通页）：
 *   → 重试：已开通人员按当前通行时间与最新设备范围再跑一次下发，用于程序判断／下发出错时
 *     手工补齐；不改通行时间、不重复生成审核单，审核中与已驳回的设备仍不下发
 *   → 重发审核：已驳回且仍命中启用中审核规则的设备重新提交审核，原驳回单据保留为历史
 */

import { reactive, ref } from 'vue'
import { groupMap, personGroupMap, personMap, persons } from './accessControlData'
import type { PersonItem } from './accessControlData'

/* ---------------- 组织与机构类型 ---------------- */
export type OrgType = '租户' | '监管单位' | '内部单位' | '物业单位' | '服务外包单位'

export interface OrgInfo {
  name: string
  type: OrgType
}

export const orgList: OrgInfo[] = [
  { name: '顺丰航空', type: '租户' },
  { name: '菜鸟供应链', type: '租户' },
  { name: '海关', type: '监管单位' },
  { name: '边检', type: '监管单位' },
  { name: '园区运营方（管理公司）', type: '内部单位' },
  { name: '园区物业服务中心', type: '物业单位' },
  { name: '安保外包服务商', type: '服务外包单位' },
  { name: '保洁外包服务商', type: '服务外包单位' },
]

export function orgTypeOf(name: string): OrgType | '' {
  return orgList.find(org => org.name === name)?.type || ''
}

/* ---------------- 审核规则 ---------------- */
export interface ReviewRule {
  id: number
  name: string
  orgTypes: OrgType[]
  orgs: string[]
  gateIds: string[]
  enabled: boolean
  remark: string
  updatedBy: string
  updatedAt: string
}

const seedRules: ReviewRule[] = [
  {
    id: 1,
    name: '租户类机构 · 园区大门授权审核',
    orgTypes: ['租户'],
    orgs: [],
    gateIds: ['park-main-gate', 'park-cargo-gate', 'park-staff-gate'],
    enabled: true,
    remark: '按机构类型配置，新入驻租户自动纳入',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-11-04 09:12',
  },
  {
    id: 2,
    name: '监管单位 · 园区大门授权审核',
    orgTypes: ['监管单位'],
    orgs: [],
    gateIds: ['park-main-gate', 'park-cargo-gate', 'park-visitor-gate'],
    enabled: true,
    remark: '海关、边检等监管单位共用园区大门',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-11-04 09:15',
  },
  {
    id: 3,
    name: '服务外包单位 · 公共通道授权审核',
    orgTypes: ['服务外包单位'],
    orgs: [],
    gateIds: ['ctrl-1f-1', 'ctrl-1f-2', 'ctrl-1f-3', 'ctrl-1f-4', 'park-staff-gate'],
    enabled: true,
    remark: '保洁、安保等外包人员流动性大，统一受控',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-11-04 09:20',
  },
  {
    id: 4,
    name: '内部单位 · 设备机房授权审核',
    orgTypes: ['内部单位'],
    orgs: [],
    gateIds: ['bldg-a-room', 'ctrl-1f-1'],
    enabled: true,
    remark: '机房属重点部位，内部单位同样需审批',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-11-03 16:40',
  },
  {
    id: 5,
    name: '物业单位 · 设备机房授权审核',
    orgTypes: ['物业单位'],
    orgs: [],
    gateIds: ['bldg-a-room', 'ctrl-1f-2'],
    enabled: true,
    remark: '',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-11-03 16:42',
  },
  {
    id: 6,
    name: '顺丰航空 · 冷链作业区授权审核',
    orgTypes: [],
    orgs: ['顺丰航空'],
    gateIds: ['cold-store', 'ct-l2-dock-1'],
    enabled: true,
    remark: '仅冷库使用方需受控，按具体机构配置',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-10-28 14:12',
  },
  {
    id: 7,
    name: '菜鸟供应链 · 冷链作业区授权审核',
    orgTypes: [],
    orgs: ['菜鸟供应链'],
    gateIds: ['cold-store', 'ct-l5-import-1'],
    enabled: true,
    remark: '',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-10-28 14:20',
  },
  {
    id: 8,
    name: '监管单位 · 海关监管区授权审核',
    orgTypes: ['监管单位'],
    orgs: [],
    gateIds: ['hg-l1-check-1', 'hg-l1-check-2', 'ff-l1-customs-1'],
    enabled: true,
    remark: '含监管区通道，需与海关确认后开通',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-10-30 09:45',
  },
  {
    id: 9,
    name: '顺丰航空 · 1F公共通道授权审核',
    orgTypes: [],
    orgs: ['顺丰航空'],
    gateIds: ['ctrl-1f-1', 'ctrl-1f-2', 'ctrl-1f-3', 'ctrl-1f-4'],
    enabled: true,
    remark: '1F 公共通道连通货站与办公区',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-10-25 11:05',
  },
  {
    id: 10,
    name: '菜鸟供应链 · 1F公共通道授权审核',
    orgTypes: [],
    orgs: ['菜鸟供应链'],
    gateIds: ['ctrl-1f-1', 'ctrl-1f-2'],
    enabled: false,
    remark: '2026-10 起改由机构通行管理员自行管控',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-10-22 15:37',
  },
  {
    id: 11,
    name: '顺丰航空 / 菜鸟供应链 · CT楼电梯厅授权审核',
    orgTypes: [],
    orgs: ['顺丰航空', '菜鸟供应链'],
    gateIds: ['ct-l1-elev-1', 'ct-l2-elev-1', 'ct-l3-elev-1'],
    enabled: true,
    remark: '跨机构共用电梯厅，统一由物业管控',
    updatedBy: '园区通行管理员',
    updatedAt: '2026-10-20 09:18',
  },
]

export const reviewRules = ref<ReviewRule[]>(
  seedRules.map(rule => ({
    ...rule,
    orgTypes: [...rule.orgTypes],
    orgs: [...rule.orgs],
    gateIds: [...rule.gateIds],
  }))
)

function ruleCoversPerson(rule: ReviewRule, person: PersonItem): boolean {
  if (rule.orgTypes.includes(orgTypeOf(person.org) as OrgType)) return true
  return rule.orgs.includes(person.org)
}

/** 该人员的该门禁点位是否需要审核：命中任一启用中的规则即需要 */
export function gateNeedsReview(personKey: string, gateId: string): boolean {
  const person = personMap.get(personKey)
  if (!person) return false
  return reviewRules.value.some(
    rule => rule.enabled && rule.gateIds.includes(gateId) && ruleCoversPerson(rule, person)
  )
}

/* ---------------- 授权配置 ---------------- */
export type GrantType = 'person' | 'department' | 'personGroup'

export interface GrantConfig {
  id: number
  grantType: GrantType
  /** 人员 key / 「机构」或「机构/部门」/ 人员组 key */
  targetKey: string
  park: string
  area: string
  groupIds: string[]
  operator: string
  operatorDept: string
  updatedAt: string
}

const seedConfigs: GrantConfig[] = [
  {
    id: 1,
    grantType: 'person',
    targetKey: 'p-1',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-ct-elev', 'grp-room'],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: '2026-11-12 09:36',
  },
  {
    id: 2,
    grantType: 'department',
    targetKey: '园区运营方（管理公司）/运维部',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-ct-elev', 'grp-1f'],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: '2026-11-08 15:12',
  },
  {
    id: 3,
    grantType: 'personGroup',
    targetKey: '机房运维组',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-room', 'grp-office'],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: '2026-11-05 10:24',
  },
  {
    id: 4,
    grantType: 'person',
    targetKey: 'p-2',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-park-gate'],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: '2026-11-18 17:40',
  },
  {
    id: 5,
    grantType: 'department',
    targetKey: '顺丰航空/操作部',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-ct-work'],
    operator: '陈晓峰',
    operatorDept: '顺丰航空-操作部',
    updatedAt: '2026-05-28 11:03',
  },
  {
    id: 6,
    grantType: 'personGroup',
    targetKey: '夜班值守组',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-park-gate', 'grp-ct-staff', 'grp-1f'],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: '2026-10-30 19:15',
  },
  {
    id: 7,
    grantType: 'person',
    targetKey: 'p-3',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-customs'],
    operator: '黄志明',
    operatorDept: '园区运营方（管理公司）-运维部',
    updatedAt: '2026-11-02 08:52',
  },
  {
    id: 8,
    grantType: 'department',
    targetKey: '海关/查验科',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-customs', 'grp-office'],
    operator: '周文斌',
    operatorDept: '海关-查验科',
    updatedAt: '2026-10-21 14:07',
  },
  {
    id: 9,
    grantType: 'person',
    targetKey: 'p-4',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-cold'],
    operator: '吴国栋',
    operatorDept: '菜鸟供应链-仓储部',
    updatedAt: '2026-09-16 09:48',
  },
  {
    id: 10,
    grantType: 'personGroup',
    targetKey: '冷链作业组',
    park: '东莞空港中心',
    area: '主地块',
    groupIds: ['grp-cold', 'grp-ct-work'],
    operator: '吴国栋',
    operatorDept: '菜鸟供应链-仓储部',
    updatedAt: '2024-12-26 16:30',
  },
]

export const grantConfigs = ref<GrantConfig[]>(
  seedConfigs.map(config => ({ ...config, groupIds: [...config.groupIds] }))
)

/** 配置是否覆盖某人员：个人命中本人，部门命中同机构同部门（机构级覆盖该机构全部部门），人员组命中组内成员 */
export function configCoversPerson(config: GrantConfig, person: PersonItem): boolean {
  if (config.grantType === 'person') return config.targetKey === person.key
  if (config.grantType === 'department') {
    const [org, dept] = config.targetKey.split('/')
    return person.org === org && (!dept || person.dept === dept)
  }
  return (personGroupMap.get(config.targetKey)?.memberKeys || []).includes(person.key)
}

/** 该配置涉及的全部人员 */
export function personsOfConfig(config: GrantConfig): PersonItem[] {
  if (config.grantType === 'person') {
    const person = personMap.get(config.targetKey)
    return person ? [person] : []
  }
  if (config.grantType === 'department') {
    const [org, dept] = config.targetKey.split('/')
    return persons.filter(person => person.org === org && (!dept || person.dept === dept))
  }
  return (personGroupMap.get(config.targetKey)?.memberKeys || [])
    .map(key => personMap.get(key))
    .filter((person): person is PersonItem => Boolean(person))
}

/** 该配置涉及的门禁点位（门禁组展开） */
export function gateIdsOfConfig(config: GrantConfig): string[] {
  const ids = new Set<string>()
  config.groupIds.forEach(groupId => {
    groupMap.get(groupId)?.gateIds.forEach(gateId => ids.add(gateId))
  })
  return [...ids]
}

export function targetTextOfConfig(config: GrantConfig): string {
  if (config.grantType === 'person') {
    const person = personMap.get(config.targetKey)
    return person ? `${person.name}（${person.employeeNo}）` : config.targetKey
  }
  if (config.grantType === 'department') {
    const [org, dept] = config.targetKey.split('/')
    return dept ? `${org} / ${dept}` : org
  }
  return config.targetKey
}

/* ---------------- 人员设备清单（由配置派生） ---------------- */
/** 人员当前应有的全部门禁点位：所有覆盖该人员的配置各自展开后的并集 */
export function deviceIdsOf(personKey: string): string[] {
  const person = personMap.get(personKey)
  if (!person) return []
  const ids = new Set<string>()
  grantConfigs.value.forEach(config => {
    if (!configCoversPerson(config, person)) return
    gateIdsOfConfig(config).forEach(gateId => ids.add(gateId))
  })
  return [...ids]
}

/** 至少有一台门禁的人员，按人员 key 的自然顺序返回 */
export function personKeysWithDevices(): string[] {
  const keys = new Set<string>()
  grantConfigs.value.forEach(config => personsOfConfig(config).forEach(person => keys.add(person.key)))
  return [...keys].sort((left, right) => {
    const a = Number(left.split('-')[1] || 0)
    const b = Number(right.split('-')[1] || 0)
    return a - b
  })
}

/** 人对设备的授权来源（哪条配置的哪个门禁组带进这台设备） */
export interface GrantSource {
  kind: GrantType
  target: string
  groupName: string
}

export function sourcesOfGate(personKey: string, gateId: string): GrantSource[] {
  const person = personMap.get(personKey)
  if (!person) return []
  const list: GrantSource[] = []
  grantConfigs.value.forEach(config => {
    if (!configCoversPerson(config, person)) return
    if (!gateIdsOfConfig(config).includes(gateId)) return
    const groupIds = config.groupIds.filter(groupId => groupMap.get(groupId)?.gateIds.includes(gateId))
    const groupName = groupIds.map(groupId => groupMap.get(groupId)?.name).filter(Boolean).join('、')
    list.push({ kind: config.grantType, target: targetTextOfConfig(config), groupName: groupName || '—' })
  })
  return list
}

/* ---------------- 通行时间与开通状态 ---------------- */
export type ValidMode = 'forever' | 'range'
/** 开放星期：1=周一 … 7=周日 */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7
export type TimeRange = [string, string]

/** 人员维度的一套通行时间，开放时段最多 3 段 */
export interface AccessSetting {
  validMode: ValidMode
  validStart: string
  validEnd: string
  weekdays: Weekday[]
  slots: TimeRange[]
}

export interface PersonAccessState {
  access: AccessSetting
  /** 执行开通操作的人 */
  operator: string
  openedAt: string
  updatedAt: string
}

const WD_ALL: Weekday[] = [1, 2, 3, 4, 5, 6, 7]
const WD_WORK: Weekday[] = [1, 2, 3, 4, 5]
const VALID_YEAR: TimeRange = ['2026-01-01', '2026-12-31']

function setting(weekdays: Weekday[], slots: TimeRange[], valid: 'forever' | TimeRange = 'forever'): AccessSetting {
  return {
    validMode: valid === 'forever' ? 'forever' : 'range',
    validStart: valid === 'forever' ? '' : valid[0],
    validEnd: valid === 'forever' ? '' : valid[1],
    weekdays: [...weekdays],
    slots: slots.map(slot => [slot[0], slot[1]] as TimeRange),
  }
}

export function cloneAccess(access: AccessSetting): AccessSetting {
  return {
    validMode: access.validMode,
    validStart: access.validStart,
    validEnd: access.validEnd,
    weekdays: [...access.weekdays],
    slots: access.slots.map(slot => [slot[0], slot[1]] as TimeRange),
  }
}

export const personAccess = reactive(new Map<string, PersonAccessState>())

const seedAccess: Array<{ personKey: string; operator: string; openedAt: string; updatedAt: string; access: AccessSetting }> = [
  { personKey: 'p-1', operator: '黄志明', openedAt: '2026-11-12 16:42', updatedAt: '2026-11-20 10:24', access: setting(WD_WORK, [['08:00', '18:00']], VALID_YEAR) },
  { personKey: 'p-2', operator: '黄志明', openedAt: '2026-11-08 14:06', updatedAt: '2026-11-18 14:05', access: setting(WD_ALL, [['07:00', '12:00'], ['13:00', '20:00']], VALID_YEAR) },
  { personKey: 'p-3', operator: '梁志伟', openedAt: '2026-10-30 09:14', updatedAt: '2026-11-19 09:12', access: setting(WD_ALL, [['00:00', '23:59']], VALID_YEAR) },
  { personKey: 'p-4', operator: '黄志明', openedAt: '2026-10-20 11:03', updatedAt: '2026-11-20 11:02', access: setting(WD_ALL, [['08:00', '22:00']]) },
  { personKey: 'p-6', operator: '黄志明', openedAt: '2026-11-20 09:50', updatedAt: '2026-11-20 09:48', access: setting(WD_ALL, [['08:00', '20:00']], ['2026-07-01', '2027-06-30']) },
  { personKey: 'p-7', operator: '黄志明', openedAt: '2026-11-11 10:18', updatedAt: '2026-11-11 10:16', access: setting(WD_ALL, [['00:00', '23:59']], VALID_YEAR) },
  { personKey: 'p-8', operator: '梁志伟', openedAt: '2026-09-01 16:22', updatedAt: '2026-11-17 16:20', access: setting(WD_WORK, [['08:00', '17:00']], VALID_YEAR) },
  { personKey: 'p-10', operator: '梁志伟', openedAt: '2026-11-20 08:37', updatedAt: '2026-11-20 08:36', access: setting(WD_WORK, [['08:00', '22:00']]) },
]

seedAccess.forEach(item => {
  personAccess.set(item.personKey, {
    access: cloneAccess(item.access),
    operator: item.operator,
    openedAt: item.openedAt,
    updatedAt: item.updatedAt,
  })
})

export function isPersonOpened(personKey: string): boolean {
  return personAccess.has(personKey)
}

/** 已开通人员（供授权配置删除校验使用） */
export function openedPersonKeys(): string[] {
  return [...personAccess.keys()]
}

/* ---------------- 审核结论 ---------------- */
export type GateReviewState = 'none' | 'pending' | 'approved' | 'rejected'

export interface GateOutcome {
  review: GateReviewState
  rejectReason: string
  /** 关联的审核单，0 表示无 */
  orderId: number
}

const outcomeKey = (personKey: string, gateId: string): string => `${personKey}|${gateId}`

export const gateOutcomes = reactive(new Map<string, GateOutcome>())

export function outcomeOf(personKey: string, gateId: string): GateOutcome {
  return gateOutcomes.get(outcomeKey(personKey, gateId)) || { review: 'none', rejectReason: '', orderId: 0 }
}

function setOutcome(personKey: string, gateId: string, outcome: GateOutcome) {
  gateOutcomes.set(outcomeKey(personKey, gateId), outcome)
}

/* ---------------- 审核单 ---------------- */
export type ReviewOrderState = 'pending' | 'approved' | 'rejected' | 'canceled'

export interface ReviewOrder {
  id: number
  personKey: string
  /** 本次申请审核的门禁点位，只含命中审核规则的设备 */
  gateIds: string[]
  /** 提交时该人员的通行时间快照 */
  access: AccessSetting
  submittedBy: string
  submittedAt: string
  state: ReviewOrderState
  reviewRemark: string
  reviewedBy: string
  reviewedAt: string
}

export const reviewOrders = ref<ReviewOrder[]>([])

/* ---------------- 下发记录 ---------------- */
export type DispatchResult = 'success' | 'failed'
export type GateDispatchResult = 'success' | 'failed' | 'removed'
export type CredentialType = 'face' | 'card'

export interface Credential {
  type: CredentialType
  no: string
}

export interface DispatchGateItem {
  gateId: string
  result: GateDispatchResult
  note: string
}

/** 一次下发动作：开通、审核通过后重发、关闭收权、人工重试、以及门禁卡绑定/挂失/解挂/注销联动 */
export type DispatchTrigger =
  | 'open'
  | 'review'
  | 'close'
  | 'retry'
  | 'card-issue'
  | 'card-loss'
  | 'card-unloss'
  | 'card-cancel'

export interface DispatchRecord {
  id: number
  personKey: string
  credentialType: CredentialType
  credentialNo: string
  at: string
  trigger: DispatchTrigger
  weekdays: number[]
  timeRanges: TimeRange[]
  validMode: ValidMode
  validStart: string
  validEnd: string
  gates: DispatchGateItem[]
}

/** 人员基础人脸凭证（每人一份，与门禁卡共同构成该人员的有效凭证列表，共享同一套通行权限） */
export const personFaceCredentials: Record<string, string> = {
  'p-1': 'FACE-6cdc7b83-719e-41e3',
  'p-2': 'FACE-a1f47c2e-5b83-4d61',
  'p-3': 'FACE-3e8d5a71-9c24-4b7f',
  'p-4': 'FACE-7b2c9e14-8d35-4a60',
  'p-5': 'FACE-c5a19d3b-6f47-4e82',
  'p-6': 'FACE-e94f2b68-1a73-4c58',
  'p-7': 'FACE-2d71e8c4-3b96-4f15',
  'p-8': 'FACE-8a36f0d5-4e21-4b93',
  'p-9': 'FACE-5c08b472-7d13-4e69',
  'p-10': 'FACE-b7e34a19-c256-4d80',
  'p-11': 'FACE-0f6d93e2-8a41-4c75',
  'p-12': 'FACE-4b18c7d2-9e35-4f60',
  'p-13': 'FACE-9d27e4a1-5c86-4b30',
  'p-14': 'FACE-1f83a6c9-2d74-4e05',
  'p-15': 'FACE-7c40b2e8-1a95-4d63',
  'p-16': 'FACE-2e95d1b7-8c34-4a70',
  'p-17': 'FACE-6a13f8c4-7b29-4d56',
  'p-18': 'FACE-8b57e2a4-3f61-4c98',
  'p-19': 'FACE-0c9a0196-d57a-4d9e',
  'p-20': 'FACE-0b0fce7c-32b5-46fa',
  'p-21': 'FACE-d540a443-41d0-448d',
  'p-22': 'FACE-8491dee7-e83a-41b5',
  'p-23': 'FACE-57536382-fba4-436c',
  'p-24': 'FACE-6951c730-9e53-4fa2',
  'p-25': 'FACE-1f641444-f24c-4e45',
  'p-26': 'FACE-6335868f-58ac-47d2',
  'p-27': 'FACE-f04123dd-6d27-45f4',
  'p-28': 'FACE-047367fc-ff66-4ea5',
  'p-29': 'FACE-6d3fc881-f44a-4391',
  'p-30': 'FACE-d48ef6fd-728f-4083',
  'p-31': 'FACE-9634017b-d040-4b9d',
  'p-32': 'FACE-085c459d-89b5-4ff5',
  'p-33': 'FACE-007ad518-1506-48b5',
  'p-34': 'FACE-0f6e191f-0d01-4672',
  'p-35': 'FACE-81e4079a-b26f-47c6',
  'p-36': 'FACE-b227a88e-9947-4a94',
  'p-37': 'FACE-44fe1e0c-6fb6-480c',
  'p-38': 'FACE-acb3a342-0255-4a56',
  'p-39': 'FACE-c98666eb-bb8d-431f',
  'p-40': 'FACE-0fb521ca-a896-487b',
  'p-41': 'FACE-3f841463-e325-4981',
  'p-42': 'FACE-71280d31-4b1d-481f',
}

/** 兼容旧引用：返回主凭证（优先人脸） */
export const personCredentials: Record<string, Credential> = Object.fromEntries(
  Object.entries(personFaceCredentials).map(([key, no]) => [key, { type: 'face' as CredentialType, no }])
)

/* ---------------- 门禁卡台账（人卡绑定，权限跟随持卡人） ---------------- */
export type CardType = '员工卡' | '临时卡'
export type CardStatus = '在用' | '已挂失' | '已注销'

export interface AccessCardRecord {
  id: string
  cardNo: string
  personKey: string
  cardType: CardType
  issueDate: string
  status: CardStatus
  operator: string
  updatedAt: string
  lossReason?: string
  lossDate?: string
  lossRemark?: string
}

const seedCards: AccessCardRecord[] = [
  {
    id: 'card-8',
    cardNo: 'MC2026000008',
    personKey: 'p-1',
    cardType: '员工卡',
    issueDate: '2026-11-12',
    status: '在用',
    operator: '黄志明',
    updatedAt: '2026-11-12 16:45',
  },
  {
    id: 'card-7',
    cardNo: 'MC2026000007',
    personKey: 'p-2',
    cardType: '员工卡',
    issueDate: '2026-11-08',
    status: '在用',
    operator: '黄志明',
    updatedAt: '2026-11-08 14:10',
  },
  {
    id: 'card-6',
    cardNo: 'MC2026000006',
    personKey: 'p-3',
    cardType: '员工卡',
    issueDate: '2026-10-30',
    status: '已挂失',
    operator: '梁志伟',
    updatedAt: '2026-11-19 10:05',
  },
  {
    id: 'card-5',
    cardNo: 'MC2026000005',
    personKey: 'p-4',
    cardType: '员工卡',
    issueDate: '2026-10-20',
    status: '在用',
    operator: '黄志明',
    updatedAt: '2026-10-20 11:10',
  },
  {
    id: 'card-4',
    cardNo: 'MC2026000004',
    personKey: 'p-5',
    cardType: '临时卡',
    issueDate: '2026-11-15',
    status: '在用',
    operator: '黄志明',
    updatedAt: '2026-11-15 09:30',
  },
  {
    id: 'card-3',
    cardNo: 'MC2026000003',
    personKey: 'p-6',
    cardType: '员工卡',
    issueDate: '2026-09-07',
    status: '已注销',
    operator: '黄志明',
    updatedAt: '2026-11-18 15:20',
  },
  {
    id: 'card-2',
    cardNo: 'MC2026000002',
    personKey: 'p-2',
    cardType: '员工卡',
    issueDate: '2026-09-01',
    status: '已注销',
    operator: '黄志明',
    updatedAt: '2026-11-08 14:00',
  },
  {
    id: 'card-1',
    cardNo: 'MC2026000001',
    personKey: 'p-8',
    cardType: '员工卡',
    issueDate: '2026-09-01',
    status: '在用',
    operator: '梁志伟',
    updatedAt: '2026-09-01 16:30',
  },
]

export const accessCards = ref<AccessCardRecord[]>(seedCards.map(item => ({ ...item })))

/** 返回该人员当前唯一一张在用门禁卡（每人同时只允许一张在用卡） */
export function activeCardOf(personKey: string): AccessCardRecord | undefined {
  return accessCards.value.find(card => card.personKey === personKey && card.status === '在用')
}

/** 返回该人员当前全部有效凭证（人脸 + 在用门禁卡） */
export function activeCredentialsOf(personKey: string): Credential[] {
  const list: Credential[] = []
  const faceNo = personFaceCredentials[personKey]
  if (faceNo) list.push({ type: 'face', no: faceNo })
  const activeCard = activeCardOf(personKey)
  if (activeCard) list.push({ type: 'card', no: activeCard.cardNo })
  return list
}

/** 返回该人员当前已开通且已获准可通行的门禁点位集合（不含审核中与已驳回） */
export function passableGateIdsOf(personKey: string): string[] {
  if (!personAccess.has(personKey)) return []
  return deviceIdsOf(personKey).filter(gateId => {
    const outcome = outcomeOf(personKey, gateId)
    return outcome.review === 'none' || outcome.review === 'approved'
  })
}

export type PersonPermissionStatus = 'full' | 'partial' | 'unopened'

export interface PersonPermissionSummary {
  status: PersonPermissionStatus
  passableCount: number
  totalCount: number
  validText: string
}

/** 人员当前通行权限摘要，供门禁卡管理与通行权限开通共用 */
export function personPermissionSummary(personKey: string): PersonPermissionSummary {
  const totalCount = deviceIdsOf(personKey).length
  const state = personAccess.get(personKey)
  if (!state) {
    return { status: 'unopened', passableCount: 0, totalCount, validText: '—' }
  }
  const passableCount = passableGateIdsOf(personKey).length
  const status: PersonPermissionStatus =
    totalCount > 0 && passableCount === totalCount ? 'full' : 'partial'
  const validText =
    state.access.validMode === 'forever'
      ? '永久'
      : `${state.access.validStart} 至 ${state.access.validEnd}`
  return { status, passableCount, totalCount, validText }
}

export function dispatchResultOf(record: DispatchRecord): DispatchResult {
  return record.gates.some(item => item.result === 'failed') ? 'failed' : 'success'
}

export function firstFailureNote(record: DispatchRecord): string {
  return record.gates.find(item => item.result === 'failed')?.note || ''
}

export const dispatchRecords = ref<DispatchRecord[]>([])

/* ---------------- 内部工具 ---------------- */
function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function nowText(): string {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function todayText(): string {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

let orderSeq = 200
function nextOrderId(): number {
  orderSeq += 1
  return orderSeq
}

let dispatchSeq = 900
function pushDispatchForCredential(
  personKey: string,
  credential: Credential,
  gateIds: string[],
  access: AccessSetting,
  trigger: DispatchTrigger,
  at: string,
  result: GateDispatchResult = 'success'
) {
  dispatchSeq += 1
  dispatchRecords.value.unshift({
    id: dispatchSeq,
    personKey,
    credentialType: credential.type,
    credentialNo: credential.no,
    at,
    trigger,
    weekdays: [...access.weekdays],
    timeRanges: access.slots.map(slot => [slot[0], slot[1]] as TimeRange),
    validMode: access.validMode,
    validStart: access.validStart,
    validEnd: access.validEnd,
    gates: gateIds.map(gateId => ({ gateId, result, note: '' })),
  })
}

function pushDispatch(
  personKey: string,
  gateIds: string[],
  access: AccessSetting,
  trigger: DispatchTrigger,
  at: string,
  result: GateDispatchResult = 'success'
) {
  const credentials = activeCredentialsOf(personKey)
  if (!credentials.length) return
  credentials.forEach(credential => {
    pushDispatchForCredential(personKey, credential, gateIds, access, trigger, at, result)
  })
}

/* ---------------- 动作：门禁卡全生命周期（与人员权限自动联动） ---------------- */
export interface CardActionResult {
  ok: boolean
  reason?: string
  dispatched?: boolean
  gateCount?: number
  card?: AccessCardRecord
}

let cardIdSeq = 100
let cardNoSeq = 9

export function generateNextCardNo(): string {
  while (true) {
    const candidate = `MC2026${String(cardNoSeq).padStart(6, '0')}`
    cardNoSeq += 1
    if (!accessCards.value.some(item => item.cardNo === candidate && item.status !== '已注销')) {
      return candidate
    }
  }
}

/**
 * 发卡登记（人卡绑定）：
 * - 一人同时只允许一张在用卡；在用/已挂失卡号不可重复（已注销卡号可复用）。
 * - 场景 1：持卡人已开通权限（含部分开通）→ 立即按该人员当前可通行设备增量下发该卡号。
 * - 场景 2：持卡人未开通权限 → 仅绑定，不下发；待「通行权限开通」时自动一并下发。
 */
export function issueCardForPerson(params: {
  personKey: string
  cardNo: string
  cardType: CardType
  operator?: string
}): CardActionResult {
  const cardNo = params.cardNo.trim()
  if (!cardNo) return { ok: false, reason: '请输入或读取卡号' }
  if (!personMap.has(params.personKey)) return { ok: false, reason: '未找到对应的持卡人档案' }

  const dup = accessCards.value.find(item => item.cardNo === cardNo && item.status !== '已注销')
  if (dup) {
    return { ok: false, reason: `卡号「${cardNo}」当前处于${dup.status}状态，不可重复发卡` }
  }

  const existingActive = activeCardOf(params.personKey)
  if (existingActive) {
    return {
      ok: false,
      reason: `该人员名下已有在用门禁卡（${existingActive.cardNo}），一人同时只允许持有一张在用卡，请先挂失或注销原卡`,
    }
  }

  cardIdSeq += 1
  const at = nowText()
  const card: AccessCardRecord = {
    id: `card-${cardIdSeq}`,
    cardNo,
    personKey: params.personKey,
    cardType: params.cardType,
    issueDate: todayText(),
    status: '在用',
    operator: params.operator || '园区通行管理员',
    updatedAt: at,
  }
  accessCards.value.unshift(card)

  const state = personAccess.get(params.personKey)
  const passableGates = passableGateIdsOf(params.personKey)
  if (state && passableGates.length > 0) {
    pushDispatchForCredential(
      params.personKey,
      { type: 'card', no: cardNo },
      passableGates,
      state.access,
      'card-issue',
      at,
      'success'
    )
    state.updatedAt = at
    return { ok: true, dispatched: true, gateCount: passableGates.length, card }
  }

  return { ok: true, dispatched: false, gateCount: 0, card }
}

export interface CardLossInfo {
  reason: string
  date: string
  remark?: string
}

/** 挂失：从有效凭证移除；若持卡人已开通则立即仅撤销该卡号权限（不影响人脸等其他凭证） */
export function reportCardLoss(
  cardId: string,
  operator = '园区通行管理员',
  lossInfo?: CardLossInfo
): CardActionResult {
  const card = accessCards.value.find(item => item.id === cardId)
  if (!card || card.status !== '在用') {
    return { ok: false, reason: '仅「在用」状态的门禁卡可执行挂失' }
  }
  const at = nowText()
  card.status = '已挂失'
  card.operator = operator
  card.updatedAt = at
  if (lossInfo) {
    card.lossReason = lossInfo.reason
    card.lossDate = lossInfo.date
    card.lossRemark = lossInfo.remark?.trim() || ''
  }

  const state = personAccess.get(card.personKey)
  const passableGates = passableGateIdsOf(card.personKey)
  if (state && passableGates.length > 0) {
    pushDispatchForCredential(
      card.personKey,
      { type: 'card', no: card.cardNo },
      passableGates,
      state.access,
      'card-loss',
      at,
      'removed'
    )
    state.updatedAt = at
    return { ok: true, dispatched: true, gateCount: passableGates.length, card }
  }
  return { ok: true, dispatched: false, gateCount: 0, card }
}

/** 解挂：恢复为在用并重新加入有效凭证（需满足一人仅一张在用卡）；若持卡人已开通则自动补发该卡权限 */
export function unlossCard(cardId: string, operator = '园区通行管理员'): CardActionResult {
  const card = accessCards.value.find(item => item.id === cardId)
  if (!card || card.status !== '已挂失') {
    return { ok: false, reason: '仅「已挂失」状态的门禁卡可执行解挂' }
  }
  const existingActive = activeCardOf(card.personKey)
  if (existingActive) {
    return {
      ok: false,
      reason: `该人员名下已有在用门禁卡（${existingActive.cardNo}），一人同时只允许一张在用卡，无法解挂此卡`,
    }
  }
  const at = nowText()
  card.status = '在用'
  card.operator = operator
  card.updatedAt = at
  card.lossReason = undefined
  card.lossDate = undefined
  card.lossRemark = undefined

  const state = personAccess.get(card.personKey)
  const passableGates = passableGateIdsOf(card.personKey)
  if (state && passableGates.length > 0) {
    pushDispatchForCredential(
      card.personKey,
      { type: 'card', no: card.cardNo },
      passableGates,
      state.access,
      'card-unloss',
      at,
      'success'
    )
    state.updatedAt = at
    return { ok: true, dispatched: true, gateCount: passableGates.length, card }
  }
  return { ok: true, dispatched: false, gateCount: 0, card }
}

/** 注销：终态不可恢复；在用卡注销时若持卡人已开通则立即单卡收权；已挂失卡注销不再重复收权 */
export function cancelCard(cardId: string, operator = '园区通行管理员'): CardActionResult {
  const card = accessCards.value.find(item => item.id === cardId)
  if (!card || card.status === '已注销') {
    return { ok: false, reason: '该门禁卡已注销，无需重复操作' }
  }
  const wasActive = card.status === '在用'
  const at = nowText()
  card.status = '已注销'
  card.operator = operator
  card.updatedAt = at

  if (wasActive) {
    const state = personAccess.get(card.personKey)
    const passableGates = passableGateIdsOf(card.personKey)
    if (state && passableGates.length > 0) {
      pushDispatchForCredential(
        card.personKey,
        { type: 'card', no: card.cardNo },
        passableGates,
        state.access,
        'card-cancel',
        at,
        'removed'
      )
      state.updatedAt = at
      return { ok: true, dispatched: true, gateCount: passableGates.length, card }
    }
  }
  return { ok: true, dispatched: false, gateCount: 0, card }
}

/** 补卡：原挂失卡置为已注销，为同一持卡人绑定新卡并复用发卡的权限联动逻辑 */
export function replaceLostCard(
  cardId: string,
  newCardNo: string,
  operator = '园区通行管理员'
): CardActionResult {
  const origin = accessCards.value.find(item => item.id === cardId)
  if (!origin || origin.status !== '已挂失') {
    return { ok: false, reason: '仅「已挂失」状态的门禁卡可执行补卡' }
  }
  const trimmed = newCardNo.trim()
  if (!trimmed) return { ok: false, reason: '请输入或读取新卡号' }

  const dup = accessCards.value.find(item => item.cardNo === trimmed && item.status !== '已注销')
  if (dup) {
    return { ok: false, reason: `新卡号「${trimmed}」当前处于${dup.status}状态，不可重复发卡` }
  }

  const existingActive = activeCardOf(origin.personKey)
  if (existingActive) {
    return {
      ok: false,
      reason: `该人员名下已有在用门禁卡（${existingActive.cardNo}），一人同时只允许一张在用卡，无法再补卡`,
    }
  }

  const at = nowText()
  origin.status = '已注销'
  origin.operator = operator
  origin.updatedAt = at

  return issueCardForPerson({
    personKey: origin.personKey,
    cardNo: trimmed,
    cardType: origin.cardType,
    operator,
  })
}

function createOrder(personKey: string, gateIds: string[], access: AccessSetting, submittedBy: string, submittedAt: string): ReviewOrder {
  const order: ReviewOrder = {
    id: nextOrderId(),
    personKey,
    gateIds: [...gateIds],
    access: cloneAccess(access),
    submittedBy,
    submittedAt,
    state: 'pending',
    reviewRemark: '',
    reviewedBy: '',
    reviewedAt: '',
  }
  reviewOrders.value.unshift(order)
  return order
}

/* ---------------- 动作：开通 ---------------- */
export interface OpenResult {
  /** 本次暂缓、需要审核的门禁点位数量 */
  pendingGates: number
  /** 本次直接下发的门禁点位数量 */
  dispatchedGates: number
  /** 涉及的人员中，产生审核单的人数 */
  reviewPersons: number
}

/**
 * 开通：一套通行时间作用于该人员的全部关联设备。
 * 逐台判断是否需要审核，只有命中审核规则且无有效审核通过结论的设备暂缓并进入审核单。
 */
export function openAccessFor(personKeys: string[], access: AccessSetting, operator: string): OpenResult {
  const at = nowText()
  const result: OpenResult = { pendingGates: 0, dispatchedGates: 0, reviewPersons: 0 }

  personKeys.forEach(personKey => {
    // The action opens only unopened people; an already-opened person must be closed first.
    if (personAccess.has(personKey)) return
    const deviceIds = deviceIdsOf(personKey)
    if (!deviceIds.length) return

    personAccess.set(personKey, {
      access: cloneAccess(access),
      operator,
      openedAt: at,
      updatedAt: at,
    })

    const pendingGates: string[] = []
    const dispatchGates: string[] = []

    deviceIds.forEach(gateId => {
      const outcome = outcomeOf(personKey, gateId)
      const alreadyPending = outcome.review === 'pending'
      if (alreadyPending) {
        pendingGates.push(gateId)
        return
      }
      if (!gateNeedsReview(personKey, gateId) || outcome.review === 'approved') {
        // 无需审核，或该点位此前已审过且权限未归零，直接下发
        setOutcome(personKey, gateId, { review: outcome.review, rejectReason: '', orderId: outcome.orderId })
        dispatchGates.push(gateId)
        return
      }
      // 需审核且无有效结论：本次暂缓
      setOutcome(personKey, gateId, { review: 'pending', rejectReason: '', orderId: 0 })
      pendingGates.push(gateId)
    })

    if (pendingGates.length) {
      const order = createOrder(personKey, pendingGates, access, operator, at)
      pendingGates.forEach(gateId => {
        const outcome = outcomeOf(personKey, gateId)
        setOutcome(personKey, gateId, { ...outcome, orderId: order.id })
      })
      result.pendingGates += pendingGates.length
      result.reviewPersons += 1
    }

    if (dispatchGates.length) {
      pushDispatch(personKey, dispatchGates, access, 'open', at)
      result.dispatchedGates += dispatchGates.length
    }
  })

  return result
}

/* ---------------- 动作：审核 ---------------- */
export interface ReviewResultInfo {
  dispatchedGates: number
}

/** 审核通过：只把本单设备标记为通过，按人员当前最新获准设备完整更新 */
export function approveOrder(orderId: number, reviewer: string): ReviewResultInfo {
  const order = reviewOrders.value.find(item => item.id === orderId)
  if (!order || order.state !== 'pending') return { dispatchedGates: 0 }

  const at = nowText()
  order.state = 'approved'
  order.reviewedBy = reviewer
  order.reviewedAt = at

  order.gateIds.forEach(gateId => {
    setOutcome(order.personKey, gateId, { review: 'approved', rejectReason: '', orderId })
  })

  const state = personAccess.get(order.personKey)
  if (!state) return { dispatchedGates: 0 }

  const deviceIds = deviceIdsOf(order.personKey).filter(gateId => {
    const outcome = outcomeOf(order.personKey, gateId)
    return outcome.review === 'none' || outcome.review === 'approved'
  })
  pushDispatch(order.personKey, deviceIds, state.access, 'review', at)
  state.updatedAt = at
  return { dispatchedGates: deviceIds.length }
}

/** 审核驳回：本次申请的门禁点位不执行，已生效的部分保留 */
export function rejectOrder(orderId: number, reason: string, reviewer: string): void {
  const order = reviewOrders.value.find(item => item.id === orderId)
  if (!order || order.state !== 'pending') return

  const at = nowText()
  order.state = 'rejected'
  order.reviewRemark = reason
  order.reviewedBy = reviewer
  order.reviewedAt = at

  order.gateIds.forEach(gateId => {
    setOutcome(order.personKey, gateId, { review: 'rejected', rejectReason: reason, orderId })
  })

  const state = personAccess.get(order.personKey)
  if (state) state.updatedAt = at
}

/* ---------------- 动作：批量审核提交（模拟网络） ---------------- */
export interface BatchSubmitFail {
  orderId: number
  personKey: string
  personName: string
}

export interface BatchSubmitOutcome {
  /** 提交成功的审核单数 */
  succeeded: number
  /** 提交失败清单；单据状态未变更，可重新提交 */
  failed: BatchSubmitFail[]
  /** 因审核通过而重新下发的门禁点位总数 */
  dispatchedGates: number
}

/**
 * 批量审核提交：模拟一次网络往返，审核单逐条提交。
 * 原型固定演示口径：选择「不同意」必现整批提交失败、选择「同意」必现全部成功，
 * 失败单据不改变审核状态，
 * 调用方可按返回的失败清单重新提交。
 */
export function submitReviewBatch(
  orderIds: number[],
  result: 'approve' | 'reject',
  _opinion: string,
  reviewer: string
): Promise<BatchSubmitOutcome> {
  const delay = 600 + Math.floor(Math.random() * 600)
  return new Promise(resolve => {
    setTimeout(() => {
      const failed: BatchSubmitFail[] = []
      let succeeded = 0
      let dispatchedGates = 0
      orderIds.forEach(orderId => {
        const order = reviewOrders.value.find(item => item.id === orderId)
        if (!order || order.state !== 'pending') return
        if (result === 'reject') {
          failed.push({
            orderId,
            personKey: order.personKey,
            personName: personMap.get(order.personKey)?.name || order.personKey,
          })
          return
        }
        dispatchedGates += approveOrder(orderId, reviewer).dispatchedGates
        succeeded += 1
      })
      resolve({ succeeded, failed, dispatchedGates })
    }, delay)
  })
}

/* ---------------- 动作：关闭权限 ---------------- */
/** 关闭：权限归零，已审结论失效，未完成的审核单撤销，并记录一次收权下发 */
export function closeAccessFor(personKey: string, operator: string): number {
  const state = personAccess.get(personKey)
  if (!state) return 0
  const at = nowText()
  const deviceIds = deviceIdsOf(personKey)

  personAccess.delete(personKey)
  deviceIds.forEach(gateId => gateOutcomes.delete(outcomeKey(personKey, gateId)))

  reviewOrders.value
    .filter(order => order.personKey === personKey && order.state === 'pending')
    .forEach(order => {
      order.state = 'canceled'
      order.reviewRemark = '通行权限已关闭，审核单已撤销'
      order.reviewedBy = operator
      order.reviewedAt = at
    })

  pushDispatch(personKey, deviceIds, state.access, 'close', at, 'removed')
  return deviceIds.length
}

/* ---------------- 动作：人工重试与重发审核 ---------------- */
export interface RetryResult {
  ok: boolean
  /** 本次重新下发的门禁点位数量 */
  dispatchedGates: number
  /** 因审核中或已驳回而跳过、本次不下发的门禁点位数量 */
  skippedGates: number
  /** ok 为 false 时说明不可执行的原因 */
  reason: string
}

/**
 * 重试：对已开通人员按「当前通行时间 + 最新设备范围」再执行一次下发。
 * 用于程序判断或下发环节出错时的手工补偿：不改变通行时间、不重复生成审核单，
 * 审核中与已驳回的设备仍不下发，只补齐当前应当可通行的设备。
 */
export function retryAccessFor(personKey: string, operator: string): RetryResult {
  const state = personAccess.get(personKey)
  if (!state) {
    return { ok: false, dispatchedGates: 0, skippedGates: 0, reason: '该人员尚未开通通行权限，无法重试' }
  }
  const deviceIds = deviceIdsOf(personKey)
  if (!deviceIds.length) {
    return { ok: false, dispatchedGates: 0, skippedGates: 0, reason: '该人员已无关联门禁点位，无法重试' }
  }

  const dispatchGates = deviceIds.filter(gateId => {
    const outcome = outcomeOf(personKey, gateId)
    return outcome.review === 'none' || outcome.review === 'approved'
  })
  if (!dispatchGates.length) {
    return {
      ok: false,
      dispatchedGates: 0,
      skippedGates: deviceIds.length,
      reason: '该人员名下设备均在审核中或已驳回，没有可下发的门禁点位',
    }
  }

  const at = nowText()
  pushDispatch(personKey, dispatchGates, state.access, 'retry', at)
  state.updatedAt = at
  return {
    ok: true,
    dispatchedGates: dispatchGates.length,
    skippedGates: deviceIds.length - dispatchGates.length,
    reason: '',
  }
}

export interface ResubmitReviewResult {
  ok: boolean
  /** 新生成的审核单编号，0 表示未生成 */
  orderId: number
  /** 本次重新送审的门禁点位数量 */
  gateCount: number
  /** ok 为 false 时说明不可执行的原因 */
  reason: string
}

/**
 * 重发审核：把该人员「已驳回且仍命中启用中审核规则」的设备重新提交审核。
 * 原驳回单据保留为历史结论，新单据只含重新送审的设备，审核通过后按当时获准设备重发。
 */
export function resubmitReviewFor(personKey: string, operator: string): ResubmitReviewResult {
  const state = personAccess.get(personKey)
  if (!state) {
    return { ok: false, orderId: 0, gateCount: 0, reason: '该人员尚未开通通行权限，无法重发审核' }
  }

  const gateIds = deviceIdsOf(personKey).filter(gateId => {
    const outcome = outcomeOf(personKey, gateId)
    if (outcome.review !== 'rejected') return false
    // 规则已停用或不再覆盖该人员时，设备已无需审核，重发审核没有意义
    return gateNeedsReview(personKey, gateId)
  })
  if (!gateIds.length) {
    const hasRejected = deviceIdsOf(personKey).some(gateId => outcomeOf(personKey, gateId).review === 'rejected')
    return {
      ok: false,
      orderId: 0,
      gateCount: 0,
      reason: hasRejected
        ? '已驳回的设备当前不再命中启用中的审核规则，无需重发审核'
        : '该人员名下没有已驳回的设备，无法重发审核',
    }
  }

  const at = nowText()
  gateIds.forEach(gateId => {
    setOutcome(personKey, gateId, { review: 'pending', rejectReason: '', orderId: 0 })
  })
  const order = createOrder(personKey, gateIds, state.access, operator, at)
  gateIds.forEach(gateId => {
    const outcome = outcomeOf(personKey, gateId)
    setOutcome(personKey, gateId, { ...outcome, orderId: order.id })
  })
  state.updatedAt = at

  return { ok: true, orderId: order.id, gateCount: gateIds.length, reason: '' }
}

/* ---------------- 动作：配置变更后补算 ---------------- */
export interface ConfigChangeResult {
  pendingGates: number
  dispatchedGates: number
}

/**
 * 授权配置发生有效提交后，仅对已开通人员执行：
 * 撤销旧待审单、按全部最新设备重判、暂缓未获准受控设备，并完整更新当前获准设备。
 * 未开通人员不在 personAccess 中，因此只更新派生清单，不产生审核或下发副作用。
 */
export function syncAfterConfigChange(operator: string, affectedPersonKeys: string[]): ConfigChangeResult {
  const at = nowText()
  const result: ConfigChangeResult = { pendingGates: 0, dispatchedGates: 0 }
  const affected = new Set(affectedPersonKeys)

  personAccess.forEach((state, personKey) => {
    if (!affected.has(personKey)) return
    const deviceIds = deviceIdsOf(personKey)
    const owned = new Set(deviceIds)
    const hadPriorDeviceState = [...gateOutcomes.keys()].some(key => key.startsWith(`${personKey}|`))

    // 新的有效提交使该人员旧待审单失效；保留历史并按最新范围重判。
    const canceledOrderIds = new Set<number>()
    reviewOrders.value
      .filter(order => order.personKey === personKey && order.state === 'pending')
      .forEach(order => {
        order.state = 'canceled'
        order.reviewRemark = '授权配置已变更，旧申请已撤销并按最新范围重新判断'
        order.reviewedBy = operator
        order.reviewedAt = at
        canceledOrderIds.add(order.id)
      })

    // 被撤销单据对应的待审结论不能阻止最新范围重判。
    if (canceledOrderIds.size) {
      ;[...gateOutcomes.keys()].forEach(key => {
        if (!key.startsWith(`${personKey}|`)) return
        const outcome = gateOutcomes.get(key)
        if (outcome?.review === 'pending' && canceledOrderIds.has(outcome.orderId)) {
          gateOutcomes.delete(key)
        }
      })
    }

    // 清除已不再属于该人员的设备结论
    ;[...gateOutcomes.keys()].forEach(key => {
      if (!key.startsWith(`${personKey}|`)) return
      const gateId = key.slice(personKey.length + 1)
      if (!owned.has(gateId)) gateOutcomes.delete(key)
    })

    const toReview: string[] = []
    const toDispatch: string[] = []
    deviceIds.forEach(gateId => {
      const outcome = outcomeOf(personKey, gateId)
      if (outcome.review === 'approved') {
        toDispatch.push(gateId)
      } else if (gateNeedsReview(personKey, gateId)) {
        setOutcome(personKey, gateId, { review: 'pending', rejectReason: '', orderId: 0 })
        toReview.push(gateId)
      } else {
        setOutcome(personKey, gateId, { review: 'none', rejectReason: '', orderId: 0 })
        toDispatch.push(gateId)
      }
    })

    if (toReview.length) {
      const order = createOrder(personKey, toReview, state.access, operator, at)
      toReview.forEach(gateId => {
        const outcome = outcomeOf(personKey, gateId)
        setOutcome(personKey, gateId, { ...outcome, orderId: order.id })
      })
      result.pendingGates += toReview.length
    }
    if (toDispatch.length || hadPriorDeviceState) {
      pushDispatch(personKey, toDispatch, state.access, 'open', at)
      result.dispatchedGates += toDispatch.length
    }
    state.updatedAt = at
  })

  return result
}

/* ---------------- 初始化 ---------------- */
function bootstrap() {
  // 历史已审核单：与该人员已落定的审核结论对齐，先于待审扫描落库
  const historySeeds: Array<{
    personKey: string
    gateIds: string[]
    state: ReviewOrderState
    reviewRemark: string
    reviewedAt: string
    submittedAt: string
  }> = [
    {
      personKey: 'p-2',
      gateIds: ['ctrl-1f-1'],
      state: 'approved',
      reviewRemark: '运维值班需经一层公共通道，同意',
      submittedAt: '2026-11-18 14:02',
      reviewedAt: '2026-11-18 14:05',
    },
    {
      personKey: 'p-10',
      gateIds: ['bldg-a-room', 'ctrl-1f-1'],
      state: 'approved',
      reviewRemark: '机房运维负责人，同意',
      submittedAt: '2026-11-19 09:36',
      reviewedAt: '2026-11-19 10:12',
    },
    {
      personKey: 'p-8',
      gateIds: ['hg-l1-check-1', 'hg-l1-check-2', 'ff-l1-customs-1'],
      state: 'approved',
      reviewRemark: '查验岗，通道与申请范围一致',
      submittedAt: '2026-11-17 15:40',
      reviewedAt: '2026-11-17 16:20',
    },
    {
      personKey: 'p-3',
      gateIds: ['ctrl-1f-1'],
      state: 'rejected',
      reviewRemark: '巡逻范围仅限园区周界，一层公共通道请另行申请',
      submittedAt: '2026-11-19 08:52',
      reviewedAt: '2026-11-19 09:12',
    },
  ]

  historySeeds.forEach(seed => {
    const state = personAccess.get(seed.personKey)
    if (!state) return
    const order: ReviewOrder = {
      id: nextOrderId(),
      personKey: seed.personKey,
      gateIds: [...seed.gateIds],
      access: cloneAccess(state.access),
      submittedBy: state.operator || '园区通行管理员',
      submittedAt: seed.submittedAt,
      state: seed.state,
      reviewRemark: seed.reviewRemark,
      reviewedBy: '周振国',
      reviewedAt: seed.reviewedAt,
    }
    reviewOrders.value.push(order)
    seed.gateIds.forEach(gateId => {
      setOutcome(seed.personKey, gateId, {
        review: seed.state === 'approved' ? 'approved' : 'rejected',
        rejectReason: seed.state === 'rejected' ? seed.reviewRemark : '',
        orderId: order.id,
      })
    })
  })

  // 已开通人员：命中审核规则但尚无有效结论的设备，按人员归并为一条待审单
  const pendingByPerson = new Map<string, string[]>()
  personAccess.forEach((_state, personKey) => {
    deviceIdsOf(personKey).forEach(gateId => {
      const outcome = outcomeOf(personKey, gateId)
      if (outcome.orderId) return
      if (outcome.review === 'approved' || outcome.review === 'rejected') return
      if (!gateNeedsReview(personKey, gateId)) return
      if (outcome.review !== 'pending') {
        setOutcome(personKey, gateId, { review: 'pending', rejectReason: '', orderId: 0 })
      }
      const list = pendingByPerson.get(personKey) || []
      list.push(gateId)
      pendingByPerson.set(personKey, list)
    })
  })

  pendingByPerson.forEach((gateIds, personKey) => {
    const state = personAccess.get(personKey)
    if (!state) return
    const order = createOrder(personKey, gateIds, state.access, state.operator || '园区通行管理员', state.openedAt || nowText())
    gateIds.forEach(gateId => {
      const outcome = outcomeOf(personKey, gateId)
      setOutcome(personKey, gateId, { ...outcome, orderId: order.id })
    })
  })

  // 初始下发记录：每个已开通人员一条开通记录，暂缓中的设备不计入
  personAccess.forEach((state, personKey) => {
    const deviceIds = deviceIdsOf(personKey).filter(gateId => {
      const outcome = outcomeOf(personKey, gateId)
      return outcome.review !== 'pending'
    })
    // 已开通人员的每台设备都落一条结论记录，便于后续识别「配置变更新增的设备」
    deviceIdsOf(personKey).forEach(gateId => {
      if (gateOutcomes.has(outcomeKey(personKey, gateId))) return
      setOutcome(personKey, gateId, { review: 'none', rejectReason: '', orderId: 0 })
    })
    pushDispatch(personKey, deviceIds, state.access, 'open', state.openedAt)
  })

  // 一条失败示例：保留「接口超时」点位，便于下发记录页展示失败态
  const failedPerson = 'p-1'
  const failedRecord = dispatchRecords.value.find(
    record => record.personKey === failedPerson && record.trigger === 'open'
  )
  const failedGate = failedRecord?.gates.find(item => item.gateId === 'ct-l4-elev-1')
  if (failedGate) {
    failedGate.result = 'failed'
    failedGate.note = '门禁子系统接口超时，指令未送达'
  }

  dispatchRecords.value.sort((left, right) => (left.at < right.at ? 1 : -1))
}

/* ---------------- 演示用：审核结论种子 ---------------- */
/** 已审核通过、权限未归零的设备（不会重审） */
const approvedSeeds: Array<[string, string]> = [
  ['p-1', 'ctrl-1f-1'],
  ['p-2', 'ctrl-1f-1'],
  ['p-10', 'bldg-a-room'],
  ['p-10', 'ctrl-1f-1'],
  ['p-8', 'hg-l1-check-1'],
  ['p-8', 'hg-l1-check-2'],
  ['p-8', 'ff-l1-customs-1'],
]

approvedSeeds.forEach(([personKey, gateId]) => {
  setOutcome(personKey, gateId, { review: 'approved', rejectReason: '', orderId: 0 })
})

bootstrap()
