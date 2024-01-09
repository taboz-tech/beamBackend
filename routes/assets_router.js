const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const AssetsModel = require("../models/assets_model");
const ObjectId = mongoose.Types.ObjectId;

// GET all assets
router.get("/", async (req, res) => {
  try {
    const assets = await AssetsModel.find();
    res.json(assets);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// PUT (update) an existing asset record by assetID
router.put("/:assetID", async (req, res) => {
  try {
    const assetID = req.params.assetID;

    // Check if the provided asset ID is a valid ObjectId
    if (!ObjectId.isValid(assetID)) {
      return res.status(400).json({ error: "Invalid Asset ID" });
    }

    const updatedAssetRecord = await AssetsModel.findOneAndUpdate(
      { _id: new ObjectId(assetID) },
      req.body,
      { new: true }
    );

    if (!updatedAssetRecord) {
      return res.status(404).json({ error: "Asset record not found" });
    }

    res.json(updatedAssetRecord);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// POST a new asset
router.post("/", async (req, res) => {
  try {
    const newAsset = new AssetsModel(req.body);
    const savedAsset = await newAsset.save();
    res.status(201).json(savedAsset);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern && error.keyPattern.serialNumber) {
      // Duplicate serial number error
      res.status(400).json({ error: "Serial number must be unique" });
    } else {
      // Other errors
      res.status(500).json({ error: "Internal Server Error" });
    }
  }
});





// DELETE an asset by AssetID
router.delete("/:AssetID", async (req, res) => {
  try {
    const assetId = req.params.AssetID;

    // Check if the provided asset ID is a valid ObjectId
    if (!ObjectId.isValid(assetId)) {
      return res.status(400).json({ error: "Invalid Asset ID" });
    }

    const filter = { _id: new ObjectId(assetId) };
    const deletedAsset = await AssetsModel.findOneAndDelete(filter);

    if (!deletedAsset) {
      return res.status(404).json({ error: "Asset not found" });
    }

    res.json({ message: "Asset deleted", deletedAsset });
  } catch (error) {
    console.error("Error deleting asset:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


module.exports = router;
