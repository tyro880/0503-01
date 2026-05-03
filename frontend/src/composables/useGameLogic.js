import { ref, computed, onUnmounted } from 'vue'
import axios from 'axios'

const API_BASE = '/api'

export function useGameLogic() {
  const dayNumber = ref(1)
  const coins = ref(0)
  const unlockedIngredients = ref([])
  
  const customers = ref([])
  const currentCustomer = ref(null)
  const cupContents = ref([])
  
  const showModal = ref(false)
  const modalType = ref('success')
  const modalMessage = ref('')
  
  let timerInterval = null
  let customerIdCounter = 0

  const canServe = computed(() => {
    if (!currentCustomer.value || !currentCustomer.value.order) return false
    if (cupContents.value.length === 0) return false
    
    const hasTea = cupContents.value.some(item => item.type === 'tea')
    if (!hasTea) return false
    
    return true
  })

  const initGame = async () => {
    try {
      const response = await axios.get(`${API_BASE}/game/init`)
      if (response.data.success) {
        dayNumber.value = response.data.data.dayNumber
        coins.value = response.data.data.coins
        unlockedIngredients.value = response.data.data.ingredients.filter(ing => ing.unlocked)
        
        generateInitialCustomers()
        startNextCustomer()
      }
    } catch (error) {
      console.error('Failed to initialize game:', error)
      initMockData()
    }
  }

  const initMockData = () => {
    dayNumber.value = 1
    coins.value = 100
    unlockedIngredients.value = [
      { id: 'black-tea', name: '红茶', type: 'tea', unlocked: true, order: 1 },
      { id: 'green-tea', name: '绿茶', type: 'tea', unlocked: true, order: 2 },
      { id: 'milk-tea', name: '奶茶', type: 'tea', unlocked: true, order: 3 },
      { id: 'pearl', name: '珍珠', type: 'topping', unlocked: true, order: 1 },
      { id: 'coconut', name: '椰果', type: 'topping', unlocked: true, order: 2 },
      { id: 'grass-jelly', name: '仙草', type: 'topping', unlocked: true, order: 3 },
      { id: 'no-ice', name: '去冰', type: 'ice', unlocked: true, order: 1 },
      { id: 'less-ice', name: '少冰', type: 'ice', unlocked: true, order: 2 },
      { id: 'normal-ice', name: '正常冰', type: 'ice', unlocked: true, order: 3 },
      { id: 'no-sugar', name: '无糖', type: 'sugar', unlocked: true, order: 1 },
      { id: 'less-sugar', name: '少糖', type: 'sugar', unlocked: true, order: 2 },
      { id: 'normal-sugar', name: '正常糖', type: 'sugar', unlocked: true, order: 3 },
    ]
    
    generateInitialCustomers()
    startNextCustomer()
  }

  const generateInitialCustomers = () => {
    for (let i = 0; i < 3; i++) {
      customers.value.push(createCustomer())
    }
  }

  const createCustomer = () => {
    customerIdCounter++
    
    const teas = unlockedIngredients.value.filter(ing => ing.type === 'tea')
    const toppings = unlockedIngredients.value.filter(ing => ing.type === 'topping')
    const ices = unlockedIngredients.value.filter(ing => ing.type === 'ice')
    const sugars = unlockedIngredients.value.filter(ing => ing.type === 'sugar')
    
    const selectedTea = teas[Math.floor(Math.random() * teas.length)]
    
    const selectedToppings = []
    const numToppings = Math.floor(Math.random() * 3)
    for (let i = 0; i < numToppings; i++) {
      const topping = toppings[Math.floor(Math.random() * toppings.length)]
      if (!selectedToppings.find(t => t.id === topping.id)) {
        selectedToppings.push({ ...topping })
      }
    }
    
    const selectedIce = ices.length > 0 ? ices[Math.floor(Math.random() * ices.length)] : null
    const selectedSugar = sugars.length > 0 ? sugars[Math.floor(Math.random() * sugars.length)] : null
    
    const baseReward = 10
    const toppingBonus = selectedToppings.length * 5
    
    return {
      id: customerIdCounter,
      mood: 'happy',
      timeLeft: 30,
      maxTime: 30,
      order: {
        tea: { ...selectedTea },
        toppings: selectedToppings,
        ice: selectedIce ? { ...selectedIce } : null,
        sugar: selectedSugar ? { ...selectedSugar } : null,
        reward: baseReward + toppingBonus,
      },
    }
  }

  const startNextCustomer = () => {
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    if (customers.value.length === 0) {
      customers.value.push(createCustomer())
    }
    
    currentCustomer.value = customers.value[0]
    currentCustomer.value.timeLeft = 30
    currentCustomer.value.mood = 'happy'
    
    cupContents.value = []
    
    startTimer()
  }

  const startTimer = () => {
    if (timerInterval) {
      clearInterval(timerInterval)
    }
    
    timerInterval = setInterval(() => {
      if (currentCustomer.value) {
        currentCustomer.value.timeLeft--
        
        if (currentCustomer.value.timeLeft <= 20 && currentCustomer.value.timeLeft > 10) {
          currentCustomer.value.mood = 'neutral'
        } else if (currentCustomer.value.timeLeft <= 10) {
          currentCustomer.value.mood = 'angry'
        }
        
        if (currentCustomer.value.timeLeft <= 0) {
          handleCustomerTimeout()
        }
      }
    }, 1000)
  }

  const handleCustomerTimeout = () => {
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    if (currentCustomer.value) {
      currentCustomer.value.mood = 'leaving'
      
      showModalMessage('error', `顾客生气离开了！超时未完成订单。金币 -5`)
      
      const penalty = 5
      coins.value = Math.max(0, coins.value - penalty)
      
      recordRevenue(false, -penalty)
      
      setTimeout(() => {
        removeCurrentCustomer()
        startNextCustomer()
      }, 2000)
    }
  }

  const addIngredient = (ingredient) => {
    if (!ingredient) return
    
    if (ingredient.type === 'tea') {
      const existingTea = cupContents.value.find(item => item.type === 'tea')
      if (existingTea) {
        showModalMessage('warning', '杯子里已经有茶底了！')
        return
      }
    }
    
    if (ingredient.type === 'ice') {
      const existingIce = cupContents.value.find(item => item.type === 'ice')
      if (existingIce) {
        showModalMessage('warning', '冰度已经选好了！')
        return
      }
    }
    
    if (ingredient.type === 'sugar') {
      const existingSugar = cupContents.value.find(item => item.type === 'sugar')
      if (existingSugar) {
        showModalMessage('warning', '糖度已经选好了！')
        return
      }
    }
    
    if (ingredient.type === 'topping') {
      const existingTopping = cupContents.value.find(
        item => item.type === 'topping' && item.id === ingredient.id
      )
      if (existingTopping) {
        showModalMessage('warning', '这个配料已经加过了！')
        return
      }
    }
    
    cupContents.value.push({ ...ingredient })
  }

  const removeIngredient = (index) => {
    if (index >= 0 && index < cupContents.value.length) {
      cupContents.value.splice(index, 1)
    }
  }

  const clearCup = () => {
    cupContents.value = []
  }

  const serveDrink = () => {
    if (!currentCustomer.value || !currentCustomer.value.order) return
    if (!canServe.value) return
    
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    const order = currentCustomer.value.order
    const isCorrect = checkOrder(order)
    
    if (isCorrect) {
      const reward = order.reward
      coins.value += reward
      
      showModalMessage('success', `订单完成！获得 ${reward} 金币 🎉`)
      
      recordRevenue(true, reward)
    } else {
      const penalty = 5
      coins.value = Math.max(0, coins.value - penalty)
      
      showModalMessage('error', `订单错误！扣除 ${penalty} 金币 😢`)
      
      recordRevenue(false, -penalty)
    }
    
    setTimeout(() => {
      removeCurrentCustomer()
      
      if (customers.value.length < 5) {
        customers.value.push(createCustomer())
      }
      
      startNextCustomer()
    }, 1500)
  }

  const checkOrder = (order) => {
    const cupTea = cupContents.value.find(item => item.type === 'tea')
    if (!cupTea || cupTea.id !== order.tea.id) {
      return false
    }
    
    const orderToppingIds = order.toppings ? order.toppings.map(t => t.id) : []
    const cupToppingIds = cupContents.value
      .filter(item => item.type === 'topping')
      .map(item => item.id)
    
    if (orderToppingIds.length !== cupToppingIds.length) {
      return false
    }
    
    for (const id of orderToppingIds) {
      if (!cupToppingIds.includes(id)) {
        return false
      }
    }
    
    if (order.ice) {
      const cupIce = cupContents.value.find(item => item.type === 'ice')
      if (!cupIce || cupIce.id !== order.ice.id) {
        return false
      }
    }
    
    if (order.sugar) {
      const cupSugar = cupContents.value.find(item => item.type === 'sugar')
      if (!cupSugar || cupSugar.id !== order.sugar.id) {
        return false
      }
    }
    
    return true
  }

  const removeCurrentCustomer = () => {
    if (currentCustomer.value) {
      const index = customers.value.findIndex(c => c.id === currentCustomer.value.id)
      if (index !== -1) {
        customers.value.splice(index, 1)
      }
      currentCustomer.value = null
    }
  }

  const recordRevenue = async (success, coinsChange) => {
    try {
      await axios.post(`${API_BASE}/revenue/record`, {
        success,
        coins: coinsChange,
      })
    } catch (error) {
      console.error('Failed to record revenue:', error)
    }
  }

  const showModalMessage = (type, message) => {
    modalType.value = type
    modalMessage.value = message
    showModal.value = true
  }

  const closeModal = () => {
    showModal.value = false
  }

  onUnmounted(() => {
    if (timerInterval) {
      clearInterval(timerInterval)
    }
  })

  return {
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
  }
}
