import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/Login.vue'),
    },
    {
      path: '/',
      name: 'Layout',
      component: () => import('../layout/Layout.vue'),
      redirect: '/index',
      children: [
        {
          path: '/index',
          name: 'Index',
          component: () => import('../views/Index.vue'),
        },
      ],
    },
    {
      path: '/ai-element-demo',
      name: 'AIElementDemo',
      component: () => import('../views/AIElementDemo.vue'),
    },
    {
      path: '/ai-element-demo2',
      name: 'AIElementDemo2',
      component: () => import('../views/AIElementDemo2.vue'),
    },
  ],
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  if (to.path !== '/login' && !userStore.user?.user_id) {
    next('/login')
  } else if (to.path === '/login' && userStore.user && userStore.user.user_id) {
    next('/')
  } else {
    next()
  }
})

export default router
