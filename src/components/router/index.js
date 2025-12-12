import { createRouter, createWebHistory } from 'vue-router';
import NicknameEntry from '../views/NicknameEntry.vue';
import RoomSelector from '../views/RoomSelector.vue';
import ChatRoom from '../views/ChatRoom.vue';

const routes = [
  /*
  {
    path: '/',
    name: 'NicknameEntry',
    component: NicknameEntry,
  },
  {
    path: '/select-room',
    name: 'RoomSelector',
    component: RoomSelector,
  },*/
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
