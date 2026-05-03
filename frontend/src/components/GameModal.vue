<template>
  <div class="modal-overlay" @click.self="closeModal">
    <div class="modal-content pixel-border" :class="type">
      <div class="modal-icon">
        <span class="icon-emoji">{{ iconEmoji }}</span>
      </div>
      <div class="modal-message">
        <p class="message-text pixel-text">{{ message }}</p>
      </div>
      <button class="modal-btn pixel-btn" @click="closeModal">
        确定
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  type: {
    type: String,
    default: 'success',
    validator: (value) => ['success', 'error', 'info', 'warning'].includes(value),
  },
  message: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['close'])

const iconEmoji = computed(() => {
  const icons = {
    success: '🎉',
    error: '😢',
    info: 'ℹ️',
    warning: '⚠️',
  }
  return icons[props.type] || 'ℹ️'
})

const closeModal = () => {
  emit('close')
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  width: 350px;
  background-color: #ffe4c4;
  padding: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.modal-content.success {
  background-color: #d4edda;
  border-color: #28a745;
}

.modal-content.error {
  background-color: #f8d7da;
  border-color: #dc3545;
}

.modal-content.warning {
  background-color: #fff3cd;
  border-color: #ffc107;
}

.modal-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-emoji {
  font-size: 64px;
}

.modal-message {
  text-align: center;
}

.message-text {
  font-size: 18px;
  font-weight: bold;
  line-height: 1.6;
}

.modal-btn {
  padding: 12px 40px;
  font-size: 16px;
  font-weight: bold;
}
</style>
