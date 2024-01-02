const express = require("express");
const router = express.Router();
const TransactionsModel = require("../models/transactions_model");
const ItemsModel = require("../models/items_model");

// Middleware to check item existence and quantity
const checkItem = async (item) => {
  const existingItem = await ItemsModel.findOne({ code: item.code });
  if (!existingItem) {
    throw new Error(`Item with code ${item.code} not found`);
  }

  if (existingItem.quantity < item.quantity) {
    throw new Error(`Insufficient quantity for item ${item.code}`);
  }

  existingItem.quantity -= item.quantity;
  await existingItem.save();
};

// Getting all
router.get("/", async (req, res) => {
  try {
    const transactions = await TransactionsModel.find();
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Creating a new transaction
router.post("/", async (req, res) => {
  try {
    const {
      items,
      customerDetails,
      amountTendered,
      paymentMode,
      change,
      cumulativeAmount,
      discountAmount,
    } = req.body;

    const staffName = `${req.user.firstname} ${req.user.lastname}`;
    const status = "completed";

    // Validate input
    if (!items || items.length === 0) {
      return res.status(400).json({ message: "Items are required" });
    }

    // Parallelize item deduction
    await Promise.all(items.map(checkItem));

    // Create transaction
    const newTransaction = new TransactionsModel({
      items,
      customerDetails,
      amountTendered,
      paymentMode,
      change,
      cumulativeAmount,
      discountAmount,
      staffName,
      status,
    });

    const savedTransaction = await newTransaction.save();
    res.status(201).json(savedTransaction);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
