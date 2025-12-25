<template>
  <div class="wrapper">
    <div class="chat-container">
      <div class="chat-header">
        <div class="header-left">
          <h2>{{ state.roomName }} #{{ state.entryCode }}</h2>
          <div class="timer">⏰ {{ timerDisplay }}</div>
        </div>
        <button @click="goBack" class="back-button">나가기</button>
      </div>

      <div class="chat-messages" ref="messagesContainer">
        <template v-for="(msg, index) in state.messages" :key="index">
          <!-- 시스템 메시지 (입장/퇴장) -->
          <div v-if="msg.type === 'ENTER' || msg.type === 'LEAVE'" class="system-message-wrapper">
            <div class="system-message">
              <p class="text">{{ msg.text }}</p>
            </div>
          </div>

          <!-- 일반 메시지 -->
          <div v-else class="message-wrapper" :class="getMessageSenderClass(msg)">
            <div v-if="getMessageSenderClass(msg) === 'remote'" class="avatar-circle">
              {{ msg.author.substring(0, 1) }}
            </div>

            <div class="message-content">
              <span v-if="getMessageSenderClass(msg) === 'remote'" class="author">{{ msg.author }}</span>
              <div class="message-body">
                <div class="message" :class="'message-type-' + (msg.type || 'text')">
                  <p class="text">{{ msg.text }}</p>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="chat-input-wrapper" :class="{ 'idea-mode': state.isIdeaMode }">
        <div class="chat-input">
          <button @click="toggleIdeaMode" class="idea-button" :class="{ active: state.isIdeaMode }">💡</button>
          <textarea
            v-model="state.newMessage"
            @keydown.enter.prevent="sendMessage"
            rows="3"
            ref="textarea"
            placeholder="메시지를 입력하세요..."
          ></textarea>
          <button @click="sendMessage" class="send-button">➤</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import api from '../api/axios';
import { reactive, onMounted, ref, nextTick, computed, onBeforeUnmount } from 'vue';
import { useRoute, useRouter, onBeforeRouteUpdate } from 'vue-router';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { me } from '../api/auth.js';

const route = useRoute();
const router = useRouter();

const state = reactive({
  nickname: '',
  roomId: '',
  roomName: '',
  entryCode: '',
  messages: [],
  newMessage: '',
  isIdeaMode: false,
  timer: {
    intervalId: null,
    durationSeconds: 0,
    elapsedSeconds: 0,
  },
});

let stompClient = null;
const messagesContainer = ref(null);

const timerDisplay = computed(() => {
  const totalSeconds = state.timer.durationSeconds - state.timer.elapsedSeconds;
  const safeSeconds = Math.max(totalSeconds, 0);
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
  const seconds = (safeSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
});

const cleanup = () => {
  if (stompClient) {
    try {
      stompClient.disconnect();
    } catch (e) {
      // ignore
    }
    stompClient = null;
  }
  if (state.timer.intervalId) {
    clearInterval(state.timer.intervalId);
    state.timer.intervalId = null;
  }
};

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
};

const initializeRoom = async (roomId) => {
  // 상태 초기화
  state.roomId = roomId;
  state.messages = [];
  state.newMessage = '';
  state.isIdeaMode = false;
  state.timer.elapsedSeconds = 0;
  state.timer.durationSeconds = 0;

  // 이전 리소스 정리(타이머/소켓)
  cleanup();

  try {
    // 1) 닉네임: API(me) 우선, 실패 시 localStorage fallback
    try {
      const user = await me();
      state.nickname = user.name;
    } catch {
      const savedName = localStorage.getItem('nickname');
      if (!savedName) {
        alert('닉네임이 설정되지 않았습니다. 메인 페이지로 이동합니다.');
        router.push('/');
        return;
      }
      state.nickname = savedName;
    }

    // 2) 채팅방 정보 조회 (종료시간 계산)
    const response = await api.get(`/group/room/${roomId}`);
    const roomDetails = response.data.data;

    // 백엔드 응답 필드를 기반으로 state 업데이트
    state.roomName = roomDetails.roomName;
    state.entryCode = roomDetails.entryCode;

    const endChattingTime = new Date(roomDetails.endChattingTime);
    const now = new Date();
    const remainingSeconds = Math.round((endChattingTime.getTime() - now.getTime()) / 1000);

    if (remainingSeconds <= 0) {
      alert('이미 종료된 채팅방입니다.');
      router.push('/');
      return;
    }

    state.timer.durationSeconds = remainingSeconds;

    // 3) 히스토리 로딩
    try {
      const historyResponse = await api.get(`/api/chat/${roomId}/history`);
      state.messages = historyResponse.data.data.map((msg) => ({
        author: msg.sender,
        text: msg.message,
        type: msg.type,
      }));
      scrollToBottom();
    } catch (e) {
      // 히스토리 API가 없어도 실시간 채팅은 가능하게
      console.warn('채팅 히스토리 로딩 실패(무시하고 진행):', e);
    }

    // 4) 소켓 연결 + 타이머 시작
    connect();
    startTimer();
  } catch (error) {
    console.error('채팅방 정보를 불러오는 데 실패했습니다:', error);
    const errorMessage = error.response?.data?.message || '채팅방 정보를 불러오는 데 실패했습니다.';
    alert(errorMessage);
    router.push('/');
  }
};

onMounted(() => {
  initializeRoom(route.params.roomId);
});

onBeforeRouteUpdate(async (to, from) => {
  if (to.params.roomId !== from.params.roomId) {
    await initializeRoom(to.params.roomId);
  }
});

onBeforeUnmount(() => {
  cleanup();
});

const startTimer = () => {
  state.timer.intervalId = setInterval(() => {
    state.timer.elapsedSeconds++;

    if (state.timer.elapsedSeconds >= state.timer.durationSeconds) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;

      // 채팅 종료 시 AI 요약 생성 (fire and forget)
      api.post(`/api/chat-summary/${state.roomId}`)
        .then(() => console.log(`[ChatRoom ${state.roomId}] AI summary generation started.`))
        .catch(error => console.error(`[ChatRoom ${state.roomId}] AI summary generation failed.`, error));

      alert('채팅이 종료되었습니다. AI가 요약하는 동안 잠시만 기다려주세요...');
      
      // 이전 페이지로 이동
      router.go(-1);
    }
  }, 1000);
};

const connect = () => {
  const socket = new SockJS('http://34.64.186.113:8080/ws-stomp');
  stompClient = Stomp.over(socket);

  stompClient.connect(
    {},
    (frame) => {
      console.log('Connected: ' + frame);

      stompClient.subscribe(`/sub/chat/room/${state.roomId}`, (message) => {
        const receivedMsg = JSON.parse(message.body);
        state.messages.push({
          author: receivedMsg.sender,
          text: receivedMsg.message,
          type: receivedMsg.type || 'text',
        });
        scrollToBottom();
      });

      sendSystemMessage('ENTER');
    },
    (error) => {
      console.error('Connection error:', error);
      alert('서버 연결에 실패했습니다. 이전 페이지로 돌아갑니다.');
      router.go(-1);
    }
  );
};

const sendMessage = () => {
  if (state.newMessage.trim() !== '' && stompClient) {
    const chatMessage = {
      roomId: state.roomId,
      sender: state.nickname,
      message: state.newMessage,
      type: state.isIdeaMode ? 'idea' : 'text',
    };

    stompClient.send('/pub/chat/message', {}, JSON.stringify(chatMessage));
    state.newMessage = '';

    // 아이디어 모드였다면 메시지 전송 후 일반 모드로 복귀
    if (state.isIdeaMode) {
      state.isIdeaMode = false;
    }
  }
};

const sendSystemMessage = (type) => {
  if (stompClient) {
    const message =
      type === 'ENTER'
        ? `${state.nickname}님이 입장하셨습니다.`
        : `${state.nickname}님이 퇴장하셨습니다.`;

    stompClient.send(
      '/pub/chat/message',
      {},
      JSON.stringify({
        roomId: state.roomId,
        sender: state.nickname,
        message: message,
        type: type,
      })
    );
  }
};

const getMessageSenderClass = (msg) => {
  if (msg.type === 'ENTER' || msg.type === 'LEAVE') return 'system';
  return msg.author === state.nickname ? 'owner' : 'remote';
};

const toggleIdeaMode = () => {
  state.isIdeaMode = !state.isIdeaMode;
};

const goBack = () => {
  if (stompClient) {
    sendSystemMessage('LEAVE');
    setTimeout(() => {
      cleanup();
      router.push('/');
    }, 100);
  } else {
    cleanup();
    router.push('/');
  }
};
</script>

<style scoped>
/* 로그인/대기실용 간단 스타일 추가 */
.wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  width: 100%;
}
.login-container {
  text-align: center;
  padding: 30px;
  border: 1px solid #ddd;
  border-radius: 12px;
  background: white;
}
.login-container input {
  padding: 10px;
  margin-right: 5px;
  border: 1px solid #ddd;
  border-radius: 4px;
}
.login-container button {
  padding: 10px 20px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
.login-container button.secondary {
  background: #aaa;
  margin-left: 5px;
}

/* ▼▼▼ 아래부터는 사용자분이 주신 CSS 그대로입니다. ▼▼▼ 
  (단, Avatar 대체용 .avatar-circle 하나만 추가했습니다)
*/

.avatar-circle {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #ddd;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
  color: #555;
  flex-shrink: 0;
}

.chat-container {
  width: 800px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  background-color: #f7f9fa;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.chat-header {
  padding: 1rem 1.5rem;
  background-color: var(--container-background);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.timer {
  background-color: #e9ecef;
  padding: 0.4rem 0.8rem;
  border-radius: 12px;
  font-weight: 700;
  color: #495057;
  font-size: 1.1rem;
}

.chat-header h2 {
  font-weight: 600;
  font-size: 1.1rem;
  margin: 0; /* h2의 기본 마진 제거 */
  color: #343a40;
}
.back-button {
  background-color: #e74c3c;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}

.chat-messages {
  flex-grow: 1;
  padding: 1.5rem;
  overflow-y: scroll;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* 시스템 메시지 스타일 */
.system-message-wrapper {
  display: flex;
  justify-content: center;
}
.system-message {
  background-color: #f0f0f0;
  padding: 0.5rem 1rem;
  border-radius: 12px;
  font-size: 0.85rem;
  font-style: italic;
  color: #555;
}

.message-wrapper {
  display: flex;
  gap: 0.75rem;
  max-width: 650px;
}
.message-wrapper.remote {
  align-self: flex-start;
}
.message-wrapper.owner {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.message-content {
  display: flex;
  flex-direction: column;
}
.owner .message-content {
  align-items: flex-end;
}

.message-body {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
}
.owner .message-body {
  flex-direction: row-reverse;
}

.author {
  font-weight: 500;
  font-size: 0.9rem;
  margin-bottom: 0.3rem;
  color: #555;
  padding: 0 0.2rem;
}

.message {
  padding: 0.7rem 1.1rem;
  border-radius: 20px;
  background-color: var(--container-background);
  border: 1px solid #e9ecef;
}
.text {
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word; /* Legacy */
  overflow-wrap: break-word; /* Standard */
  word-break: break-all; /* Force break for long words/URLs */
}

/* Bubble styles */
.owner .message {
  background-color: #42b983; /* var(--color-primary) 대체 */
  color: white;
  border: none;
  border-top-right-radius: 8px;
}
.remote .message {
  border-top-left-radius: 8px;
  background-color: white;
  color: #333; /* 상대방 글씨가 안보여서 추가 */
}

.owner .message-type-idea {
  background: #8a48a3; /* var(--color-idea) 대체 */
}
.remote .message-type-idea {
  background: #f4eef7;
  border-color: #e5d4ff;
}

.chat-input-wrapper {
  padding: 1.5rem; /* Taller */
  background-color: var(--container-background);
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

.chat-input {
  display: flex;
  align-items: center; /* Center align for fixed height */
  gap: 0.75rem;
}

.idea-button,
.send-button {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background-color: #f1f3f5;
  flex-shrink: 0;
  font-size: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  transition: all 0.2s ease;
}
.idea-button:hover,
.send-button:hover {
  background-color: #e9ecef;
}
.idea-button.active {
  background-color: #8a48a3;
  color: white;
}
.idea-button.active:hover {
  background-color: #8a48a3;
}

.chat-input textarea {
  flex-grow: 1;
  border: 1px solid #ddd;
  border-radius: 22px;
  padding: 0.7rem 1.2rem;
  background: transparent;
  outline: none;
  resize: none;
  line-height: 1.6;
  /* Hide scrollbar */
  overflow-y: auto;
  scrollbar-width: none; /* For Firefox */
  -ms-overflow-style: none; /* For IE/Edge */
}
.chat-input textarea::-webkit-scrollbar {
  display: none; /* For Chrome, Safari, etc. */
}
.chat-input textarea:focus {
  border-color: #42b983;
}

.send-button {
  background-color: #42b983;
  color: white;
}
.send-button:hover {
  background-color: #38a873;
}
</style>
