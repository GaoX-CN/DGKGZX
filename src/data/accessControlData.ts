/**
 * 门禁授权共享数据
 *
 * 用途：门禁授权配置页（AccessGrantConfig）与通行权限开通页（AccessPermissionOpening）
 * 共用同一套组织、人员、门禁点位、门禁组数据，保证「配置了什么」和「结果是什么」能对上。
 *
 * 数据口径：
 *   · 门禁点位以 equip_device_instance 中 def_code=accessControl 的设备为基线，
 *     其余点位按共享空间树 spaceTree 补齐，仅用于演示。
 *   · 门禁组是设备的批量选择工具，组本身不产生权限。
 *   · 人员组可跨部门，但只包含本机构人员；部门授权覆盖本部门及全部下级部门人员。
 */

/* ---------------- 类型 ---------------- */
export interface GatePoint {
  id: string
  name: string
  /** 门禁设备编号 */
  deviceNo: string
  building: string
  floor: string
  area: string
}

export interface AccessGroup {
  id: string
  name: string
  gateIds: string[]
}

export interface PersonItem {
  key: string
  name: string
  employeeNo: string
  org: string
  dept: string
  team: string
  post: string
  personType: string
}

export interface DeptItem {
  key: string
  org: string
  dept: string
  fullLabel: string
  label: string
  teams: string[]
  subCount: number
  personCount: number
}

export interface GroupItem {
  key: string
  name: string
  memberKeys: string[]
  depts: string[]
}

export interface OrgUnit {
  org: string
  dept: string
  team: string
  post: string
  personType: string
  noPrefix: string
}

/* ---------------- 门禁点位与门禁组 ---------------- */
export const gatePoints: GatePoint[] = [
  { id: 'park-main-gate', name: '园区主大门-人行通道门禁', deviceNo: 'f602b6808149e932f08879aa6501476d', building: '园区周界', floor: '—', area: '主大门人行通道' },
  { id: 'park-cargo-gate', name: '园区货运通道大门-门禁', deviceNo: '79c078557447531e0588e663d124c7bc', building: '园区周界', floor: '—', area: '货运通道' },
  { id: 'park-staff-gate', name: '园区员工通道大门-门禁', deviceNo: '5b93621078d33ec0bb5ff5e05a3ccb1e', building: '园区周界', floor: '—', area: '员工通道' },
  { id: 'park-visitor-gate', name: '园区访客通道大门-门禁', deviceNo: '5987af3e7dc0ba12270f48038d5d9733', building: '园区周界', floor: '—', area: '访客通道' },
  { id: 'ct-l1-staff-1', name: 'CT楼L1员工出入口-门1', deviceNo: 'ff933c4bbc28677e6acb7c062981447b', building: 'CT楼', floor: 'L1', area: '员工出入口' },
  { id: 'ct-l1-staff-2', name: 'CT楼L1员工出入口-门2', deviceNo: '7a7cc442c148f30b0037e0a0c7262289', building: 'CT楼', floor: 'L1', area: '员工出入口' },
  { id: 'ct-l1-elev-1', name: 'CT楼L1电梯厅1号-门', deviceNo: 'd87dd3a38b38435d3a4c6f294940af7e', building: 'CT楼', floor: 'L1', area: '电梯厅' },
  { id: 'ct-l1-elev-5', name: 'CT楼L1电梯厅5号-门', deviceNo: 'a22ce685ac6e991a3b3128b3864d3c04', building: 'CT楼', floor: 'L1', area: '电梯厅' },
  { id: 'ct-l2-elev-1', name: 'CT楼L2电梯厅1号-门', deviceNo: 'd1afe3abfd7ece683cf8e63d0f9bf109', building: 'CT楼', floor: 'L2', area: '电梯厅' },
  { id: 'ct-l3-elev-1', name: 'CT楼L3电梯厅1号-门', deviceNo: '2615640871f57f70d9d3ace2526972d1', building: 'CT楼', floor: 'L3', area: '电梯厅' },
  { id: 'ct-l4-elev-1', name: 'CT楼L4电梯厅1号-门', deviceNo: '2d0fa5f3c1190154b306ce7ccd1f3325', building: 'CT楼', floor: 'L4', area: '电梯厅' },
  { id: 'ct-l5-elev-1', name: 'CT楼L5电梯厅1号-门', deviceNo: '1fd46399709b114178c0d6138df0976a', building: 'CT楼', floor: 'L5', area: '电梯厅' },
  { id: 'ct-l6-elev-1', name: 'CT楼L6电梯厅1号-门', deviceNo: '30d2820898b93b9bb3efedc5d21566d5', building: 'CT楼', floor: 'L6', area: '电梯厅' },
  { id: 'ct-l7-elev-1', name: 'CT楼L7电梯厅1号-门', deviceNo: 'a87f26ece672e0e596f870254ba93d5c', building: 'CT楼', floor: 'L7', area: '电梯厅' },
  { id: 'ct-l2-dock-1', name: 'CT楼L2装卸货区1-4月台-门', deviceNo: 'bc90888b674a61cf4ea15d636a7d0fa8', building: 'CT楼', floor: 'L2', area: '装卸货区' },
  { id: 'ct-l3-export-1', name: 'CT楼L3出口卸货区-门1', deviceNo: '1fbb59e13991ddd345e9a50752b58d70', building: 'CT楼', floor: 'L3', area: '出口卸货区' },
  { id: 'ct-l5-import-1', name: 'CT楼L5进口提货区-门1', deviceNo: 'c95a97cd902cf0fb7a1ba321711d652d', building: 'CT楼', floor: 'L5', area: '进口提货区' },
  { id: 'ff-l1-elev-1', name: 'FF楼L1电梯厅1号-门', deviceNo: '50a25bd8cb83d5c53bb99f9b48efe708', building: 'FF楼', floor: 'L1', area: '电梯厅' },
  { id: 'ff-l1-export-1', name: 'FF楼L1货代出口卸货区-门1', deviceNo: '708387f9210bedb4559dfae8bc6f0f28', building: 'FF楼', floor: 'L1', area: '货代出口卸货区' },
  { id: 'ff-l2-elev-1', name: 'FF楼L2电梯厅1号-门', deviceNo: 'ea00dcbea447703a036025da724b0811', building: 'FF楼', floor: 'L2', area: '电梯厅' },
  { id: 'ff-l6-elev-1', name: 'FF楼L6电梯厅1号-门', deviceNo: 'a5d1f3f2110419f1914f661e9616dd6f', building: 'FF楼', floor: 'L6', area: '电梯厅' },
  { id: 'ff-l1-customs-1', name: 'FF楼L1出口海关查验停靠区-门1', deviceNo: 'c0f2b52ec17914aa827b4ea18a8a4ec9', building: 'FF楼', floor: 'L1', area: '出口海关查验停靠区' },
  { id: 'hg-l1-check-1', name: '海关大楼L1查验通道-门1', deviceNo: '180d64218e87dc2cc5d3362f4ac7b081', building: '海关大楼', floor: 'L1', area: '查验通道' },
  { id: 'hg-l1-check-2', name: '海关大楼L1查验通道-门2', deviceNo: '572a9e456ad8ffaa4804a32204600b7c', building: '海关大楼', floor: 'L1', area: '查验通道' },
  { id: 'hg-l2-office-1', name: '海关大楼L2办公区-门', deviceNo: 'acdc25430377fb94017adcb4b61206a5', building: '海关大楼', floor: 'L2', area: '办公区' },
  { id: 'bldg-b-office', name: 'B栋办公区门禁', deviceNo: '167e604177d3401c801ba30b3498d6e6', building: 'B栋', floor: '3F', area: '办公区' },
  { id: 'cold-store', name: '冷链仓库门禁', deviceNo: 'fdc26679ff024913af34779daa39a80e', building: '冷链仓库', floor: 'L1', area: '冷库作业区' },
  { id: 'bldg-a-room', name: 'A栋机房门禁', deviceNo: '2a723665012b4defadf685ddfcc16d11', building: 'A栋', floor: 'L1', area: '机房' },
  { id: 'ctrl-1f-1', name: '门禁控制器1F-1_门_1', deviceNo: '04889af065c242588992657310e79dac', building: '1F', floor: '1F', area: '公共通道' },
  { id: 'ctrl-1f-2', name: '门禁控制器1F-1_门_2', deviceNo: '387119d1f8bb47ecb211f53f56aa3094', building: '1F', floor: '1F', area: '公共通道' },
  { id: 'ctrl-1f-3', name: '门禁控制器1F-1_门_3', deviceNo: '571ddce554324af5b4de665318046d35', building: '1F', floor: '1F', area: '公共通道' },
  { id: 'ctrl-1f-4', name: '门禁控制器1F-1_门_4', deviceNo: 'ab4c49d9e9c1422299634e29b6934094', building: '1F', floor: '1F', area: '公共通道' },
]

export const gateMap = new Map<string, GatePoint>(gatePoints.map(gate => [gate.id, gate]))

export const accessGroups: AccessGroup[] = [
  {
    id: 'grp-park-gate',
    name: '园区大门',
    gateIds: ['park-main-gate', 'park-cargo-gate', 'park-staff-gate', 'park-visitor-gate'],
  },
  { id: 'grp-ct-staff', name: 'CT楼员工通道', gateIds: ['ct-l1-staff-1', 'ct-l1-staff-2'] },
  {
    id: 'grp-ct-elev',
    name: 'CT楼电梯厅',
    gateIds: [
      'ct-l1-elev-1',
      'ct-l1-elev-5',
      'ct-l2-elev-1',
      'ct-l3-elev-1',
      'ct-l4-elev-1',
      'ct-l5-elev-1',
      'ct-l6-elev-1',
      'ct-l7-elev-1',
    ],
  },
  { id: 'grp-ct-work', name: 'CT楼作业区', gateIds: ['ct-l2-dock-1', 'ct-l3-export-1', 'ct-l5-import-1'] },
  {
    id: 'grp-ff',
    name: 'FF楼通道',
    gateIds: ['ff-l1-elev-1', 'ff-l1-export-1', 'ff-l2-elev-1', 'ff-l6-elev-1'],
  },
  { id: 'grp-customs', name: '海关监管区', gateIds: ['ff-l1-customs-1', 'hg-l1-check-1', 'hg-l1-check-2'] },
  { id: 'grp-office', name: '办公区', gateIds: ['hg-l2-office-1', 'bldg-b-office'] },
  { id: 'grp-cold', name: '冷链作业区', gateIds: ['cold-store'] },
  { id: 'grp-room', name: '设备机房', gateIds: ['bldg-a-room'] },
  { id: 'grp-1f', name: '1F公共通道', gateIds: ['ctrl-1f-1', 'ctrl-1f-2', 'ctrl-1f-3', 'ctrl-1f-4'] },
]

export const groupMap = new Map<string, AccessGroup>(accessGroups.map(group => [group.id, group]))

/** 门禁点位 → 所属门禁组名称（一个点位可属于多个组，取第一个用于展示） */
export function groupNameOfGate(gateId: string): string {
  return accessGroups.find(group => group.gateIds.includes(gateId))?.name || '—'
}

/* ---------------- 组织与人员 ---------------- */
const orgUnits: OrgUnit[] = [
  { org: '园区运营方（管理公司）', dept: '运维部', team: '机电一班', post: '机电运维工程师', personType: '园区员工', noPrefix: 'YQ' },
  { org: '园区运营方（管理公司）', dept: '运维部', team: '机电二班', post: '机电运维员', personType: '园区员工', noPrefix: 'YQ' },
  { org: '园区运营方（管理公司）', dept: '安保部', team: '巡逻班', post: '安保员', personType: '园区员工', noPrefix: 'YQ' },
  { org: '园区运营方（管理公司）', dept: '工程部', team: '弱电班', post: '弱电技术员', personType: '园区员工', noPrefix: 'YQ' },
  { org: '园区运营方（管理公司）', dept: '客服部', team: '客服组', post: '客服专员', personType: '园区员工', noPrefix: 'YQ' },
  { org: '顺丰航空', dept: '操作部', team: '夜班作业组', post: '操作主管', personType: '租户员工', noPrefix: 'SF' },
  { org: '菜鸟供应链', dept: '仓储部', team: '冷链班', post: '冷链理货员', personType: '租户员工', noPrefix: 'CN' },
  { org: '海关', dept: '查验科', team: '查验一组', post: '查验员', personType: '海关人员', noPrefix: 'HG' },
  { org: '边检', dept: '勤务科', team: '勤务一组', post: '勤务员', personType: '边检人员', noPrefix: 'BJ' },
  { org: '园区运营方（管理公司）', dept: '运维部', team: '', post: '运维部经理', personType: '园区员工', noPrefix: 'YQ' },
  { org: '园区运营方（管理公司）', dept: '安保部', team: '', post: '安保部主管', personType: '园区员工', noPrefix: 'YQ' },
]

const personNames = [
  '张海涛', '李文博', '王建军', '陈晓峰', '刘志强', '赵敏华', '孙立新', '周文斌',
  '吴国栋', '郑雅琴', '冯超群', '蒋一帆', '韩雪梅', '杨承志', '徐伟东', '朱红梅',
  '高永强', '林俊杰', '何嘉怡', '罗文辉', '梁伟成', '宋嘉豪', '唐志鹏', '许海峰',
  '邓超然', '曹敏婷', '彭家豪', '曾繁兴', '萧志远', '田建华', '董明轩', '袁立群',
  '潘晓东', '于振海', '蔡文华', '余思远', '杜文杰', '程晓琳', '苏泽楷', '卢嘉荣',
  '范志豪', '石浩然',
]

export const persons: PersonItem[] = personNames.map((name, index) => {
  const unit = orgUnits[index % orgUnits.length]
  return {
    key: `p-${index + 1}`,
    name,
    employeeNo: `${unit.noPrefix}${String(index + 1).padStart(4, '0')}`,
    org: unit.org,
    dept: unit.dept,
    team: unit.team,
    post: unit.post,
    personType: unit.personType,
  }
})

export const personMap = new Map<string, PersonItem>(persons.map(person => [person.key, person]))

export const deptItems: DeptItem[] = (() => {
  const map = new Map<string, DeptItem>()
  orgUnits.forEach(unit => {
    const key = `${unit.org}/${unit.dept}`
    if (!map.has(key)) {
      map.set(key, {
        key,
        org: unit.org,
        dept: unit.dept,
        fullLabel: `${unit.org} · ${unit.dept}`,
        label: unit.dept,
        teams: [],
        subCount: 0,
        personCount: 0,
      })
    }
    const item = map.get(key) as DeptItem
    // team 为空表示该人员直接归属部门（部门负责人等），不作为下级科室计数
    if (unit.team && !item.teams.includes(unit.team)) item.teams.push(unit.team)
  })
  map.forEach(item => {
    item.subCount = item.teams.length
    item.personCount = persons.filter(
      person => person.org === item.org && person.dept === item.dept
    ).length
  })
  return Array.from(map.values())
})()

export const deptMap = new Map<string, DeptItem>(deptItems.map(dept => [dept.key, dept]))

export const personGroups: GroupItem[] = (() => {
  const seeds: { name: string; memberIndexes: number[] }[] = [
    { name: '机房运维组', memberIndexes: [0, 3, 9, 18, 27, 36] },
    { name: '消防应急组', memberIndexes: [1, 4, 11, 20, 29] },
    { name: '夜班值守组', memberIndexes: [2, 5, 12, 21, 30, 39, 14, 23] },
    { name: '冷链作业组', memberIndexes: [6, 15, 24, 33] },
    { name: '查验协助组', memberIndexes: [7, 16, 25] },
  ]
  return seeds.map(seed => {
    const members = seed.memberIndexes
      .map(index => persons[index])
      .filter((person): person is PersonItem => person !== undefined)
    const depts: string[] = []
    members.forEach(person => {
      if (!depts.includes(person.dept)) depts.push(person.dept)
    })
    return { key: seed.name, name: seed.name, memberKeys: members.map(person => person.key), depts }
  })
})()

export const personGroupMap = new Map<string, GroupItem>(personGroups.map(group => [group.key, group]))

/** 按机构分组后的部门列表，供下拉、级联选择器使用 */
export const deptGroupsByOrg = (() => {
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
})()
