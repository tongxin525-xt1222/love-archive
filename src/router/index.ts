import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/LoginPage.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      component: () => import('@/layouts/ProtectedLayout.vue'),
      children: [
        {
          path: '',
          redirect: '/home',
        },
        {
          path: 'home',
          name: 'home',
          component: () => import('@/pages/HomePage.vue'),
        },
        {
          path: 'records/new',
          name: 'record-new',
          component: () => import('@/pages/NewRecordPage.vue'),
        },
        {
          path: 'records/:id',
          name: 'record-detail',
          component: () => import('@/pages/RecordDetailPage.vue'),
        },
        {
          path: 'records/:id/edit',
          name: 'record-edit',
          component: () => import('@/pages/EditRecordPage.vue'),
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('@/pages/SettingsPage.vue'),
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/NotFoundPage.vue'),
      meta: { public: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  await authStore.initialize()

  if (!to.meta.public && !authStore.isAuthorized) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'login' && authStore.isAuthorized) {
    const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/home'
    return redirect
  }
  return true
})

export default router
