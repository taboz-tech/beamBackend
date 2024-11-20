const express = require("express");
const router = express.Router();
const {
  getLoggedInUsersAnalytics,
} = require("../Functions/Analitics");

// Route to get analytics
router.get("/stats", async (req, res) => {
  try {
    const userStats = await getLoggedInUsersAnalytics();
    res.json({
      userStats,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
