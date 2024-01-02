const express = require("express");
const router = express.Router();
const Transaction = require("../models/transactions_model");
const Item = require("../models/items_model");

// GET dashboard stats
router.get("/dashboard", async (req, res) => {
  try {
    const totalItemsInStock = await Item.countDocuments();
    const lowStockItems = await Item.countDocuments({ quantity: { $lt: 20 } });

    // Today's sales
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const tomorrowDate = new Date(todayDate);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);

    const todaySales = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: todayDate, $lt: tomorrowDate },
        },
      },
      {
        $group: {
          _id: null,
          itemsSold: { $sum: { $size: "$items" } },
          moneySold: {
            $sum: {
              $subtract: [{ $sum: "$items.totalPrice" }, "$discountAmount"],
            },
          },
        },
      },
    ]);

    // Weekly sales
    const oneWeekAgo = new Date(todayDate);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const weeklySales = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: oneWeekAgo },
        },
      },
      {
        $group: {
          _id: null,
          itemsSold: { $sum: { $size: "$items" } },
          moneySold: {
            $sum: {
              $subtract: [{ $sum: "$items.totalPrice" }, "$discountAmount"],
            },
          },
        },
      },
    ]);

    // Monthly sales
    const oneMonthAgo = new Date(todayDate);
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const monthlySales = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: oneMonthAgo },
        },
      },
      {
        $group: {
          _id: null,
          itemsSold: { $sum: { $size: "$items" } },
          moneySold: {
            $sum: {
              $subtract: [{ $sum: "$items.totalPrice" }, "$discountAmount"],
            },
          },
        },
      },
    ]);

    const dashboardStats = {
      totalItemsInStock,
      lowStockItems,
      todaySales: todaySales[0] || { itemsSold: 0, moneySold: 0 },
      weeklySales: weeklySales[0] || { itemsSold: 0, moneySold: 0 },
      monthlySales: monthlySales[0] || { itemsSold: 0, moneySold: 0 },
    };

    res.json(dashboardStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

module.exports = router;
