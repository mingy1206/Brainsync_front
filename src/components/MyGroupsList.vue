<template>
  <div class="my-groups-page">
    <!-- 상단 메뉴바 -->
    <header class="temp-menu-bar">
      <div class="logo" @click="goToMain">BrainSync</div>

      <div class="header-right">
        <div class="header-actions">
          <button class="logout-btn" @click="handleLogout">로그아웃</button>
        </div>
        <div class="temp-menu-placeholder" @click="goToMyPage">
          환영합니다, {{ userName }}님!
        </div>
      </div>
    </header>

    <!-- 메인 컨텐츠 영역 -->
    <main class="main-content">
      <div class="page-header">
        <h1 class="page-title">내 채팅방 목록</h1>
        <div class="header-actions">
          <button class="join-team-btn" @click="openJoinModal">팀 참가</button>
          <button class="create-team-btn" @click="openCreateModal">+ 팀 생성</button>
        </div>
      </div>

      <!-- 로딩 상태 -->
      <div v-if="loading" class="loading-state">
        <p>로딩 중...</p>
      </div>

      <!-- 에러 상태 -->
      <div v-else-if="error" class="error-state">
        <p>{{ error }}</p>
        <button @click="fetchGroups">다시 시도</button>
      </div>

      <!-- 그룹 목록 -->
      <div v-else class="groups-container">
        <!-- 진행 중 섹션 -->
        <section class="group-section">
          <h2 class="section-title">진행 중</h2>
          <div v-if="progressGroups.length === 0" class="empty-section">
            진행 중인 채팅방이 없습니다.
          </div>
          <div v-else class="group-grid">
            <GroupCard v-for="group in progressGroups" :key="group.id" :group="group" />
          </div>
        </section>

        <!-- 대기 중 섹션 -->
        <section class="group-section">
          <h2 class="section-title">대기 중</h2>
          <div v-if="waitingGroups.length === 0" class="empty-section">
            대기 중인 채팅방이 없습니다.
          </div>
          <div v-else class="group-grid">
            <GroupCard v-for="group in waitingGroups" :key="group.id" :group="group" />
          </div>
        </section>

        <!-- 완료 섹션 -->
        <section class="group-section">
          <h2 class="section-title">완료</h2>
          <div v-if="doneGroups.length === 0" class="empty-section">
            완료된 채팅방이 없습니다.
          </div>
          <div v-else class="group-grid">
            <GroupCard v-for="group in doneGroups" :key="group.id" :group="group" />
          </div>
        </section>
      </div>
    </main>

    <!-- 팀 생성 모달 -->
    <div v-if="showCreateModal" class="modal-overlay" @click.self="closeCreateModal">
      <div class="modal-content">
        <div class="modal-header">
          <h2>새 채팅방 만들기</h2>
          <button class="modal-close-btn" @click="closeCreateModal">&times;</button>
        </div>

        <form @submit.prevent="handleCreateTeam" class="create-form">
          <div class="form-group">
            <label for="roomName">채팅방 이름</label>
            <input
              id="roomName"
              v-model="newRoom.name"
              type="text"
              placeholder="예: AI 스터디 그룹"
              required
            />
          </div>

          <div class="form-group">
            <label for="startTime">시작 시간</label>
            <input
              id="startTime"
              v-model="newRoom.startChattingTime"
              type="datetime-local"
              :min="minDateTime"
              required
            />
          </div>

          <div class="form-group">
            <label for="timeLimit">제한 시간</label>
            <select id="timeLimit" v-model="newRoom.timeLimit" required>
              <option value="ONE_MIN">1분</option>
              <option value="THREE_MIN">3분</option>
              <option value="TEN_MIN">10분</option>
              <option value="THIRTY_MIN">30분</option>
              <option value="SIXTY_MIN">60분</option>
            </select>
          </div>

          <div class="form-actions">
            <button type="button" class="cancel-btn" @click="closeCreateModal">취소</button>
            <button type="submit" class="submit-btn" :disabled="creating">
              {{ creating ? '생성 중...' : '생성하기' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 팀 참가 모달 -->
    <div v-if="showJoinModal" class="modal-overlay" @click.self="closeJoinModal">
      <div class="modal-content">
        <div class="modal-header">
          <h2>채팅방 참가하기</h2>
          <button class="modal-close-btn" @click="closeJoinModal">&times;</button>
        </div>

        <form @submit.prevent="handleJoinTeam" class="create-form">
          <div class="form-group">
            <label for="entryCode">입장 코드</label>
            <input
              id="entryCode"
              v-model="joinCode"
              type="text"
              placeholder="예: ABC12345"
              required
            />
          </div>

          <div class="form-actions">
            <button type="button" class="cancel-btn" @click="closeJoinModal">취소</button>
            <button type="submit" class="submit-btn" :disabled="joining">
              {{ joining ? '참가 중...' : '참가하기' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import api from '../api/axios';
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import GroupCard from './GroupCard.vue';
import { logout, me } from '../api/auth';

const router = useRouter();
const userName = ref('사용자');

const minDateTime = computed(() => {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = (now.getMinutes() + 1).toString().padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
});

// 상태 관리
const groups = ref([]);
const loading = ref(false);
const error = ref(null);

// 팀 생성 모달 상태
const showCreateModal = ref(false);
const creating = ref(false);

// startChattingTime은 header쪽 변경분에서 추가된 것으로 보임(서버가 받을 수도/안 받을 수도 있어)
// UI는 현재 없으므로 기본값 '' 유지
const newRoom = ref({
  name: '',
  startChattingTime: '',
  timeLimit: 'TEN_MIN',
});

// 팀 참가 모달 상태
const showJoinModal = ref(false);
const joining = ref(false);
const joinCode = ref('');

let intervalId = null;

onMounted(async () => {
  try {
    const user = await me();
    userName.value = user.name;

    // 사용자 정보 로드 성공 후 그룹 목록 조회
    await fetchGroups();

    // 10초마다 그룹 목록 새로고침
    intervalId = setInterval(() => fetchGroups(false), 10000);
  } catch (err) {
    console.error('인증 실패 또는 사용자 정보 불러오기 실패:', err);
    if (intervalId) clearInterval(intervalId); // 에러 발생 시 인터벌 정리
    alert('인증이 만료되었습니다. 다시 로그인해주세요.');
    router.push('/login');
  }
});

onUnmounted(() => {
  if (intervalId) {
    clearInterval(intervalId);
  }
});

// stateType 별 그룹 필터링
const waitingGroups = computed(() => groups.value.filter((g) => g.stateType === 'WAITING'));
const progressGroups = computed(() => groups.value.filter((g) => g.stateType === 'PROGRESS'));
const doneGroups = computed(() => groups.value.filter((g) => g.stateType === 'DONE'));

/**
 * 그룹 목록 API 호출
 * @param {boolean} showLoading 로딩 상태를 표시할지 여부
 */
async function fetchGroups(showLoading = true) {
  if (showLoading) {
    loading.value = true;
  }
  error.value = null;

  try {
    const response = await api.get('/group');
    groups.value = response.data.data || [];
  } catch (err) {
    console.error('그룹 목록 조회 실패:', err);
    // 백그라운드 새로고침 시에는 에러 메시지를 표시하지 않을 수 있습니다.
    if (showLoading) {
      error.value = '채팅방 목록을 불러오는 데 실패했습니다.';
    }
  } finally {
    if (showLoading) {
      loading.value = false;
    }
  }
}

// 로그아웃 함수
async function handleLogout() {
  try {
    await logout();
    alert('로그아웃 완료');
    router.push('/login');
  } catch (err) {
    alert('로그아웃 실패');
  }
}

// 마이페이지로 이동
function goToMyPage() {
  router.push('/mypage');
}

// 메인 페이지로 이동
function goToMain() {
  router.push('/main');
}

/**
 * 모달 열기
 */
function openCreateModal() {
  showCreateModal.value = true;
  newRoom.value = {
    name: '',
    startChattingTime: minDateTime.value,
    timeLimit: 'TEN_MIN',
  };
}

/**
 * 모달 닫기
 */
function closeCreateModal() {
  showCreateModal.value = false;
}

/**
 * 팀 생성 API 호출
 */
async function handleCreateTeam() {
  if (!newRoom.value.name) {
    alert('채팅방 이름을 입력해주세요.');
    return;
  }

  if (!newRoom.value.startChattingTime) {
    alert('시작 시간을 입력해주세요.');
    return;
  }

  creating.value = true;

  try {
    // datetime-local 값을 ISO 형식으로 변환 (초 추가)
    const startTime = newRoom.value.startChattingTime + ':00';

    const requestBody = {
      name: newRoom.value.name,
      timeLimit: newRoom.value.timeLimit,
      startChattingTime: startTime,
    };

    const response = await api.post('/group', requestBody);

    console.log('채팅방 생성 성공:', response.data);
    alert('채팅방이 생성되었습니다!');
    closeCreateModal();
    fetchGroups();
  } catch (err) {
    console.error('채팅방 생성 실패:', err);
    alert('채팅방 생성에 실패했습니다.');
  } finally {
    creating.value = false;
  }
}

/**
 * 팀 참가 모달 열기
 */
function openJoinModal() {
  showJoinModal.value = true;
  joinCode.value = '';
}

/**
 * 팀 참가 모달 닫기
 */
function closeJoinModal() {
  showJoinModal.value = false;
}

/**
 * 팀 참가 API 호출
 */
async function handleJoinTeam() {
  if (!joinCode.value.trim()) {
    alert('입장 코드를 입력해주세요.');
    return;
  }

  joining.value = true;

  try {
    const requestBody = {
      entryCode: joinCode.value.trim(),
    };

    const response = await api.post('/group/join', requestBody);

    console.log('채팅방 참가 성공:', response.data);
    alert('채팅방에 참가했습니다!');
    closeJoinModal();
    fetchGroups();
  } catch (err) {
    if (err.response) {
      if (err.response.status === 409) {
        alert('이미 참여중인 채팅방입니다.');
        return;
      }
      if (err.response.status === 404) {
        alert('유효하지 않은 초대코드입니다.');
        return;
      }
    }
    console.error('채팅방 참가 실패:', err);
    alert('채팅방 참가에 실패했습니다.');
  } finally {
    joining.value = false;
  }
}
</script>

<style scoped>
/* 로그아웃 버튼 스타일 */
.logout-btn {
  padding: 0.5rem 1rem;
  background: #f44336;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.logout-btn:hover {
  background: #d32f2f;
}

.my-groups-page {
  min-height: 100vh;
  background: var(--color-background, #ffffff);
}

/* 임시 메뉴바 스타일 */
.temp-menu-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 2rem;
  background: var(--color-background-soft, #f5f5f5);
  border-bottom: 1px solid var(--color-border, #e0e0e0);
}

.header-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.logo {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-primary, #42b883);
  cursor: pointer;
}

.temp-menu-placeholder {
  padding: 0.5rem 1rem;
  background: var(--color-background-mute, #e8e8e8);
  border-radius: 6px;
  color: var(--color-text, #666);
  font-size: 0.9rem;
  cursor: pointer;
}

/* 메인 컨텐츠 */
.main-content {
  width: 1400px;
  max-width: 100%;
  margin: 0 auto;
  padding: 2rem 3rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--color-heading, #333);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 0.75rem;
}

.join-team-btn {
  background: white;
  color: var(--color-primary, #42b883);
  border: 2px solid var(--color-primary, #42b883);
  border-radius: 8px;
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.join-team-btn:hover {
  background: var(--color-primary, #42b883);
  color: white;
}

.create-team-btn {
  background: var(--color-primary, #42b883);
  color: white;
  border: none;
  border-radius: 8px;
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;
}

.create-team-btn:hover {
  background: var(--color-primary-dark, #3aa876);
}

/* 로딩 및 에러 상태 */
.loading-state,
.error-state {
  text-align: center;
  padding: 3rem;
  color: var(--color-text, #666);
}

.error-state button {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  background: var(--color-primary, #42b883);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

/* 그룹 컨테이너 */
.groups-container {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

/* 섹션 스타일 */
.group-section {
  background: var(--color-background, #ffffff);
}

.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-heading, #333);
  margin: 0 0 1rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid var(--color-primary, #42b883);
}

.empty-section {
  padding: 1.5rem;
  text-align: center;
  color: var(--color-text-muted, #999);
  background: var(--color-background-soft, #f9f9f9);
  border-radius: 8px;
}

/* 그리드 레이아웃 - 항상 3열 고정 */
.group-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
}

/* 모달 스타일 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 480px;
  padding: 1.5rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.25rem;
  color: var(--color-heading, #333);
}

.modal-close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--color-text, #666);
  line-height: 1;
}

.modal-close-btn:hover {
  color: var(--color-heading, #333);
}

.create-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-heading, #333);
}

.form-group input,
.form-group select {
  padding: 0.75rem;
  border: 1px solid var(--color-border, #e0e0e0);
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--color-primary, #42b883);
}

.form-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.cancel-btn {
  flex: 1;
  padding: 0.75rem;
  border: 1px solid var(--color-border, #e0e0e0);
  border-radius: 8px;
  background: white;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.2s ease;
}

.cancel-btn:hover {
  background: var(--color-background-soft, #f5f5f5);
}

.submit-btn {
  flex: 1;
  padding: 0.75rem;
  border: none;
  border-radius: 8px;
  background: var(--color-primary, #42b883);
  color: white;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;
}

.submit-btn:hover:not(:disabled) {
  background: var(--color-primary-dark, #3aa876);
}

.submit-btn:disabled {
  background: var(--color-border, #ccc);
  cursor: not-allowed;
}
</style>
