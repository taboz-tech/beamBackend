const moment = require("moment");
const mongoose = require("mongoose");
const User = require("../models/user_model");
const School = require("../models/school_model");
const Student = require("../models/student_model");
const Payment = require("../models/payment_model");
const BudgetAllocation = require("../models/allocations_model");
const AuditTrail = require("../models/audit_model");
const District = require("../models/district_model");

// Combined analytics function that returns both user stats and dashboard stats
async function getAnalytics() {
  try {
    // Get user analytics
    const userStats = await getUserAnalytics();
    
    // Get dashboard analytics
    const dashboardStats = await getDashboardAnalytics();
    
    return {
      userStats,
      dashboardStats
    };
  } catch (error) {
    console.error("Analytics error:", error);
    throw new Error("Error generating analytics: " + error.message);
  }
}

// User analytics function
async function getUserAnalytics() {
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

    // Get user role distribution
    const userRoleDistribution = await User.aggregate([
      { $unwind: "$roles" },
      { $group: { _id: "$roles", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Get active vs inactive users
    const activeUsers = await User.countDocuments({ status: "active" });
    const inactiveUsers = await User.countDocuments({ status: { $ne: "active" } });

    // Get recent user registrations (last 30 days)
    const thirtyDaysAgo = moment().subtract(30, "days").toDate();
    const recentRegistrations = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Get user activity over time (last 7 days)
    const userActivityData = [];
    for (let i = 6; i >= 0; i--) {
      const day = moment().subtract(i, "days");
      const startOfDay = day.clone().startOf("day").toDate();
      const endOfDay = day.clone().endOf("day").toDate();
      
      const count = await User.countDocuments({
        lastLogin: { $gte: startOfDay, $lte: endOfDay }
      });
      
      userActivityData.push({
        date: day.format("YYYY-MM-DD"),
        count
      });
    }

    return {
      overview: {
        loggedInUsersCount,
        loggedInUsersTodayCount,
        percentageChangeFromYesterday,
        activeUsers,
        inactiveUsers,
        recentRegistrations
      },
      userRoleDistribution,
      userActivityData
    };
  } catch (error) {
    throw new Error("Error generating user analytics: " + error.message);
  }
}

// Dashboard analytics function
async function getDashboardAnalytics() {
  try {
    const currentYear = moment().format('YYYY');
    const currentMonth = moment().format('MM');
    
    // Get overall system statistics
    const totalSchools = await School.countDocuments();
    const totalStudents = await Student.countDocuments({ status: "active" });
    const totalDistricts = await District.countDocuments({ status: "active" });
    const totalUsers = await User.countDocuments({ status: "active" });
    
    // Fix - Check if there are any payments first
    const paymentExists = await Payment.countDocuments();
    
    // Initialize default values for payment metrics
    let totalPaymentAmount = 0;
    let currentMonthAmount = 0;
    let prevMonthAmount = 0;
    let monthOverMonthChange = 0;
    let paymentsByType = [];
    let monthlyPayments = [];
    let termPayments = [];
    let paymentMethodDistribution = [];
    let paymentStatusDistribution = [];
    let paidStudentsCount = 0;
    let paymentCoverage = 0;
    
    // Only run payment aggregations if payments exist
    if (paymentExists > 0) {
      // Get payment statistics
      const totalPaymentsAmount = await Payment.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]);
      
      totalPaymentAmount = totalPaymentsAmount.length > 0 ? totalPaymentsAmount[0].total : 0;
      
      // Get current month's payments
      const startOfMonth = moment().startOf('month').toDate();
      const endOfMonth = moment().endOf('month').toDate();
      
      const currentMonthPayments = await Payment.aggregate([
        { 
          $match: { 
            status: "completed", 
            paymentDate: { $gte: startOfMonth, $lte: endOfMonth } 
          } 
        },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]);
      
      currentMonthAmount = currentMonthPayments.length > 0 ? currentMonthPayments[0].total : 0;
      
      // Get previous month's payments for comparison
      const startOfPrevMonth = moment().subtract(1, 'month').startOf('month').toDate();
      const endOfPrevMonth = moment().subtract(1, 'month').endOf('month').toDate();
      
      const prevMonthPayments = await Payment.aggregate([
        { 
          $match: { 
            status: "completed", 
            paymentDate: { $gte: startOfPrevMonth, $lte: endOfPrevMonth } 
          } 
        },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]);
      
      prevMonthAmount = prevMonthPayments.length > 0 ? prevMonthPayments[0].total : 0;
      monthOverMonthChange = calculatePercentageChange(prevMonthAmount, currentMonthAmount);
      
      // Get payment type distribution - only run if there are completed payments
      const completedPaymentsExist = await Payment.countDocuments({ status: "completed" });
      if (completedPaymentsExist > 0) {
        paymentsByType = await Payment.aggregate([
          { $match: { status: "completed" } },
          { $group: { _id: "$paymentType", total: { $sum: "$amount" }, count: { $sum: 1 } } }
        ]);
      }
      
      // Get monthly payment trends for current year
      monthlyPayments = await Payment.aggregate([
        { 
          $match: { 
            status: "completed", 
            paymentDate: { 
              $gte: new Date(`${currentYear}-01-01`), 
              $lte: new Date(`${currentYear}-12-31`) 
            } 
          } 
        },
        {
          $group: {
            _id: { $month: "$paymentDate" },
            total: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        },
        { $sort: { "_id": 1 } }
      ]);
      
      // Get term-based payment distribution
      termPayments = await Payment.aggregate([
        { $match: { status: "completed", academicYear: currentYear } },
        {
          $group: {
            _id: "$term",
            total: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        },
        { $sort: { "_id": 1 } }
      ]);
      
      // Get payment method distribution
      paymentMethodDistribution = await Payment.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: "$paymentMethod", total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]);
      
      // Get payment status distribution - include empty statuses too
      paymentStatusDistribution = await Payment.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]);
      
      // Count total paid students across all schools
      const totalPaidStudents = await Payment.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: "$student" } },
        { $count: "total" }
      ]);
      
      paidStudentsCount = totalPaidStudents.length > 0 ? totalPaidStudents[0].total : 0;
      paymentCoverage = totalStudents > 0 ? (paidStudentsCount / totalStudents) * 100 : 0;
    }
    
    // Get budget allocation status
    const budgetAllocationStatus = await BudgetAllocation.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$amount" } } }
    ]);
    
    // Get pending approvals count
    const pendingApprovals = await BudgetAllocation.countDocuments({ status: "pending" });
    
    // Get total allocated budget for current fiscal year
    const currentFiscalYear = currentYear;
    const allocatedBudget = await BudgetAllocation.aggregate([
      { $match: { fiscalYear: currentFiscalYear } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    
    const totalAllocatedBudget = allocatedBudget.length > 0 ? allocatedBudget[0].total : 0;
    const budgetUtilizationRate = totalPaymentAmount > 0 && totalAllocatedBudget > 0 ? 
                                  (totalPaymentAmount / totalAllocatedBudget) * 100 : 0;
    
    // Get budget allocation by category
    const budgetByCategory = await BudgetAllocation.aggregate([
      { $match: { fiscalYear: currentFiscalYear } },
      {
        $group: {
          _id: "$category",
          allocated: { $sum: "$amount" }
        }
      }
    ]);
    
    // Calculate budget utilization by category - with improved handling when no payments
    const budgetUtilizationByCategory = budgetByCategory.map(budget => {
      // Default utilization to 0 if no payments exist for this category
      let utilized = 0;
      
      if (paymentExists > 0) {
        const matchingPaymentType = paymentsByType.find(p => p._id === budget._id);
        if (matchingPaymentType) {
          utilized = matchingPaymentType.total;
        }
      }
      
      // Calculate remaining balance for this category
      const balance = budget.allocated - utilized;
      const utilizationRate = budget.allocated > 0 ? (utilized / budget.allocated) * 100 : 0;
      
      return {
        category: budget._id,
        allocated: budget.allocated,
        utilized: utilized,
        balance: balance,
        utilizationRate: utilizationRate
      };
    });
    
    // NEW: Calculate overall budget balance
    const totalUtilized = totalPaymentAmount || 0;
    const totalBalance = totalAllocatedBudget - totalUtilized;
    
    // NEW: Create budget balance summary for pie chart
    const budgetBalanceSummary = {
      totalAllocated: totalAllocatedBudget,
      totalUtilized: totalUtilized,
      totalBalance: totalBalance,
      utilizationRate: budgetUtilizationRate,
      categoryBreakdown: budgetUtilizationByCategory
    };
    
    // Create default empty arrays for metrics that might be empty
    let schoolFundingStats = [];
    let provinceFundingDistribution = [];
    let topPerformingSchools = [];
    let schoolPaymentTrends = [];
    
    // Only perform complex school funding aggregations if payments exist
    if (paymentExists > 0) {
      // Get schools with their funding statistics
      schoolFundingStats = await School.aggregate([
        {
          $lookup: {
            from: "payments",
            localField: "_id",
            foreignField: "school",
            as: "schoolPayments"
          }
        },
        {
          $lookup: {
            from: "students",
            localField: "_id", 
            foreignField: "school",
            as: "schoolStudents"
          }
        },
        {
          $lookup: {
            from: "districts",
            localField: "district",
            foreignField: "_id",
            as: "districtInfo"
          }
        },
        { $unwind: { path: "$districtInfo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            schoolName: "$name",
            districtName: "$districtInfo.name",
            region: "$districtInfo.region",
            province: "$districtInfo.province",
            totalStudents: { $size: "$schoolStudents" },
            totalPayments: { $size: "$schoolPayments" },
            totalFunding: {
              $reduce: {
                input: "$schoolPayments",
                initialValue: 0,
                in: { $add: ["$$value", { $ifNull: ["$$this.amount", 0] }] }
              }
            },
            paidStudentsCount: {
              $size: {
                $setUnion: "$schoolPayments.student"
              }
            }
          }
        },
        {
          $addFields: {
            averagePayment: {
              $cond: [
                { $eq: ["$totalPayments", 0] },
                0,
                { $divide: ["$totalFunding", "$totalPayments"] }
              ]
            },
            paymentCoverage: {
              $cond: [
                { $eq: ["$totalStudents", 0] },
                0,
                { $multiply: [{ $divide: ["$paidStudentsCount", "$totalStudents"] }, 100] }
              ]
            }
          }
        },
        { $sort: { totalFunding: -1 } }
      ]);
      
      // Get province-based funding distribution
      provinceFundingDistribution = await Payment.aggregate([
        {
          $lookup: {
            from: "schools",
            localField: "school",
            foreignField: "_id",
            as: "schoolInfo"
          }
        },
        { $unwind: { path: "$schoolInfo", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "districts",
            localField: "schoolInfo.district",
            foreignField: "_id",
            as: "districtInfo"
          }
        },
        { $unwind: { path: "$districtInfo", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$districtInfo.province",
            totalFunding: { $sum: "$amount" },
            schoolCount: { $addToSet: "$school" }
          }
        },
        {
          $project: {
            province: { $ifNull: ["$_id", "Unknown"] },
            totalFunding: 1,
            schoolCount: { $size: "$schoolCount" }
          }
        },
        { $sort: { totalFunding: -1 } }
      ]);
      
      // Get top performing schools
      topPerformingSchools = await School.aggregate([
        {
          $lookup: {
            from: "payments",
            localField: "_id",
            foreignField: "school",
            as: "payments"
          }
        },
        {
          $lookup: {
            from: "students", 
            localField: "_id",
            foreignField: "school",
            as: "students"
          }
        },
        {
          $project: {
            schoolName: "$name",
            totalStudents: { $size: "$students" },
            totalFunding: {
              $reduce: {
                input: "$payments",
                initialValue: 0,
                in: { $add: ["$$value", { $ifNull: ["$$this.amount", 0] }] }
              }
            },
            uniqueStudentsPaid: {
              $size: {
                $setUnion: "$payments.student"
              }
            }
          }
        },
        {
          $addFields: {
            amountPerStudent: {
              $cond: [
                { $eq: ["$uniqueStudentsPaid", 0] },
                0,
                { $divide: ["$totalFunding", "$uniqueStudentsPaid"] }
              ]
            },
            paymentCoverage: {
              $cond: [
                { $eq: ["$totalStudents", 0] },
                0,
                { $multiply: [{ $divide: ["$uniqueStudentsPaid", "$totalStudents"] }, 100] }
              ]
            }
          }
        },
        { $sort: { amountPerStudent: -1 } },
        { $limit: 5 }
      ]);
    }
    
    // Get student enrollment by province/region - without relying on payment data
    const studentsByRegion = await Student.aggregate([
      { $match: { status: "active" } },
      {
        $lookup: {
          from: "schools",
          localField: "school",
          foreignField: "_id",
          as: "schoolInfo"
        }
      },
      { $unwind: { path: "$schoolInfo", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "districts",
          localField: "schoolInfo.district",
          foreignField: "_id",
          as: "districtInfo"
        }
      },
      { $unwind: { path: "$districtInfo", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            province: { $ifNull: ["$districtInfo.province", "Unknown"] },
            region: { $ifNull: ["$districtInfo.region", "Unknown"] }
          },
          studentCount: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 1,
          province: "$_id.province",
          region: "$_id.region",
          studentCount: 1
        }
      },
      { $sort: { studentCount: -1 } }
    ]);
    
    // Get recent audit trails
    const recentAudits = await AuditTrail.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("institution", "name");
    
    // Get audit findings statistics
    const auditFindings = await AuditTrail.aggregate([
      { $unwind: { path: "$findings", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ["$findings.type", "Unknown"] },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    // Get recent payments - with proper handling if no payments
    const recentPayments = paymentExists > 0 ? 
      await Payment.find()
        .sort({ paymentDate: -1 })
        .limit(10)
        .populate("student", "firstname lastname")
        .populate("school", "name") : [];
    
    return {
      systemOverview: {
        totalSchools,
        totalStudents,
        totalDistricts,
        totalUsers,
        totalPaymentAmount,
        currentMonthAmount,
        monthOverMonthChange,
        pendingApprovals,
        totalAllocatedBudget,
        budgetUtilizationRate,
        paymentCoverage,
        paidStudentsCount,
        totalBalance // NEW: Added total budget balance
      },
      paymentAnalytics: {
        paymentsByType,
        monthlyPayments,
        termPayments,
        paymentMethodDistribution,
        paymentStatusDistribution
      },
      budgetAnalytics: {
        budgetAllocationStatus,
        budgetUtilizationByCategory,
        budgetBalanceSummary // NEW: Added budget balance summary
      },
      schoolFundingTable: schoolFundingStats,
      geographicDistribution: {
        provinceFundingDistribution,
        studentsByRegion
      },
      schoolPerformance: {
        topPerformingSchools,
        schoolPaymentTrends
      },
      auditAnalytics: {
        auditFindings
      },
      recentActivity: {
        recentPayments,
        recentAudits
      }
    };
  } catch (error) {
    console.error("Dashboard analytics error:", error);
    throw new Error("Error generating dashboard analytics: " + error.message);
  }
}

// Helper function to calculate percentage change
function calculatePercentageChange(previousCount, currentCount) {
  if (previousCount === 0 && currentCount === 0) {
    return 0; // If both counts are 0, indicate no change
  } else if (previousCount === 0) {
    return 100; // If previous count is 0 and current count is not 0, set percentage change to 100%
  } else {
    return ((currentCount - previousCount) / previousCount) * 100;
  }
}

module.exports = {
  getAnalytics
};