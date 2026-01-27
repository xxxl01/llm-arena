import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Index',
      component: () => import('../views/Index.vue'),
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

export default router
