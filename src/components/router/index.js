import { createRouter, createWebHistory } from 'vue-router';
import MyGroupsList from '../MyGroupsList.vue';
import ChatRoom from '../ChatRoom.vue';

const routes = [
  {
    path: '/main',
    name: 'Main',
    component: MyGroupsList,
  },
  {
    path: '/chat/:roomId',
    name: 'ChatRoom',
    component: ChatRoom,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
