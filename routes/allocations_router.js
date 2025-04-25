const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const BudgetAllocationModel = require("../models/budget_allocation_model");
const ActivityLog = require("../models/activity_model");

// Create a new budget allocation
router.post("/", async (req, res) => {
  try {
    const budgetData = req.body;

    // Basic validation
    if (!budgetData.fiscalYear) {
      return res.status(400).json({ error: "Fiscal year is required" });
    }

    if (!budgetData.category) {
      return res.status(400).json({ error: "Category is required" });
    }

    if (budgetData.amount === undefined || budgetData.amount === null) {
      return res.status(400).json({ error: "Amount is required" });
    }

    // Validate amount
    if (typeof budgetData.amount !== 'number' || budgetData.amount < 0) {
      return res.status(400).json({ error: "Amount must be a positive number" });
    }

    // Create new budget allocation
    const newBudget = new BudgetAllocationModel(budgetData);
    const savedBudget = await newBudget.save();

    // Log the creation
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Create Budget Allocation",
      details: `Budget allocation created for ${budgetData.category}, Amount: ${savedBudget.amount}`,
      status: "success",
    });

    res.status(201).json({
      message: "Budget allocation created successfully",
      budget: savedBudget
    });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Create Budget Allocation",
      details: `Error creating budget allocation: ${error.message}`,
      status: "failure",
    });

    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get all budget allocations with filtering options
router.get("/", async (req, res) => {
  try {
    const { fiscalYear, category, status } = req.query;
    
    const filter = {};
    
    // Apply filters if provided
    if (fiscalYear) filter.fiscalYear = fiscalYear;
    if (category) filter.category = category;
    if (status) filter.status = status;
    
    const budgets = await BudgetAllocationModel.find(filter)
      .sort({ fiscalYear: -1, createdAt: -1 });
    
    res.json(budgets);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get budget allocation by ID
router.get("/:budgetId", async (req, res) => {
  try {
    const budgetId = req.params.budgetId;
    
    if (!mongoose.Types.ObjectId.isValid(budgetId)) {
      return res.status(400).json({ error: "Invalid budget allocation ID" });
    }

    const budget = await BudgetAllocationModel.findById(budgetId);
    
    if (!budget) {
      return res.status(404).json({ error: "Budget allocation not found" });
    }
    
    res.json(budget);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Update a budget allocation
router.put("/:budgetId", async (req, res) => {
  try {
    const budgetId = req.params.budgetId;
    
    if (!mongoose.Types.ObjectId.isValid(budgetId)) {
      return res.status(400).json({ error: "Invalid budget allocation ID" });
    }

    const budgetData = req.body;
    
    // Validate amount if provided
    if (budgetData.amount !== undefined) {
      if (typeof budgetData.amount !== 'number' || budgetData.amount < 0) {
        return res.status(400).json({ error: "Amount must be a positive number" });
      }
    }

    const updatedBudget = await BudgetAllocationModel.findByIdAndUpdate(
      budgetId,
      budgetData,
      { new: true, runValidators: true }
    );

    if (!updatedBudget) {
      return res.status(404).json({ error: "Budget allocation not found" });
    }

    // Log the update
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Update Budget Allocation",
      details: `Budget allocation updated, ID: ${budgetId}, Category: ${updatedBudget.category}, Amount: ${updatedBudget.amount}`,
      status: "success",
    });

    res.json({
      message: "Budget allocation updated successfully",
      budget: updatedBudget
    });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Update Budget Allocation",
      details: `Error updating budget allocation: ${error.message}`,
      status: "failure",
    });

    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Delete a budget allocation
router.delete("/:budgetId", async (req, res) => {
  try {
    const budgetId = req.params.budgetId;
    
    if (!mongoose.Types.ObjectId.isValid(budgetId)) {
      return res.status(400).json({ error: "Invalid budget allocation ID" });
    }

    // Find the budget before deleting to get details for logging
    const budget = await BudgetAllocationModel.findById(budgetId);
    if (!budget) {
      return res.status(404).json({ error: "Budget allocation not found" });
    }

    // Prevent deletion of approved or disbursed budgets
    if (['approved', 'disbursed', 'completed'].includes(budget.status)) {
      return res.status(400).json({ 
        error: `Cannot delete budget allocation with status '${budget.status}'`,
        message: "Only pending budget allocations can be deleted"
      });
    }

    await BudgetAllocationModel.findByIdAndDelete(budgetId);

    // Log the deletion
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Delete Budget Allocation",
      details: `Deleted budget allocation, ID: ${budgetId}, Category: ${budget.category}, Fiscal Year: ${budget.fiscalYear}`,
      status: "success",
    });

    res.json({ message: "Budget allocation deleted successfully" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Delete Budget Allocation",
      details: `Error deleting budget allocation: ${error.message}`,
      status: "failure",
    });

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get summary of budget allocations by fiscal year and category
router.get("/summary/by-category", async (req, res) => {
  try {
    const { fiscalYear } = req.query;
    
    const matchStage = fiscalYear ? { fiscalYear: fiscalYear } : {};
    
    const summary = await BudgetAllocationModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            fiscalYear: "$fiscalYear",
            category: "$category"
          },
          totalAmount: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.fiscalYear": -1, "_id.category": 1 } },
      {
        $project: {
          _id: 0,
          fiscalYear: "$_id.fiscalYear",
          category: "$_id.category",
          totalAmount: 1,
          count: 1
        }
      }
    ]);
    
    res.json(summary);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get total budget summary
router.get("/summary/total", async (req, res) => {
  try {
    const { fiscalYear } = req.query;
    
    const matchStage = fiscalYear ? { fiscalYear: fiscalYear } : {};
    
    const summary = await BudgetAllocationModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$fiscalYear",
          totalAmount: { $sum: "$amount" },
          categories: { $push: "$category" }
        }
      },
      {
        $project: {
          _id: 0,
          fiscalYear: "$_id",
          totalAmount: 1,
          categoryCount: { $size: { $setUnion: ["$categories"] } },
          allocationCount: { $size: "$categories" }
        }
      },
      { $sort: { fiscalYear: -1 } }
    ]);
    
    res.json(summary);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

module.exports = router;