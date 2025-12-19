<template>
  <div class="login-page">
    <main class="main-content">
      <div class="auth-container">
        <h2>로그인</h2>
        <form @submit.prevent="handleLogin" class="auth-form">
          <div class="form-group">
            <label for="email">이메일</label>
            <input id="email" v-model="email" type="email" required />
          </div>
          <div class="form-group">
            <label for="password">비밀번호</label>
            <input id="password" v-model="password" type="password" required />
          </div>
          <button type="submit" class="submit-btn" :disabled="loading">
            {{ loading ? '로그인 중...' : '로그인' }}
          </button>
        </form>
        <p class="register-link">
          계정이 없으신가요? <a @click="goToRegister">회원가입</a>
        </p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { login } from '../api/auth';

const router = useRouter();
const email = ref('');
const password = ref('');
const loading = ref(false);

const goToRegister = () => {
  router.push('/register');
};

async function handleLogin() {
  loading.value = true;
  try {
    await login(email.value, password.value);
    alert('로그인 성공!');
    router.push('/main');
  } catch (err) {
    alert('로그인 실패: 이메일 또는 비밀번호를 확인해주세요.');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: var(--color-background, #ffffff);
  display: flex;
  align-items: center;
  justify-content: center;
}

.main-content {
  width: 100%;
  max-width: 400px;
  padding: 2rem;
}

.auth-container {
  background: var(--color-background, #ffffff);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  text-align: center;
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
  margin-top: 1rem;
}

.submit-btn:hover:not(:disabled) {
  background: var(--color-primary-dark, #3aa876);
}

.submit-btn:disabled {
  background: var(--color-border, #ccc);
  cursor: not-allowed;
}

.register-link {
  margin-top: 1.5rem;
  font-size: 0.9rem;
  color: var(--color-text, #666);
}

.register-link a {
  color: var(--color-primary, #42b883);
  text-decoration: none;
  font-weight: 500;
  cursor: pointer;
}

.register-link a:hover {
  text-decoration: underline;
}
</style>