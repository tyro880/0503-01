<template>
  <div class="customer-queue pixel-border">
    <h3 class="queue-title pixel-text">排队顾客</h3>
    
    <div class="queue-container">
      <div 
        v-for="(customer, index) in displayCustomers" 
        :key="customer.id"
        class="customer-card"
        :class="{ 'current': isCurrentCustomer(customer), 'waiting': !isCurrentCustomer(customer) }"
      >
        <div class="customer-avatar">
          <span v-if="isCurrentCustomer(customer)" class="current-indicator">👆</span>
          <span class="avatar-emoji">{{ getCustomerEmoji(customer) }}</span>
        </div>
        
        <div class="customer-bubble" v-if="customer.order">
          <div class="bubble-arrow"></div>
          <div class="bubble-content">
            <p class="order-text pixel-text">{{ formatOrder(customer.order) }}</p>
            <div class="order-reward">
              <span class="coin-icon">¥</span>
              <span class="reward-amount pixel-text">+{{ customer.order.reward }}</span>
            </div>
          </div>
        </div>
        
        <div class="customer-status" v-if="isCurrentCustomer(customer)">
          <div class="mood-indicator">
            <span :class="['mood-emoji', customer.mood]">{{ getMoodEmoji(customer.mood) }}</span>
          </div>
        </div>
      </div>
      
      <div v-if="displayCustomers.length === 0" class="empty-queue">
        <p class="pixel-text">暂无顾客...</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  customers: {
    type: Array,
    required: true,
  },
  currentCustomer: {
    type: Object,
    default: null,
  },
})

const displayCustomers = computed(() => {
  return props.customers.slice(0, 5)
})

const isCurrentCustomer = (customer) => {
  return props.currentCustomer && customer.id === props.currentCustomer.id
}

const getCustomerEmoji = (customer) => {
  const emojis = ['😊', '😄', '🙂', '😃', '🤗']
  return emojis[customer.id % emojis.length] || '😊'
}

const getMoodEmoji = (mood) => {
  const moodMap = {
    happy: '😊',
    neutral: '😐',
    angry: '😠',
    leaving: '💨',
  }
  return moodMap[mood] || '😊'
}

const formatOrder = (order) => {
  if (!order) return ''
  
  const parts = []
  
  if (order.toppings && order.toppings.length > 0) {
    const toppingNames = order.toppings.map(t => t.name).join('')
    parts.push(toppingNames)
  }
  
  parts.push(order.tea.name)
  
  if (order.ice) {
    parts.push(order.ice.name)
  }
  
  if (order.sugar) {
    parts.push(order.sugar.name)
  }
  
  return parts.join('')
}
</script>

<style scoped>
.customer-queue {
  width: 300px;
  background-color: #ffe4c4;
  padding: 15px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.queue-title {
  text-align: center;
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 3px solid #8b4513;
}

.queue-container {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding-right: 5px;
}

.customer-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px;
  background-color: #fff8e7;
  border: 3px solid #d4a574;
  transition: all 0.3s;
}

.customer-card.current {
  background-color: #fff3cd;
  border-color: #ffc107;
  box-shadow: 0 0 10px rgba(255, 193, 7, 0.5);
  animation: bounce 1s infinite;
}

.customer-card.waiting {
  opacity: 0.7;
}

.customer-avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.current-indicator {
  font-size: 16px;
  animation: bounce 0.5s infinite;
}

.avatar-emoji {
  font-size: 40px;
}

.customer-bubble {
  flex: 1;
  position: relative;
}

.bubble-arrow {
  position: absolute;
  left: -10px;
  top: 15px;
  width: 0;
  height: 0;
  border-top: 8px solid transparent;
  border-bottom: 8px solid transparent;
  border-right: 12px solid #fff;
}

.bubble-content {
  background-color: #fff;
  border: 2px solid #d4a574;
  padding: 10px;
  border-radius: 4px;
}

.order-text {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 8px;
  word-break: break-all;
}

.order-reward {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
}

.reward-amount {
  color: #4caf50;
  font-weight: bold;
}

.customer-status {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.mood-emoji {
  font-size: 24px;
  transition: all 0.3s;
}

.mood-emoji.angry {
  animation: shake 0.5s infinite;
}

.empty-queue {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8b4513;
  opacity: 0.5;
}

.queue-container::-webkit-scrollbar {
  width: 8px;
}

.queue-container::-webkit-scrollbar-track {
  background: #f5e6d3;
}

.queue-container::-webkit-scrollbar-thumb {
  background: #d4a574;
  border-radius: 4px;
}
</style>
