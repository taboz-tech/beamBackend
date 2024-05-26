const express = require("express");
const router = express.Router();
const UserModel = require("../models/user_model");
const ActivityLog = require("../models/activity_model");

// POST initialize initial user
router.post("/", async (req, res) => {
  try {
    const {
      firstname,
      lastname,
      email,
      password,
      mobile,
      gender,
      address,
      roles,
    } = req.body;

    // Check if all required fields are provided
    if (
      !firstname ||
      !lastname ||
      !email ||
      !password ||
      !mobile ||
      !gender ||
      !address ||
      !roles
    ) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Check if there are any users in the UserModel
    const userCount = await UserModel.countDocuments();

    if (userCount > 0) {
      return res
        .status(400)
        .json({ error: "Users already exist in the system" });
    }

    // Create the initial user
    const newUser = new UserModel({
      firstname,
      lastname,
      email,
      password,
      mobile,
      gender,
      address,
      roles,
    });

    // Save the initial user
    const savedUser = await newUser.save();

    await ActivityLog.create({
      user: req.user ? req.user._id : null,
      action: "Initialize User",
      details: `Initial user created: ${newUser.firstname} ${newUser.lastname}`,
      status: "success",
    });

    res.status(201).json(savedUser);
  } catch (error) {
    await ActivityLog.create({
      user: req.user ? req.user._id : null,
      action: "Initialize User",
      details: `Error initializing user: ${error.message}`,
      status: "failure",
    });

    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

module.exports = router;
