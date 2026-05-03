const express = require('express');
const router = express.Router();
const Ingredient = require('../models/Ingredient');

router.get('/', async (req, res) => {
  try {
    const ingredients = await Ingredient.find().sort({ type: 1, order: 1 });
    
    res.json({
      success: true,
      data: ingredients,
    });
  } catch (error) {
    console.error('Get ingredients error:', error);
    res.status(500).json({ success: false, message: '获取配料列表失败' });
  }
});

router.post('/unlock', async (req, res) => {
  try {
    const { ingredientId } = req.body;
    
    const ingredient = await Ingredient.findOne({ id: ingredientId });
    
    if (!ingredient) {
      return res.status(404).json({ success: false, message: '配料不存在' });
    }
    
    if (ingredient.unlocked) {
      return res.status(400).json({ success: false, message: '配料已解锁' });
    }
    
    ingredient.unlocked = true;
    await ingredient.save();
    
    res.json({
      success: true,
      data: ingredient,
    });
  } catch (error) {
    console.error('Unlock ingredient error:', error);
    res.status(500).json({ success: false, message: '解锁失败' });
  }
});

module.exports = router;
