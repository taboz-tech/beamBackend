const express = require("express");
const router = express.Router();
const Report = require("../models/daily_report_model");

// Route to get all
router.get("/", async (req, res) => {
  try {
    const reports = await Report.find();
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
