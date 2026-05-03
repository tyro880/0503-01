<template>
  <div class="shop-overlay">
    <div class="shop-modal pixel-border">
      <div class="shop-header">
        <h2 class="shop-title pixel-text">🏪 商店</h2>
        <div class="day-info">
          <span class="pixel-text">第</span>
          <span class="day-number pixel-text">{{ dayNumber }}</span>
          <span class="pixel-text">天营业结束</span>
        </div>
        <div class="coins-info">
          <span class="coin-icon">💰</span>
          <span class="coins-amount pixel-text">{{ coins }}</span>
        </div>
      </div>
      
      <div class="shop-content">
        <h3 class="shop-subtitle pixel-text">购买设备</h3>
        <div class="shop-items">
          <div 
            v-for="item in shopItems" 
            :key="item.id"
            class="shop-item pixel-border"
            :class="{ purchased: item.purchased, disabled: item.purchased || coins < item.price }"
            @click="buyItem(item)"
          >
            <div class="item-icon">
              <span class="emoji-icon">{{ item.emoji }}</span>
            </div>
            <div class="item-info">
              <h4 class="item-name pixel-text">{{ item.name }}</h4>
              <p class="item-desc pixel-text">{{ item.description }}</p>
            </div>
            <div class="item-price" v-if="!item.purchased">
              <span class="coin-icon">💰</span>
              <span class="price-amount pixel-text">{{ item.price }}</span>
            </div>
            <div class="item-sold" v-else>
              <span class="sold-text pixel-text">已购买</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="shop-footer">
        <button class="start-day-btn pixel-btn" @click="$emit('start-next-day')">
          开始第 {{ dayNumber + 1 }} 天 ➡️
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  dayNumber: {
    type: Number,
    required: true,
  },
  coins: {
    type: Number,
    required: true,
  },
  shopItems: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['buy-item', 'start-next-day'])

const buyItem = (item) => {
  if (item.purchased) return
  if (props.coins < item.price) return
  emit('buy-item', item)
}
</script>

<style scoped>
.shop-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.shop-modal {
  width: 600px;
  max-height: 80vh;
  background-color: #ffe4c4;
  display: flex;
  flex-direction: column;
}

.shop-header {
  padding: 20px;
  border-bottom: 3px solid #8b4513;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.shop-title {
  font-size: 28px;
  font-weight: bold;
  text-align: center;
  color: #8b4513;
}

.day-info {
  text-align: center;
  font-size: 18px;
  color: #5d4037;
}

.day-info .day-number {
  font-size: 24px;
  color: #d2691e;
  font-weight: bold;
  margin: 0 5px;
}

.coins-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.coins-info .coin-icon {
  font-size: 28px;
}

.coins-info .coins-amount {
  font-size: 24px;
  font-weight: bold;
  color: #daa520;
}

.shop-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.shop-subtitle {
  font-size: 18px;
  font-weight: bold;
  color: #5d4037;
  margin-bottom: 15px;
}

.shop-items {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.shop-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px;
  background-color: #fff8e7;
  cursor: pointer;
  transition: all 0.2s;
}

.shop-item:hover:not(.purchased):not(.disabled) {
  background-color: #fff3cd;
  transform: translateY(-2px);
}

.shop-item.purchased {
  opacity: 0.6;
  cursor: not-allowed;
}

.shop-item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.item-icon {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #ffcc80;
  border: 3px solid #d4a574;
  border-radius: 8px;
}

.emoji-icon {
  font-size: 36px;
}

.item-info {
  flex: 1;
}

.item-name {
  font-size: 18px;
  font-weight: bold;
  color: #5d4037;
  margin-bottom: 5px;
}

.item-desc {
  font-size: 14px;
  color: #8d6e63;
}

.item-price {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 10px 15px;
  background-color: #fff3cd;
  border: 2px solid #ffc107;
  border-radius: 4px;
}

.item-price .coin-icon {
  font-size: 24px;
}

.item-price .price-amount {
  font-size: 20px;
  font-weight: bold;
  color: #856404;
}

.item-sold {
  padding: 10px 15px;
  background-color: #e0e0e0;
  border: 2px solid #9e9e9e;
  border-radius: 4px;
}

.sold-text {
  font-size: 16px;
  font-weight: bold;
  color: #757575;
}

.shop-footer {
  padding: 20px;
  border-top: 3px solid #8b4513;
  display: flex;
  justify-content: center;
}

.start-day-btn {
  padding: 15px 40px;
  font-size: 20px;
  font-weight: bold;
  background-color: #4caf50;
  color: white;
  border-color: #2e7d32;
}

.start-day-btn:hover {
  background-color: #66bb6a;
}

.shop-content::-webkit-scrollbar {
  width: 8px;
}

.shop-content::-webkit-scrollbar-track {
  background: #f5e6d3;
}

.shop-content::-webkit-scrollbar-thumb {
  background: #d4a574;
  border-radius: 4px;
}
</style>
