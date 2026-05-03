<template>
  <div class="delivery-panel" :class="{ 'active': hasActiveDeliveries || isDeliveryRush }">
    <div class="panel-header">
      <h3 class="panel-title pixel-text">
        <span class="title-emoji">🛵</span>
        外卖订单
      </h3>
      
      <div class="rush-indicator" v-if="isDeliveryRush">
        <span class="rush-emoji">🔥</span>
        <span class="rush-text pixel-text">高峰中</span>
        <span class="rush-timer pixel-text">{{ rushTimeRemaining }}s</span>
      </div>
      
      <div class="status-badges" v-if="isGoldMerchant || isBadReviewWarning">
        <span class="badge gold-badge" v-if="isGoldMerchant">
          🏆 金牌商家
        </span>
        <span class="badge warning-badge" v-if="isBadReviewWarning">
          ⚠️ 差评警告
        </span>
      </div>
    </div>
    
    <div class="panel-content">
      <div class="current-delivery" v-if="currentDeliveryOrder">
        <div class="delivery-card current-card pixel-border" :class="{ 'urgent': currentDeliveryOrder.timeLeft <= 10 }">
          <div class="card-header">
            <span class="card-label pixel-text">当前制作</span>
            <div class="delivery-timer">
              <div class="timer-bar-wrapper">
                <div 
                  class="timer-bar-fill" 
                  :style="{ 
                    width: timerPercent + '%', 
                    backgroundColor: timerColor 
                  }"
                ></div>
              </div>
              <span class="timer-value pixel-text" :class="{ 'critical': currentDeliveryOrder.timeLeft <= 10 }">
                {{ currentDeliveryOrder.timeLeft }}s
              </span>
            </div>
          </div>
          
          <div class="order-details">
            <div class="detail-item">
              <span class="detail-label pixel-text">茶底:</span>
              <span class="detail-value pixel-text">{{ currentDeliveryOrder.order.tea?.name || '-' }}</span>
            </div>
            
            <div class="detail-item" v-if="currentDeliveryOrder.order.toppings?.length > 0">
              <span class="detail-label pixel-text">配料:</span>
              <span class="detail-value pixel-text">
                {{ currentDeliveryOrder.order.toppings?.map(t => t.name).join('、') || '-' }}
              </span>
            </div>
            
            <div class="detail-item" v-if="currentDeliveryOrder.order.ice">
              <span class="detail-label pixel-text">冰度:</span>
              <span class="detail-value pixel-text">{{ currentDeliveryOrder.order.ice?.name || '-' }}</span>
            </div>
            
            <div class="detail-item" v-if="currentDeliveryOrder.order.sugar">
              <span class="detail-label pixel-text">糖度:</span>
              <span class="detail-value pixel-text">{{ currentDeliveryOrder.order.sugar?.name || '-' }}</span>
            </div>
          </div>
          
          <div class="order-note" v-if="currentDeliveryOrder.order.note">
            <div class="note-header">
              <span class="note-emoji">{{ currentDeliveryOrder.order.note.emoji }}</span>
              <span class="note-text pixel-text">备注: {{ currentDeliveryOrder.order.note.text }}</span>
            </div>
            <button 
              class="fulfill-note-btn pixel-btn"
              :class="{ 'fulfilled': currentDeliveryOrder.order.noteFulfilled }"
              @click="$emit('fulfill-note')"
              :disabled="currentDeliveryOrder.order.noteFulfilled"
            >
              {{ currentDeliveryOrder.order.noteFulfilled ? '已满足 ✓' : '点击满足备注' }}
            </button>
            <div class="tip-info pixel-text" v-if="currentDeliveryOrder.order.noteFulfilled">
              小费已翻倍! 💰 {{ currentDeliveryOrder.order.tip * 2 }}
            </div>
          </div>
          
          <div class="order-rewards">
            <div class="reward-item">
              <span class="reward-icon">💰</span>
              <span class="reward-text pixel-text">基础: +{{ currentDeliveryOrder.order.reward }}</span>
            </div>
            <div class="reward-item">
              <span class="reward-icon">🚚</span>
              <span class="reward-text pixel-text">配送费: +{{ currentDeliveryOrder.order.deliveryFee }}</span>
            </div>
            <div class="reward-item">
              <span class="reward-icon">💡</span>
              <span class="reward-text pixel-text">
                小费: +{{ currentDeliveryOrder.order.noteFulfilled ? currentDeliveryOrder.order.tip * 2 : currentDeliveryOrder.order.tip }}
              </span>
            </div>
          </div>
          
          <div class="mode-actions">
            <button 
              class="mode-switch-btn pixel-btn"
              @click="$emit('switch-mode')"
            >
              🏠 切换回堂食
            </button>
          </div>
        </div>
      </div>
      
      <div class="waiting-deliveries" v-if="waitingOrders.length > 0">
        <h4 class="waiting-title pixel-text">
          等待中 ({{ waitingOrders.length }})
        </h4>
        
        <div class="waiting-list">
          <div 
            v-for="order in waitingOrders" 
            :key="order.id"
            class="waiting-card pixel-border"
            :class="{ 
              'urgent': order.timeLeft <= 10,
              'selected': isDeliveryMode && currentDeliveryOrder?.id === order.id
            }"
            @click="$emit('select-delivery', order)"
          >
            <div class="waiting-header">
              <span class="waiting-order pixel-text">
                #{{ order.id }} - {{ order.order.tea?.name }}
              </span>
              <span class="waiting-timer pixel-text" :class="{ 'critical': order.timeLeft <= 10 }">
                ⏱️ {{ order.timeLeft }}s
              </span>
            </div>
            
            <div class="waiting-toppings pixel-text" v-if="order.order.toppings?.length > 0">
              {{ order.order.toppings.map(t => t.name).join('') }}
            </div>
            
            <div class="waiting-note" v-if="order.order.note">
              <span class="note-emoji">{{ order.order.note.emoji }}</span>
              <span class="pixel-text">{{ order.order.note.text }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="empty-panel" v-else-if="!currentDeliveryOrder && waitingOrders.length === 0">
        <div class="empty-icon">📭</div>
        <p class="empty-text pixel-text">暂无外卖订单</p>
        <p class="empty-hint pixel-text" v-if="!isDeliveryRush">
          外卖高峰可能随时到来...
        </p>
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
})

const emit = defineEmits(['switch-mode', 'select-delivery', 'fulfill-note'])

const hasActiveDeliveries = computed(() => {
  return props.deliveryOrders.length > 0 || props.currentDeliveryOrder
})

const waitingOrders = computed(() => {
  return props.deliveryOrders.slice(0, 5)
})

const timerPercent = computed(() => {
  if (!props.currentDeliveryOrder) return 100
  return (props.currentDeliveryOrder.timeLeft / props.currentDeliveryOrder.maxTime) * 100
})

const timerColor = computed(() => {
  if (!props.currentDeliveryOrder) return '#4caf50'
  if (props.currentDeliveryOrder.timeLeft > 15) return '#4caf50'
  if (props.currentDeliveryOrder.timeLeft > 10) return '#ff9800'
  return '#f44336'
})
</script>

<style scoped>
.delivery-panel {
  width: 320px;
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
  padding: 12px 15px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.panel-title {
  font-size: 18px;
  font-weight: bold;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-emoji {
  font-size: 24px;
}

.rush-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  background-color: rgba(244, 67, 54, 0.9);
  padding: 6px 12px;
  border-radius: 4px;
  animation: pulse 1s infinite;
}

.rush-emoji {
  font-size: 18px;
}

.rush-text, .rush-timer {
  color: #fff;
  font-weight: bold;
}

.rush-timer {
  background-color: rgba(0, 0, 0, 0.2);
  padding: 2px 8px;
  border-radius: 3px;
}

.status-badges {
  display: flex;
  gap: 8px;
}

.badge {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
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

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.current-delivery {
  display: flex;
  flex-direction: column;
}

.delivery-card {
  background-color: #fff;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.current-card {
  border-color: #ff9800;
  background: linear-gradient(180deg, #fff8e1 0%, #fff 100%);
}

.current-card.urgent {
  border-color: #f44336;
  animation: shake 0.5s infinite;
  background: linear-gradient(180deg, #ffebee 0%, #fff 100%);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 2px dashed #ffcc80;
}

.card-label {
  font-size: 14px;
  font-weight: bold;
  color: #e65100;
}

.delivery-timer {
  display: flex;
  align-items: center;
  gap: 8px;
}

.timer-bar-wrapper {
  width: 80px;
  height: 12px;
  background-color: #e0e0e0;
  border: 1px solid #9e9e9e;
  border-radius: 2px;
  overflow: hidden;
}

.timer-bar-fill {
  height: 100%;
  transition: width 0.1s linear, background-color 0.3s;
}

.timer-value {
  font-size: 14px;
  font-weight: bold;
  color: #333;
  min-width: 35px;
}

.timer-value.critical {
  color: #f44336;
  animation: pulse 0.5s infinite;
}

.order-details {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  background-color: #f5f5f5;
  border-radius: 4px;
}

.detail-label {
  font-size: 12px;
  font-weight: bold;
  color: #666;
  min-width: 40px;
}

.detail-value {
  flex: 1;
  font-size: 12px;
  color: #333;
}

.order-note {
  background-color: #fff3e0;
  border: 2px solid #ffb74d;
  border-radius: 6px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.note-header {
  display: flex;
  align-items: center;
  gap: 6px;
}

.note-emoji {
  font-size: 18px;
}

.note-text {
  font-size: 13px;
  font-weight: bold;
  color: #e65100;
}

.fulfill-note-btn {
  padding: 6px 12px;
  font-size: 12px;
  font-weight: bold;
  background-color: #ffc107;
  border-color: #ff8f00;
  color: #5d4037;
  transition: all 0.2s;
}

.fulfill-note-btn:hover:not(:disabled) {
  background-color: #ffd54f;
}

.fulfill-note-btn.fulfilled {
  background-color: #c8e6c9;
  border-color: #4caf50;
  color: #2e7d32;
  cursor: default;
}

.fulfill-note-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.tip-info {
  font-size: 12px;
  color: #2e7d32;
  text-align: center;
}

.order-rewards {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px;
  background-color: #e8f5e9;
  border-radius: 4px;
  border: 1px solid #a5d6a7;
}

.reward-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.reward-icon {
  font-size: 14px;
}

.reward-text {
  font-size: 11px;
  color: #2e7d32;
  font-weight: bold;
}

.mode-actions {
  display: flex;
  justify-content: center;
  padding-top: 5px;
}

.mode-switch-btn {
  padding: 8px 20px;
  font-size: 13px;
  font-weight: bold;
  background-color: #78909c;
  border-color: #546e7a;
  color: #fff;
}

.mode-switch-btn:hover {
  background-color: #90a4ae;
}

.waiting-deliveries {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.waiting-title {
  font-size: 14px;
  font-weight: bold;
  color: #1565c0;
  padding-bottom: 4px;
  border-bottom: 2px solid #bbdefb;
}

.waiting-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.waiting-card {
  background-color: #fff;
  padding: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.waiting-card:hover:not(.urgent) {
  background-color: #e3f2fd;
  transform: translateX(2px);
}

.waiting-card.urgent {
  border-color: #f44336;
  background-color: #ffebee;
  animation: pulse 1s infinite;
}

.waiting-card.selected {
  border-color: #ff9800;
  background-color: #fff8e1;
}

.waiting-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.waiting-order {
  font-size: 13px;
  font-weight: bold;
  color: #333;
}

.waiting-timer {
  font-size: 12px;
  font-weight: bold;
  color: #666;
}

.waiting-timer.critical {
  color: #f44336;
}

.waiting-toppings {
  font-size: 11px;
  color: #757575;
  margin-top: 4px;
}

.waiting-note {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  padding: 4px 8px;
  background-color: #fff3e0;
  border-radius: 3px;
}

.waiting-note .pixel-text {
  font-size: 11px;
  color: #e65100;
  font-weight: bold;
}

.empty-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
}

.empty-icon {
  font-size: 48px;
  opacity: 0.5;
}

.empty-text {
  font-size: 14px;
  color: #78909c;
  font-weight: bold;
}

.empty-hint {
  font-size: 12px;
  color: #90a4ae;
  text-align: center;
}

.panel-footer {
  padding: 10px;
  background-color: #bbdefb;
  border-top: 3px solid #64b5f6;
}

.start-delivery-btn {
  width: 100%;
  padding: 12px;
  font-size: 15px;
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
  25% { transform: translateX(-2px); }
  75% { transform: translateX(2px); }
}

@keyframes bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}

.panel-content::-webkit-scrollbar {
  width: 6px;
}

.panel-content::-webkit-scrollbar-track {
  background: #bbdefb;
}

.panel-content::-webkit-scrollbar-thumb {
  background: #64b5f6;
  border-radius: 3px;
}
</style>
