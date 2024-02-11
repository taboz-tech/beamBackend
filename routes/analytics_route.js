const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const User = require("../models/user_model");
const Package = require("../models/package_model");
const PackageAssignment = require("../models/packageAssignment_model");
const moment = require("moment");
const {
  getLoggedInUsersAnalytics,
  getPackageStatistics,
  getCommonLocations,
  getDeliveryStatus,
  getTopAssignedUsers,
  getLeastAssignedUsers,
  getUsersWithLessAssignments,
} = require("../Functions/Analitics");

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
    res.json({
      userStats,
      packageStats,
      commonLocations,
      deliveryStatus,
      topAssignedUsers,
      leastAssignedUsers,
      usersWithLessAssignments,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
