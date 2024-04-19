const express = require("express");
const router = express.Router();
const {
  getLoggedInUsersAnalytics,
  getPackageStatistics,
  getCommonLocations,
  getDeliveryStatus,
  getTopAssignedUsers,
  getLeastAssignedUsers,
  getUsersWithLessAssignments,
} = require("../Functions/Analitics");
const {
  getAllDailyReports,
  getTotalForToday,
} = require("../Functions/DailyReport");

// Route to get analytics
router.get("/stats", async (req, res) => {
  try {
    const userStats = await getLoggedInUsersAnalytics();
    const packageStats = await getPackageStatistics();
    const commonLocations = await getCommonLocations();
    const deliveryStatus = await getDeliveryStatus();
    const topAssignedUsers = await getTopAssignedUsers();
    const leastAssignedUsers = await getLeastAssignedUsers();
    const usersWithLessAssignments = await getUsersWithLessAssignments();
    const dailyReport = await getAllDailyReports();
    const totalSales = await getTotalForToday("sales");
    const totalExpenses = await getTotalForToday("expenses");
    res.json({
      userStats,
      packageStats,
      commonLocations,
      deliveryStatus,
      topAssignedUsers,
      leastAssignedUsers,
      usersWithLessAssignments,
      dailyReport,
      totalSales,
      totalExpenses,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
