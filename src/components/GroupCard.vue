<template>
  <div class="group-card" @click="handleCardClick">
    <h3 class="group-name">{{ group.name }}</h3>
    <div class="card-info-row">
      <p class="group-time">
        <span class="label">시작:</span>
        {{ formatDate(group.startChattingTime) }}
      </p>
      <div v-if="group.stateType !== 'DONE'" class="entry-code-section">
        <span class="label">코드:</span>
        <code class="entry-code">{{ group.entryCode }}</code>
        <button class="copy-btn" @click.stop="copyEntryCode">복사</button>
      </div>
       <div v-else class="summary-action-section">
        <button class="summary-btn" @click.stop="handleCardClick">요약보기</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';

const props = defineProps({
  group: {
    type: Object,
    required: true,
  },
});

const router = useRouter();

function handleCardClick() {
  if (props.group.stateType === 'DONE') {
    if (!props.group.productId) {
      alert('아직 AI 요약이 생성되지 않았거나, 생성에 실패했습니다.');
      location.reload();
      return;
    }
    router.push({ name: 'Summary', params: { roomId: props.group.id } });
  } else {
    router.push({ name: 'ChatRoom', params: { roomId: props.group.id } });
  }
}

/**
 * 날짜를 "YYYY-MM-DD HH:mm" 포맷으로 변환
 * @param {string | Date} dateString
 * @returns {string}
 */
function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

/**
 * 초대 코드를 클립보드에 복사
 */
async function copyEntryCode() {
  try {
    await navigator.clipboard.writeText(props.group.entryCode);
    alert('초대 코드가 복사되었습니다!');
  } catch (err) {
    console.error('복사 실패:', err);
    alert('복사에 실패했습니다.');
  }
}
</script>

<style scoped>
.group-card {
  background: var(--color-background-soft, #f9f9f9);
  border: 1px solid var(--color-border, #e0e0e0);
  border-radius: 12px;
  padding: 1.25rem;
  transition: box-shadow 0.2s ease, transform 0.2s ease;
  cursor: pointer;
}

.group-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.group-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-heading, #333);
  margin: 0 0 0.75rem 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: nowrap;
}

.group-time {
  font-size: 0.85rem;
  color: var(--color-text, #666);
  margin: 0;
  white-space: nowrap;
}

.label {
  font-weight: 500;
  color: var(--color-text, #666);
}

.entry-code-section {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: nowrap;
}

.entry-code {
  background: var(--color-background-mute, #e8e8e8);
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.9rem;
}

.copy-btn {
  background: var(--color-primary, #42b883);
  color: white;
  border: none;
  border-radius: 6px;
  padding: 0.35rem 0.75rem;
  font-size: 0.85rem;
  cursor: pointer;
  transition: background 0.2s ease;
}

.copy-btn:hover {
  background: var(--color-primary-dark, #3aa876);
}

.summary-btn {
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 0.35rem 0.75rem;
  font-size: 0.85rem;
  cursor: pointer;
  transition: background 0.2s ease;
}

.summary-btn:hover {
    background: #5a6268;
}

</style>
