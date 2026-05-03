const mongoose = require('mongoose');

const dailyRevenueSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    unique: true,
  },
  dayNumber: {
    type: Number,
    required: true,
  },
  totalRevenue: {
    type: Number,
    default: 0,
  },
  ordersCompleted: {
    type: Number,
    default: 0,
  },
  ordersFailed: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('DailyRevenue', dailyRevenueSchema);
