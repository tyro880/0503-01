<template>
  <div class="status-bar-wrapper">
    <div class="event-banner" v-if="currentEvent">
      <span class="event-emoji">{{ currentEvent.emoji }}</span>
      <span class="event-name pixel-text">{{ currentEvent.name }}</span>
      <span class="event-desc pixel-text">{{ currentEvent.description }}</span>
    </div>
    
    <div class="status-bar pixel-border">
      <div class="status-item day-info">
        <span class="pixel-text">第</span>
        <span class="day-number pixel-text">{{ dayNumber }}</span>
        <span class="pixel-text">天</span>
      </div>
      
      <div class="status-item reputation-info" v-if="reputation !== undefined">
        <span class="reputation-icon">⭐</span>
        <span class="reputation-label pixel-text">口碑:</span>
        <span class="reputation-amount pixel-text" :class="reputationClass">{{ reputation }}</span>
      </div>
      
      <div class="status-item orders-info" v-if="ordersCompleted !== null">
        <span class="orders-label pixel-text">订单:</span>
        <span class="orders-amount pixel-text">{{ ordersCompleted }}/{{ ordersTarget }}</span>
      </div>
      
      <div class="status-item coins-info">
        <span class="coin-icon">💰</span>
        <span class="coins-amount pixel-text">{{ coins }}</span>
      </div>
      
      <div class="status-item timer-info" v-if="currentTime !== null">
        <span class="timer-icon">⏱️</span>
        <div class="timer-bar">
          <div 
            class="timer-fill" 
            :style="{ width: timerPercent + '%', backgroundColor: timerColor }"
          ></div>
        </div>
        <span class="timer-text pixel-text">{{ currentTime }}s</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  dayNumber: {
    type: Number,
    required: true,
  },
  coins: {
    type: Number,
    required: true,
  },
  reputation: {
    type: Number,
    default: undefined,
  },
  currentTime: {
    type: Number,
    default: null,
  },
  maxTime: {
    type: Number,
    default: 30,
  },
  currentEvent: {
    type: Object,
    default: null,
  },
  ordersCompleted: {
    type: Number,
    default: null,
  },
  ordersTarget: {
    type: Number,
    default: 5,
  },
})

const timerPercent = computed(() => {
  if (props.currentTime === null) return 100
  return (props.currentTime / props.maxTime) * 100
})

const timerColor = computed(() => {
  if (props.currentTime === null) return '#4caf50'
  if (props.currentTime > 20) return '#4caf50'
  if (props.currentTime > 10) return '#ff9800'
  return '#f44336'
})

const reputationClass = computed(() => {
  if (props.reputation >= 70) return 'good'
  if (props.reputation >= 50) return 'normal'
  if (props.reputation >= 30) return 'bad'
  return 'critical'
})
</script>

<style scoped>
.status-bar-wrapper {
  display: flex;
  flex-direction: column;
  margin: 10px;
}

.event-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 8px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 4px 4px 0 0;
  animation: pulse 2s infinite;
}

.event-emoji {
  font-size: 24px;
}

.event-name {
  font-size: 18px;
  font-weight: bold;
  color: white;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
}

.event-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 25px;
  background-color: #ffe4c4;
  border-radius: 0 0 4px 4px;
  height: 60px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.day-info {
  font-size: 20px;
  font-weight: bold;
}

.day-number {
  font-size: 24px;
  color: #d2691e;
}

.reputation-info {
  gap: 4px;
}

.reputation-icon {
  font-size: 22px;
}

.reputation-label {
  font-size: 14px;
  color: #5d4037;
  font-weight: bold;
}

.reputation-amount {
  font-size: 18px;
  font-weight: bold;
}

.reputation-amount.good {
  color: #4caf50;
}

.reputation-amount.normal {
  color: #ff9800;
}

.reputation-amount.bad {
  color: #f44336;
}

.reputation-amount.critical {
  color: #d32f2f;
  animation: pulse 1s infinite;
}

.orders-info {
  gap: 5px;
}

.orders-label {
  font-size: 14px;
  font-weight: bold;
  color: #8b4513;
}

.orders-amount {
  font-size: 18px;
  font-weight: bold;
  color: #d2691e;
}

.coins-info {
  gap: 6px;
}

.coin-icon {
  font-size: 26px;
  color: #ffd700;
  font-weight: bold;
  text-shadow: 1px 1px 0 #b8860b;
}

.coins-amount {
  font-size: 22px;
  font-weight: bold;
  color: #daa520;
}

.timer-info {
  gap: 8px;
}

.timer-icon {
  font-size: 22px;
}

.timer-bar {
  width: 120px;
  height: 18px;
  background-color: #8b4513;
  border: 2px solid #2c1810;
  position: relative;
}

.timer-fill {
  height: 100%;
  transition: width 0.1s linear, background-color 0.3s;
}

.timer-text {
  font-size: 16px;
  font-weight: bold;
  min-width: 40px;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
</style>
