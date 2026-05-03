const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    required: true,
    enum: ['tea', 'topping', 'ice', 'sugar'],
  },
  unlocked: {
    type: Boolean,
    default: true,
  },
  unlockCost: {
    type: Number,
    default: 0,
  },
  order: {
    type: Number,
    default: 0,
  },
});

module.exports = mongoose.model('Ingredient', ingredientSchema);
