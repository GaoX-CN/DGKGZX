import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import initialPageMetadata from '@/data/prototype-page-metadata.json'
import type {
  PrototypeDesignStatus,
  PrototypePage,
  PrototypePageMetadata,
  PrototypePageMetadataFile,
  PrototypeVersionRecord,
} from '@/types/prototype'

const defaultPages: PrototypePage[] = [
  {
    pageId: 'Welcome',
    pageName: 'Welcome',
    pagePath: '/welcome',
    modules: [
      {
        moduleId: 'module-status',
        moduleName: '当前工作区状态',
        moduleType: 'card',
        pageId: 'Welcome',
        requirementId: 'req-status',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        props: {},
      },
      {
        moduleId: 'module-next-step',
        moduleName: '下一步操作',
        moduleType: 'card',
        pageId: 'Welcome',
        requirementId: 'req-next-step',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        props: {},
      },
      {
        moduleId: 'module-recent',
        moduleName: '最近页面',
        moduleType: 'card',
        pageId: 'Welcome',
        requirementId: 'req-recent',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        props: {},
      },
      {
        moduleId: 'module-ai',
        moduleName: 'AI 功能',
        moduleType: 'card',
        pageId: 'Welcome',
        requirementId: 'req-ai',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        props: {},
      },
    ],
  },
  {
    pageId: '便捷通行',
    pageName: '便捷通行',
    isFolder: true,
    children: [
      {
        pageId: '人员通行',
        pageName: '人员通行',
        isFolder: true,
        children: [
          {
            pageId: 'AccessReviewRule',
            pageName: '门禁授权审核配置',
            pagePath: '/park/access-review-rule',
            modules: [
              {
                moduleId: 'arr-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'AccessReviewRule',
                requirementId: 'arr-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arr-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'AccessReviewRule',
                requirementId: 'arr-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arr-table',
                moduleName: '审核配置列表',
                moduleType: 'table',
                pageId: 'AccessReviewRule',
                requirementId: 'arr-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arr-form',
                moduleName: '新增/编辑配置弹窗',
                moduleType: 'form',
                pageId: 'AccessReviewRule',
                requirementId: 'arr-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arr-group-list',
                moduleName: '受控点位组列表抽屉',
                moduleType: 'table',
                pageId: 'AccessReviewRule',
                requirementId: 'arr-group-list',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arr-group-form',
                moduleName: '受控点位组新增/编辑抽屉',
                moduleType: 'form',
                pageId: 'AccessReviewRule',
                requirementId: 'arr-group-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'AccessGrantConfig',
            pageName: '门禁授权配置',
            pagePath: '/park/access-grant-config',
            modules: [
              {
                moduleId: 'agc-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'AccessGrantConfig',
                requirementId: 'agc-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'agc-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'AccessGrantConfig',
                requirementId: 'agc-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'agc-table',
                moduleName: '授权配置列表',
                moduleType: 'table',
                pageId: 'AccessGrantConfig',
                requirementId: 'agc-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'agc-form',
                moduleName: '新增/编辑授权配置抽屉',
                moduleType: 'form',
                pageId: 'AccessGrantConfig',
                requirementId: 'agc-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'AccessPermissionOpening',
            pageName: '通行权限开通',
            pagePath: '/park/access-permission-opening',
            modules: [
              {
                moduleId: 'apo-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'AccessPermissionOpening',
                requirementId: 'apo-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'apo-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'AccessPermissionOpening',
                requirementId: 'apo-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'apo-table',
                moduleName: '人员通行权限列表',
                moduleType: 'table',
                pageId: 'AccessPermissionOpening',
                requirementId: 'apo-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'apo-detail',
                moduleName: '通行权限详情与开通抽屉',
                moduleType: 'form',
                pageId: 'AccessPermissionOpening',
                requirementId: 'apo-detail',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'apo-batch',
                moduleName: '批量开通弹窗',
                moduleType: 'form',
                pageId: 'AccessPermissionOpening',
                requirementId: 'apo-batch',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'AccessReviewPending',
            pageName: '门禁授权审核',
            pagePath: '/park/access-review-pending',
            modules: [
              {
                moduleId: 'arp-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'AccessReviewPending',
                requirementId: 'arp-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arp-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'AccessReviewPending',
                requirementId: 'arp-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arp-table',
                moduleName: '待审核列表',
                moduleType: 'table',
                pageId: 'AccessReviewPending',
                requirementId: 'arp-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arp-review',
                moduleName: '审核抽屉',
                moduleType: 'form',
                pageId: 'AccessReviewPending',
                requirementId: 'arp-review',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'arp-batch',
                moduleName: '批量审核弹窗',
                moduleType: 'form',
                pageId: 'AccessReviewPending',
                requirementId: 'arp-batch',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'AccessDispatchLog',
            pageName: '权限下发记录',
            pagePath: '/park/access-dispatch-log',
            modules: [
              {
                moduleId: 'adl-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'AccessDispatchLog',
                requirementId: 'adl-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'adl-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'AccessDispatchLog',
                requirementId: 'adl-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'adl-table',
                moduleName: '下发记录列表',
                moduleType: 'table',
                pageId: 'AccessDispatchLog',
                requirementId: 'adl-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'adl-detail',
                moduleName: '下发记录详情',
                moduleType: 'form',
                pageId: 'AccessDispatchLog',
                requirementId: 'adl-detail',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'PersonnelGroup',
            pageName: '人员分组',
            pagePath: '/park/personnel-group',
            modules: [
              {
                moduleId: 'pg-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'PersonnelGroup',
                requirementId: 'pg-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'pg-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'PersonnelGroup',
                requirementId: 'pg-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'pg-table',
                moduleName: '人员分组列表',
                moduleType: 'table',
                pageId: 'PersonnelGroup',
                requirementId: 'pg-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'pg-form',
                moduleName: '新增/编辑分组抽屉',
                moduleType: 'form',
                pageId: 'PersonnelGroup',
                requirementId: 'pg-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'pg-detail',
                moduleName: '详情抽屉',
                moduleType: 'form',
                pageId: 'PersonnelGroup',
                requirementId: 'pg-detail',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'pg-member-picker',
                moduleName: '添加成员弹窗',
                moduleType: 'form',
                pageId: 'PersonnelGroup',
                requirementId: 'pg-member-picker',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'AccessStrategy',
            pageName: '门禁策略',
            pagePath: '/park/access-strategy',
            modules: [
              {
                moduleId: 'as-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'AccessStrategy',
                requirementId: 'as-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'as-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'AccessStrategy',
                requirementId: 'as-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'as-table',
                moduleName: '门禁策略列表',
                moduleType: 'table',
                pageId: 'AccessStrategy',
                requirementId: 'as-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'as-form',
                moduleName: '新增/编辑门禁组抽屉',
                moduleType: 'form',
                pageId: 'AccessStrategy',
                requirementId: 'as-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'as-detail',
                moduleName: '详情抽屉',
                moduleType: 'form',
                pageId: 'AccessStrategy',
                requirementId: 'as-detail',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'as-device-picker',
                moduleName: '添加设备弹窗',
                moduleType: 'form',
                pageId: 'AccessStrategy',
                requirementId: 'as-device-picker',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
        ],
      },
      {
        pageId: '车辆通行',
        pageName: '车辆通行',
        isFolder: true,
        children: [
          {
            pageId: 'VehicleDashboard',
            pageName: '车行看板',
            pagePath: '/park/vehicle-dashboard',
            modules: [
              { moduleId: 'vdb-search', moduleName: '车场查询', moduleType: 'form', pageId: 'VehicleDashboard', requirementId: 'vdb-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vdb-kpi', moduleName: '车流与车位指标卡', moduleType: 'card', pageId: 'VehicleDashboard', requirementId: 'vdb-kpi', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vdb-traffic', moduleName: '进出场流量图', moduleType: 'chart', pageId: 'VehicleDashboard', requirementId: 'vdb-traffic', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vdb-summary', moduleName: '进出车流统计', moduleType: 'card', pageId: 'VehicleDashboard', requirementId: 'vdb-summary', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vdb-usage', moduleName: '车位利用率', moduleType: 'chart', pageId: 'VehicleDashboard', requirementId: 'vdb-usage', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'MaintenanceVehicle',
            pageName: '维修车辆登记',
            pagePath: '/park/maintenance-vehicle',
            modules: [
              {
                moduleId: 'mv-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'MaintenanceVehicle',
                requirementId: 'mv-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'mv-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'MaintenanceVehicle',
                requirementId: 'mv-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'mv-table',
                moduleName: '记录列表',
                moduleType: 'table',
                pageId: 'MaintenanceVehicle',
                requirementId: 'mv-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'mv-dialog',
                moduleName: '新增/编辑弹窗',
                moduleType: 'form',
                pageId: 'MaintenanceVehicle',
                requirementId: 'mv-dialog',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'SpotManage',
            pageName: '车位管理',
            pagePath: '/park/spot-manage',
            modules: [
              {
                moduleId: 'sm-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'SpotManage',
                requirementId: 'sm-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'sm-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'SpotManage',
                requirementId: 'sm-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'sm-table',
                moduleName: '车位列表',
                moduleType: 'table',
                pageId: 'SpotManage',
                requirementId: 'sm-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'sm-form',
                moduleName: '新增/编辑车位抽屉',
                moduleType: 'form',
                pageId: 'SpotManage',
                requirementId: 'sm-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'sm-auto',
                moduleName: '自动生成弹窗',
                moduleType: 'form',
                pageId: 'SpotManage',
                requirementId: 'sm-auto',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'sm-zone-list',
                moduleName: '区域管理抽屉',
                moduleType: 'table',
                pageId: 'SpotManage',
                requirementId: 'sm-zone-list',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'sm-zone-form',
                moduleName: '新增/编辑区域弹窗',
                moduleType: 'form',
                pageId: 'SpotManage',
                requirementId: 'sm-zone-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
          {
            pageId: 'VehicleManage',
            pageName: '车辆管理',
            pagePath: '/park/vehicle-manage',
            modules: [
              { moduleId: 'vm-search', moduleName: '搜索栏', moduleType: 'form', pageId: 'VehicleManage', requirementId: 'vm-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vm-actions', moduleName: '操作栏', moduleType: 'toolbar', pageId: 'VehicleManage', requirementId: 'vm-actions', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vm-table', moduleName: '车辆列表', moduleType: 'table', pageId: 'VehicleManage', requirementId: 'vm-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vm-form', moduleName: '新增/编辑车辆抽屉', moduleType: 'form', pageId: 'VehicleManage', requirementId: 'vm-form', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vm-permission', moduleName: '车辆权限抽屉', moduleType: 'table', pageId: 'VehicleManage', requirementId: 'vm-permission', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vm-import', moduleName: '车辆导入弹窗', moduleType: 'form', pageId: 'VehicleManage', requirementId: 'vm-import', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'vm-notes', moduleName: '交互说明抽屉（悬浮球唤起）', moduleType: 'form', pageId: 'VehicleManage', requirementId: 'vm-notes', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'VehiclePermissionManage',
            pageName: '权限管理',
            pagePath: '/park/vehicle-permission-manage',
            modules: [
              {
                moduleId: 'vp-search',
                moduleName: '搜索栏',
                moduleType: 'form',
                pageId: 'VehiclePermissionManage',
                requirementId: 'vp-search',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'vp-actions',
                moduleName: '操作栏',
                moduleType: 'toolbar',
                pageId: 'VehiclePermissionManage',
                requirementId: 'vp-actions',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'vp-table',
                moduleName: '权限管理列表',
                moduleType: 'table',
                pageId: 'VehiclePermissionManage',
                requirementId: 'vp-table',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'vp-form',
                moduleName: '新增/编辑车辆权限抽屉',
                moduleType: 'form',
                pageId: 'VehiclePermissionManage',
                requirementId: 'vp-form',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
              {
                moduleId: 'vp-lot-picker',
                moduleName: '添加关联车场弹窗',
                moduleType: 'form',
                pageId: 'VehiclePermissionManage',
                requirementId: 'vp-lot-picker',
                bounds: { x: 0, y: 0, width: 0, height: 0 },
                props: {},
              },
            ],
          },
        ],
      },
    ],
  },
  {
    pageId: '综合安防',
    pageName: '综合安防',
    isFolder: true,
    children: [
      {
        pageId: 'PeopleFlowReport',
        pageName: '人流报表',
        pagePath: '/security/people-flow',
        modules: [
          {
            moduleId: 'pfr-tree',
            moduleName: '空间结构树',
            moduleType: 'unknown',
            pageId: 'PeopleFlowReport',
            requirementId: 'pfr-tree',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pfr-stats',
            moduleName: '统计卡片',
            moduleType: 'card',
            pageId: 'PeopleFlowReport',
            requirementId: 'pfr-stats',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pfr-table',
            moduleName: '统计明细表',
            moduleType: 'table',
            pageId: 'PeopleFlowReport',
            requirementId: 'pfr-table',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pfr-chart',
            moduleName: '人流趋势图',
            moduleType: 'chart',
            pageId: 'PeopleFlowReport',
            requirementId: 'pfr-chart',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
        ],
      },
      {
        pageId: 'PersonnelTrajectory',
        pageName: '人员轨迹',
        pagePath: '/security/personnel-trajectory',
        modules: [
          {
            moduleId: 'pt-alert-list',
            moduleName: '告警事件列表',
            moduleType: 'table',
            pageId: 'PersonnelTrajectory',
            requirementId: 'pt-alert-list',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pt-map',
            moduleName: '园区轨迹地图',
            moduleType: 'unknown',
            pageId: 'PersonnelTrajectory',
            requirementId: 'pt-map',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pt-target',
            moduleName: '目标人员信息',
            moduleType: 'card',
            pageId: 'PersonnelTrajectory',
            requirementId: 'pt-target',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pt-timeline',
            moduleName: '抓拍时间线',
            moduleType: 'table',
            pageId: 'PersonnelTrajectory',
            requirementId: 'pt-timeline',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'pt-snapshot-preview',
            moduleName: '抓拍预览',
            moduleType: 'form',
            pageId: 'PersonnelTrajectory',
            requirementId: 'pt-snapshot-preview',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
        ],
      },
      {
        pageId: 'EmergencyRoute',
        pageName: '应急逃生路线',
        pagePath: '/security/emergency-route',
        modules: [
          {
            moduleId: 'er-search',
            moduleName: '查询栏',
            moduleType: 'form',
            pageId: 'EmergencyRoute',
            requirementId: 'er-search',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'er-list',
            moduleName: '路线列表',
            moduleType: 'table',
            pageId: 'EmergencyRoute',
            requirementId: 'er-list',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
          {
            moduleId: 'er-dialog',
            moduleName: '路线配置弹窗',
            moduleType: 'form',
            pageId: 'EmergencyRoute',
            requirementId: 'er-dialog',
            bounds: { x: 0, y: 0, width: 0, height: 0 },
            props: {},
          },
        ],
      },
      {
        pageId: '应急联动',
        pageName: '应急联动',
        isFolder: true,
        children: [
          {
            pageId: 'AccessLinkage',
            pageName: '门禁联动',
            pagePath: '/security/access-linkage',
            modules: [
              { moduleId: 'al-overview', moduleName: '联动概览', moduleType: 'card', pageId: 'AccessLinkage', requirementId: 'al-overview', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'al-map', moduleName: '园区门禁地图', moduleType: 'unknown', pageId: 'AccessLinkage', requirementId: 'al-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'al-events', moduleName: '联动事件列表', moduleType: 'table', pageId: 'AccessLinkage', requirementId: 'al-events', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'al-detail', moduleName: '联动处置详情', moduleType: 'form', pageId: 'AccessLinkage', requirementId: 'al-detail', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'BarrierLinkage',
            pageName: '道闸联动',
            pagePath: '/security/barrier-linkage',
            modules: [
              { moduleId: 'bl-overview', moduleName: '联动概览', moduleType: 'card', pageId: 'BarrierLinkage', requirementId: 'bl-overview', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'bl-map', moduleName: '园区道闸地图', moduleType: 'unknown', pageId: 'BarrierLinkage', requirementId: 'bl-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'bl-events', moduleName: '联动事件列表', moduleType: 'table', pageId: 'BarrierLinkage', requirementId: 'bl-events', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'bl-detail', moduleName: '联动处置详情', moduleType: 'form', pageId: 'BarrierLinkage', requirementId: 'bl-detail', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'LightingLinkage',
            pageName: '照明联动',
            pagePath: '/security/lighting-linkage',
            modules: [
              { moduleId: 'll-distribution', moduleName: '照明分布与批量控制', moduleType: 'unknown', pageId: 'LightingLinkage', requirementId: 'll-distribution', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'll-map', moduleName: '地图照明快捷控制', moduleType: 'unknown', pageId: 'LightingLinkage', requirementId: 'll-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'll-log', moduleName: '操作日志审计', moduleType: 'table', pageId: 'LightingLinkage', requirementId: 'll-log', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'RadioIntercomLinkage',
            pageName: '无线对讲联动',
            pagePath: '/security/radio-intercom-linkage',
            modules: [
              { moduleId: 'ril-terminals', moduleName: '终端库存与单点交互', moduleType: 'unknown', pageId: 'RadioIntercomLinkage', requirementId: 'ril-terminals', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ril-map', moduleName: '无线终端空间监控', moduleType: 'unknown', pageId: 'RadioIntercomLinkage', requirementId: 'ril-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ril-groups', moduleName: '对讲群组管理', moduleType: 'unknown', pageId: 'RadioIntercomLinkage', requirementId: 'ril-groups', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ril-dialogs', moduleName: '呼叫、视频与消息弹窗', moduleType: 'form', pageId: 'RadioIntercomLinkage', requirementId: 'ril-dialogs', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'InformationPublishingLinkage',
            pageName: '信息发布联动',
            pagePath: '/security/information-publishing-linkage',
            modules: [
              { moduleId: 'ipl-terminals', moduleName: '信息终端选择', moduleType: 'unknown', pageId: 'InformationPublishingLinkage', requirementId: 'ipl-terminals', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ipl-map', moduleName: '信息终端地图', moduleType: 'unknown', pageId: 'InformationPublishingLinkage', requirementId: 'ipl-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ipl-monitor', moduleName: '发布状态监控', moduleType: 'card', pageId: 'InformationPublishingLinkage', requirementId: 'ipl-monitor', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ipl-composer', moduleName: '信息发布配置', moduleType: 'form', pageId: 'InformationPublishingLinkage', requirementId: 'ipl-composer', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'DigitalBroadcastLinkage',
            pageName: '数字广播联动',
            pagePath: '/security/digital-broadcast-linkage',
            modules: [
              { moduleId: 'dbl-zones', moduleName: '广播分区选择', moduleType: 'unknown', pageId: 'DigitalBroadcastLinkage', requirementId: 'dbl-zones', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'dbl-map', moduleName: '广播终端地图', moduleType: 'unknown', pageId: 'DigitalBroadcastLinkage', requirementId: 'dbl-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'dbl-intercom', moduleName: '喊话台控制', moduleType: 'card', pageId: 'DigitalBroadcastLinkage', requirementId: 'dbl-intercom', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'dbl-queue', moduleName: '终端队列', moduleType: 'unknown', pageId: 'DigitalBroadcastLinkage', requirementId: 'dbl-queue', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'DigitalTelephoneLinkage',
            pageName: '数字电话联动',
            pagePath: '/security/digital-telephone-linkage',
            modules: [
              { moduleId: 'dtl-contacts', moduleName: '话机通讯录', moduleType: 'table', pageId: 'DigitalTelephoneLinkage', requirementId: 'dtl-contacts', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'dtl-console', moduleName: '调度台', moduleType: 'form', pageId: 'DigitalTelephoneLinkage', requirementId: 'dtl-console', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'dtl-records', moduleName: '调度记录', moduleType: 'table', pageId: 'DigitalTelephoneLinkage', requirementId: 'dtl-records', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
        ],
      },
      {
        pageId: '应急知识库',
        pageName: '应急知识库',
        isFolder: true,
        children: [
          {
            pageId: 'OperationStandardization',
            pageName: '作业标准化',
            pagePath: '/emergency/operation-standardization',
            modules: [
              { moduleId: 'os-category', moduleName: '事件分类', moduleType: 'unknown', pageId: 'OperationStandardization', requirementId: 'os-category', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'os-list', moduleName: '规范列表', moduleType: 'table', pageId: 'OperationStandardization', requirementId: 'os-list', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'os-editor', moduleName: '规范维护', moduleType: 'form', pageId: 'OperationStandardization', requirementId: 'os-editor', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'os-detail', moduleName: '规范详情', moduleType: 'unknown', pageId: 'OperationStandardization', requirementId: 'os-detail', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'EmergencyManual',
            pageName: '应急处理手册',
            pagePath: '/emergency/manuals',
            modules: [
              { moduleId: 'em-filter', moduleName: '手册检索', moduleType: 'form', pageId: 'EmergencyManual', requirementId: 'em-filter', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'em-library', moduleName: '手册库', moduleType: 'table', pageId: 'EmergencyManual', requirementId: 'em-library', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'em-editor', moduleName: '手册与材料维护', moduleType: 'form', pageId: 'EmergencyManual', requirementId: 'em-editor', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'em-preview', moduleName: '手册预览', moduleType: 'unknown', pageId: 'EmergencyManual', requirementId: 'em-preview', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
        ],
      },
    ],
  },
  {
    pageId: '设备设施',
    pageName: '设备设施',
    isFolder: true,
    children: [
      {
        pageId: 'RepairManagement',
        pageName: '报修管理',
        pagePath: '/facility/repair-management',
        modules: [
          { moduleId: 'rm-search', moduleName: '搜索栏', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-table', moduleName: '报修工单列表', moduleType: 'table', pageId: 'RepairManagement', requirementId: 'rm-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-create', moduleName: '新建报修', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-create', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-edit', moduleName: '编辑报修单', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-edit', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-check', moduleName: '下发核查单', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-check', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-plan', moduleName: '提交维修方案', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-plan', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-plan-audit', moduleName: '审核维修方案', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-plan-audit', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-dispatch', moduleName: '下发维修工单', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-dispatch', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-detail', moduleName: '报修单详情', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-detail', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rm-abnormal', moduleName: '巡检异常设备', moduleType: 'form', pageId: 'RepairManagement', requirementId: 'rm-abnormal', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
        ],
      },
      {
        pageId: 'RepairAssetImport',
        pageName: '报修资产导入管理',
        pagePath: '/facility/repair-asset-import',
        modules: [
          { moduleId: 'rai-actions', moduleName: '操作栏', moduleType: 'form', pageId: 'RepairAssetImport', requirementId: 'rai-actions', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rai-search', moduleName: '搜索栏', moduleType: 'form', pageId: 'RepairAssetImport', requirementId: 'rai-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rai-table', moduleName: '资产列表', moduleType: 'table', pageId: 'RepairAssetImport', requirementId: 'rai-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'rai-import', moduleName: '导入资产', moduleType: 'form', pageId: 'RepairAssetImport', requirementId: 'rai-import', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
        ],
      },
      {
        pageId: 'DeviceDistribution',
        pageName: '设备分布',
        pagePath: '/facility/device-distribution',
        modules: [
          { moduleId: 'dd-filter', moduleName: '设备分类筛选（单选）', moduleType: 'form', pageId: 'DeviceDistribution', requirementId: 'dd-filter', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dd-map', moduleName: '设备分布地图', moduleType: 'unknown', pageId: 'DeviceDistribution', requirementId: 'dd-map', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dd-tip', moduleName: '设备信息卡（点击图标弹出）', moduleType: 'card', pageId: 'DeviceDistribution', requirementId: 'dd-tip', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dd-device-list', moduleName: '设备清单', moduleType: 'table', pageId: 'DeviceDistribution', requirementId: 'dd-device-list', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dd-overview', moduleName: '分布概览（含运行状态筛选）', moduleType: 'card', pageId: 'DeviceDistribution', requirementId: 'dd-overview', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dd-rank', moduleName: '分类占比', moduleType: 'card', pageId: 'DeviceDistribution', requirementId: 'dd-rank', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
        ],
      },
      {
        pageId: 'DeviceLedger',
        pageName: '设备台账',
        pagePath: '/facility/device-ledger',
        modules: [
          { moduleId: 'dl-search', moduleName: '搜索栏（含设备分类过滤）', moduleType: 'form', pageId: 'DeviceLedger', requirementId: 'dl-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dl-actions', moduleName: '操作栏', moduleType: 'form', pageId: 'DeviceLedger', requirementId: 'dl-actions', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dl-table', moduleName: '设备台账列表', moduleType: 'table', pageId: 'DeviceLedger', requirementId: 'dl-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'dl-scrap', moduleName: '设备报废（含撤回报废）', moduleType: 'form', pageId: 'DeviceLedger', requirementId: 'dl-scrap', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
        ],
      },
      {
        pageId: '设备巡检',
        pageName: '设备巡检',
        isFolder: true,
        children: [
          {
            pageId: 'InspectionItems',
            pageName: '巡检项管理',
            pagePath: '/facility/inspection/items',
            modules: [
              { moduleId: 'ii-type-list', moduleName: '设备类型列表', moduleType: 'unknown', pageId: 'InspectionItems', requirementId: 'ii-type-list', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ii-table', moduleName: '巡检项列表', moduleType: 'table', pageId: 'InspectionItems', requirementId: 'ii-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ii-dialog', moduleName: '新增/编辑弹窗', moduleType: 'form', pageId: 'InspectionItems', requirementId: 'ii-dialog', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'InspectionPlans',
            pageName: '巡检计划管理',
            pagePath: '/facility/inspection/plans',
            modules: [
              { moduleId: 'ip-search', moduleName: '搜索栏', moduleType: 'form', pageId: 'InspectionPlans', requirementId: 'ip-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ip-table', moduleName: '计划列表', moduleType: 'table', pageId: 'InspectionPlans', requirementId: 'ip-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'ip-drawer', moduleName: '新增/编辑抽屉', moduleType: 'form', pageId: 'InspectionPlans', requirementId: 'ip-drawer', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'InspectionOrders',
            pageName: '巡检工单管理',
            pagePath: '/facility/inspection/orders',
            modules: [
              { moduleId: 'io-search', moduleName: '搜索栏', moduleType: 'form', pageId: 'InspectionOrders', requirementId: 'io-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'io-table', moduleName: '工单列表', moduleType: 'table', pageId: 'InspectionOrders', requirementId: 'io-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'io-handle', moduleName: '处置抽屉', moduleType: 'form', pageId: 'InspectionOrders', requirementId: 'io-handle', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'InspectionTeams',
            pageName: '设备班组管理',
            pagePath: '/facility/inspection/teams',
            modules: [
              { moduleId: 'it-search', moduleName: '搜索栏', moduleType: 'form', pageId: 'InspectionTeams', requirementId: 'it-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'it-table', moduleName: '班组列表', moduleType: 'table', pageId: 'InspectionTeams', requirementId: 'it-table', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'it-drawer', moduleName: '新增/编辑抽屉', moduleType: 'form', pageId: 'InspectionTeams', requirementId: 'it-drawer', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
        ],
      },
    ],
  },
  {
    pageId: '低碳能耗',
    pageName: '低碳能耗',
    isFolder: true,
    children: [
      {
        pageId: '高压进线管理',
        pageName: '高压进线管理',
        isFolder: true,
        children: [
          {
            pageId: 'HighVoltageInletManagement',
            pageName: '高压进线管理',
            pagePath: '/energy/high-voltage-inlet-management',
            modules: [
              { moduleId: 'hv-search', moduleName: '进线查询', moduleType: 'form', pageId: 'HighVoltageInletManagement', requirementId: 'hv-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'hv-list', moduleName: '高压进线列表', moduleType: 'table', pageId: 'HighVoltageInletManagement', requirementId: 'hv-list', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'hv-maintenance', moduleName: '高压进线新增与编辑', moduleType: 'form', pageId: 'HighVoltageInletManagement', requirementId: 'hv-maintenance', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'hv-meter-selection', moduleName: '计费计量点关联', moduleType: 'form', pageId: 'HighVoltageInletManagement', requirementId: 'hv-meter-selection', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
          {
            pageId: 'SupplyContractManagement',
            pageName: '供电合同管理',
            pagePath: '/energy/supply-contract-management',
            modules: [
              { moduleId: 'sc-search', moduleName: '供电合同查询', moduleType: 'form', pageId: 'SupplyContractManagement', requirementId: 'sc-search', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'sc-list', moduleName: '供电合同列表', moduleType: 'table', pageId: 'SupplyContractManagement', requirementId: 'sc-list', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'sc-maintenance', moduleName: '供电合同新增与编辑', moduleType: 'form', pageId: 'SupplyContractManagement', requirementId: 'sc-maintenance', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
              { moduleId: 'sc-detail', moduleName: '供电合同详情与关联进线', moduleType: 'form', pageId: 'SupplyContractManagement', requirementId: 'sc-detail', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
            ],
          },
        ],
      },
      {
        pageId: 'EnergyWorkbench',
        pageName: '能源工作台',
        pagePath: '/energy/workbench',
        modules: [
          { moduleId: 'ew-node-selector', moduleName: '用能节点选择与统计', moduleType: 'card', pageId: 'EnergyWorkbench', requirementId: 'ew-node-selector', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'ew-budget-progress', moduleName: '进度分析与成本排名', moduleType: 'card', pageId: 'EnergyWorkbench', requirementId: 'ew-budget-progress', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'ew-realtime-monitor', moduleName: '用能实时监控', moduleType: 'card', pageId: 'EnergyWorkbench', requirementId: 'ew-realtime-monitor', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'ew-cost-trend', moduleName: '用能成本趋势分析', moduleType: 'chart', pageId: 'EnergyWorkbench', requirementId: 'ew-cost-trend', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'ew-usage-compare', moduleName: '区域/租户用能对比分析', moduleType: 'chart', pageId: 'EnergyWorkbench', requirementId: 'ew-usage-compare', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'ew-carbon-progress', moduleName: '碳管理进度与能耗排名', moduleType: 'card', pageId: 'EnergyWorkbench', requirementId: 'ew-carbon-progress', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
        ],
      },
    ],
  },
  {
    pageId: '移动端',
    pageName: '移动端',
    isFolder: true,
    children: [
      {
        pageId: 'MobileInspectionOrders',
        pageName: '巡检工单',
        pagePath: '/mobile/inspection/orders',
        modules: [
          { moduleId: 'mio-list', moduleName: '我的工单列表', moduleType: 'table', pageId: 'MobileInspectionOrders', requirementId: 'mio-list', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'mio-filter', moduleName: '工单查询与筛选', moduleType: 'form', pageId: 'MobileInspectionOrders', requirementId: 'mio-filter', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'mio-devices', moduleName: '处置设备清单', moduleType: 'table', pageId: 'MobileInspectionOrders', requirementId: 'mio-devices', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'mio-items', moduleName: '巡检项评定', moduleType: 'form', pageId: 'MobileInspectionOrders', requirementId: 'mio-items', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
          { moduleId: 'mio-detail', moduleName: '工单详情', moduleType: 'card', pageId: 'MobileInspectionOrders', requirementId: 'mio-detail', bounds: { x: 0, y: 0, width: 0, height: 0 }, props: {} },
        ],
      },
    ],
  },
]

export const usePrototypeStore = defineStore('prototype', () => {
  const pages = ref<PrototypePage[]>(filterPagesForEnvironment(defaultPages))
  const pageMetadata = ref<PrototypePageMetadataFile>(normalizeMetadata(initialPageMetadata))
  const currentPageId = ref<string>('')
  const currentModuleId = ref<string>('')

  const currentPage = computed(() =>
    findPageById(pages.value, currentPageId.value)
  )

  const currentPageName = computed(() => {
    if (!currentPageId.value || currentPageId.value === 'Welcome') return 'Prototype Workspace'
    const page = findPageById(pages.value, currentPageId.value)
    return page ? `${page.pageName}（${page.pageId}）` : 'Prototype Workspace'
  })

  const currentModule = computed(() =>
    currentPage.value?.modules?.find((m) => m.moduleId === currentModuleId.value) ?? null
  )

  function findPageById(list: PrototypePage[], id: string): PrototypePage | null {
    for (const page of list) {
      if (page.pageId === id) return page
      if (page.children) {
        const found = findPageById(page.children, id)
        if (found) return found
      }
    }
    return null
  }

  function setPages(newPages: PrototypePage[]) {
    pages.value = newPages
  }

  function addPage(page: PrototypePage) {
    pages.value.push(page)
    if (page.isFolder || pageMetadata.value.pages[page.pageId]) return

    pageMetadata.value.pages[page.pageId] = {
      status: 'designing',
      versions: [
        {
          version: 1,
          createdAt: new Date().toISOString(),
          description: '初始创建页面',
        },
      ],
    }
    void savePageMetadata()
  }

  function setCurrentPage(pageId: string) {
    currentPageId.value = pageId
  }

  function setCurrentModule(moduleId: string) {
    currentModuleId.value = moduleId
  }

  function getPageMetadata(pageId: string): PrototypePageMetadata {
    const metadata = pageMetadata.value.pages[pageId]
    return {
      status: metadata?.status === 'completed' ? 'completed' : 'designing',
      versions: Array.isArray(metadata?.versions) ? metadata.versions : [],
    }
  }

  async function loadPageMetadata() {
    if (!import.meta.env.DEV) return

    try {
      const response = await fetch('/api/prototype-page-metadata')
      if (response.ok) {
        pageMetadata.value = normalizeMetadata(await response.json())
      }
    } catch {
      // The bundled metadata remains available if the development API is unavailable.
    }
  }

  async function setPageStatus(pageId: string, status: PrototypeDesignStatus) {
    const metadata = getPageMetadata(pageId)
    pageMetadata.value.pages[pageId] = { ...metadata, status }
    await savePageMetadata()
  }

  async function addVersionRecord(pageId: string, description: string) {
    const metadata = getPageMetadata(pageId)
    const nextVersion = Math.max(0, ...metadata.versions.map((record) => record.version)) + 1
    const record: PrototypeVersionRecord = {
      version: nextVersion,
      createdAt: new Date().toISOString(),
      description,
    }
    pageMetadata.value.pages[pageId] = {
      ...metadata,
      versions: [record, ...metadata.versions],
    }
    await savePageMetadata()
  }

  async function savePageMetadata() {
    if (!import.meta.env.DEV) return

    const response = await fetch('/api/prototype-page-metadata', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pageMetadata.value),
    })
    if (!response.ok) {
      throw new Error('保存页面元数据失败')
    }
  }

  return {
    pages,
    currentPageId,
    currentModuleId,
    currentPage,
    currentPageName,
    currentModule,
    pageMetadata,
    setPages,
    addPage,
    setCurrentPage,
    setCurrentModule,
    getPageMetadata,
    loadPageMetadata,
    setPageStatus,
    addVersionRecord,
  }
})

function normalizeMetadata(data: unknown): PrototypePageMetadataFile {
  const candidate = data as Partial<PrototypePageMetadataFile> | null
  return {
    pages: candidate?.pages && typeof candidate.pages === 'object' ? candidate.pages : {},
  }
}

function filterPagesForEnvironment(sourcePages: PrototypePage[]): PrototypePage[] {
  if (import.meta.env.DEV) return sourcePages

  return sourcePages.flatMap((page) => {
    if (page.isFolder) {
      const children = filterPagesForEnvironment(page.children || [])
      return children.length > 0 ? [{ ...page, children }] : []
    }

    const metadata = initialPageMetadata.pages[page.pageId as keyof typeof initialPageMetadata.pages]
    return metadata?.status === 'completed' ? [page] : []
  })
}
