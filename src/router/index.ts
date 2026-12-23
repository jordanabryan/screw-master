import { createRouter, createWebHashHistory } from 'vue-router'
import { useProgressionStore } from '@/stores/progressionStore'
import MainMenu from '@/views/MainMenu.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: MainMenu },
    { path: '/levels', component: () => import('@/views/LevelSelect.vue') },
    { path: '/play/:level(\\d+)', component: () => import('@/views/GameView.vue'), props: (r) => ({ level: Number(r.params.level) }) },
    { path: '/daily', component: () => import('@/views/GameView.vue'), props: { level: 0 } },
    { path: '/shop', component: () => import('@/views/Shop.vue') },
    { path: '/settings', component: () => import('@/views/Settings.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

// Global rather than per route, because route guards do not run when only the level number changes.
router.beforeEach((to) => {
  if (to.params.level !== undefined && !useProgressionStore().isUnlocked(Number(to.params.level))) return '/levels'
})
