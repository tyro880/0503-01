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
  
  // ================== 外卖订单系统 ==================
  const deliveryOrders = ref([])
  const currentDeliveryOrder = ref(null)
  const isDeliveryMode = ref(false)
  
  // 外卖高峰
  const isDeliveryRush = ref(false)
  const rushStartTime = ref(null)
  const rushDuration = ref(0)
  
  // 外卖统计
  const dailyDeliveriesCompleted = ref(0)
  const dailyDeliveriesOnTime = ref(0)
  const dailyDeliveriesLate = ref(0)
  
  // 连续状态追踪
  const consecutiveOnTimeDays = ref(0)
  const consecutiveLateDays = ref(0)
  const isGoldMerchant = ref(false)
  const isBadReviewWarning = ref(false)
  
  // 差评警告详情（用于显示给玩家）
  const badReviewWarningDetails = ref({
    active: false,
    yesterdayLateCount: 0,
    reputationLost: 0,
    orderPenalty: '30%',
  })
  
  // 昨日外卖统计
  const yesterdayDeliveriesLate = ref(0)
  const yesterdayReputationLost = ref(0)
  
  // 封口机升级加成
  const sealerTimeBonus = ref(0)
  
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
    if (isForceClosed.value) return false
    if (cupContents.value.length === 0) return false
    
    const hasTea = cupContents.value.some(item => item.type === 'tea')
    if (!hasTea) return false
    
    if (isDeliveryMode.value) {
      return !!currentDeliveryOrder.value
    }
    return !!(currentCustomer.value && currentCustomer.value.order)
  })
  
  // ================== 外卖相关计算属性 ==================
  const canServeDelivery = computed(() => {
    if (!currentDeliveryOrder.value) return false
    if (cupContents.value.length === 0) return false
    if (isForceClosed.value) return false
    
    const hasTea = cupContents.value.some(item => item.type === 'tea')
    if (!hasTea) return false
    
    return true
  })
  
  const hasActiveDeliveries = computed(() => {
    return deliveryOrders.value.length > 0 || currentDeliveryOrder.value
  })
  
  const onTimeRate = computed(() => {
    const total = dailyDeliveriesOnTime.value + dailyDeliveriesLate.value
    if (total === 0) return 100
    return Math.round((dailyDeliveriesOnTime.value / total) * 100)
  })
  
  const rushTimeRemaining = computed(() => {
    if (!isDeliveryRush.value || !rushStartTime.value) return 0
    const elapsed = Math.floor((Date.now() - rushStartTime.value) / 1000)
    return Math.max(0, rushDuration.value - elapsed)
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
    
    // 重置外卖相关状态
    deliveryOrders.value = []
    currentDeliveryOrder.value = null
    isDeliveryMode.value = false
    isDeliveryRush.value = false
    dailyDeliveriesCompleted.value = 0
    dailyDeliveriesOnTime.value = 0
    dailyDeliveriesLate.value = 0
    
    processDeliveries()
    updateExpiration()
    
    applyDayBonuses()
    checkAndApplyEvent()
    generateInitialCustomers()
    startNextCustomer()
    
    // 检查并触发随机外卖高峰
    checkAndTriggerRush()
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
    
    // 应用金牌商家加成（客流+20%）
    applyGoldMerchantBonus()
    
    // 应用差评警告惩罚（订单-30%）
    applyBadReviewPenalty()
    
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
  
  // ================== 外卖订单系统核心函数 ==================
  const deliveryNotes = [
    { id: 'thermal-bag', text: '加保温袋', emoji: '🧊', action: 'seal' },
    { id: 'no-seal', text: '不要封口', emoji: '🚫', action: 'no-seal' },
    { id: 'extra-sauce', text: '多要酱料', emoji: '🥫', action: 'extra' },
    { id: 'urgent', text: '加急配送', emoji: '⚡', action: 'urgent' },
  ]
  
  const createDeliveryOrder = () => {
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
    
    // 随机添加备注（30%概率）
    let note = null
    if (Math.random() < 0.3) {
      note = deliveryNotes[Math.floor(Math.random() * deliveryNotes.length)]
    }
    
    const baseReward = 12
    const toppingBonus = selectedToppings.length * 5
    const deliveryFee = 3  // 配送费
    const tip = note ? 4 : 2  // 小费
    
    // 基础时限 + 封口机加成
    const baseDeliveryTime = 25
    const deliveryTimeLimit = baseDeliveryTime + sealerTimeBonus.value
    
    return {
      id: customerIdCounter,
      type: 'delivery',
      order: {
        tea: { ...selectedTea },
        toppings: selectedToppings,
        ice: selectedIce ? { ...selectedIce } : null,
        sugar: selectedSugar ? { ...selectedSugar } : null,
        reward: baseReward + toppingBonus,
        deliveryFee: deliveryFee,
        tip: tip,
        note: note,
        noteFulfilled: false,
      },
      timeLeft: deliveryTimeLimit,
      maxTime: deliveryTimeLimit,
      createdAt: Date.now(),
      status: 'waiting',
    }
  }
  
  // 触发外卖高峰
  const triggerDeliveryRush = () => {
    if (isDeliveryRush.value) return
    
    isDeliveryRush.value = true
    rushStartTime.value = Date.now()
    rushDuration.value = 45 + Math.floor(Math.random() * 30)  // 45-75秒
    
    showModalMessage('info', '🔥 外卖高峰来临！大量外卖订单即将到达！')
    
    // 立即生成3-5个外卖订单
    const rushOrderCount = 3 + Math.floor(Math.random() * 3)
    for (let i = 0; i < rushOrderCount; i++) {
      setTimeout(() => {
        const deliveryOrder = createDeliveryOrder()
        if (deliveryOrder) {
          deliveryOrders.value.push(deliveryOrder)
        }
      }, i * 2000)
    }
    
    // 高峰期间额外生成订单
    const rushInterval = setInterval(() => {
      if (!isDeliveryRush.value) {
        clearInterval(rushInterval)
        return
      }
      if (deliveryOrders.value.length < 8) {
        const deliveryOrder = createDeliveryOrder()
        if (deliveryOrder) {
          deliveryOrders.value.push(deliveryOrder)
        }
      }
    }, 5000)
    
    // 高峰结束
    setTimeout(() => {
      isDeliveryRush.value = false
      clearInterval(rushInterval)
    }, rushDuration.value * 1000)
  }
  
  // 检查并触发随机高峰
  const checkAndTriggerRush = () => {
    // 每天有40%概率触发外卖高峰
    if (Math.random() < 0.4) {
      // 在营业后的15-45秒内随机时间触发
      const delay = 15000 + Math.random() * 30000
      setTimeout(() => {
        if (gamePhase.value === 'playing' && !isForceClosed.value) {
          triggerDeliveryRush()
        }
      }, delay)
    }
  }
  
  // 切换外卖模式
  const switchToDeliveryMode = (deliveryOrder = null) => {
    if (isDeliveryMode.value && !deliveryOrder) {
      // 切换回堂食模式
      isDeliveryMode.value = false
      currentDeliveryOrder.value = null
      // 恢复堂食客户的计时器
      if (currentCustomer.value) {
        startTimer()
      }
      return
    }
    
    if (!deliveryOrder && deliveryOrders.value.length > 0) {
      deliveryOrder = deliveryOrders.value[0]
    }
    
    if (!deliveryOrder) return
    
    // 暂停当前堂食计时器
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
    
    isDeliveryMode.value = true
    
    if (!currentDeliveryOrder.value || currentDeliveryOrder.value.id !== deliveryOrder.id) {
      const index = deliveryOrders.value.findIndex(o => o.id === deliveryOrder.id)
      if (index !== -1) {
        deliveryOrders.value.splice(index, 1)
      }
      currentDeliveryOrder.value = deliveryOrder
      currentDeliveryOrder.value.status = 'preparing'
    }
    
    cupContents.value = []
    startDeliveryTimer()
  }
  
  // 外卖计时器
  let deliveryTimerInterval = null
  
  const startDeliveryTimer = () => {
    if (deliveryTimerInterval) {
      clearInterval(deliveryTimerInterval)
    }
    
    deliveryTimerInterval = setInterval(() => {
      if (currentDeliveryOrder.value && isDeliveryMode.value) {
        currentDeliveryOrder.value.timeLeft--
        
        if (currentDeliveryOrder.value.timeLeft <= 0) {
          handleDeliveryTimeout()
        }
      }
    }, 1000)
  }
  
  // 外卖超时处理
  const handleDeliveryTimeout = () => {
    if (deliveryTimerInterval) {
      clearInterval(deliveryTimerInterval)
      deliveryTimerInterval = null
    }
    
    if (currentDeliveryOrder.value) {
      currentDeliveryOrder.value.status = 'late'
      dailyDeliveriesLate.value++
      consecutiveOnTimeDays.value = 0
      consecutiveLateDays.value++
      
      // 超时惩罚：扣口碑 + 罚款
      const reputationPenalty = 15
      const coinPenalty = 8
      
      reputation.value = Math.max(0, reputation.value - reputationPenalty)
      coins.value = Math.max(0, coins.value - coinPenalty)
      
      showModalMessage('error', 
        `😡 外卖超时！口碑 -${reputationPenalty}，金币 -${coinPenalty}。` +
        `\n连续超时天数: ${consecutiveLateDays.value}`
      )
      
      recordRevenue(false, -coinPenalty)
      
      // 检查差评警告
      checkBadReviewWarning()
      
      setTimeout(() => {
        currentDeliveryOrder.value = null
        isDeliveryMode.value = false
        // 检查是否有更多外卖订单
        if (deliveryOrders.value.length > 0) {
          // 切换到下一个外卖订单
          switchToDeliveryMode(deliveryOrders.value[0])
        } else {
          // 回到堂食
          startNextCustomer()
        }
      }, 2000)
    }
  }
  
  // 检查差评警告
  const checkBadReviewWarning = () => {
    if (consecutiveLateDays.value >= 2) {
      isBadReviewWarning.value = true
      badReviewWarningDetails.value = {
        active: true,
        yesterdayLateCount: dailyDeliveriesLate.value,
        reputationLost: 0,
        orderPenalty: '30%',
      }
      showModalMessage('warning', 
        `⚠️ 差评警告！连续 ${consecutiveLateDays.value} 天超时。` +
        `\n次日订单将减少 30%！`
      )
    }
  }
  
  // 满足外卖备注
  const fulfillDeliveryNote = () => {
    if (!currentDeliveryOrder.value || !currentDeliveryOrder.value.order.note) return
    currentDeliveryOrder.value.order.noteFulfilled = true
    showModalMessage('info', 
      `✅ 已满足备注: ${currentDeliveryOrder.value.order.note.text}` +
      `\n小费将翻倍！`
    )
  }
  
  // 检查差评警告状态并应用效果
  const applyBadReviewPenalty = () => {
    if (isBadReviewWarning.value || badReviewWarningDetails.value.active) {
      ordersMultiplier.value *= 0.7
      
      // 设置显示详情（用于面板显示）
      badReviewWarningDetails.value = {
        active: true,
        yesterdayLateCount: yesterdayDeliveriesLate.value > 0 ? yesterdayDeliveriesLate.value : dailyDeliveriesLate.value,
        reputationLost: yesterdayReputationLost.value > 0 ? yesterdayReputationLost.value : 15,
        orderPenalty: '30%',
      }
      
      showModalMessage('info', 
        `📉 由于差评警告，今日订单减少 30%`
      )
      
      isBadReviewWarning.value = false
    }
  }
  
  // 检查金牌商家状态
  const checkGoldMerchant = () => {
    const total = dailyDeliveriesOnTime.value + dailyDeliveriesLate.value
    if (total === 0) return
    
    const rate = Math.round((dailyDeliveriesOnTime.value / total) * 100)
    
    if (rate >= 80) {
      consecutiveOnTimeDays.value++
      consecutiveLateDays.value = 0
      
      if (consecutiveOnTimeDays.value >= 3 && !isGoldMerchant.value) {
        isGoldMerchant.value = true
        showModalMessage('success', 
          `🏆 恭喜！连续 ${consecutiveOnTimeDays.value} 天准时率超80%！` +
          `\n解锁「金牌商家」称号，次日客流 +20%！`
        )
      }
    } else {
      consecutiveOnTimeDays.value = 0
      isGoldMerchant.value = false
    }
  }
  
  // 应用金牌商家效果
  const applyGoldMerchantBonus = () => {
    if (isGoldMerchant.value) {
      ordersMultiplier.value *= 1.2
      showModalMessage('info', 
        `🏆 金牌商家生效！今日客流 +20%`
      )
    }
  }
  
  // 更新封口机加成
  const updateSealerBonus = (purchased) => {
    if (purchased) {
      sealerTimeBonus.value = 3  // 外卖时限+3秒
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
    if (isDeliveryMode.value && currentDeliveryOrder.value) {
      serveDeliveryOrder()
      return
    }
    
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
  
  // 外卖订单出餐
  const serveDeliveryOrder = () => {
    if (!currentDeliveryOrder.value) return
    if (!canServeDelivery.value) return
    
    if (deliveryTimerInterval) {
      clearInterval(deliveryTimerInterval)
      deliveryTimerInterval = null
    }
    
    const order = currentDeliveryOrder.value.order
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
      // 检查是否准时
      const isOnTime = currentDeliveryOrder.value.timeLeft > 0
      
      // 基础奖励
      const baseReward = Math.floor(order.reward * coinMultiplier.value)
      let totalReward = baseReward
      let messageParts = []
      
      // 准时额外获得配送费
      if (isOnTime) {
        totalReward += order.deliveryFee
        dailyDeliveriesOnTime.value++
        messageParts.push(`准时送达！配送费 +${order.deliveryFee}`)
        
        // 检查备注是否满足
        if (order.note && order.noteFulfilled) {
          // 小费翻倍
          const doubleTip = order.tip * 2
          totalReward += doubleTip
          messageParts.push(`备注满足！小费翻倍 +${doubleTip}`)
        } else if (order.note && !order.noteFulfilled) {
          // 未满足备注，无小费
          messageParts.push(`备注未满足，无小费`)
        } else {
          // 无备注，正常小费
          totalReward += order.tip
          messageParts.push(`小费 +${order.tip}`)
        }
      } else {
        // 超时但订单正确 - 已经在超时处理中扣过了，这里只记录
        dailyDeliveriesLate.value++
        messageParts.push(`送达完成（已超时）`)
      }
      
      coins.value += totalReward
      dailyDeliveriesCompleted.value++
      
      const finalMessage = `外卖订单完成！获得 ${totalReward} 金币 🎉\n${messageParts.join('\n')}`
      showModalMessage('success', finalMessage)
      
      recordRevenue(true, totalReward)
    } else {
      const penalty = usedExpired ? 12 : 8
      coins.value = Math.max(0, coins.value - penalty)
      
      // 订单错误也视为超时
      currentDeliveryOrder.value.status = 'late'
      dailyDeliveriesLate.value++
      consecutiveOnTimeDays.value = 0
      consecutiveLateDays.value++
      checkBadReviewWarning()
      
      const errorMessage = usedExpired 
        ? `外卖订单使用了变质原料！扣除 ${penalty} 金币 😢` 
        : `外卖订单错误！扣除 ${penalty} 金币 😢`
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
      currentDeliveryOrder.value = null
      
      // 检查是否有更多外卖订单
      if (deliveryOrders.value.length > 0) {
        switchToDeliveryMode(deliveryOrders.value[0])
      } else {
        // 回到堂食
        isDeliveryMode.value = false
        startNextCustomer()
      }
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
    if (deliveryTimerInterval) {
      clearInterval(deliveryTimerInterval)
      deliveryTimerInterval = null
    }
    
    // 保存今日超单数到昨日（用于次日显示）
    yesterdayDeliveriesLate.value = dailyDeliveriesLate.value
    // 估算昨日口碑损失（假设每单超时扣15口碑）
    yesterdayReputationLost.value = dailyDeliveriesLate.value * 15
    
    // 检查今日外卖准时率并更新连续状态
    checkGoldMerchant()
    
    // 显示今日外卖统计
    const totalDeliveries = dailyDeliveriesOnTime.value + dailyDeliveriesLate.value
    if (totalDeliveries > 0) {
      const rate = Math.round((dailyDeliveriesOnTime.value / totalDeliveries) * 100)
      showModalMessage('info', 
        `📊 今日外卖统计：\n` +
        `完成: ${totalDeliveries} 单\n` +
        `准时: ${dailyDeliveriesOnTime.value} 单\n` +
        `超时: ${dailyDeliveriesLate.value} 单\n` +
        `准时率: ${rate}%\n` +
        `连续准天数: ${consecutiveOnTimeDays.value}`
      )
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
      // 如果是封口机，同时更新外卖时限加成
      if (item.id === 'sealer') {
        updateSealerBonus(true)
        showModalMessage('success', 
          `购买成功！${item.name} 已添加\n` +
          `堂食时限 +${item.effectValue}秒\n` +
          `外卖时限 +3秒`
        )
        return
      }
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
    // 外卖订单系统
    deliveryOrders,
    currentDeliveryOrder,
    isDeliveryMode,
    isDeliveryRush,
    dailyDeliveriesCompleted,
    dailyDeliveriesOnTime,
    dailyDeliveriesLate,
    consecutiveOnTimeDays,
    consecutiveLateDays,
    isGoldMerchant,
    isBadReviewWarning,
    badReviewWarningDetails,
    yesterdayDeliveriesLate,
    sealerTimeBonus,
    canServeDelivery,
    hasActiveDeliveries,
    onTimeRate,
    rushTimeRemaining,
    // 外卖函数
    switchToDeliveryMode,
    fulfillDeliveryNote,
    triggerDeliveryRush,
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
