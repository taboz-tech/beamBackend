const express = require("express");
const router = express.Router();
const Transaction = require("../models/transactions_model");
const Item = require("../models/items_model");
const moment = require("moment");

router.get("/dashboard", async (req, res) => {
  try {
    const totalItemsInStock = (await Item.countDocuments()) || 0;
    const lowStockItems =
      (await Item.countDocuments({ quantity: { $lt: 20 } })) || 0;

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const tomorrowDate = new Date(todayDate);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);

    const todaySales = await getSalesStats(todayDate, tomorrowDate);

    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayEndDate = new Date(yesterdayDate);
    yesterdayEndDate.setDate(yesterdayEndDate.getDate() + 1);

    const yesterdaySales = await getSalesStats(yesterdayDate, yesterdayEndDate);

    const oneWeekAgo = new Date(todayDate);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const weeklySales = await getSalesStats(oneWeekAgo, tomorrowDate);

    const prevWeekStartDate = new Date(oneWeekAgo);
    prevWeekStartDate.setDate(prevWeekStartDate.getDate() - 7);
    const prevWeekEndDate = new Date(oneWeekAgo);

    const prevWeekSales = await getSalesStats(
      prevWeekStartDate,
      prevWeekEndDate
    );

    const oneMonthAgo = new Date(todayDate);
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const monthlySales = await getSalesStats(oneMonthAgo, tomorrowDate);

    const monthBeforePrevMonth = new Date(oneMonthAgo);
    monthBeforePrevMonth.setMonth(monthBeforePrevMonth.getMonth() - 1);
    const monthBeforePrevMonthSales = await getSalesStats(
      monthBeforePrevMonth,
      oneMonthAgo
    );

    const dashboardStats = {
      totalItemsInStock,
      lowStockItems,
      todaySales: {
        itemsSold: todaySales[0]?.itemsSold
          ? todaySales[0].itemsSold.toFixed(2)
          : 0,
        moneySold: todaySales[0]?.moneySold
          ? todaySales[0].moneySold.toFixed(2)
          : 0,
      },
      yesterdaySales: {
        itemsSold: yesterdaySales[0]?.itemsSold
          ? yesterdaySales[0].itemsSold.toFixed(2)
          : 0,
        moneySold: yesterdaySales[0]?.moneySold
          ? yesterdaySales[0].moneySold.toFixed(2)
          : 0,
      },
      weeklySales: {
        itemsSold: weeklySales[0]?.itemsSold
          ? weeklySales[0].itemsSold.toFixed(2)
          : 0,
        moneySold: weeklySales[0]?.moneySold
          ? weeklySales[0].moneySold.toFixed(2)
          : 0,
      },
      prevWeekSales: {
        itemsSold: prevWeekSales[0]?.itemsSold
          ? prevWeekSales[0].itemsSold.toFixed(2)
          : 0,
        moneySold: prevWeekSales[0]?.moneySold
          ? prevWeekSales[0].moneySold.toFixed(2)
          : 0,
      },
      monthlySales: {
        itemsSold: monthlySales[0]?.itemsSold
          ? monthlySales[0].itemsSold.toFixed(2)
          : 0,
        moneySold: monthlySales[0]?.moneySold
          ? monthlySales[0].moneySold.toFixed(2)
          : 0,
      },
      monthBeforePrevMonthSales: {
        itemsSold: monthBeforePrevMonthSales[0]?.itemsSold
          ? monthBeforePrevMonthSales[0].itemsSold.toFixed(2)
          : 0,
        moneySold: monthBeforePrevMonthSales[0]?.moneySold
          ? monthBeforePrevMonthSales[0].moneySold.toFixed(2)
          : 0,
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
    const range = req.query.range || "today";
    const paymentModeStats = await getPaymentModeStats(range);


    res.json(paymentModeStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/revenueStats/:interval", async (req, res) => {
  try {
    const today = new Date();
    let startDate, endDate;

    switch (req.params.interval) {
      case "week":
        startDate = new Date(today);
        startDate.setDate(today.getDate() - today.getDay());
        endDate = today;
        break;
      case "month":
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        break;
      case "year":
        startDate = new Date(today.getFullYear(), 0, 1);
        endDate = new Date(today.getFullYear() + 1, 0, 0);
        break;
      default:
        return res.status(400).json({ error: "Invalid interval parameter" });
    }

    const revenueStats = await getRevenueStats(
      startDate,
      endDate,
      req.params.interval
    );

    // Rounding the revenue values to 2 decimal places
    revenueStats.forEach((stat) => {
      if (stat.revenue !== undefined) {
        stat.revenue = stat.revenue.toFixed(2);
      } else {
        stat.revenue = 0; // Set a default value if 'revenue' is undefined
      }
    });

    res.json(revenueStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET top 10 high or least in-demand products within the last 30 days
router.get("/Products/:type", async (req, res) => {
  try {
    const startDate = moment().subtract(30, "days").startOf("day");
    const endDate = moment().endOf("day");

    const isLeastInDemand = req.params.type.toLowerCase() === "least";

    const topProducts = await getTopProducts(
      startDate,
      endDate,
      isLeastInDemand
    );

    // Rounding the totalQuantitySold values to 2 decimal places
    topProducts.forEach((product) => {
      product.totalQuantitySold = product.totalQuantitySold.toFixed(2);
    });

    res.json(topProducts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET top 10 high or least earning products
router.get("/earningProducts/:type", async (req, res) => {
  try {
    const isLeastEarning = req.params.type.toLowerCase() === "least";

    const topEarningProducts = await getTopEarningProducts(isLeastEarning);

    // Rounding the totalEarnings values to 2 decimal places
    topEarningProducts.forEach((product) => {
      product.totalEarnings = product.totalEarnings.toFixed(2);
    });

    res.json(topEarningProducts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

async function getTopEarningProducts(isLeastEarning) {
  try {
    const sortOrder = isLeastEarning ? 1 : -1;

    const topEarningProducts = await Transaction.aggregate([
      {
        $unwind: "$items",
      },
      {
        $group: {
          _id: "$items.code",
          productName: { $first: "$items.name" },
          totalEarnings: { $sum: "$items.totalPrice" },
        },
      },
      {
        $sort: {
          totalEarnings: sortOrder,
        },
      },
      {
        $limit: 10,
      },
    ]);

    return topEarningProducts;
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching top earning products");
  }
}

async function getTopProducts(startDate, endDate, isLeastInDemand) {
  try {
    const sortOrder = isLeastInDemand ? 1 : -1;

    const topProducts = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate.toDate(), $lt: endDate.toDate() },
        },
      },
      {
        $unwind: "$items",
      },
      {
        $group: {
          _id: "$items.code",
          productName: { $first: "$items.name" },
          totalQuantitySold: { $sum: "$items.quantity" },
        },
      },
      {
        $sort: {
          totalQuantitySold: sortOrder,
        },
      },
      {
        $limit: 10,
      },
    ]);

    return topProducts;
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching top products");
  }
}

async function getRevenueStats(startDate, endDate, interval) {
  try {
    if (interval === "week") {
      return await getWeeklyRevenueStats(startDate, endDate);
    } else if (interval === "month") {
      return await getMonthlyRevenueStats(startDate, endDate);
    } else if (interval === "year") {
      return await getYearlyRevenueStats(startDate, endDate);
    } else {
      throw new Error("Invalid interval parameter");
    }
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching revenue stats");
  }
}

async function getYearlyRevenueStats(startDate, endDate) {
  try {
    const monthsInYear = [];

    let currentDate = new Date(startDate);
    let monthNumber = 1;

    while (currentDate <= endDate) {
      const endOfMonth = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        0
      );

      const monthlyRevenueStats = await getMonthlyRevenueStats(
        currentDate,
        endOfMonth
      );

      const totalRevenue = monthlyRevenueStats.reduce(
        (total, month) => total + month.totalRevenue,
        0
      );

      if (totalRevenue > 0) {
        monthsInYear.push({
          monthNumber,
          totalRevenue,
        });
      }

      currentDate.setMonth(currentDate.getMonth() + 1);
      monthNumber++;
    }

    return monthsInYear;
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching yearly revenue stats");
  }
}

async function getMonthlyRevenueStats(startDate, endDate) {
  try {
    const weeksInMonth = [];

    let currentDate = startDate;
    let weekNumber = 1;

    while (currentDate <= endDate) {
      const endOfWeek = new Date(currentDate);
      endOfWeek.setDate(currentDate.getDate() + 6);

      const weeklyRevenueStats = await getWeeklyRevenueStats(
        currentDate,
        endOfWeek
      );

      const totalRevenue = weeklyRevenueStats.reduce(
        (total, week) => total + week.totalRevenue,
        0
      );

      if (totalRevenue > 0) {
        weeksInMonth.push({
          weekNumber,
          totalRevenue,
        });
      }

      currentDate.setDate(currentDate.getDate() + 7);
      weekNumber++;
    }

    return weeksInMonth;
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching monthly revenue stats");
  }
}

async function getWeeklyRevenueStats(startDate, endDate) {
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  try {
    const weeklyRevenueStats = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: { $dayOfWeek: "$createdAt" },
          totalRevenue: {
            $sum: {
              $subtract: [{ $sum: "$items.totalPrice" }, "$discountAmount"],
            },
          },
        },
      },
      {
        $sort: {
          _id: 1,
        },
      },
    ]);

    const nonZeroRevenueStats = weeklyRevenueStats.filter(
      (stat) => stat.totalRevenue > 0
    );

    const formattedStats = nonZeroRevenueStats.map((stat) => ({
      day: daysOfWeek[stat._id - 1],
      totalRevenue: stat.totalRevenue,
    }));

    return formattedStats;
  } catch (error) {
    console.error(error);
    throw new Error("Error fetching weekly revenue stats");
  }
}

async function getPaymentModeStats(range) {
  let startDate, endDate;

  switch (range) {
    case "today":
      startDate = moment().startOf("day");
      endDate = moment().endOf("day");
      break;
    case "currentWeek":
      startDate = moment().startOf("week");
      endDate = moment().endOf("week");
      break;
    case "currentMonth":
      startDate = moment().startOf("month");
      endDate = moment().endOf("month");
      break;
    case "currentYear":
      startDate = moment().startOf("year");
      endDate = moment().endOf("year");
      break;
    default:
      startDate = moment().startOf("day");
      endDate = moment().endOf("day");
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
