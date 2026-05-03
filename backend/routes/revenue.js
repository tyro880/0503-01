const express = require('express');
const router = express.Router();
const DailyRevenue = require('../models/DailyRevenue');

router.post('/record', async (req, res) => {
  try {
    const { success, coins } = req.body;
    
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
    
    dailyRecord.totalRevenue += coins;
    if (success) {
      dailyRecord.ordersCompleted += 1;
    } else {
      dailyRecord.ordersFailed += 1;
    }
    
    await dailyRecord.save();
    
    res.json({
      success: true,
      data: {
        coins: dailyRecord.totalRevenue,
        ordersCompleted: dailyRecord.ordersCompleted,
        ordersFailed: dailyRecord.ordersFailed,
      },
    });
  } catch (error) {
    console.error('Record revenue error:', error);
    res.status(500).json({ success: false, message: '记录失败' });
  }
});

router.get('/history', async (req, res) => {
  try {
    const records = await DailyRevenue.find()
      .sort({ dayNumber: -1 })
      .limit(30);
    
    res.json({
      success: true,
      data: records,
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ success: false, message: '获取历史记录失败' });
  }
});

module.exports = router;
