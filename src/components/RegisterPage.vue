<template>
  <div class="register-page">
    <!-- 메인 컨텐츠 영역 -->
    <main class="main-content">
      <div class="auth-container">
        <h2>회원가입</h2>
        <form @submit.prevent="handleRegister" class="auth-form">
          <div class="form-group">
            <label for="name">이름</label>
            <input id="name" v-model="name" type="text" required />
          </div>
          <div class="form-group">
            <label for="email">이메일</label>
            <input id="email" v-model="email" type="email" required />
          </div>
          <div class="form-group">
            <label for="password">비밀번호</label>
            <input id="password" v-model="password" type="password" required />
            <small>비밀번호는 8자 이상이어야 합니다.</small>
          </div>
          <button type="submit" class="submit-btn" :disabled="loading">
            {{ loading ? '가입 중...' : '회원가입' }}
          </button>
        </form>
        <p class="register-link">
          계정이 있으신가요? <a @click="goToLogin">로그인</a>
        </p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { register } from '../api/auth';

const router = useRouter();
const name = ref('');
const email = ref('');
const password = ref('');
const loading = ref(false);

const goToLogin = () => {
  router.push('/login');
};

async function handleRegister() {
  loading.value = true;
  try {
    await register(name.value, email.value, password.value);
    alert('회원가입 성공! 로그인 페이지로 이동합니다.');
    router.push('/login');
  } catch (err) {
    console.error('회원가입 에러:', err);
    let errorMessage = err.response?.data?.message || '입력값을 확인해주세요.';
    if (errorMessage === '서버 내부 오류가 발생했습니다.') {
      errorMessage = '이메일 중복입니다.';
    } else if (errorMessage === '입력값 검증에 실패했습니다.') {
      errorMessage = '비밀번호 8자리 이상 입력해주세요.';
    }
    alert(`회원가입 실패: ${errorMessage}`);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  background: var(--color-background, #ffffff);
}

/* 메인 컨텐츠 */
.main-content {
  width: 1400px;
  max-width: 100%;
  margin: 0 auto;
  padding: 2rem 3rem;
}

.auth-container {
  background: var(--color-background, #ffffff);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  text-align: center;
  max-width: 400px;
  margin: 0 auto;
}

.auth-container h2 {
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--color-heading, #333);
  margin-bottom: 1.5rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  text-align: left;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-heading, #333);
}

.form-group small {
  font-size: 0.8rem;
  color: var(--color-text, #666);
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

.submit-btn {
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

.register-link {
  margin-top: 1rem;
  font-size: 0.9rem;
  color: var(--color-text, #666);
}

.register-link a {
  color: var(--color-primary, #42b883);
  text-decoration: none;
}

.register-link a:hover {
  text-decoration: underline;
}
</style>