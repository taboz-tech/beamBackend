const moment = require("moment");
const DailyReport = require("../models/daily_report_model"); // Import your DailyReport model

// Function to update daily report based on transaction type and amount
async function updateDailyReport(
  transactionType,
  amount = 0,
  createdAt = null
) {
  try {
    let queryOptions = {};

    // Determine the date range based on the provided createdAt or default to today
    if (createdAt) {
      const targetDateStart = moment(createdAt).startOf("day");
      const targetDateEnd = moment(createdAt).endOf("day");
      queryOptions = {
        createdAt: {
          $gte: targetDateStart.toDate(),
          $lt: targetDateEnd.toDate(),
        },
      };
    } else {
      const todayStart = moment().startOf("day");
      const todayEnd = moment().endOf("day");
      queryOptions = {
        createdAt: { $gte: todayStart.toDate(), $lt: todayEnd.toDate() },
      };
    }
    // Find the DailyReport document based on the query options
    let dailyReport = await DailyReport.findOne(queryOptions);

    if (!dailyReport) {
      // If no report exists for today, create a new one with default values
      dailyReport = new DailyReport({
        totalSales: 0,
        totalExpenses: 0,
        packagesReceived: 0,
        packagesDelivered: 0,
      });
    }

    // Update the daily report based on the transaction type
    switch (transactionType) {
      case "totalSales":
        dailyReport.totalSales += amount;
        break;
      case "totalExpenses":
        dailyReport.totalExpenses += amount;
        break;
      case "packagesReceived":
        dailyReport.packagesReceived += 1;
        break;
      case "packagesDelivered":
        dailyReport.packagesDelivered += 1;
        break;
      default:
        throw new Error("Invalid transaction type");
    }

    // Save the updated daily report to the database
    await dailyReport.save();
  } catch (error) {
    console.error("Error updating daily report:", error.message);
  }
}

// Function to decrease values in the daily report based on a specific date
async function decreaseDailyReport(transactionType, createdAt, amount = 0) {
  try {
    // Parse the provided createdAt date using moment and extract the date part
    const targetDateStart = moment(createdAt).startOf("day");
    const targetDateEnd = moment(createdAt).endOf("day");

    // Find the DailyReport document for the specified target date
    let dailyReport = await DailyReport.findOne({
      createdAt: {
        $gte: targetDateStart.toDate(),
        $lt: targetDateEnd.toDate(),
      },
    });

    if (!dailyReport) {
      return;
    }

    // Update the daily report based on the transaction type
    switch (transactionType) {
      case "totalSales":
        dailyReport.totalSales -= amount;
        break;
      case "totalExpenses":
        dailyReport.totalExpenses -= amount;
        break;
      case "packagesReceived":
        if (dailyReport.packagesReceived > 0) {
          dailyReport.packagesReceived -= 1;
        }
        break;
      case "packagesDelivered":
        if (dailyReport.packagesDelivered > 0) {
          dailyReport.packagesDelivered -= 1;
        }
        break;
      default:
        throw new Error("Invalid transaction type");
    }

    // Save the updated daily report (or newly created report) to the database
    await dailyReport.save();
  } catch (error) {
    console.error("Error updating daily report:", error.message);
  }
}

async function getAllDailyReports() {
  try {
    const reports = await DailyReport.find(); // Retrieve all documents from DailyReport collection
    return reports;
  } catch (error) {
    console.error("Error fetching daily reports:", error);
    throw error; // Forward the error for handling upstream
  }
}

async function getTotalForToday(type) {
  try {
    // Get current date
    const today = moment().startOf("day"); // Start of today (00:00:00)

    // Find reports for today
    const reports = await DailyReport.find({
      createdAt: {
        $gte: today.toDate(), // Start of today
        $lt: moment(today).endOf("day").toDate(), // End of today (23:59:59)
      },
    });

    // Calculate total based on the specified type
    let total = 0;
    if (type === "sales") {
      total = reports.reduce((sum, report) => sum + report.totalSales, 0);
    } else if (type === "expenses") {
      total = reports.reduce((sum, report) => sum + report.totalExpenses, 0);
    } else {
      throw new Error("Invalid type. Specify 'sales' or 'expenses'.");
    }

    return total;
  } catch (error) {
    console.error("Error calculating total for today:", error);
    throw error; // Forward the error for handling upstream
  }
}

module.exports = {
  updateDailyReport,
  decreaseDailyReport,
  getAllDailyReports,
  getTotalForToday,
};
