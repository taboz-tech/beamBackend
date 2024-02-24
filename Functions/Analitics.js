const moment = require("moment");
const mongoose = require("mongoose");
const User = require("../models/user_model");
const Package = require("../models/package_model");
const PackageAssignment = require("../models/packageAssignment_model");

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

async function getPackageStatistics() {
  try {
    const today = moment().startOf("day");
    const yesterday = moment().subtract(1, "days").startOf("day");

    const todayCount = await Package.countDocuments({
      createdAt: {
        $gte: today.toDate(),
        $lt: moment(today).endOf("day").toDate(),
      },
    });

    const yesterdayCount = await Package.countDocuments({
      createdAt: {
        $gte: yesterday.toDate(),
        $lt: moment(yesterday).endOf("day").toDate(),
      },
    });

    let todayPercentageChange;
    if (yesterdayCount !== 0) {
      todayPercentageChange =
        ((todayCount - yesterdayCount) / yesterdayCount) * 100;
    } else {
      todayPercentageChange = todayCount === 0 ? 0 : 100;
    }

    const startOfThisWeek = moment().startOf("week");
    const endOfThisWeek = moment().endOf("week");

    const startOfLastWeek = moment().subtract(1, "weeks").startOf("week");
    const endOfLastWeek = moment().subtract(1, "weeks").endOf("week");

    const thisWeekCount = await Package.countDocuments({
      createdAt: {
        $gte: startOfThisWeek.toDate(),
        $lt: endOfThisWeek.toDate(),
      },
    });

    const lastWeekCount = await Package.countDocuments({
      createdAt: {
        $gte: startOfLastWeek.toDate(),
        $lt: endOfLastWeek.toDate(),
      },
    });

    let weekPercentageChange;
    if (lastWeekCount !== 0) {
      weekPercentageChange =
        ((thisWeekCount - lastWeekCount) / lastWeekCount) * 100;
    } else {
      weekPercentageChange = thisWeekCount === 0 ? 0 : 100;
    }

    const startOfThisMonth = moment().startOf("month");
    const endOfThisMonth = moment().endOf("month");

    const startOfLastMonth = moment().subtract(1, "months").startOf("month");
    const endOfLastMonth = moment().subtract(1, "months").endOf("month");

    const thisMonthCount = await Package.countDocuments({
      createdAt: {
        $gte: startOfThisMonth.toDate(),
        $lt: endOfThisMonth.toDate(),
      },
    });

    const lastMonthCount = await Package.countDocuments({
      createdAt: {
        $gte: startOfLastMonth.toDate(),
        $lt: endOfLastMonth.toDate(),
      },
    });

    let monthPercentageChange;
    if (lastMonthCount !== 0) {
      monthPercentageChange =
        ((thisMonthCount - lastMonthCount) / lastMonthCount) * 100;
    } else {
      monthPercentageChange = thisMonthCount === 0 ? 0 : 100;
    }

    return {
      todayCount,
      yesterdayCount,
      todayPercentageChange: todayPercentageChange.toFixed(2),
      thisWeekCount,
      lastWeekCount,
      weekPercentageChange: weekPercentageChange.toFixed(2),
      thisMonthCount,
      lastMonthCount,
      monthPercentageChange: monthPercentageChange.toFixed(2),
    };
  } catch (error) {
    throw new Error("Internal server error");
  }
}

async function getCommonLocations() {
  try {
    // Aggregate query to find the most common sender locations
    const mostCommonSenderLocations = await Package.aggregate([
      { $group: { _id: { $toLower: "$senderLocation" }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Aggregate query to find the most common recipient locations
    const mostCommonRecipientLocations = await Package.aggregate([
      {
        $group: { _id: { $toLower: "$recipientLocation" }, count: { $sum: 1 } },
      },
      { $sort: { count: -1 } },
    ]);

    return {
      mostCommonSenderLocations: mostCommonSenderLocations.slice(0, 5),
      mostCommonRecipientLocations: mostCommonRecipientLocations.slice(0, 5),
    };
  } catch (error) {
    throw new Error("Internal server error");
  }
}

async function getDeliveryStatus() {
  try {
    // Aggregate query to count the number of packages in each delivery status category
    const deliveryStatusCounts = await Package.aggregate([
      {
        $group: {
          _id: "$deliveryStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    // Create an object to store the delivery status breakdown
    const deliveryStatusBreakdown = {};
    deliveryStatusCounts.forEach((status) => {
      deliveryStatusBreakdown[status._id] = status.count;
    });

    return deliveryStatusBreakdown;
  } catch (error) {
    throw new Error("Internal server error");
  }
}

async function getTopAssignedUsers() {
  try {
    // Calculate the date one month ago
    const oneMonthAgo = moment().subtract(1, "months").toDate();

    const topAssignedUsers = await PackageAssignment.aggregate([
      {
        $match: {
          createdAt: { $gte: oneMonthAgo }, // Filter by assignments within the past month
        },
      },
      {
        $group: {
          _id: "$assignedTo",
          totalAssignments: { $sum: 1 },
        },
      },
      {
        $sort: { totalAssignments: -1 },
      },
      {
        $limit: 5,
      },
    ]);

    // Populate the assignedTo field with user documents to get full names
    const populatedTopAssignedUsers = await User.populate(topAssignedUsers, {
      path: "_id",
      select: "firstname lastname",
    });

    return populatedTopAssignedUsers;
  } catch (error) {
    throw new Error("Internal server error");
  }
}

async function getLeastAssignedUsers() {
  try {
    // Calculate the date one month ago
    const oneMonthAgo = moment().subtract(1, "months").toDate();

    const leastAssignedUsers = await PackageAssignment.aggregate([
      {
        $match: {
          createdAt: { $gte: oneMonthAgo }, // Filter by assignments within the past month
        },
      },
      {
        $group: {
          _id: "$assignedTo",
          totalAssignments: { $sum: 1 },
        },
      },
      {
        $sort: { totalAssignments: 1 }, // Sort by total assignments in ascending order
      },
      {
        $limit: 5,
      },
    ]);

    // Populate the assignedTo field with user documents to get full names
    const populatedLeastAssignedUsers = await User.populate(
      leastAssignedUsers,
      { path: "_id", select: "firstname lastname" }
    );

    return populatedLeastAssignedUsers;
  } catch (error) {
    throw new Error("Internal server error");
  }
}
async function getUsersWithLessAssignments() {
  try {
    // Calculate the date one week ago using Moment.js
    const oneWeekAgo = moment().subtract(7, "days").toDate();

    // Find all packages created within the last week
    const recentPackages = await PackageAssignment.find({
      createdAt: { $gte: oneWeekAgo },
    });

    // Count assignments for each user within the last week
    const assignmentCount = {};
    recentPackages.forEach((assignment) => {
      const userId = assignment.assignedTo.toString();
      if (userId in assignmentCount) {
        assignmentCount[userId]++;
      } else {
        assignmentCount[userId] = 1;
      }
    });

    // Filter users with less than 5 assignments within the last week
    const usersWithLessThan5Assignments = Object.keys(assignmentCount).filter(
      (userId) => assignmentCount[userId] < 5
    );

    // Retrieve user details for users with less than 5 assignments within the last week
    const usersData = await User.find({
      _id: { $in: usersWithLessThan5Assignments },
    });

    // Create an array of user objects with ID, name, and number of assignments
    let usersResult = usersData.map((user) => ({
      id: user._id,
      firstname: user.firstname,
      lastname: user.lastname,
      assignmentsCount: assignmentCount[user._id.toString()] || 0,
    }));

    // Sort users by ascending order of assignment count
    usersResult.sort((a, b) => a.assignmentsCount - b.assignmentsCount);

    return usersResult;
  } catch (error) {
    throw new Error("Internal server error");
  }
}

module.exports = {
  getLoggedInUsersAnalytics,
  getPackageStatistics,
  getCommonLocations,
  getDeliveryStatus,
  getTopAssignedUsers,
  getLeastAssignedUsers,
  getUsersWithLessAssignments,
};
