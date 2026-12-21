import { createRouter, createWebHistory } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import { usePrototypeStore } from '@/stores/prototypeStore'
import { registeredPages } from '@/pages/registry'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      redirect: '/welcome',
      children: registeredPages.map((page) => ({
        path: page.path,
        name: page.pageId,
        component: page.component as () => Promise<any>,
      })),
    },
  ],
})

// 刷新/直达深层链接时，同步当前页面（树高亮、PRD 加载依赖它）
router.afterEach((to) => {
  if (to.name) usePrototypeStore().setCurrentPage(String(to.name))
})

export default router