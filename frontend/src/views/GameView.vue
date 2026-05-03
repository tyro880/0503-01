<template>
  <div class="game-view">
    <StatusBar 
      :day-number="dayNumber" 
      :coins="coins"
      :current-time="currentCustomer?.timeLeft"
      :max-time="30"
    />
    
    <div class="game-content">
      <CustomerQueue 
        :customers="customers"
        :current-customer="currentCustomer"
      />
      
      <Workstation 
        :ingredients="unlockedIngredients"
        :current-order="currentCustomer?.order"
        :cup-contents="cupContents"
        @add-ingredient="addIngredient"
        @remove-ingredient="removeIngredient"
        @serve-drink="serveDrink"
        @clear-cup="clearCup"
        :can-serve="canServe"
      />
    </div>
    
    <GameModal 
      v-if="showModal"
      :type="modalType"
      :message="modalMessage"
      @close="closeModal"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import StatusBar from '../components/StatusBar.vue'
import CustomerQueue from '../components/CustomerQueue.vue'
import Workstation from '../components/Workstation.vue'
import GameModal from '../components/GameModal.vue'
import { useGameLogic } from '../composables/useGameLogic'

const { 
  dayNumber, 
  coins, 
  customers, 
  currentCustomer,
  unlockedIngredients,
  cupContents,
  canServe,
  showModal,
  modalType,
  modalMessage,
  initGame,
  addIngredient,
  removeIngredient,
  clearCup,
  serveDrink,
  closeModal,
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
