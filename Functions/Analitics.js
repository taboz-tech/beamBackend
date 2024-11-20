const moment = require("moment");
const mongoose = require("mongoose");
const User = require("../models/user_model");

async function getLoggedInUsersAnalytics() {
  try {
    // Calculate the start of the current day and yesterday
    const startOfToday = moment().startOf("day");
    const startOfYesterday = moment().subtract(1, "days").startOf("day");

    // Query to find users who have logged in today
    const loggedInUsersTodayCount = await User.countDocuments({
      lastLogin: { $gte: startOfToday.toDate() },
    });

    // Query to find users who have logged in yesterday
    const loggedInUsersYesterdayCount = await User.countDocuments({
      lastLogin: {
        $gte: startOfYesterday.toDate(),
        $lt: startOfToday.toDate(),
      },
    });

    // Query to find all users who have logged in at least once
    const loggedInUsersCount = await User.countDocuments({
      lastLogin: { $ne: null },
    });

    // Calculate the percentage change from yesterday
    const percentageChangeFromYesterday = calculatePercentageChange(
      loggedInUsersYesterdayCount,
      loggedInUsersTodayCount
    );

    return {
      loggedInUsersCount,
      loggedInUsersTodayCount,
      percentageChangeFromYesterday,
    };
  } catch (error) {
    throw new Error("Internal server error");
  }
}

// Function to calculate percentage change
function calculatePercentageChange(previousCount, currentCount) {
  if (previousCount === 0 && currentCount === 0) {
    return 0; // If both counts are 0, indicate no change
  } else if (previousCount === 0) {
    return 100; // If yesterday's count is 0 and today's count is not 0, set percentage change to 100%
  } else {
    return ((currentCount - previousCount) / previousCount) * 100;
  }
}

module.exports = {
  getLoggedInUsersAnalytics,
};
