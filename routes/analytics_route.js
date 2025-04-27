const express = require("express");
const router = express.Router();
const {
  getAnalytics,
} = require("../Functions/Analitics");

// Comprehensive route for all analytics data
router.get("/", async (req, res) => {
  try {
    const analytics = await getAnalytics();
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
