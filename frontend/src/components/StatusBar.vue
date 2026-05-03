<template>
  <div class="status-bar pixel-border">
    <div class="status-item day-info">
      <span class="pixel-text">第</span>
      <span class="day-number pixel-text">{{ dayNumber }}</span>
      <span class="pixel-text">天</span>
    </div>
    
    <div class="status-item coins-info">
      <div class="coin-icon">¥</div>
      <span class="coins-amount pixel-text">{{ coins }}</span>
    </div>
    
    <div class="status-item timer-info" v-if="currentTime !== null">
      <div class="timer-icon">⏱️</div>
      <div class="timer-bar">
        <div 
          class="timer-fill" 
          :style="{ width: timerPercent + '%', backgroundColor: timerColor }"
        ></div>
      </div>
      <span class="timer-text pixel-text">{{ currentTime }}s</span>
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
  currentTime: {
    type: Number,
    default: null,
  },
  maxTime: {
    type: Number,
    default: 30,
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
</script>

<style scoped>
.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 30px;
  background-color: #ffe4c4;
  margin: 10px;
  height: 60px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.day-info {
  font-size: 24px;
  font-weight: bold;
}

.day-number {
  font-size: 28px;
  color: #d2691e;
}

.coins-info {
  gap: 8px;
}

.coin-icon {
  font-size: 28px;
  color: #ffd700;
  font-weight: bold;
  text-shadow: 1px 1px 0 #b8860b;
}

.coins-amount {
  font-size: 24px;
  font-weight: bold;
  color: #daa520;
}

.timer-info {
  gap: 8px;
}

.timer-icon {
  font-size: 24px;
}

.timer-bar {
  width: 150px;
  height: 20px;
  background-color: #8b4513;
  border: 2px solid #2c1810;
  position: relative;
}

.timer-fill {
  height: 100%;
  transition: width 0.1s linear, background-color 0.3s;
}

.timer-text {
  font-size: 18px;
  font-weight: bold;
  min-width: 40px;
}
</style>
