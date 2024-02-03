const express = require("express");
const router = express.Router();
const ActivityLog = require("../models/activity_model");

// Route to get all activity logs with user's firstname and lastname populated
router.get("/", async (req, res) => {
  try {
    const logs = await ActivityLog.find().populate({
      path: "user",
      select: "firstname lastname",
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
