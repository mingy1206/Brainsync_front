import { createRouter, createWebHistory } from 'vue-router';
import MyGroupsList from '../MyGroupsList.vue';
import ChatRoom from '../ChatRoom.vue';
import LoginPage from '../LoginPage.vue';
import RegisterPage from '../RegisterPage.vue';
import MyPage from '../MyPage.vue';
import EditProfile from '../EditProfile.vue';
import SummaryView from '../SummaryView.vue';


const routes = [
  { path: '/', redirect: '/login' },
  {
    path: '/main',
    name: 'Main',
    component: MyGroupsList,
    meta: { requiresAuth: true },
  },
  {
    path: '/chat/:roomId',
    name: 'ChatRoom',
    component: ChatRoom,
    meta: { requiresAuth: true },
  },
  {
    path: '/summary/:roomId',
    name: 'Summary',
    component: SummaryView,
    meta: { requiresAuth: true },
  },
  { path: '/login', component: LoginPage },
  { path: '/register', component: RegisterPage },
  { path: '/mypage', component: MyPage, meta: { requiresAuth: true } },
  { path: '/mypage/edit', component: EditProfile, meta: { requiresAuth: true } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const publicPages = ['/login', '/register'];
  const token = localStorage.getItem('accessToken');

  // If visiting public pages while authenticated, redirect to main
  if (publicPages.includes(to.path) && token) {
    return next('/main');
  }

  // If route is not public and no token, redirect to login
  if (!publicPages.includes(to.path) && !token) {
    return next('/login');
  }

  return next();
});

export default router;
