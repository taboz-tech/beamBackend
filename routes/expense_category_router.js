const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const CategoryModel = require("../models/expense_category_model");
const ObjectId = mongoose.Types.ObjectId;
const ActivityLog = require("../models/activity_model");
const getUsersWithAdminRole = require("../Functions/User");
const { sendNotification } = require("../socket");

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

// GET all expense categories
router.get("/", async (req, res) => {
  try {
    const categories = await CategoryModel.find();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// POST a new expense category
router.post("/", async (req, res) => {
  const newCategory = new CategoryModel(req.body);

  try {
    const savedCategory = await newCategory.save();
    await handleErrorAndLog(
      req,
      res,
      "Create New Expense Category",
      `New expense category created: ${savedCategory.name} `,
      null
    );

    // Send notification to user (assuming you have the userId)
    const admins = await getUsersWithAdminRole();

    const notification = `New Expense Category Created ${savedCategory.name} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
        await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "New Expense Category Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
    });

    res.status(201).json(savedCategory);
  } catch (err) {
    await handleErrorAndLog(
      req,
      res,
      "Create New Expense  Category",
      `Error creating new expense category: ${err.message}`,
      err
    );
  }
});

// PUT (update) an existing expense category by CategoryID
router.put("/:CategoryID", async (req, res) => {
  const categoryID = req.params.CategoryID;

  // Check if the provided category ID is a valid ObjectId
  if (!ObjectId.isValid(categoryID)) {
    return res.status(400).json({ error: "Invalid Category ID" });
  }
  try {
    const updatedCategory = await CategoryModel.findOneAndUpdate(
      { _id: new ObjectId(categoryID) },
      req.body,
      { new: true }
    );
    await handleErrorAndLog(
      req,
      res,
      "Update Expense Category Record",
      `Expense Category record updated: ${updatedCategory.name}`,
      null
    );

    res.json(updatedCategory);
  } catch (err) {
    await handleErrorAndLog(
      req,
      res,
      "Update Expense Category Record",
      `Error updating expense category record ${categoryID}: ${err.message}`,
      err
    );
  }
});

// DELETE an expense category by CategoryID
router.delete("/:CategoryID", async (req, res) => {
  try {
    const categoryID = req.params.CategoryID;

    // Check if the provided category ID is a valid ObjectId
    if (!ObjectId.isValid(categoryID)) {
      return res.status(400).json({ error: "Invalid Category ID" });
    }

    // Use findOneAndDelete to find and delete the category by its ID
    const deletedCategory = await CategoryModel.findOneAndDelete({
      _id: new ObjectId(categoryID),
    });

    // Check if a category was found and deleted
    if (!deletedCategory) {
      return res.status(404).json({ error: "Category not found" });
    }
    await handleErrorAndLog(
      req,
      res,
      "Delete Expense Category",
      `Expense category deleted: ${deletedCategory.name}`,
      null
    );

    const admins = await getUsersWithAdminRole();

    const notification = `Expense category Deleted ${deletedCategory.name} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
        await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "Delete Expense Category Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
    });

    res.json({ message: "Category deleted" });
  } catch (error) {
    await handleErrorAndLog(
      req,
      res,
      "Delete Expense Category",
      `Error deleting expense category: ${error.message}`,
      error
    );
  }
});

module.exports = router;
