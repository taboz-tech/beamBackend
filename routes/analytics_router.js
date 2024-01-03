const express = require("express");
const router = express.Router();
const Transaction = require("../models/transactions_model");
const Item = require("../models/items_model");
const moment = require('moment');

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

    const todaySales = await getSalesStats(todayDate, tomorrowDate);

    // Yesterday's sales
    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayEndDate = new Date(yesterdayDate);
    yesterdayEndDate.setDate(yesterdayEndDate.getDate() + 1);

    const yesterdaySales = await getSalesStats(yesterdayDate, yesterdayEndDate);

    // Weekly sales
    const oneWeekAgo = new Date(todayDate);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const weeklySales = await getSalesStats(oneWeekAgo, tomorrowDate);

    // Previous week sales
    const prevWeekStartDate = new Date(oneWeekAgo);
    prevWeekStartDate.setDate(prevWeekStartDate.getDate() - 7);
    const prevWeekEndDate = new Date(oneWeekAgo);

    const prevWeekSales = await getSalesStats(
      prevWeekStartDate,
      prevWeekEndDate
    );

    // Monthly sales
    const oneMonthAgo = new Date(todayDate);
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const monthlySales = await getSalesStats(oneMonthAgo, tomorrowDate);

    // Month before previous month sales
    const monthBeforePrevMonth = new Date(oneMonthAgo);
    monthBeforePrevMonth.setMonth(monthBeforePrevMonth.getMonth() - 1);
    const monthBeforePrevMonthSales = await getSalesStats(
      monthBeforePrevMonth,
      oneMonthAgo
    );

    const dashboardStats = {
      totalItemsInStock,
      lowStockItems,
      todaySales: todaySales[0] || { itemsSold: 0, moneySold: 0 },
      yesterdaySales: yesterdaySales[0] || { itemsSold: 0, moneySold: 0 },
      weeklySales: weeklySales[0] || { itemsSold: 0, moneySold: 0 },
      prevWeekSales: prevWeekSales[0] || { itemsSold: 0, moneySold: 0 },
      monthlySales: monthlySales[0] || { itemsSold: 0, moneySold: 0 },
      monthBeforePrevMonthSales: monthBeforePrevMonthSales[0] || {
        itemsSold: 0,
        moneySold: 0,
      },
    };

    res.json(dashboardStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET payment mode statistics
router.get("/paymentMode", async (req, res) => {
  try {
    const range = req.query.range || 'today'; // Default to 'today' if no range is provided
    const paymentModeStats = await getPaymentModeStats(range);

    res.json(paymentModeStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET monthly revenue statistics
router.get("/monthlyRevenue", async (req, res) => {
  try {
    const monthlyRevenueStats = await getMonthlyRevenueStats();

    res.json(monthlyRevenueStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

async function getPaymentModeStats(range) {
  let startDate, endDate;

  switch (range) {
    case 'today':
      startDate = moment().startOf('day');
      endDate = moment().endOf('day');
      break;
    case 'currentWeek':
      startDate = moment().startOf('week');
      endDate = moment().endOf('week');
      break;
    case 'currentMonth':
      startDate = moment().startOf('month');
      endDate = moment().endOf('month');
      break;
    case 'currentYear':
      startDate = moment().startOf('year');
      endDate = moment().endOf('year');
      break;
    default:
      startDate = moment().startOf('day');
      endDate = moment().endOf('day');
  }

  try {
    const paymentModeStats = await Transaction.aggregate([
      {
        $match: {
          createdAt: {
            $gte: startDate.toDate(),
            $lte: endDate.toDate(),
          },
        },
      },
      {
        $group: {
          _id: "$paymentMode",
          totalRevenue: {
            $sum: {
              $subtract: [{ $sum: "$items.totalPrice" }, "$discountAmount"],
            },
          },
        },
      },
    ]);

    return paymentModeStats;
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching payment mode stats");
  }
}

async function getMonthlyRevenueStats() {
  return await Transaction.aggregate([
    {
      $group: {
        _id: { $month: "$createdAt" },
        totalRevenue: {
          $sum: {
            $subtract: [{ $sum: "$items.totalPrice" }, "$discountAmount"],
          },
        },
      },
    },
  ]);
}

async function getSalesStats(startDate, endDate) {
  return await Transaction.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lt: endDate },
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
}

module.exports = router;
