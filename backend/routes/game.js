const express = require('express');
const router = express.Router();
const DailyRevenue = require('../models/DailyRevenue');
const Ingredient = require('../models/Ingredient');

const initializeData = async () => {
  const ingredients = [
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
  ];

  for (const ing of ingredients) {
    const exists = await Ingredient.findOne({ id: ing.id });
    if (!exists) {
      await Ingredient.create(ing);
    }
  }
};

router.get('/init', async (req, res) => {
  try {
    await initializeData();
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let dailyRecord = await DailyRevenue.findOne({ date: today });
    
    if (!dailyRecord) {
      const latestRecord = await DailyRevenue.findOne().sort({ dayNumber: -1 });
      const nextDay = latestRecord ? latestRecord.dayNumber + 1 : 1;
      
      dailyRecord = await DailyRevenue.create({
        date: today,
        dayNumber: nextDay,
        totalRevenue: 0,
        ordersCompleted: 0,
        ordersFailed: 0,
      });
    }
    
    const ingredients = await Ingredient.find().sort({ type: 1, order: 1 });
    
    res.json({
      success: true,
      data: {
        dayNumber: dailyRecord.dayNumber,
        coins: dailyRecord.totalRevenue,
        ingredients,
      },
    });
  } catch (error) {
    console.error('Initialize error:', error);
    res.status(500).json({ success: false, message: '初始化失败' });
  }
});

router.get('/state', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dailyRecord = await DailyRevenue.findOne({ date: today });
    
    if (!dailyRecord) {
      return res.status(404).json({ success: false, message: '未找到今日记录' });
    }
    
    res.json({
      success: true,
      data: {
        dayNumber: dailyRecord.dayNumber,
        coins: dailyRecord.totalRevenue,
        ordersCompleted: dailyRecord.ordersCompleted,
        ordersFailed: dailyRecord.ordersFailed,
      },
    });
  } catch (error) {
    console.error('Get state error:', error);
    res.status(500).json({ success: false, message: '获取状态失败' });
  }
});

module.exports = router;
