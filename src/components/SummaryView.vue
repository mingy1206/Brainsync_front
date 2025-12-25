<template>
  <div class="summary-page">
    <header class="summary-header">
      <h1>AI 요약 결과</h1>
      <button @click="goBack" class="back-button">목록으로</button>
    </header>

    <main v-if="loading" class="loading-state">
      <p>요약본을 불러오는 중입니다...</p>
    </main>
    <main v-else-if="error" class="error-state">
      <p>{{ error }}</p>
    </main>
    <main v-else class="summary-content">
      <div class="summary-actions">
        <button @click="copySummary" class="copy-button">
          {{ copyButtonText }}
        </button>
      </div>
      <div class="summary-text-box">
        <p>{{ summaryText }}</p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api/axios';

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref(null);
const summaryText = ref('');
const copyButtonText = ref('복사하기');

onMounted(async () => {
  const roomId = route.params.roomId;
  if (!roomId) {
    error.value = '잘못된 접근입니다.';
    loading.value = false;
    return;
  }

  const pollForSummaryId = async (retries = 15, delay = 2000) => {
    for (let i = 0; i < retries; i++) {
      try {
        const roomResponse = await api.get(`/group/room/${roomId}`);
        const summaryId = roomResponse.data.data.productId;
        if (summaryId) return summaryId;
        await new Promise(resolve => setTimeout(resolve, delay));
      } catch (err) {
        console.error('Polling error:', err);
        break;
      }
    }
    return null;
  };

  try {
    const summaryId = await pollForSummaryId();
    if (!summaryId) {
      alert('생성된 요약본이 없거나, 생성에 너무 오랜 시간이 걸립니다.');
      location.reload();
      return;
    }
    const summaryResponse = await api.get(`/api/chat-summary/${summaryId}`);
    summaryText.value = summaryResponse.data.data.summary;
  } catch (err) {
    console.error('Failed to load summary:', err);
    error.value = '요약본을 불러오는 데 실패했습니다.';
  } finally {
    loading.value = false;
  }
});

const copySummary = () => {
  const textToCopy = summaryText.value;
  if (!textToCopy) return;

  // Create a temporary textarea element
  const textarea = document.createElement('textarea');
  textarea.value = textToCopy;

  // Make it invisible and append it to the body
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);

  try {
    // Select the text and execute the copy command
    textarea.select();
    document.execCommand('copy');
    
    // Provide user feedback
    copyButtonText.value = '복사 완료!';
    setTimeout(() => (copyButtonText.value = '복사하기'), 2000);
  } catch (err) {
    console.error('Failed to copy using execCommand:', err);
    alert('내용 복사에 실패했습니다.');
  } finally {
    // Clean up and remove the temporary element
    document.body.removeChild(textarea);
  }
};

const goBack = () => {
  router.push('/main');
};
</script>

<style scoped>
.summary-page {
  /* Centering */
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);

  /* Appearance */
  width: 100%;
  max-width: 800px;
  height: 90vh;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
  padding: 2rem;
  
  /* Internal Layout */
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.summary-header {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e9ecef;
  padding-bottom: 1.5rem;
  margin-bottom: 1.5rem;
}

.summary-header h1 {
  font-size: 1.75rem;
  font-weight: 700;
  margin: 0;
  color: #343a40;
}

.back-button {
  padding: 0.6rem 1.2rem;
  background-color: #f1f3f5;
  color: #495057;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.back-button:hover {
  background-color: #e9ecef;
}

.loading-state,
.error-state {
  flex-grow: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  font-size: 1.1rem;
  color: #868e96;
}

.summary-content {
  flex-grow: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.summary-actions {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  margin-bottom: 1rem;
}

.copy-button {
  padding: 0.6rem 1.2rem;
  background-color: #42b983;
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.copy-button:hover {
  background-color: #38a873;
}

.summary-text-box {
  flex-grow: 1;
  min-height: 0;
  overflow-y: auto;

  padding: 1.5rem;
  background-color: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  
  white-space: pre-wrap;
  line-height: 1.7;
  color: #343a40;
}
</style>

