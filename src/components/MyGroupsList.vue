<template>
  <div class="my-groups-page">
    <!-- 상단 메뉴바 (임시 박스) -->
    <header class="temp-menu-bar">
      <div class="logo">BrainSync</div>
      <nav class="temp-nav">
        <!-- TODO: 실제 메뉴바 컴포넌트로 교체 예정 -->
        <span class="temp-menu-placeholder">메뉴바 (임시)</span>
      </nav>
    </header>

    <!-- 메인 컨텐츠 영역 -->
    <main class="main-content">
      <div class="page-header">
        <h1 class="page-title">내 채팅방 목록</h1>
        <!-- TODO(create): 팀 생성 기능 연결 -->
        <button class="create-team-btn" @click="handleCreateTeam">
          + 팀 생성
        </button>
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
            <GroupCard
              v-for="group in progressGroups"
              :key="group.id"
              :group="group"
            />
          </div>
        </section>

        <!-- 대기 중 섹션 -->
        <section class="group-section">
          <h2 class="section-title">대기 중</h2>
          <div v-if="waitingGroups.length === 0" class="empty-section">
            대기 중인 채팅방이 없습니다.
          </div>
          <div v-else class="group-grid">
            <GroupCard
              v-for="group in waitingGroups"
              :key="group.id"
              :group="group"
            />
          </div>
        </section>

        <!-- 완료 섹션 -->
        <section class="group-section">
          <h2 class="section-title">완료</h2>
          <div v-if="doneGroups.length === 0" class="empty-section">
            완료된 채팅방이 없습니다.
          </div>
          <div v-else class="group-grid">
            <GroupCard
              v-for="group in doneGroups"
              :key="group.id"
              :group="group"
            />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import GroupCard from './GroupCard.vue';

// TODO(auth): 임시 JWT 헤더 제거 후 실제 로그인 연동
const TEMP_JWT_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwiaWF0IjoxNzY1NTE0MTEyLCJleHAiOjE3NjU1MTc3MTJ9.wzrj5ya9fRD9lGcoFoE28vOsyTt7FeuAFVa6R8KP6ao';

// TODO(userId): userId=1 하드코딩 제거 후 실제 사용자 ID 사용
const USER_ID = 1;

// API 베이스 URL
const API_BASE_URL = 'http://localhost:8080'; // 필요에 따라 수정

// 상태 관리
const groups = ref([]);
const loading = ref(false);
const error = ref(null);

// stateType 별 그룹 필터링
const waitingGroups = computed(() =>
  groups.value.filter((g) => g.stateType === 'WAITING')
);

const progressGroups = computed(() =>
  groups.value.filter((g) => g.stateType === 'PROGRESS')
);

const doneGroups = computed(() =>
  groups.value.filter((g) => g.stateType === 'DONE')
);

/**
 * 그룹 목록 API 호출
 */
async function fetchGroups() {
  loading.value = true;
  error.value = null;

  try {
    // TODO(auth): 임시 JWT 헤더 제거 후 실제 로그인 연동
    // TODO(userId): userId=1 하드코딩 제거 후 실제 사용자 ID 사용
    const response = await fetch(`${API_BASE_URL}/group/${USER_ID}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${TEMP_JWT_TOKEN}`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    // API 응답이 { data: [...], isSuccess: true } 형태
    groups.value = result.data || [];
  } catch (err) {
    console.error('그룹 목록 조회 실패:', err);
    error.value = '채팅방 목록을 불러오는 데 실패했습니다.';
  } finally {
    loading.value = false;
  }
}

/**
 * 팀 생성 버튼 클릭 핸들러
 */
function handleCreateTeam() {
  // TODO(create): 팀 생성 기능 연결
  console.log('팀 생성 버튼 클릭됨');
}

// 컴포넌트 마운트 시 그룹 목록 조회
onMounted(() => {
  fetchGroups();
});
</script>

<style scoped>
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

.logo {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-primary, #42b883);
}

.temp-nav {
  display: flex;
  align-items: center;
}

.temp-menu-placeholder {
  padding: 0.5rem 1rem;
  background: var(--color-background-mute, #e8e8e8);
  border-radius: 6px;
  color: var(--color-text, #666);
  font-size: 0.9rem;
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
</style>
