<template>
  <div class="edit-profile-page">
    <!-- 상단 메뉴바 (임시 박스) -->
    <header class="temp-menu-bar">
      <div class="logo" @click="goToMain">BrainSync</div>

      <div class="header-right">
        <!-- 로그아웃 버튼을 오른쪽에 추가 -->
        <div class="header-actions">
          <button class="logout-btn" @click="handleLogout">로그아웃</button>
        </div>
        <!-- 유저의 name 추가 -->
        <div class="temp-menu-placeholder">환영합니다, {{ originalName }}님!</div>
      </div>
    </header>

    <!-- 메인 컨텐츠 영역 -->
    <main class="main-content">
      <div class="page-header">
        <h1 class="page-title">회원정보 수정</h1>
      </div>

      <form @submit.prevent="updateProfile" class="edit-form">
        <div class="form-group">
          <label for="name">이름</label>
          <input
            id="name"
            v-model="editName"
            type="text"
            placeholder="이름을 입력하세요"
            required
          />
        </div>
        <div class="form-group">
          <label>비밀번호</label>
          <div v-if="!passwordEnabled" class="password-row">
            <input type="password" value="********" disabled />
            <button type="button" class="change-pass-btn" @click="enablePasswordChange">비밀번호 변경</button>
          </div>
          <div v-else class="password-change">
            <input v-model="newPassword" type="password" placeholder="새 비밀번호 (8자 이상)" />
            <input v-model="newPasswordConfirm" type="password" placeholder="새 비밀번호 확인" />
            <div class="password-actions">
              <button type="button" class="cancel-btn" @click="cancelPasswordChange">취소</button>
            </div>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="cancel-btn" @click="goBack">취소</button>
          <button type="submit" class="submit-btn" :disabled="updating">
            {{ updating ? '저장 중...' : '저장하기' }}
          </button>
        </div>
      </form>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../api/axios';
import { useRouter } from 'vue-router';
import { logout } from '../api/auth';

const originalName = ref(''); // 헤더 표시용 (변경 전 이름)
const editName = ref('');     // 입력 폼용
const updating = ref(false);
const router = useRouter();
const passwordEnabled = ref(false);
const newPassword = ref('');
const newPasswordConfirm = ref('');

function enablePasswordChange() {
  passwordEnabled.value = true;
}

function cancelPasswordChange() {
  passwordEnabled.value = false;
  newPassword.value = '';
  newPasswordConfirm.value = '';
}

onMounted(async () => {
  const response = await api.get('/api/user/me');
  originalName.value = response.data.data.name;
  editName.value = response.data.data.name;
});

async function updateProfile() {
  if (!editName.value.trim()) {
    alert('이름을 입력해주세요.');
    return;
  }

  if (passwordEnabled.value) {
    if (!newPassword.value || newPassword.value.length < 8) {
      alert('새 비밀번호는 8자 이상이어야 합니다.');
      return;
    }
    if (newPassword.value !== newPasswordConfirm.value) {
      alert('새 비밀번호와 확인이 일치하지 않습니다.');
      return;
    }
  }

  updating.value = true;

  try {
    const payload = { name: editName.value.trim() };
    if (passwordEnabled.value) {
      payload.password = newPassword.value;
    }

    await api.post('/api/user/update', payload);
    alert('회원정보가 수정되었습니다.');
    router.push('/mypage');
  } catch (err) {
    console.error('수정 실패:', err);
    alert('수정 실패');
  } finally {
    updating.value = false;
  }
}

function goBack() {
  router.push('/mypage');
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

.edit-profile-page {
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

.edit-form {
  background: var(--color-background, #ffffff);
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  max-width: 480px;
  margin: 0 auto;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-heading, #333);
}

.form-group input {
  padding: 0.75rem;
  border: 1px solid var(--color-border, #e0e0e0);
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
}

.form-group input:focus {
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

/* 비밀번호 변경 UI 스타일 */
.password-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.password-row input {
  flex: 1;
}
.change-pass-btn {
  padding: 0.5rem 0.75rem;
  background: var(--color-primary, #42b883);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}
.password-change input {
  margin-bottom: 0.5rem;
}
.password-actions {
  display: flex;
  justify-content: flex-end;
}
</style>