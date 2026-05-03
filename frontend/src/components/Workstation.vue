<template>
  <div class="workstation pixel-border">
    <div class="force-closed-overlay" v-if="isForceClosed">
      <div class="closed-message">
        <span class="closed-emoji">🚪</span>
        <span class="closed-text pixel-text">店铺已关闭</span>
        <span class="closed-reason pixel-text">所有茶底已售罄</span>
      </div>
    </div>
    
    <div class="workstation-layout">
      <div class="cup-area">
        <h4 class="area-title pixel-text">杯子</h4>
        <div class="cup-container">
          <div class="cup">
            <div class="cup-top"></div>
            <div class="cup-body">
              <div class="cup-liquid" v-if="cupLayers.length > 0" :class="{ 'has-tea': selectedTea }">
                <div 
                  v-for="(layer, index) in cupLayers" 
                  :key="layer.id + '-' + index"
                  class="liquid-layer"
                  :class="layer.type"
                  :id="layer.id"
                  :style="{ bottom: layer.bottom + 'px' }"
                >
                  <span class="topping-emoji" v-if="layer.type === 'topping'">
                    {{ getToppingEmoji(layer.id) }}
                  </span>
                </div>
              </div>
              <div v-else class="cup-empty">
                <span class="empty-text pixel-text">空杯</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="cup-contents-list" v-if="cupContents.length > 0">
          <div class="contents-item" v-for="(item, index) in cupContents" :key="item.id + '-' + index">
            <span class="item-emoji">{{ getItemEmoji(item) }}</span>
            <span class="item-name pixel-text">{{ item.name }}</span>
            <button 
              class="remove-btn pixel-btn"
              @click="removeItem(item, index)"
            >
              ✕
            </button>
          </div>
        </div>
        
        <div class="action-buttons">
          <button 
            class="action-btn pixel-btn"
            @click="handleClearCup"
            :disabled="cupContents.length === 0"
          >
            清空杯子
          </button>
          <button 
            class="action-btn pixel-btn serve-btn"
            @click="$emit('serve-drink')"
            :disabled="!canServe"
            :class="{ 'highlight': canServe }"
          >
            出杯 🍵
          </button>
        </div>
      </div>
      
      <div class="ingredients-area">
        <h4 class="area-title pixel-text">配料区</h4>
        
        <div class="ingredient-category">
          <h5 class="category-title pixel-text">🍵 茶底</h5>
          <div class="ingredient-grid">
            <div 
              v-for="ing in teaIngredients" 
              :key="ing.id"
              class="ingredient-item pixel-border tea-item"
              :class="{ 
                'selected': selectedTea?.id === ing.id,
                'out-of-stock': getStock(ing.id) <= 0,
                'has-expired': hasExpired(ing.id),
                [ing.id]: true
              }"
              @click="selectTea(ing)"
            >
              <span class="tea-color-indicator" :class="ing.id"></span>
              <span class="ingredient-name pixel-text">{{ ing.name }}</span>
              <span class="stock-badge pixel-text" :class="getStockClass(ing.id)">
                {{ getStock(ing.id) }}
              </span>
              <span class="expired-badge" v-if="hasExpired(ing.id)">⚠️</span>
            </div>
          </div>
        </div>
        
        <div class="ingredient-category">
          <h5 class="category-title pixel-text">🧋 配料</h5>
          <div class="ingredient-grid">
            <div 
              v-for="ing in toppingIngredients" 
              :key="ing.id"
              class="ingredient-item pixel-border topping-item"
              :class="[
                ing.id, 
                { 
                  'selected': isToppingSelected(ing.id),
                  'out-of-stock': getStock(ing.id) <= 0,
                  'has-expired': hasExpired(ing.id)
                }
              ]"
              @click="toggleTopping(ing)"
            >
              <span class="topping-emoji">{{ getToppingEmoji(ing.id) }}</span>
              <span class="ingredient-name pixel-text topping-label">{{ ing.name }}</span>
              <span class="stock-badge pixel-text" :class="getStockClass(ing.id)">
                {{ getStock(ing.id) }}
              </span>
              <span class="expired-badge" v-if="hasExpired(ing.id)">⚠️</span>
            </div>
          </div>
        </div>
        
        <div class="ingredient-category">
          <h5 class="category-title pixel-text">🧊 冰度</h5>
          <div class="ingredient-grid">
            <div 
              v-for="ing in iceIngredients" 
              :key="ing.id"
              class="ingredient-item pixel-border ice-item"
              :class="{ 'selected': selectedIce?.id === ing.id }"
              @click="selectIce(ing)"
            >
              <span class="ingredient-icon">🧊</span>
              <span class="ingredient-name pixel-text">{{ ing.name }}</span>
            </div>
          </div>
        </div>
        
        <div class="ingredient-category">
          <h5 class="category-title pixel-text">🍬 糖度</h5>
          <div class="ingredient-grid">
            <div 
              v-for="ing in sugarIngredients" 
              :key="ing.id"
              class="ingredient-item pixel-border sugar-item"
              :class="{ 'selected': selectedSugar?.id === ing.id }"
              @click="selectSugar(ing)"
            >
              <span class="ingredient-icon">🍬</span>
              <span class="ingredient-name pixel-text">{{ ing.name }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="order-preview" v-if="currentOrder">
        <h4 class="area-title pixel-text">当前订单</h4>
        <div class="order-card pixel-border">
          <div class="order-item">
            <span class="order-label pixel-text">茶底:</span>
            <span class="order-value pixel-text">{{ currentOrder.tea?.name || '-' }}</span>
            <span 
              class="check-icon"
              :class="{ 'correct': hasCorrectTea }"
            >
              {{ hasCorrectTea ? '✓' : '○' }}
            </span>
          </div>
          
          <div class="order-item" v-if="currentOrder.toppings?.length > 0">
            <span class="order-label pixel-text">配料:</span>
            <span class="order-value pixel-text">
              {{ currentOrder.toppings?.map(t => t.name).join('、') || '-' }}
            </span>
            <span 
              class="check-icon"
              :class="{ 'correct': hasCorrectToppings }"
            >
              {{ hasCorrectToppings ? '✓' : '○' }}
            </span>
          </div>
          
          <div class="order-item" v-if="currentOrder.ice">
            <span class="order-label pixel-text">冰度:</span>
            <span class="order-value pixel-text">{{ currentOrder.ice?.name || '-' }}</span>
            <span 
              class="check-icon"
              :class="{ 'correct': hasCorrectIce }"
            >
              {{ hasCorrectIce ? '✓' : '○' }}
            </span>
          </div>
          
          <div class="order-item" v-if="currentOrder.sugar">
            <span class="order-label pixel-text">糖度:</span>
            <span class="order-value pixel-text">{{ currentOrder.sugar?.name || '-' }}</span>
            <span 
              class="check-icon"
              :class="{ 'correct': hasCorrectSugar }"
            >
              {{ hasCorrectSugar ? '✓' : '○' }}
            </span>
          </div>
          
          <div class="order-reward-info">
            <span class="coin-icon">💰</span>
            <span class="reward-text pixel-text">完成奖励: +{{ currentOrder.reward }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  ingredients: {
    type: Array,
    required: true,
  },
  currentOrder: {
    type: Object,
    default: null,
  },
  cupContents: {
    type: Array,
    default: () => [],
  },
  canServe: {
    type: Boolean,
    default: false,
  },
  inventory: {
    type: Object,
    default: () => ({}),
  },
  isForceClosed: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['add-ingredient', 'remove-ingredient', 'serve-drink', 'clear-cup'])

const selectedTea = ref(null)
const selectedToppings = ref([])
const selectedIce = ref(null)
const selectedSugar = ref(null)

watch(
  () => props.cupContents,
  (newVal) => {
    selectedTea.value = newVal.find(item => item.type === 'tea') || null
    selectedToppings.value = newVal.filter(item => item.type === 'topping')
    selectedIce.value = newVal.find(item => item.type === 'ice') || null
    selectedSugar.value = newVal.find(item => item.type === 'sugar') || null
  },
  { immediate: true, deep: true }
)

const teaIngredients = computed(() => 
  props.ingredients.filter(ing => ing.type === 'tea')
)

const toppingIngredients = computed(() => 
  props.ingredients.filter(ing => ing.type === 'topping')
)

const iceIngredients = computed(() => 
  props.ingredients.filter(ing => ing.type === 'ice')
)

const sugarIngredients = computed(() => 
  props.ingredients.filter(ing => ing.type === 'sugar')
)

const getStock = (ingredientId) => {
  return props.inventory[ingredientId]?.total || 0
}

const hasExpired = (ingredientId) => {
  return props.inventory[ingredientId]?.expired || false
}

const getStockClass = (ingredientId) => {
  const stock = getStock(ingredientId)
  if (stock <= 0) return 'empty'
  if (stock < 20) return 'low'
  return 'normal'
}

const cupLayers = computed(() => {
  const layers = []
  let bottomPosition = 5
  
  if (selectedTea.value) {
    layers.push({ 
      type: 'tea', 
      id: selectedTea.value.id,
      bottom: bottomPosition
    })
    bottomPosition += 25
  }
  
  selectedToppings.value.forEach((t) => {
    layers.push({ 
      type: 'topping', 
      id: t.id,
      bottom: bottomPosition
    })
    bottomPosition += 18
  })
  
  return layers
})

const hasCorrectTea = computed(() => {
  if (!props.currentOrder?.tea) return false
  return selectedTea.value?.id === props.currentOrder.tea.id
})

const hasCorrectToppings = computed(() => {
  if (!props.currentOrder?.toppings || props.currentOrder.toppings.length === 0) {
    return selectedToppings.value.length === 0
  }
  
  const orderToppingIds = props.currentOrder.toppings.map(t => t.id).sort()
  const selectedToppingIds = selectedToppings.value.map(t => t.id).sort()
  
  if (orderToppingIds.length !== selectedToppingIds.length) return false
  
  return orderToppingIds.every((id, index) => id === selectedToppingIds[index])
})

const hasCorrectIce = computed(() => {
  if (!props.currentOrder?.ice) return !selectedIce.value
  return selectedIce.value?.id === props.currentOrder.ice.id
})

const hasCorrectSugar = computed(() => {
  if (!props.currentOrder?.sugar) return !selectedSugar.value
  return selectedSugar.value?.id === props.currentOrder.sugar.id
})

const selectTea = (tea) => {
  if (getStock(tea.id) <= 0) {
    return
  }
  
  if (selectedTea.value?.id === tea.id) {
    removeTea()
    return
  }
  
  if (selectedTea.value) {
    removeTea()
  }
  
  selectedTea.value = { ...tea }
  emit('add-ingredient', { ...tea })
}

const removeTea = () => {
  if (!selectedTea.value) return
  
  const teaIndex = props.cupContents.findIndex(item => 
    item.type === 'tea' && item.id === selectedTea.value.id
  )
  
  if (teaIndex !== -1) {
    emit('remove-ingredient', teaIndex)
  }
  selectedTea.value = null
}

const toggleTopping = (topping) => {
  if (getStock(topping.id) <= 0) {
    return
  }
  
  const existingIndex = selectedToppings.value.findIndex(t => t.id === topping.id)
  
  if (existingIndex !== -1) {
    const cupIndex = props.cupContents.findIndex(item => 
      item.type === 'topping' && item.id === topping.id
    )
    if (cupIndex !== -1) {
      emit('remove-ingredient', cupIndex)
    }
  } else {
    selectedToppings.value.push({ ...topping })
    emit('add-ingredient', { ...topping })
  }
}

const isToppingSelected = (id) => {
  return selectedToppings.value.some(t => t.id === id)
}

const selectIce = (ice) => {
  if (selectedIce.value?.id === ice.id) {
    removeIce()
    return
  }
  
  if (selectedIce.value) {
    removeIce()
  }
  
  selectedIce.value = { ...ice }
  emit('add-ingredient', { ...ice })
}

const removeIce = () => {
  if (!selectedIce.value) return
  
  const iceIndex = props.cupContents.findIndex(item => 
    item.type === 'ice' && item.id === selectedIce.value.id
  )
  
  if (iceIndex !== -1) {
    emit('remove-ingredient', iceIndex)
  }
  selectedIce.value = null
}

const selectSugar = (sugar) => {
  if (selectedSugar.value?.id === sugar.id) {
    removeSugar()
    return
  }
  
  if (selectedSugar.value) {
    removeSugar()
  }
  
  selectedSugar.value = { ...sugar }
  emit('add-ingredient', { ...sugar })
}

const removeSugar = () => {
  if (!selectedSugar.value) return
  
  const sugarIndex = props.cupContents.findIndex(item => 
    item.type === 'sugar' && item.id === selectedSugar.value.id
  )
  
  if (sugarIndex !== -1) {
    emit('remove-ingredient', sugarIndex)
  }
  selectedSugar.value = null
}

const removeItem = (item, index) => {
  emit('remove-ingredient', index)
}

const handleClearCup = () => {
  selectedTea.value = null
  selectedToppings.value = []
  selectedIce.value = null
  selectedSugar.value = null
  emit('clear-cup')
}

const getToppingEmoji = (id) => {
  const emojis = {
    'pearl': '⚫',
    'coconut': '🟡',
    'grass-jelly': '🟤',
    'pudding': '🟠',
    'taro': '🟣',
  }
  return emojis[id] || '🧋'
}

const getItemEmoji = (item) => {
  if (item.type === 'topping') {
    return getToppingEmoji(item.id)
  }
  const icons = {
    'tea': '🍵',
    'ice': '🧊',
    'sugar': '🍬',
  }
  return icons[item.type] || '🥤'
}
</script>

<style scoped>
.workstation {
  flex: 1;
  background-color: #ffe4c4;
  padding: 15px;
  overflow: hidden;
  position: relative;
}

.force-closed-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
}

.closed-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 30px 50px;
  background-color: #ffe4c4;
  border: 4px solid #8b4513;
  border-radius: 8px;
}

.closed-emoji {
  font-size: 48px;
}

.closed-text {
  font-size: 24px;
  font-weight: bold;
  color: #c62828;
}

.closed-reason {
  font-size: 16px;
  color: #5d4037;
}

.workstation-layout {
  display: flex;
  height: 100%;
  gap: 20px;
}

.cup-area {
  width: 250px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.area-title {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
}

.cup-container {
  width: 180px;
  height: 250px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff8e7;
  border: 3px solid #d4a574;
  transition: all 0.2s;
}

.cup {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.cup-top {
  width: 120px;
  height: 15px;
  background-color: #d4a574;
  border: 3px solid #8b4513;
  border-bottom: none;
}

.cup-body {
  width: 100px;
  height: 160px;
  background-color: rgba(255, 255, 255, 0.3);
  border: 3px solid #8b4513;
  border-top: none;
  position: relative;
  overflow: hidden;
}

.cup-liquid {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
}

.cup-liquid.has-tea::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40px;
  background-size: 10px 10px;
  z-index: 0;
}

.liquid-layer {
  position: absolute;
  left: 5px;
  right: 5px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 2px;
  transition: all 0.3s ease;
  z-index: 1;
}

.liquid-layer.topping {
  height: 14px;
}

.topping-emoji {
  font-size: 12px;
}

.cup-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.empty-text {
  color: #d4a574;
  opacity: 0.5;
}

.cup-contents-list {
  width: 100%;
  max-height: 150px;
  overflow-y: auto;
  background-color: #fff8e7;
  border: 2px solid #d4a574;
  padding: 10px;
}

.contents-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px;
  margin-bottom: 5px;
  background-color: #fff;
  border: 1px solid #d4a574;
}

.item-emoji {
  font-size: 18px;
}

.item-name {
  flex: 1;
  font-size: 14px;
}

.remove-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.action-btn {
  width: 100%;
  padding: 12px;
  font-size: 16px;
  font-weight: bold;
}

.serve-btn.highlight {
  background-color: #4caf50;
  color: #fff;
  animation: pulse 1s infinite;
}

.ingredients-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 15px;
  overflow-y: auto;
  padding-right: 10px;
}

.ingredient-category {
  background-color: #fff8e7;
  border: 2px solid #d4a574;
  padding: 10px;
}

.category-title {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 10px;
  color: #8b4513;
}

.ingredient-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 10px;
}

.ingredient-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 10px;
  background-color: #fff;
  cursor: pointer;
  transition: all 0.15s ease;
  position: relative;
  overflow: hidden;
  user-select: none;
}

.ingredient-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    linear-gradient(45deg, rgba(255,255,255,0.1) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(255,255,255,0.1) 25%, transparent 25%);
  background-size: 8px 8px;
  pointer-events: none;
}

.ingredient-item:hover:not(.out-of-stock) {
  background-color: #fff3cd;
  transform: translateY(-2px);
  box-shadow: 
    0 4px 0 rgba(139, 69, 19, 0.3),
    0 6px 12px rgba(139, 69, 19, 0.15);
}

.ingredient-item:active {
  transform: translateY(0) scale(0.98);
}

.ingredient-item.selected {
  background-color: #c8e6c9;
  border-color: #4caf50;
  box-shadow: 
    0 0 0 3px rgba(76, 175, 80, 0.3),
    inset 0 0 10px rgba(76, 175, 80, 0.2);
}

.ingredient-item.selected:hover {
  background-color: #a5d6a7;
}

.ingredient-item.out-of-stock {
  opacity: 0.4;
  cursor: not-allowed;
  filter: grayscale(1);
}

.ingredient-item.out-of-stock::after {
  content: '售罄';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-15deg);
  font-size: 14px;
  font-weight: bold;
  color: #c62828;
  background-color: rgba(255, 255, 255, 0.9);
  padding: 4px 12px;
  border: 2px solid #c62828;
  z-index: 10;
}

.ingredient-item.has-expired {
  box-shadow: 0 0 8px rgba(244, 67, 54, 0.5);
}

.tea-color-indicator {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid rgba(0, 0, 0, 0.2);
}

.tea-color-indicator.black-tea {
  background: radial-gradient(circle at 30% 30%, #8b4513 0%, #5d4037 50%, #3e2723 100%);
}

.tea-color-indicator.green-tea {
  background: radial-gradient(circle at 30% 30%, #81c784 0%, #4caf50 50%, #2e7d32 100%);
}

.tea-color-indicator.milk-tea {
  background: radial-gradient(circle at 30% 30%, #d7ccc8 0%, #a1887f 50%, #795548 100%);
}

.ingredient-icon {
  font-size: 28px;
  filter: drop-shadow(2px 2px 0 rgba(0,0,0,0.2));
  transition: all 0.2s ease;
}

.ingredient-name {
  font-size: 12px;
  font-weight: bold;
  text-align: center;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.8);
  position: relative;
  z-index: 1;
}

.topping-label {
  font-size: 14px;
}

.topping-emoji {
  font-size: 24px;
}

.stock-badge {
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 11px;
  font-weight: bold;
  padding: 2px 6px;
  border-radius: 3px;
  z-index: 5;
}

.stock-badge.normal {
  background-color: #4caf50;
  color: #fff;
}

.stock-badge.low {
  background-color: #ff9800;
  color: #fff;
}

.stock-badge.empty {
  background-color: #f44336;
  color: #fff;
}

.expired-badge {
  position: absolute;
  top: 4px;
  left: 4px;
  font-size: 14px;
  z-index: 5;
}

.topping-item.pearl {
  background-color: #424242;
  border-color: #212121;
}

.topping-item.pearl::before {
  background-image: 
    radial-gradient(circle at 30% 30%, #616161 20%, #424242 60%);
}

.topping-item.pearl:hover:not(.out-of-stock) {
  background-color: #616161;
}

.topping-item.pearl.selected {
  background-color: #2e7d32;
  border-color: #1b5e20;
}

.topping-item.pearl .topping-label {
  color: #fff;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.5);
}

.topping-item.coconut {
  background-color: #fff9c4;
  border-color: #fdd835;
}

.topping-item.coconut::before {
  background-image: 
    radial-gradient(circle at 30% 30%, #fffde7 20%, #fff9c4 60%);
}

.topping-item.coconut:hover:not(.out-of-stock) {
  background-color: #fff59d;
}

.topping-item.coconut.selected {
  background-color: #c8e6c9;
  border-color: #4caf50;
}

.topping-item.coconut .topping-label {
  color: #f57f17;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.8);
}

.topping-item.grass-jelly {
  background-color: #5d4037;
  border-color: #3e2723;
}

.topping-item.grass-jelly::before {
  background-image: 
    radial-gradient(circle at 30% 30%, #795548 20%, #5d4037 60%);
}

.topping-item.grass-jelly:hover:not(.out-of-stock) {
  background-color: #795548;
}

.topping-item.grass-jelly.selected {
  background-color: #2e7d32;
  border-color: #1b5e20;
}

.topping-item.grass-jelly .topping-label {
  color: #fff;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.5);
}

.topping-item.pudding {
  background-color: #ffcc80;
  border-color: #ffb74d;
}

.topping-item.pudding::before {
  background-image: 
    radial-gradient(circle at 30% 30%, #ffdb9b 20%, #ffcc80 60%);
}

.topping-item.pudding:hover:not(.out-of-stock) {
  background-color: #ffd59a;
}

.topping-item.pudding.selected {
  background-color: #c8e6c9;
  border-color: #4caf50;
}

.topping-item.pudding .topping-label {
  color: #e65100;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.8);
}

.topping-item.taro {
  background-color: #ce93d8;
  border-color: #ba68c8;
}

.topping-item.taro::before {
  background-image: 
    radial-gradient(circle at 30% 30%, #e1bee7 20%, #ce93d8 60%);
}

.topping-item.taro:hover:not(.out-of-stock) {
  background-color: #d6a7de;
}

.topping-item.taro.selected {
  background-color: #c8e6c9;
  border-color: #4caf50;
}

.topping-item.taro .topping-label {
  color: #4a148c;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.8);
}

.order-preview {
  width: 220px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.order-card {
  background-color: #fff8e7;
  padding: 15px;
}

.order-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding: 5px;
  background-color: #fff;
  border: 1px solid #d4a574;
}

.order-label {
  font-size: 14px;
  font-weight: bold;
  color: #8b4513;
  min-width: 40px;
}

.order-value {
  flex: 1;
  font-size: 14px;
}

.check-icon {
  font-size: 16px;
  color: #999;
}

.check-icon.correct {
  color: #4caf50;
  font-weight: bold;
}

.order-reward-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 15px;
  padding: 10px;
  background-color: #fff3cd;
  border: 2px solid #ffc107;
}

.reward-text {
  font-size: 14px;
  font-weight: bold;
  color: #856404;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}

.ingredients-area::-webkit-scrollbar {
  width: 8px;
}

.ingredients-area::-webkit-scrollbar-track {
  background: #f5e6d3;
}

.ingredients-area::-webkit-scrollbar-thumb {
  background: #d4a574;
  border-radius: 4px;
}

.liquid-layer[id="black-tea"] {
  background-color: #8b4513;
  height: 35px;
  background-image: 
    radial-gradient(circle, rgba(139, 69, 19, 0.8) 20%, rgba(60, 30, 10, 0.9) 100%);
}

.liquid-layer[id="green-tea"] {
  background-color: #4caf50;
  height: 35px;
  background-image: 
    radial-gradient(circle, rgba(76, 175, 80, 0.8) 20%, rgba(27, 94, 32, 0.9) 100%);
}

.liquid-layer[id="milk-tea"] {
  background-color: #d7ccc8;
  height: 35px;
  background-image: 
    radial-gradient(circle, rgba(215, 204, 200, 0.9) 20%, rgba(121, 85, 72, 0.8) 100%);
}

.liquid-layer[id="pearl"] {
  background-color: #212121;
  background-image: 
    radial-gradient(circle at 30% 30%, #424242 0%, #212121 50%, #000 100%);
  box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.5);
}

.liquid-layer[id="coconut"] {
  background-color: #fff9c4;
  background-image: 
    radial-gradient(circle at 30% 30%, #fffde7 0%, #fff9c4 50%, #fdd835 100%);
  box-shadow: inset 0 0 8px rgba(255, 235, 59, 0.5);
}

.liquid-layer[id="grass-jelly"] {
  background-color: #3e2723;
  background-image: 
    radial-gradient(circle at 30% 30%, #5d4037 0%, #3e2723 50%, #1b0000 100%);
  box-shadow: inset 0 0 8px rgba(62, 39, 35, 0.8);
}

.liquid-layer[id="pudding"] {
  background-color: #ffcc80;
  background-image: 
    radial-gradient(circle at 30% 30%, #ffdb9b 0%, #ffcc80 50%, #ffb74d 100%);
  box-shadow: inset 0 0 8px rgba(255, 183, 77, 0.6);
}

.liquid-layer[id="taro"] {
  background-color: #ce93d8;
  background-image: 
    radial-gradient(circle at 30% 30%, #e1bee7 0%, #ce93d8 50%, #ba68c8 100%);
  box-shadow: inset 0 0 8px rgba(186, 104, 200, 0.6);
}
</style>
