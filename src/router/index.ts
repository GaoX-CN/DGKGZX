import { createRouter, createWebHistory } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      redirect: '/welcome',
      children: [
        {
          path: '/welcome',
          name: 'Welcome',
          component: () => import('@/pages/Welcome/WelcomePage.vue'),
        },
        {
          path: '/park/maintenance-vehicle',
          name: 'MaintenanceVehicle',
          component: () => import('@/pages/park/MaintenanceVehicle.vue'),
        },
        {
          path: '/park/spot-manage',
          name: 'SpotManage',
          component: () => import('@/pages/park/SpotManage.vue'),
        },
        {
          path: '/park/vehicle-manage',
          name: 'VehicleManage',
          component: () => import('@/pages/park/VehicleManage.vue'),
        },
        {
          path: '/park/vehicle-permission-manage',
          name: 'VehiclePermissionManage',
          component: () => import('@/pages/park/VehiclePermissionManage.vue'),
        },
        {
          path: '/park/vehicle-dashboard',
          name: 'VehicleDashboard',
          component: () => import('@/pages/park/VehicleDashboard.vue'),
        },
        {
          path: '/park/access-review-rule',
          name: 'AccessReviewRule',
          component: () => import('@/pages/park/AccessReviewRule.vue'),
        },
        {
          path: '/park/access-review-pending',
          name: 'AccessReviewPending',
          component: () => import('@/pages/park/AccessReviewPending.vue'),
        },
        {
          path: '/park/access-dispatch-log',
          name: 'AccessDispatchLog',
          component: () => import('@/pages/park/AccessDispatchLog.vue'),
        },
        {
          path: '/park/access-grant-config',
          name: 'AccessGrantConfig',
          component: () => import('@/pages/park/AccessGrantConfig.vue'),
        },
        {
          path: '/park/access-permission-opening',
          name: 'AccessPermissionOpening',
          component: () => import('@/pages/park/AccessPermissionOpening.vue'),
        },
        {
          path: '/park/personnel-group',
          name: 'PersonnelGroup',
          component: () => import('@/pages/park/PersonnelGroup.vue'),
        },
        {
          path: '/park/access-strategy',
          name: 'AccessStrategy',
          component: () => import('@/pages/park/AccessStrategy.vue'),
        },
        {
          path: '/security/people-flow',
          name: 'PeopleFlowReport',
          component: () => import('@/pages/security/PeopleFlowReport.vue'),
        },
        {
          path: '/security/personnel-trajectory',
          name: 'PersonnelTrajectory',
          component: () => import('@/pages/security/PersonnelTrajectory.vue'),
        },
        {
          path: '/security/emergency-route',
          name: 'EmergencyRoute',
          component: () => import('@/pages/security/EmergencyRoute.vue'),
        },
        {
          path: '/emergency/operation-standardization',
          name: 'OperationStandardization',
          component: () => import('@/pages/emergency/OperationStandardization.vue'),
        },
        {
          path: '/emergency/manuals',
          name: 'EmergencyManual',
          component: () => import('@/pages/emergency/EmergencyManual.vue'),
        },
        {
          path: '/security/access-linkage',
          name: 'AccessLinkage',
          component: () => import('@/pages/security/AccessLinkage.vue'),
        },
        {
          path: '/security/barrier-linkage',
          name: 'BarrierLinkage',
          component: () => import('@/pages/security/BarrierLinkage.vue'),
        },
        {
          path: '/security/lighting-linkage',
          name: 'LightingLinkage',
          component: () => import('@/pages/security/LightingLinkage.vue'),
        },
        {
          path: '/security/radio-intercom-linkage',
          name: 'RadioIntercomLinkage',
          component: () => import('@/pages/security/RadioIntercomLinkage.vue'),
        },
        {
          path: '/security/information-publishing-linkage',
          name: 'InformationPublishingLinkage',
          component: () => import('@/pages/security/InformationPublishingLinkage.vue'),
        },
        {
          path: '/security/digital-broadcast-linkage',
          name: 'DigitalBroadcastLinkage',
          component: () => import('@/pages/security/DigitalBroadcastLinkage.vue'),
        },
        {
          path: '/security/digital-telephone-linkage',
          name: 'DigitalTelephoneLinkage',
          component: () => import('@/pages/security/DigitalTelephoneLinkage.vue'),
        },
        {
          path: '/facility/repair-management',
          name: 'RepairManagement',
          component: () => import('@/pages/facility/RepairManagement.vue'),
        },
        {
          path: '/facility/repair-asset-import',
          name: 'RepairAssetImport',
          component: () => import('@/pages/facility/RepairAssetImport.vue'),
        },
        {
          path: '/facility/device-distribution',
          name: 'DeviceDistribution',
          component: () => import('@/pages/facility/DeviceDistribution.vue'),
        },
        {
          path: '/facility/device-ledger',
          name: 'DeviceLedger',
          component: () => import('@/pages/facility/DeviceLedger.vue'),
        },
        {
          path: '/facility/inspection/items',
          name: 'InspectionItems',
          component: () => import('@/pages/facility/inspection/InspectionItems.vue'),
        },
        {
          path: '/facility/inspection/plans',
          name: 'InspectionPlans',
          component: () => import('@/pages/facility/inspection/InspectionPlans.vue'),
        },
        {
          path: '/facility/inspection/teams',
          name: 'InspectionTeams',
          component: () => import('@/pages/facility/inspection/InspectionTeams.vue'),
        },
        {
          path: '/facility/inspection/orders',
          name: 'InspectionOrders',
          component: () => import('@/pages/facility/inspection/InspectionOrders.vue'),
        },
        {
          path: '/mobile/inspection/orders',
          name: 'MobileInspectionOrders',
          component: () => import('@/pages/mobile/inspection/MobileInspectionOrders.vue'),
        },
        {
          path: '/energy/high-voltage-inlet-management',
          name: 'HighVoltageInletManagement',
          component: () => import('@/pages/energy/HighVoltageInletManagement.vue'),
        },
        {
          path: '/energy/supply-contract-management',
          name: 'SupplyContractManagement',
          component: () => import('@/pages/energy/SupplyContractManagement.vue'),
        },
        {
          path: '/energy/workbench',
          name: 'EnergyWorkbench',
          component: () => import('@/pages/energy/EnergyWorkbench.vue'),
        },
      ],
    },
  ],
})

export default router
