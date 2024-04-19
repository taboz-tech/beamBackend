const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const ActivityLog = require("../models/activity_model");
const ExpenseModel = require("../models/expense_model");
const {
  updateDailyReport,
  decreaseDailyReport,
} = require("../Functions/DailyReport");
const getUsersWithAdminRole = require("../Functions/User");
const { sendNotification } = require("../socket");
const ObjectId = mongoose.Types.ObjectId;

// Function to handle errors and log activity
const handleErrorAndLog = async (req, res, action, details, error) => {
  try {
    await ActivityLog.create({
      user: req.user._id,
      action: action,
      details: details,
      status: error ? "failure" : "success",
    });

    if (error) {
      console.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  } catch (err) {
    console.error("Error logging activity:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// GET all expenses
router.get("/", async (req, res) => {
  try {
    const expenses = await ExpenseModel.find();
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// POST a new expense
router.post("/", async (req, res) => {
  const newExpense = new ExpenseModel(req.body);
  try {
    const savedExpense = await newExpense.save();
    await handleErrorAndLog(
      req,
      res,
      "Create New Expense",
      `New expense created: ${req.body.name} `,
      null
    );
    await updateDailyReport("totalExpenses", savedExpense.amount);

    // Send notification to user (assuming you have the userId)
    const admins = await getUsersWithAdminRole();

    const notification = `New Expense Created ${req.body.name} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
        await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "New Expense Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
    });

    res.status(201).json(savedExpense);
  } catch (err) {
    await handleErrorAndLog(
      req,
      res,
      "Create New Expense",
      `Error creating new expense: ${err.message}`,
      err
    );
  }
});

// PUT (update) an existing expense record by expenseID
router.put("/:expenseID", async (req, res) => {
  const expenseId = req.params.expenseID;
  try {
    // Check if the provided expense ID is a valid ObjectId
    if (!ObjectId.isValid(expenseId)) {
      return res.status(400).json({ error: "Invalid Expense ID" });
    }

    const expense = await ExpenseModel.findById(expenseId);
    await decreaseDailyReport(
      "totalExpenses",
      expense.createdAt,
      expense.amount
    );

    const updatedExpenseRecord = await ExpenseModel.findOneAndUpdate(
      { _id: new ObjectId(expenseId) },
      req.body,
      { new: true }
    );
    await updateDailyReport(
      "totalExpenses",
      updatedExpenseRecord.amount,
      updatedExpenseRecord.createdAt
    );

    await handleErrorAndLog(
      req,
      res,
      "Update Expense Record",
      `Expense record updated: ${updatedExpenseRecord.name}`,
      null
    );

    res.json(updatedExpenseRecord);
  } catch (err) {
    await handleErrorAndLog(
      req,
      res,
      "Update Expense Record",
      `Error updating expense record ${packageId}: ${err.message}`,
      err
    );
  }
});

// DELETE an expense by expenseID
router.delete("/:ExpenseID", async (req, res) => {
  try {
    const expenseId = req.params.ExpenseID;

    // Check if the provided expense ID is a valid ObjectId
    if (!ObjectId.isValid(expenseId)) {
      return res.status(400).json({ error: "Invalid Expense ID" });
    }

    const deletedExpense = await ExpenseModel.findOneAndDelete({
      _id: new ObjectId(expenseId),
    });

    if (!deletedExpense) {
      return res.status(404).json({ error: "Expense not found" });
    }
    await decreaseDailyReport(
      "totalExpenses",
      deletedExpense.createdAt,
      deletedExpense.amount
    );

    await handleErrorAndLog(
      req,
      res,
      "Delete Expense",
      `Expense deleted: ${deletedExpense.name}`,
      null
    );
    const admins = await getUsersWithAdminRole();

    const notification = `Expense Deleted ${deletedExpense.name} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
        await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "Delete Expense Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
    });

    res.json({ message: "Expense deleted" });
  } catch (error) {
    await handleErrorAndLog(
      req,
      res,
      "Delete Expense",
      `Error deleting Expense: ${error.message}`,
      error
    );
  }
});

module.exports = router;
