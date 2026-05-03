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
  const isForceClosed = ref(false)
  
  const dailyOrdersCompleted = ref(0)
  const dailyOrdersTarget = ref(5)
  const baseTimeLimit = ref(30)
  const currentTimeLimit = ref(30)
  const basePatience = ref(30)
  const coinMultiplier = ref(1)
  const ordersMultiplier = ref(1)
  const consumptionMultiplier = ref(1)
  
  const currentEvent = ref(null)
  const lockedIngredients = ref([])
  
  const reputation = ref(100)
  const baseDailyOrders = ref(5)
  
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
  
  const ingredientShopItems = ref([
    { id: 'black-tea', name: '红茶', type: 'tea', pricePerUnit: 1, emoji: '🍵', unit: '份' },
    { id: 'green-tea', name: '绿茶', type: 'tea', pricePerUnit: 1, emoji: '🍵', unit: '份' },
    { id: 'milk-tea', name: '奶茶', type: 'tea', pricePerUnit: 1, emoji: '🍵', unit: '份' },
    { id: 'pearl', name: '珍珠', type: 'topping', pricePerUnit: 1, emoji: '⚫', unit: '份' },
    { id: 'coconut', name: '椰果', type: 'topping', pricePerUnit: 1, emoji: '🟡', unit: '份' },
    { id: 'grass-jelly', name: '仙草', type: 'topping', pricePerUnit: 1, emoji: '🟤', unit: '份' },
  ])
  
  const inventory = reactive({
    'black-tea': { batches: [] },
    'green-tea': { batches: [] },
    'milk-tea': { batches: [] },
    'pearl': { batches: [] },
    'coconut': { batches: [] },
    'grass-jelly': { batches: [] },
    'pudding': { batches: [] },
    'taro': { batches: [] },
  })
  
  const pendingDeliveries = ref([])
  
  const purchaseCart = reactive({})
  
  const pendingBonuses = reactive({
    timeBonus: 0,
    patienceBonus: 0
  })
  
  let timerInterval = null
  let customerIdCounter = 0

  const totalInventory = computed(() => {
    const result = {}
    Object.keys(inventory).forEach(ingredientId => {
      const batches = inventory[ingredientId]?.batches || []
      result[ingredientId] = {
        total: batches.reduce((sum, b) => sum + (b.quantity || 0), 0),
        expired: batches.some(b => b.isExpired),
        batches: batches
      }
    })
    return result
  })

  const availableTeaCount = computed(() => {
    const teas = ['black-tea', 'green-tea', 'milk-tea']
    let count = 0
    teas.forEach(teaId => {
      if (totalInventory.value[teaId]?.total > 0) {
        count++
      }
    })
    return count
  })

  const allTeasEmpty = computed(() => {
    return availableTeaCount.value === 0
  })

  const canServe = computed(() => {
    if (!currentCustomer.value || !currentCustomer.value.order) return false
    if (cupContents.value.length === 0) return false
    if (isForceClosed.value) return false
    
    const hasTea = cupContents.value.some(item => item.type === 'tea')
    if (!hasTea) return false
    
    return true
  })

  const availableIngredients = computed(() => {
    return unlockedIngredients.value.filter(
      ing => !lockedIngredients.value.includes(ing.id)
    )
  })

  const getIngredientTotal = (ingredientId) => {
    return totalInventory.value[ingredientId]?.total || 0
  }

  const hasExpiredStock = (ingredientId) => {
    return totalInventory.value[ingredientId]?.expired || false
  }

  const consumeInventory = (ingredientId, amount = 1) => {
    if (!inventory[ingredientId]) return false
    
    const actualAmount = amount * consumptionMultiplier.value
    let remaining = actualAmount
    const batches = inventory[ingredientId].batches
    
    batches.sort((a, b) => {
      if (a.isExpired !== b.isExpired) return a.isExpired ? -1 : 1
      return (a.purchasedDay || 0) - (b.purchasedDay || 0)
    })
    
    let usedExpired = false
    
    for (let i = 0; i < batches.length && remaining > 0; i++) {
      const batch = batches[i]
      if (batch.quantity <= 0) continue
      
      if (batch.isExpired) {
        usedExpired = true
      }
      
      if (batch.quantity <= remaining) {
        remaining -= batch.quantity
        batch.quantity = 0
      } else {
        batch.quantity -= remaining
        remaining = 0
      }
    }
    
    inventory[ingredientId].batches = batches.filter(b => b.quantity > 0)
    
    return usedExpired
  }

  const addToCart = (ingredientId, quantity) => {
    if (!purchaseCart[ingredientId]) {
      purchaseCart[ingredientId] = 0
    }
    purchaseCart[ingredientId] += quantity
    if (purchaseCart[ingredientId] < 0) purchaseCart[ingredientId] = 0
  }

  const removeFromCart = (ingredientId) => {
    delete purchaseCart[ingredientId]
  }

  const getCartPrice = (ingredientId, quantity) => {
    const item = ingredientShopItems.value.find(i => i.id === ingredientId)
    if (!item) return 0
    
    const basePrice = item.pricePerUnit * quantity
    if (quantity >= 50) {
      return Math.floor(basePrice * 0.8)
    }
    return basePrice
  }

  const getTotalCartPrice = () => {
    let total = 0
    Object.keys(purchaseCart).forEach(ingredientId => {
      const quantity = purchaseCart[ingredientId]
      total += getCartPrice(ingredientId, quantity)
    })
    return total
  }

  const checkoutCart = () => {
    const totalPrice = getTotalCartPrice()
    if (coins.value < totalPrice) {
      showModalMessage('error', '金币不足！')
      return false
    }
    
    const isRainyDay = currentEvent.value?.type === 'rainy-day'
    
    Object.keys(purchaseCart).forEach(ingredientId => {
      const quantity = purchaseCart[ingredientId]
      if (quantity <= 0) return
      
      const batch = {
        quantity: quantity,
        purchasedDay: dayNumber.value,
        isExpired: false
      }
      
      if (isRainyDay) {
        pendingDeliveries.value.push({
          ingredientId,
          batch,
          deliverOnDay: dayNumber.value + 1
        })
      } else {
        if (!inventory[ingredientId]) {
          inventory[ingredientId] = { batches: [] }
        }
        inventory[ingredientId].batches.push(batch)
      }
    })
    
    coins.value -= totalPrice
    
    Object.keys(purchaseCart).forEach(key => {
      delete purchaseCart[key]
    })
    
    if (isRainyDay) {
      showModalMessage('success', '购买成功！由于下雨天，原料将于明天送达。')
    } else {
      showModalMessage('success', '购买成功！原料已入库。')
    }
    
    return true
  }

  const processDeliveries = () => {
    const today = dayNumber.value
    const toDeliver = pendingDeliveries.value.filter(d => d.deliverOnDay === today)
    
    toDeliver.forEach(delivery => {
      if (!inventory[delivery.ingredientId]) {
        inventory[delivery.ingredientId] = { batches: [] }
      }
      inventory[delivery.ingredientId].batches.push(delivery.batch)
    })
    
    pendingDeliveries.value = pendingDeliveries.value.filter(d => d.deliverOnDay !== today)
    
    if (toDeliver.length > 0) {
      showModalMessage('info', `${toDeliver.length} 批原料已送达！`)
    }
  }

  const updateExpiration = () => {
    const today = dayNumber.value
    Object.keys(inventory).forEach(ingredientId => {
      const batches = inventory[ingredientId]?.batches || []
      batches.forEach(batch => {
        if (today >= (batch.purchasedDay || 0) + 2) {
          batch.isExpired = true
        }
      })
    })
  }

  const applyReputationPenalty = (reason) => {
    reputation.value = Math.max(0, reputation.value - 10)
    showModalMessage('error', `使用了变质原料！口碑 -10。原因：${reason}`)
  }

  const getOrdersMultiplierByReputation = () => {
    if (reputation.value >= 90) return 1.2
    if (reputation.value >= 70) return 1.0
    if (reputation.value >= 50) return 0.8
    if (reputation.value >= 30) return 0.6
    return 0.4
  }

  const forceCloseShop = () => {
    isForceClosed.value = true
    showModalMessage('error', '所有茶底已售罄！店铺被迫关门。')
    
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    setTimeout(() => {
      endDay()
    }, 2000)
  }

  const initGame = async () => {
    try {
      const response = await axios.get(`${API_BASE}/game/init`)
      if (response.data.success) {
        dayNumber.value = response.data.data.dayNumber
        coins.value = response.data.data.coins
        unlockedIngredients.value = response.data.data.ingredients.filter(ing => ing.unlocked)
        
        initInventory()
        
        startDay()
      }
    } catch (error) {
      console.error('Failed to initialize game:', error)
      initMockData()
    }
  }

  const initInventory = () => {
    const starterIngredients = ['black-tea', 'green-tea', 'milk-tea', 'pearl', 'coconut', 'grass-jelly']
    starterIngredients.forEach(id => {
      if (!inventory[id]) {
        inventory[id] = { batches: [] }
      }
      inventory[id].batches = [{
        quantity: 100,
        purchasedDay: 1,
        isExpired: false
      }]
    })
  }

  const initMockData = () => {
    dayNumber.value = 1
    coins.value = 100
    reputation.value = 100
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
    
    initInventory()
    
    startDay()
  }

  const startDay = () => {
    dailyOrdersCompleted.value = 0
    customers.value = []
    currentCustomer.value = null
    cupContents.value = []
    lockedIngredients.value = []
    gamePhase.value = 'playing'
    isForceClosed.value = false
    consumptionMultiplier.value = 1
    
    processDeliveries()
    updateExpiration()
    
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
    consumptionMultiplier.value = 1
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
        description: '订单翻倍、奖励金币×1.5、原料消耗翻倍',
        emoji: '📸'
      }
      coinMultiplier.value = 1.5
      ordersMultiplier.value = 2
      consumptionMultiplier.value = 2
    } else if (day % 3 === 0) {
      currentEvent.value = {
        type: 'rainy-day',
        name: '下雨天',
        description: '顾客耐心-5秒、订单+1、进货次日送达',
        emoji: '🌧️'
      }
      basePatience.value = Math.max(15, basePatience.value - 5)
      ordersMultiplier.value = 1.5
    }
    
    const reputationMultiplier = getOrdersMultiplierByReputation()
    dailyOrdersTarget.value = Math.ceil(baseDailyOrders.value * ordersMultiplier.value * reputationMultiplier)
  }

  const applyEquipmentFailure = () => {
    const allAvailable = unlockedIngredients.value.filter(
      ing => (ing.type === 'tea' || ing.type === 'topping') && getIngredientTotal(ing.id) > 0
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
    
    const availableTeas = availableIngredients.value.filter(
      ing => ing.type === 'tea' && getIngredientTotal(ing.id) > 0
    )
    const availableToppings = availableIngredients.value.filter(
      ing => ing.type === 'topping' && getIngredientTotal(ing.id) > 0
    )
    const ices = unlockedIngredients.value.filter(ing => ing.type === 'ice')
    const sugars = unlockedIngredients.value.filter(ing => ing.type === 'sugar')
    
    if (availableTeas.length === 0) {
      return null
    }
    
    const selectedTea = availableTeas[Math.floor(Math.random() * availableTeas.length)]
    
    const selectedToppings = []
    const numToppings = Math.floor(Math.random() * 3)
    for (let i = 0; i < numToppings && availableToppings.length > 0; i++) {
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
    if (allTeasEmpty.value && !isForceClosed.value) {
      forceCloseShop()
      return
    }
    
    if (isForceClosed.value) {
      return
    }
    
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    if (customers.value.length === 0) {
      if (dailyOrdersCompleted.value < dailyOrdersTarget.value) {
        const newCustomer = createCustomer()
        if (newCustomer) {
          customers.value.push(newCustomer)
        } else {
          endDay()
          return
        }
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
    
    if (ingredient.type === 'tea' || ingredient.type === 'topping') {
      if (getIngredientTotal(ingredient.id) <= 0) {
        showModalMessage('warning', `${ingredient.name} 库存不足！`)
        return
      }
    }
    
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
    
    let usedExpired = false
    const cupTea = cupContents.value.find(item => item.type === 'tea')
    if (cupTea) {
      if (consumeInventory(cupTea.id)) {
        usedExpired = true
      }
    }
    
    const cupToppings = cupContents.value.filter(item => item.type === 'topping')
    cupToppings.forEach(topping => {
      if (consumeInventory(topping.id)) {
        usedExpired = true
      }
    })
    
    if (usedExpired) {
      applyReputationPenalty('使用了过期原料')
    }
    
    if (isCorrect && !usedExpired) {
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
      const penalty = usedExpired ? 10 : 5
      coins.value = Math.max(0, coins.value - penalty)
      
      const errorMessage = usedExpired 
        ? `使用了变质原料！扣除 ${penalty} 金币 😢` 
        : `订单错误！扣除 ${penalty} 金币 😢`
      showModalMessage('error', errorMessage)
      
      recordRevenue(false, -penalty)
    }
    
    if (allTeasEmpty.value) {
      setTimeout(() => {
        forceCloseShop()
      }, 1500)
      return
    }
    
    setTimeout(() => {
      removeCurrentCustomer()
      
      if (dailyOrdersCompleted.value < dailyOrdersTarget.value && customers.value.length < 5) {
        const newCustomer = createCustomer()
        if (newCustomer) {
          customers.value.push(newCustomer)
        }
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
    ingredientShopItems,
    currentEvent,
    dailyOrdersCompleted,
    dailyOrdersTarget,
    reputation,
    inventory,
    totalInventory,
    pendingDeliveries,
    purchaseCart,
    isForceClosed,
    allTeasEmpty,
    consumptionMultiplier,
    getIngredientTotal,
    hasExpiredStock,
    addToCart,
    removeFromCart,
    getCartPrice,
    getTotalCartPrice,
    checkoutCart,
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
