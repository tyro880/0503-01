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
        <div class="shop-header-info">
          <div class="coins-info">
            <span class="coin-icon">💰</span>
            <span class="coins-amount pixel-text">{{ coins }}</span>
          </div>
          <div class="reputation-info" v-if="reputation !== undefined">
            <span class="reputation-icon">⭐</span>
            <span class="reputation-amount pixel-text">{{ reputation }}</span>
          </div>
        </div>
      </div>
      
      <div class="shop-content">
        <div class="shop-section equipment-section">
          <h3 class="shop-subtitle pixel-text">📦 设备升级</h3>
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
        
        <div class="shop-section ingredients-section">
          <h3 class="shop-subtitle pixel-text">🛒 原料进货</h3>
          <div class="discount-hint pixel-text" v-if="hasDiscountHint">
            💡 购买50份以上享8折优惠！
          </div>
          
          <div class="ingredients-list">
            <div class="ingredient-category-header">
              <span class="category-label pixel-text">🍵 茶底</span>
            </div>
            <div class="ingredient-items">
              <div 
                v-for="item in teaIngredients" 
                :key="item.id"
                class="ingredient-item pixel-border"
              >
                <div class="ingredient-header">
                  <span class="ingredient-emoji">{{ item.emoji }}</span>
                  <span class="ingredient-name pixel-text">{{ item.name }}</span>
                </div>
                <div class="ingredient-stock" :class="{ 'has-expired': hasExpiredStock(item.id) }">
                  <span class="stock-label pixel-text">库存: {{ getStock(item.id) }}</span>
                  <span class="expired-warning pixel-text" v-if="hasExpiredStock(item.id)">⚠️ 有变质</span>
                </div>
                <div class="ingredient-price">
                  <span class="price-label pixel-text">💰 {{ item.pricePerUnit }}/份</span>
                </div>
                <div class="ingredient-controls">
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, -10)" :disabled="getCartQuantity(item.id) < 10">-10</button>
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, -1)" :disabled="getCartQuantity(item.id) < 1">-1</button>
                  <span class="qty-display pixel-text">{{ getCartQuantity(item.id) }}</span>
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, 1)">+1</button>
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, 10)">+10</button>
                </div>
                <div class="ingredient-total" v-if="getCartQuantity(item.id) > 0">
                  <span class="total-label pixel-text">小计: </span>
                  <span class="total-amount pixel-text" :class="{ 'has-discount': getCartQuantity(item.id) >= 50 }">
                    💰 {{ getItemTotal(item.id) }}
                    <span class="discount-tag" v-if="getCartQuantity(item.id) >= 50">8折</span>
                  </span>
                </div>
              </div>
            </div>
            
            <div class="ingredient-category-header">
              <span class="category-label pixel-text">🧋 配料</span>
            </div>
            <div class="ingredient-items">
              <div 
                v-for="item in toppingIngredients" 
                :key="item.id"
                class="ingredient-item pixel-border"
              >
                <div class="ingredient-header">
                  <span class="ingredient-emoji">{{ item.emoji }}</span>
                  <span class="ingredient-name pixel-text">{{ item.name }}</span>
                </div>
                <div class="ingredient-stock" :class="{ 'has-expired': hasExpiredStock(item.id) }">
                  <span class="stock-label pixel-text">库存: {{ getStock(item.id) }}</span>
                  <span class="expired-warning pixel-text" v-if="hasExpiredStock(item.id)">⚠️ 有变质</span>
                </div>
                <div class="ingredient-price">
                  <span class="price-label pixel-text">💰 {{ item.pricePerUnit }}/份</span>
                </div>
                <div class="ingredient-controls">
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, -10)" :disabled="getCartQuantity(item.id) < 10">-10</button>
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, -1)" :disabled="getCartQuantity(item.id) < 1">-1</button>
                  <span class="qty-display pixel-text">{{ getCartQuantity(item.id) }}</span>
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, 1)">+1</button>
                  <button class="qty-btn pixel-btn" @click="adjustQuantity(item.id, 10)">+10</button>
                </div>
                <div class="ingredient-total" v-if="getCartQuantity(item.id) > 0">
                  <span class="total-label pixel-text">小计: </span>
                  <span class="total-amount pixel-text" :class="{ 'has-discount': getCartQuantity(item.id) >= 50 }">
                    💰 {{ getItemTotal(item.id) }}
                    <span class="discount-tag" v-if="getCartQuantity(item.id) >= 50">8折</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <div class="cart-summary" v-if="totalCartPrice > 0">
            <div class="summary-row">
              <span class="summary-label pixel-text">购物车总计:</span>
              <span class="summary-value pixel-text">💰 {{ totalCartPrice }}</span>
            </div>
            <button 
              class="checkout-btn pixel-btn" 
              @click="handleCheckout"
              :class="{ disabled: coins < totalCartPrice }"
              :disabled="coins < totalCartPrice"
            >
              确认进货
            </button>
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
  shopItems: {
    type: Array,
    required: true,
  },
  ingredientShopItems: {
    type: Array,
    default: () => [],
  },
  reputation: {
    type: Number,
    default: undefined,
  },
  purchaseCart: {
    type: Object,
    default: () => ({}),
  },
  totalInventory: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['buy-item', 'start-next-day', 'add-to-cart', 'checkout-cart'])

const teaIngredients = computed(() => 
  props.ingredientShopItems.filter(item => item.type === 'tea')
)

const toppingIngredients = computed(() => 
  props.ingredientShopItems.filter(item => item.type === 'topping')
)

const hasDiscountHint = computed(() => true)

const totalCartPrice = computed(() => {
  let total = 0
  Object.keys(props.purchaseCart).forEach(ingredientId => {
    const quantity = props.purchaseCart[ingredientId]
    total += getCartPrice(ingredientId, quantity)
  })
  return total
})

const getCartPrice = (ingredientId, quantity) => {
  const item = props.ingredientShopItems.find(i => i.id === ingredientId)
  if (!item) return 0
  
  const basePrice = item.pricePerUnit * quantity
  if (quantity >= 50) {
    return Math.floor(basePrice * 0.8)
  }
  return basePrice
}

const getCartQuantity = (ingredientId) => {
  return props.purchaseCart[ingredientId] || 0
}

const getStock = (ingredientId) => {
  return props.totalInventory[ingredientId]?.total || 0
}

const hasExpiredStock = (ingredientId) => {
  return props.totalInventory[ingredientId]?.expired || false
}

const getItemTotal = (ingredientId) => {
  const quantity = getCartQuantity(ingredientId)
  return getCartPrice(ingredientId, quantity)
}

const adjustQuantity = (ingredientId, amount) => {
  emit('add-to-cart', ingredientId, amount)
}

const buyItem = (item) => {
  if (item.purchased) return
  if (props.coins < item.price) return
  emit('buy-item', item)
}

const handleCheckout = () => {
  if (props.coins < totalCartPrice.value) return
  emit('checkout-cart')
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
  width: 900px;
  max-height: 90vh;
  background-color: #ffe4c4;
  display: flex;
  flex-direction: column;
}

.shop-header {
  padding: 15px 20px;
  border-bottom: 3px solid #8b4513;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shop-title {
  font-size: 24px;
  font-weight: bold;
  text-align: center;
  color: #8b4513;
}

.day-info {
  text-align: center;
  font-size: 16px;
  color: #5d4037;
}

.day-info .day-number {
  font-size: 20px;
  color: #d2691e;
  font-weight: bold;
  margin: 0 5px;
}

.shop-header-info {
  display: flex;
  justify-content: center;
  gap: 30px;
}

.coins-info, .reputation-info {
  display: flex;
  align-items: center;
  gap: 6px;
}

.coin-icon, .reputation-icon {
  font-size: 22px;
}

.coins-amount, .reputation-amount {
  font-size: 20px;
  font-weight: bold;
}

.coins-amount {
  color: #daa520;
}

.reputation-amount {
  color: #ff9800;
}

.shop-content {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  display: flex;
  gap: 15px;
}

.shop-section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.equipment-section {
  max-width: 350px;
}

.ingredients-section {
  flex: 1;
}

.shop-subtitle {
  font-size: 16px;
  font-weight: bold;
  color: #5d4037;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid #d4a574;
}

.discount-hint {
  background-color: #fff3cd;
  border: 2px solid #ffc107;
  padding: 8px 12px;
  margin-bottom: 12px;
  border-radius: 4px;
  font-size: 13px;
  color: #856404;
}

.shop-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.shop-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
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
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #ffcc80;
  border: 3px solid #d4a574;
  border-radius: 8px;
}

.emoji-icon {
  font-size: 28px;
}

.item-info {
  flex: 1;
}

.item-name {
  font-size: 16px;
  font-weight: bold;
  color: #5d4037;
  margin-bottom: 3px;
}

.item-desc {
  font-size: 12px;
  color: #8d6e63;
}

.item-price {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  background-color: #fff3cd;
  border: 2px solid #ffc107;
  border-radius: 4px;
}

.item-price .coin-icon {
  font-size: 20px;
}

.price-amount {
  font-size: 18px;
  font-weight: bold;
  color: #856404;
}

.item-sold {
  padding: 8px 12px;
  background-color: #e0e0e0;
  border: 2px solid #9e9e9e;
  border-radius: 4px;
}

.sold-text {
  font-size: 14px;
  font-weight: bold;
  color: #757575;
}

.ingredients-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ingredient-category-header {
  padding: 6px 10px;
  background-color: #d4a574;
  border-radius: 4px;
}

.category-label {
  font-size: 14px;
  font-weight: bold;
  color: #fff;
}

.ingredient-items {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.ingredient-item {
  background-color: #fff8e7;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ingredient-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ingredient-emoji {
  font-size: 24px;
}

.ingredient-name {
  font-size: 15px;
  font-weight: bold;
  color: #5d4037;
}

.ingredient-stock {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ingredient-stock.has-expired {
  background-color: #ffebee;
  padding: 4px 8px;
  border-radius: 4px;
}

.stock-label {
  font-size: 13px;
  color: #666;
}

.expired-warning {
  font-size: 11px;
  color: #c62828;
  font-weight: bold;
}

.ingredient-price {
  padding: 4px 0;
}

.price-label {
  font-size: 13px;
  color: #8b4513;
  font-weight: bold;
}

.ingredient-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px;
  background-color: #fff;
  border: 1px solid #d4a574;
  border-radius: 4px;
}

.qty-btn {
  width: 32px;
  height: 28px;
  padding: 0;
  font-size: 12px;
  font-weight: bold;
  background-color: #e8f5e9;
  border-color: #4caf50;
  color: #2e7d32;
}

.qty-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.qty-display {
  min-width: 30px;
  text-align: center;
  font-size: 16px;
  font-weight: bold;
  color: #5d4037;
}

.ingredient-total {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding-top: 6px;
  border-top: 1px dashed #d4a574;
}

.total-label {
  font-size: 13px;
  color: #666;
}

.total-amount {
  font-size: 14px;
  font-weight: bold;
  color: #8b4513;
  display: flex;
  align-items: center;
  gap: 4px;
}

.total-amount.has-discount {
  color: #e65100;
}

.discount-tag {
  font-size: 11px;
  background-color: #ff5722;
  color: #fff;
  padding: 2px 6px;
  border-radius: 3px;
}

.cart-summary {
  margin-top: 15px;
  padding: 12px;
  background-color: #fff3cd;
  border: 2px solid #ffc107;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary-label {
  font-size: 15px;
  color: #856404;
}

.summary-value {
  font-size: 18px;
  font-weight: bold;
  color: #d32f2f;
}

.checkout-btn {
  padding: 10px 24px;
  font-size: 15px;
  font-weight: bold;
  background-color: #4caf50;
  color: #fff;
  border-color: #2e7d32;
}

.checkout-btn:hover:not(.disabled) {
  background-color: #66bb6a;
}

.checkout-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.shop-footer {
  padding: 15px 20px;
  border-top: 3px solid #8b4513;
  display: flex;
  justify-content: center;
}

.start-day-btn {
  padding: 12px 35px;
  font-size: 18px;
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
