<template>
  <div class="game-view">
    <StatusBar 
      :day-number="dayNumber" 
      :coins="coins"
      :reputation="reputation"
      :current-time="currentCustomer?.timeLeft"
      :max-time="currentCustomer?.maxTime || 30"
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
        :current-order="currentCustomer?.order"
        :cup-contents="cupContents"
        :can-serve="canServe"
        :inventory="totalInventory"
        :is-force-closed="isForceClosed"
        @add-ingredient="addIngredient"
        @remove-ingredient="removeIngredient"
        @serve-drink="serveDrink"
        @clear-cup="clearCup"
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
import { onMounted } from 'vue'
import StatusBar from '../components/StatusBar.vue'
import CustomerQueue from '../components/CustomerQueue.vue'
import Workstation from '../components/Workstation.vue'
import GameModal from '../components/GameModal.vue'
import ShopModal from '../components/ShopModal.vue'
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
} = useGameLogic()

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
