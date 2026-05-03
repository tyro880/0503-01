import { ref, computed, onUnmounted, reactive } from 'vue'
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
  
  const showShop = ref(false)
  const gamePhase = ref('playing')
  
  const dailyOrdersCompleted = ref(0)
  const dailyOrdersTarget = ref(5)
  const baseTimeLimit = ref(30)
  const currentTimeLimit = ref(30)
  const basePatience = ref(30)
  const coinMultiplier = ref(1)
  const ordersMultiplier = ref(1)
  
  const currentEvent = ref(null)
  const lockedIngredients = ref([])
  
  const shopItems = ref([
    {
      id: 'sealer',
      name: '封口机',
      description: '次日时限+5秒',
      price: 50,
      effect: 'timeBonus',
      effectValue: 5,
      purchased: false,
      emoji: '📦'
    },
    {
      id: 'large-counter',
      name: '大配料台',
      description: '解锁布丁/芋圆',
      price: 100,
      effect: 'unlockToppings',
      effectValue: ['pudding', 'taro'],
      purchased: false,
      emoji: '🏪'
    },
    {
      id: 'speaker',
      name: '安抚音箱',
      description: '次日耐心+10秒',
      price: 80,
      effect: 'patienceBonus',
      effectValue: 10,
      purchased: false,
      emoji: '🔊'
    }
  ])
  
  const pendingBonuses = reactive({
    timeBonus: 0,
    patienceBonus: 0
  })
  
  let timerInterval = null
  let customerIdCounter = 0

  const canServe = computed(() => {
    if (!currentCustomer.value || !currentCustomer.value.order) return false
    if (cupContents.value.length === 0) return false
    
    const hasTea = cupContents.value.some(item => item.type === 'tea')
    if (!hasTea) return false
    
    return true
  })

  const availableIngredients = computed(() => {
    return unlockedIngredients.value.filter(
      ing => !lockedIngredients.value.includes(ing.id)
    )
  })

  const initGame = async () => {
    try {
      const response = await axios.get(`${API_BASE}/game/init`)
      if (response.data.success) {
        dayNumber.value = response.data.data.dayNumber
        coins.value = response.data.data.coins
        unlockedIngredients.value = response.data.data.ingredients.filter(ing => ing.unlocked)
        
        startDay()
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
    
    startDay()
  }

  const startDay = () => {
    dailyOrdersCompleted.value = 0
    customers.value = []
    currentCustomer.value = null
    cupContents.value = []
    lockedIngredients.value = []
    gamePhase.value = 'playing'
    
    applyDayBonuses()
    checkAndApplyEvent()
    generateInitialCustomers()
    startNextCustomer()
  }

  const applyDayBonuses = () => {
    currentTimeLimit.value = baseTimeLimit.value + pendingBonuses.timeBonus
    basePatience.value = 30 + pendingBonuses.patienceBonus
    
    pendingBonuses.timeBonus = 0
    pendingBonuses.patienceBonus = 0
  }

  const checkAndApplyEvent = () => {
    const day = dayNumber.value
    currentEvent.value = null
    coinMultiplier.value = 1
    ordersMultiplier.value = 1
    currentTimeLimit.value = baseTimeLimit.value
    
    if (day % 7 === 0) {
      currentEvent.value = {
        type: 'equipment-failure',
        name: '设备检修日',
        description: '随机锁死一种茶底或配料',
        emoji: '🔧'
      }
      applyEquipmentFailure()
    } else if (day % 5 === 0) {
      currentEvent.value = {
        type: 'influencer-day',
        name: '网红日',
        description: '订单翻倍、奖励金币×1.5',
        emoji: '📸'
      }
      coinMultiplier.value = 1.5
      ordersMultiplier.value = 2
    } else if (day % 3 === 0) {
      currentEvent.value = {
        type: 'rainy-day',
        name: '下雨天',
        description: '顾客耐心-5秒、订单+1',
        emoji: '🌧️'
      }
      basePatience.value = Math.max(15, basePatience.value - 5)
      ordersMultiplier.value = 1.5
    }
    
    dailyOrdersTarget.value = Math.ceil(5 * ordersMultiplier.value)
  }

  const applyEquipmentFailure = () => {
    const allAvailable = unlockedIngredients.value.filter(
      ing => ing.type === 'tea' || ing.type === 'topping'
    )
    if (allAvailable.length > 0) {
      const randomIndex = Math.floor(Math.random() * allAvailable.length)
      const lockedItem = allAvailable[randomIndex]
      lockedIngredients.value = [lockedItem.id]
    }
  }

  const generateInitialCustomers = () => {
    const count = Math.min(3, dailyOrdersTarget.value)
    for (let i = 0; i < count; i++) {
      customers.value.push(createCustomer())
    }
  }

  const createCustomer = () => {
    customerIdCounter++
    
    const availableTeas = availableIngredients.value.filter(ing => ing.type === 'tea')
    const availableToppings = availableIngredients.value.filter(ing => ing.type === 'topping')
    const ices = unlockedIngredients.value.filter(ing => ing.type === 'ice')
    const sugars = unlockedIngredients.value.filter(ing => ing.type === 'sugar')
    
    const selectedTea = availableTeas[Math.floor(Math.random() * availableTeas.length)]
    
    const selectedToppings = []
    const numToppings = Math.floor(Math.random() * 3)
    for (let i = 0; i < numToppings; i++) {
      const topping = availableToppings[Math.floor(Math.random() * availableToppings.length)]
      if (topping && !selectedToppings.find(t => t.id === topping.id)) {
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
      timeLeft: basePatience.value,
      maxTime: basePatience.value,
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
      if (dailyOrdersCompleted.value < dailyOrdersTarget.value) {
        customers.value.push(createCustomer())
      } else {
        endDay()
        return
      }
    }
    
    currentCustomer.value = customers.value[0]
    currentCustomer.value.timeLeft = basePatience.value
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
    
    if (lockedIngredients.value.includes(ingredient.id)) {
      showModalMessage('warning', `${ingredient.name} 因设备检修暂时不可用！`)
      return
    }
    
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
      const reward = Math.floor(order.reward * coinMultiplier.value)
      coins.value += reward
      dailyOrdersCompleted.value++
      
      let message = `订单完成！获得 ${reward} 金币 🎉`
      if (coinMultiplier.value > 1) {
        message += ` (${coinMultiplier.value}倍加成)`
      }
      showModalMessage('success', message)
      
      recordRevenue(true, reward)
    } else {
      const penalty = 5
      coins.value = Math.max(0, coins.value - penalty)
      
      showModalMessage('error', `订单错误！扣除 ${penalty} 金币 😢`)
      
      recordRevenue(false, -penalty)
    }
    
    setTimeout(() => {
      removeCurrentCustomer()
      
      if (dailyOrdersCompleted.value < dailyOrdersTarget.value && customers.value.length < 5) {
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

  const endDay = () => {
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    gamePhase.value = 'shop'
    showShop.value = true
  }

  const buyShopItem = (item) => {
    if (item.purchased) return
    if (coins.value < item.price) {
      showModalMessage('error', '金币不足！')
      return
    }
    
    coins.value -= item.price
    item.purchased = true
    
    if (item.effect === 'timeBonus') {
      pendingBonuses.timeBonus += item.effectValue
    } else if (item.effect === 'patienceBonus') {
      pendingBonuses.patienceBonus += item.effectValue
    } else if (item.effect === 'unlockToppings') {
      const newToppings = [
        { id: 'pudding', name: '布丁', type: 'topping', unlocked: true, order: 4 },
        { id: 'taro', name: '芋圆', type: 'topping', unlocked: true, order: 5 },
      ]
      newToppings.forEach(newTopping => {
        if (!unlockedIngredients.value.find(ing => ing.id === newTopping.id)) {
          unlockedIngredients.value.push(newTopping)
        }
      })
    }
    
    showModalMessage('success', `购买成功！${item.name} 已添加`)
  }

  const startNextDay = () => {
    dayNumber.value++
    showShop.value = false
    startDay()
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
    availableIngredients,
    cupContents,
    canServe,
    showModal,
    modalType,
    modalMessage,
    showShop,
    gamePhase,
    shopItems,
    currentEvent,
    dailyOrdersCompleted,
    dailyOrdersTarget,
    initGame,
    addIngredient,
    removeIngredient,
    clearCup,
    serveDrink,
    closeModal,
    buyShopItem,
    startNextDay,
  }
}
