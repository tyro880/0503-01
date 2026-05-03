<template>
  <div class="delivery-panel" :class="{ 'active': hasActiveDeliveries || isDeliveryRush }">
    <div class="panel-header">
      <div class="header-row">
        <h3 class="panel-title pixel-text">
          <span class="title-emoji">🛵</span>
          外卖订单
        </h3>
        
        <div class="rush-indicator" v-if="isDeliveryRush">
          <span class="rush-emoji">🔥</span>
          <span class="rush-text pixel-text">高峰</span>
          <span class="rush-timer pixel-text">{{ rushTimeRemaining }}s</span>
        </div>
      </div>
      
      <div class="status-section" v-if="isGoldMerchant || showBadReviewWarning">
        <div class="badge-row">
          <span class="badge gold-badge" v-if="isGoldMerchant">
            🏆 金牌商家
          </span>
          <span class="badge warning-badge" v-if="showBadReviewWarning">
            ⚠️ 差评警告
          </span>
        </div>
        
        <div class="warning-detail" v-if="showBadReviewWarning && badReviewWarningDetails?.active">
          <span class="detail-text pixel-text">
            昨日超时{{ badReviewWarningDetails.yesterdayLateCount }}单，今日订单-{{ badReviewWarningDetails.orderPenalty }}
          </span>
        </div>
      </div>
    </div>
    
    <div class="panel-content">
      <div class="current-order-section" v-if="currentDeliveryOrder">
        <div class="current-order-card" :class="{ 'urgent': currentDeliveryOrder.timeLeft <= 10 }">
          <div class="order-main">
            <span class="order-id pixel-text">#{{ currentDeliveryOrder.id }}</span>
            <span class="order-tea pixel-text">{{ currentDeliveryOrder.order.tea?.name }}</span>
            <div class="order-timer" :class="{ 'critical': currentDeliveryOrder.timeLeft <= 10 }">
              {{ currentDeliveryOrder.timeLeft }}s
            </div>
          </div>
          
          <div class="order-note-row" v-if="currentDeliveryOrder.order.note">
            <span class="note-emoji">{{ currentDeliveryOrder.order.note.emoji }}</span>
            <span class="note-text pixel-text">{{ currentDeliveryOrder.order.note.text }}</span>
            <button 
              class="fulfill-btn pixel-btn"
              :class="{ 'fulfilled': currentDeliveryOrder.order.noteFulfilled }"
              @click="$emit('fulfill-note')"
              :disabled="currentDeliveryOrder.order.noteFulfilled"
            >
              {{ currentDeliveryOrder.order.noteFulfilled ? '✓' : '满足' }}
            </button>
          </div>
          
          <div class="order-rewards">
            <span class="reward-item pixel-text">
              💰 +{{ currentDeliveryOrder.order.reward }}
            </span>
            <span class="reward-item pixel-text">
              🚚 +{{ currentDeliveryOrder.order.deliveryFee }}
            </span>
            <span class="reward-item pixel-text" :class="{ 'highlight': currentDeliveryOrder.order.noteFulfilled }">
              💡 +{{ currentDeliveryOrder.order.noteFulfilled ? currentDeliveryOrder.order.tip * 2 : currentDeliveryOrder.order.tip }}
              <span v-if="currentDeliveryOrder.order.note && !currentDeliveryOrder.order.noteFulfilled" class="tip-hint">(翻倍)</span>
            </span>
          </div>
        </div>
        
        <button 
          class="mode-switch-btn pixel-btn"
          @click="$emit('switch-mode')"
          v-if="isDeliveryMode"
        >
          🏠 切换到堂食
        </button>
      </div>
      
      <div class="waiting-section" v-if="waitingOrders.length > 0">
        <div class="waiting-header">
          <span class="waiting-title pixel-text">等待中</span>
          <span class="waiting-count pixel-text">({{ waitingOrders.length }})</span>
        </div>
        
        <div class="waiting-list">
          <div 
            v-for="order in waitingOrders" 
            :key="order.id"
            class="waiting-item"
            :class="{ 
              'urgent': order.timeLeft <= 10,
              'selected': isDeliveryMode && currentDeliveryOrder?.id === order.id
            }"
            @click="$emit('select-delivery', order)"
          >
            <span class="item-id pixel-text">#{{ order.id }}</span>
            <span class="item-tea pixel-text">{{ order.order.tea?.name }}</span>
            <span class="item-timer pixel-text" :class="{ 'critical': order.timeLeft <= 10 }">
              {{ order.timeLeft }}s
            </span>
            <span class="item-note" v-if="order.order.note">
              {{ order.order.note.emoji }}
            </span>
          </div>
        </div>
      </div>
      
      <div class="empty-state" v-else-if="!currentDeliveryOrder && waitingOrders.length === 0">
        <span class="empty-icon">📭</span>
        <span class="empty-text pixel-text">暂无外卖订单</span>
      </div>
    </div>
    
    <div class="panel-footer" v-if="!isDeliveryMode && hasActiveDeliveries">
      <button 
        class="start-delivery-btn pixel-btn"
        @click="$emit('switch-mode')"
      >
        🛵 开始处理外卖
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  deliveryOrders: {
    type: Array,
    default: () => [],
  },
  currentDeliveryOrder: {
    type: Object,
    default: null,
  },
  isDeliveryMode: {
    type: Boolean,
    default: false,
  },
  isDeliveryRush: {
    type: Boolean,
    default: false,
  },
  rushTimeRemaining: {
    type: Number,
    default: 0,
  },
  isGoldMerchant: {
    type: Boolean,
    default: false,
  },
  isBadReviewWarning: {
    type: Boolean,
    default: false,
  },
  badReviewWarningDetails: {
    type: Object,
    default: () => ({
      active: false,
      yesterdayLateCount: 0,
      reputationLost: 0,
      orderPenalty: '30%',
    }),
  },
})

const emit = defineEmits(['switch-mode', 'select-delivery', 'fulfill-note'])

const hasActiveDeliveries = computed(() => {
  return props.deliveryOrders.length > 0 || props.currentDeliveryOrder
})

const waitingOrders = computed(() => {
  return props.deliveryOrders.slice(0, 8)
})

const showBadReviewWarning = computed(() => {
  return props.isBadReviewWarning || (props.badReviewWarningDetails && props.badReviewWarningDetails.active)
})
</script>

<style scoped>
.delivery-panel {
  width: 260px;
  background-color: #e3f2fd;
  border: 4px solid #1976d2;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: all 0.3s ease;
  opacity: 0.7;
}

.delivery-panel.active {
  opacity: 1;
  box-shadow: 0 0 20px rgba(25, 118, 210, 0.3);
}

.panel-header {
  background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.panel-title {
  font-size: 16px;
  font-weight: bold;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 6px;
}

.title-emoji {
  font-size: 20px;
}

.rush-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
  background-color: rgba(244, 67, 54, 0.9);
  padding: 4px 8px;
  border-radius: 4px;
  animation: pulse 1s infinite;
}

.rush-emoji {
  font-size: 14px;
}

.rush-text, .rush-timer {
  color: #fff;
  font-weight: bold;
  font-size: 12px;
}

.rush-timer {
  background-color: rgba(0, 0, 0, 0.2);
  padding: 1px 6px;
  border-radius: 2px;
}

.status-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.badge-row {
  display: flex;
  gap: 6px;
}

.badge {
  padding: 3px 8px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: bold;
}

.gold-badge {
  background-color: #ffd700;
  color: #5d4037;
}

.warning-badge {
  background-color: #ff5722;
  color: #fff;
}

.warning-detail {
  padding: 4px 8px;
  background-color: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}

.detail-text {
  font-size: 11px;
  color: #e0e0e0;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.current-order-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.current-order-card {
  background: linear-gradient(180deg, #fff8e1 0%, #fff 100%);
  border: 3px solid #ff9800;
  border-radius: 6px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.current-order-card.urgent {
  border-color: #f44336;
  background: linear-gradient(180deg, #ffebee 0%, #fff 100%);
  animation: shake 0.5s infinite;
}

.order-main {
  display: flex;
  align-items: center;
  gap: 6px;
}

.order-id {
  font-size: 12px;
  font-weight: bold;
  color: #e65100;
  background-color: #ffecb3;
  padding: 2px 6px;
  border-radius: 3px;
}

.order-tea {
  flex: 1;
  font-size: 13px;
  font-weight: bold;
  color: #333;
}

.order-timer {
  font-size: 15px;
  font-weight: bold;
  color: #4caf50;
  min-width: 40px;
  text-align: right;
}

.order-timer.critical {
  color: #f44336;
  animation: pulse 0.5s infinite;
}

.order-note-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  background-color: #fff3e0;
  border-radius: 4px;
  border: 1px solid #ffb74d;
}

.note-emoji {
  font-size: 14px;
}

.note-text {
  flex: 1;
  font-size: 11px;
  font-weight: bold;
  color: #e65100;
}

.fulfill-btn {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: bold;
  background-color: #ffc107;
  border-color: #ff8f00;
  color: #5d4037;
}

.fulfill-btn.fulfilled {
  background-color: #c8e6c9;
  border-color: #4caf50;
  color: #2e7d32;
  cursor: default;
}

.fulfill-btn:disabled {
  opacity: 0.6;
}

.order-rewards {
  display: flex;
  justify-content: space-between;
  padding-top: 4px;
  border-top: 1px dashed #ffcc80;
}

.reward-item {
  font-size: 11px;
  color: #2e7d32;
  font-weight: bold;
}

.reward-item.highlight {
  color: #e65100;
}

.tip-hint {
  font-size: 9px;
  color: #9e9e9e;
}

.mode-switch-btn {
  padding: 6px 12px;
  font-size: 12px;
  font-weight: bold;
  background-color: #78909c;
  border-color: #546e7a;
  color: #fff;
  align-self: center;
}

.mode-switch-btn:hover {
  background-color: #90a4ae;
}

.waiting-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.waiting-header {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-bottom: 2px;
  border-bottom: 2px solid #bbdefb;
}

.waiting-title {
  font-size: 13px;
  font-weight: bold;
  color: #1565c0;
}

.waiting-count {
  font-size: 11px;
  color: #546e7a;
}

.waiting-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.waiting-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 6px;
  background-color: #fff;
  border: 2px solid #bbdefb;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.waiting-item:hover:not(.urgent):not(.selected) {
  background-color: #e3f2fd;
}

.waiting-item.urgent {
  border-color: #f44336;
  background-color: #ffebee;
  animation: pulse 1s infinite;
}

.waiting-item.selected {
  border-color: #ff9800;
  background-color: #fff8e1;
}

.item-id {
  font-size: 10px;
  font-weight: bold;
  color: #1565c0;
  background-color: #e3f2fd;
  padding: 1px 4px;
  border-radius: 2px;
  min-width: 24px;
  text-align: center;
}

.item-tea {
  flex: 1;
  font-size: 11px;
  color: #333;
  font-weight: bold;
}

.item-timer {
  font-size: 12px;
  font-weight: bold;
  color: #4caf50;
  min-width: 30px;
  text-align: right;
}

.item-timer.critical {
  color: #f44336;
}

.item-note {
  font-size: 12px;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 20px 10px;
}

.empty-icon {
  font-size: 32px;
  opacity: 0.5;
}

.empty-text {
  font-size: 13px;
  color: #78909c;
  font-weight: bold;
}

.panel-footer {
  padding: 8px;
  background-color: #bbdefb;
  border-top: 3px solid #64b5f6;
}

.start-delivery-btn {
  width: 100%;
  padding: 10px;
  font-size: 14px;
  font-weight: bold;
  background-color: #ff9800;
  border-color: #f57c00;
  color: #fff;
  animation: bounce 1s infinite;
}

.start-delivery-btn:hover {
  background-color: #ffb74d;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-1px); }
  75% { transform: translateX(1px); }
}

@keyframes bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.01); }
}

.panel-content::-webkit-scrollbar {
  width: 4px;
}

.panel-content::-webkit-scrollbar-track {
  background: #bbdefb;
}

.panel-content::-webkit-scrollbar-thumb {
  background: #64b5f6;
  border-radius: 2px;
}
</style>
