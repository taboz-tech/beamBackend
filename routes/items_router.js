const express = require("express");
const router = express.Router();
const ItemsModel = require("../models/items_model");

// Getting all
router.get("/", async (req, res) => {
  try {
    const items = await ItemsModel.find();
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Deleting an item
router.delete("/:id", async (req, res) => {
  const itemId = req.params.id;

  try {
    const deleteItem = await ItemsModel.findByIdAndDelete(itemId);

    if (!deleteItem) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.status(200).json({ message: "Item deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
});

// Updating quantity of an item
router.put("/update/:id", async (req, res) => {
  const itemId = req.params.id;
  const { quantity } = req.body;

  try {
    const item = await ItemsModel.findById(itemId);

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    // If item.quantity is null, treat it as 0
    const currentQuantity = item.quantity || 0;

    // Ensure that quantity is a valid number
    const parsedQuantity = Number(quantity);

    if (isNaN(parsedQuantity)) {
      return res.status(400).json({ message: "Invalid quantity provided" });
    }

    const newQuantity = currentQuantity + parsedQuantity;

    await ItemsModel.updateOne({ _id: itemId }, { quantity: newQuantity });

    res.status(200).json({ message: "Item quantity updated successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
});

// Creating an Item
router.post("/", async (req, res) => {
  try {
    // Check if an item with the same code already exists
    const existingCodeItem = await ItemsModel.findOne({ code: req.body.code });
    if (existingCodeItem) {
      return res
        .status(409)
        .json({ message: "Item with the same code already exists." });
    }

    // Check if an item with the same name already exists
    const existingNameItem = await ItemsModel.findOne({ name: req.body.name });
    if (existingNameItem) {
      return res
        .status(409)
        .json({ message: "Item with the same name already exists." });
    }

    // If no existing items, create a new one
    const newItem = await ItemsModel.create(req.body);
    res.status(201).json(newItem);
  } catch (err) {
    // Handle other errors
    res.status(400).json({ message: err.message });
  }
});

// Check if item code exists
router.get("/check/:code", async (req, res) => {
  const { code } = req.params;

  try {
    const item = await ItemsModel.findOne({ code });

    if (item) {
      res.json({ exists: true });
    } else {
      res.json({ exists: false });
    }
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
});

// Updating all details of an item
router.put("/:id", async (req, res) => {
  const itemId = req.params.id;

  try {
    const existingItem = await ItemsModel.findById(itemId);

    if (!existingItem) {
      return res.status(404).json({ message: "Item not found" });
    }

    // Update all details based on the request body
    const updatedItem = await ItemsModel.findByIdAndUpdate(itemId, req.body, {
      new: true, // Returns the updated document
    });

    res.status(200).json({ message: "Item details updated successfully", updatedItem });
  } catch (err) {
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
});


module.exports = router;
