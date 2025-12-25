<template>
  <div class="mypage-page">
    <!-- 상단 메뉴바 (임시 박스) -->
    <header class="temp-menu-bar">
      <div class="logo" @click="goToMain">BrainSync</div>

      <div class="header-right">
        <!-- 로그아웃 버튼을 오른쪽에 추가 -->
        <div class="header-actions">
          <button class="logout-btn" @click="handleLogout">로그아웃</button>
        </div>
        <!-- 유저의 name 추가 -->
        <div class="temp-menu-placeholder">환영합니다, {{ user?.name }}님!</div>
      </div>
    </header>

    <!-- 메인 컨텐츠 영역 -->
    <main class="main-content">
      <div class="page-header">
        <h1 class="page-title">마이페이지</h1>
      </div>

      <div v-if="user" class="profile-section">
        <div class="profile-info">
          <p><strong>이름:</strong> {{ user.name }}</p>
          <p><strong>이메일:</strong> {{ user.email }}</p>
        </div>
        <div class="profile-actions">
          <button class="edit-btn" @click="goToEdit">회원정보 수정</button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../api/axios';
import { useRouter } from 'vue-router';
import { logout } from '../api/auth';

const user = ref(null);
const router = useRouter();

onMounted(async () => {
  const response = await api.get('/api/user/me');
;
  user.value = response.data.data;
});

function goToEdit() {
  router.push('/mypage/edit');
}

// 메인 페이지로 이동 함수
function goToMain() {
  router.push('/main');
}

// 로그아웃 함수
async function handleLogout() {
  try {
    await logout();
    alert('로그아웃 완료');
    router.push('/login'); // 로그인 페이지로 이동
  } catch (err) {
    alert('로그아웃 실패');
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

.mypage-page {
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

.profile-section {
  background: var(--color-background, #ffffff);
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.profile-info {
  margin-bottom: 1.5rem;
}

.profile-info p {
  margin: 0.5rem 0;
  font-size: 1rem;
  color: var(--color-text, #666);
}

.profile-info strong {
  color: var(--color-heading, #333);
}

.profile-actions {
  display: flex;
  gap: 0.75rem;
}

.edit-btn {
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

.edit-btn:hover {
  background: var(--color-primary-dark, #3aa876);
}
</style>