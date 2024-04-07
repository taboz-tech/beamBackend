const express = require("express");
const router = express.Router();
const User = require("../models/user_model");
const ActivityLog = require("../models/activity_model");
const mongoose = require("mongoose");
const ObjectId = mongoose.Types.ObjectId;

// Route to update user information
router.put("/update/:id", async (req, res) => {
  const userId = req.params.id;
  const updateDetails = req.body;

  try {
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if the user making the request is the same as the user to be updated
    if (user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    // Update user details
    Object.assign(user, updateDetails);
    await user.save();

    // Log the activity after successful update
    await ActivityLog.create({
      user: req.user._id,
      action: "Update Personal Information",
      details: `${user.firstname} ${user.lastname} information updated`,
      status: "success"
    });

    return res
      .status(200)
      .json({ message: "User information updated successfully" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Update Personal Information",
      details: `Error updating user ${userId} information: ${error.message}`,
      status: "failure"
    });
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

// Route to update password
router.put("/update-password/:id", async (req, res) => {
  const userId = req.params.id;
  const { oldPassword, newPassword } = req.body;

  try {
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if the user making the request is the same as the user to update the password
    if (user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    // Verify old password
    const isPasswordMatch = await user.comparePassword(oldPassword);
    if (!isPasswordMatch) {
      return res.status(400).json({ error: "Incorrect old password" });
    }

    // Update password
    user.password = newPassword; // Assuming the password is in plain text
    await user.save();

    await ActivityLog.create({
      user: req.user._id,
      action: "Personal Password Update",
      details: `Password updated for user ${user.firstname} ${user.lastname}`,
      status: "success"
    });

    return res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Update Password",
      details: `Error updating password for user ${userId}: ${error.message}`,
      status: "failure"
    });

    return res.status(500).json({ error: "Internal Server Error" });
  }
});

// GET a specific user by UserID
router.get("/:userID", async (req, res) => {
  try {
    const userID = req.params.userID;

    // Check if the provided user ID is a valid ObjectId
    if (!ObjectId.isValid(userID)) {
      return res.status(400).json({ error: "Invalid User ID" });
    }

    const user = await User.findOne({ _id: new ObjectId(userID) });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

// GET all users
router.get("/", async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

// GET user's full name and last login time
router.get("/fullname/:userID", async (req, res) => {
  try {
    const userID = req.params.userID;

    // Check if the provided user ID is a valid ObjectId
    if (!ObjectId.isValid(userID)) {
      return res.status(400).json({ error: "Invalid User ID" });
    }

    const user = await User.findOne({ _id: new ObjectId(userID) });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Combine first name and last name to get full name
    const fullName = `${user.firstname} ${user.lastname}`;

    // Get last login time
    const lastLogin = user.lastLogin || "Never logged in";

    res.json({ fullName, lastLogin });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

module.exports = router;
