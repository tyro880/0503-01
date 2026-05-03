<template>
  <div class="game-view">
    <StatusBar 
      :day-number="dayNumber" 
      :coins="coins"
      :reputation="reputation"
      :current-time="displayTime"
      :max-time="displayMaxTime"
      :current-event="currentEvent"
      :orders-completed="dailyOrdersCompleted"
      :orders-target="dailyOrdersTarget"
    />
    
    <div class="game-content">
      <CustomerQueue 
        :customers="customers"
        :current-customer="currentCustomer"
      />
      
      <Workstation 
        :ingredients="availableIngredients"
        :current-order="displayOrder"
        :cup-contents="cupContents"
        :can-serve="canServe"
        :inventory="totalInventory"
        :is-force-closed="isForceClosed"
        :is-delivery-mode="isDeliveryMode"
        @add-ingredient="addIngredient"
        @remove-ingredient="removeIngredient"
        @serve-drink="handleServeDrink"
        @clear-cup="clearCup"
      />
      
      <DeliveryPanel
        :delivery-orders="deliveryOrders"
        :current-delivery-order="currentDeliveryOrder"
        :is-delivery-mode="isDeliveryMode"
        :is-delivery-rush="isDeliveryRush"
        :rush-time-remaining="rushTimeRemaining"
        :is-gold-merchant="isGoldMerchant"
        :is-bad-review-warning="isBadReviewWarning"
        :bad-review-warning-details="badReviewWarningDetails"
        @switch-mode="handleSwitchMode"
        @select-delivery="handleSelectDelivery"
        @fulfill-note="handleFulfillNote"
      />
    </div>
    
    <GameModal 
      v-if="showModal"
      :type="modalType"
      :message="modalMessage"
      @close="closeModal"
    />
    
    <ShopModal
      v-if="showShop"
      :day-number="dayNumber"
      :coins="coins"
      :reputation="reputation"
      :shop-items="shopItems"
      :ingredient-shop-items="ingredientShopItems"
      :purchase-cart="purchaseCart"
      :total-inventory="totalInventory"
      @buy-item="buyShopItem"
      @add-to-cart="addToCart"
      @checkout-cart="checkoutCart"
      @start-next-day="startNextDay"
    />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import StatusBar from '../components/StatusBar.vue'
import CustomerQueue from '../components/CustomerQueue.vue'
import Workstation from '../components/Workstation.vue'
import GameModal from '../components/GameModal.vue'
import ShopModal from '../components/ShopModal.vue'
import DeliveryPanel from '../components/DeliveryPanel.vue'
import { useGameLogic } from '../composables/useGameLogic'

const { 
  dayNumber, 
  coins, 
  customers, 
  currentCustomer,
  unlockedIngredients,
  availableIngredients,
  cupContents,
  canServe,
  showModal,
  modalType,
  modalMessage,
  showShop,
  shopItems,
  ingredientShopItems,
  currentEvent,
  dailyOrdersCompleted,
  dailyOrdersTarget,
  reputation,
  totalInventory,
  purchaseCart,
  isForceClosed,
  // 外卖相关
  deliveryOrders,
  currentDeliveryOrder,
  isDeliveryMode,
  isDeliveryRush,
  rushTimeRemaining,
  isGoldMerchant,
  isBadReviewWarning,
  badReviewWarningDetails,
  // 函数
  initGame,
  addIngredient,
  removeIngredient,
  clearCup,
  serveDrink,
  closeModal,
  buyShopItem,
  addToCart,
  checkoutCart,
  startNextDay,
  switchToDeliveryMode,
  fulfillDeliveryNote,
} = useGameLogic()

// 计算显示的订单（堂食或外卖）
const displayOrder = computed(() => {
  if (isDeliveryMode.value && currentDeliveryOrder.value) {
    return currentDeliveryOrder.value.order
  }
  return currentCustomer.value?.order || null
})

// 计算显示的计时器
const displayTime = computed(() => {
  if (isDeliveryMode.value && currentDeliveryOrder.value) {
    return currentDeliveryOrder.value.timeLeft
  }
  return currentCustomer.value?.timeLeft
})

const displayMaxTime = computed(() => {
  if (isDeliveryMode.value && currentDeliveryOrder.value) {
    return currentDeliveryOrder.value.maxTime
  }
  return currentCustomer.value?.maxTime || 30
})

// 处理模式切换
const handleSwitchMode = () => {
  if (isDeliveryMode.value) {
    // 从外卖模式切换回堂食
    switchToDeliveryMode()  // 不传参数表示切换回堂食
  } else {
    // 从堂食切换到外卖
    switchToDeliveryMode()
  }
}

// 处理选择外卖订单
const handleSelectDelivery = (order) => {
  switchToDeliveryMode(order)
}

// 处理满足备注
const handleFulfillNote = () => {
  fulfillDeliveryNote()
}

// 处理出餐
const handleServeDrink = () => {
  serveDrink()
}

onMounted(() => {
  initGame()
})
</script>

<style scoped>
.game-view {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #ffecd2 0%, #fcb69f 100%);
}

.game-content {
  flex: 1;
  display: flex;
  padding: 20px;
  gap: 20px;
  overflow: hidden;
}
</style>
