const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const UserModel = require("../models/user_model");
const ActivityLog = require("../models/activity_model");
const ObjectId = mongoose.Types.ObjectId;
const bcrypt = require("bcrypt");
const getUsersWithAdminRole = require("../Functions/User");
const { sendNotification } = require("../socket");

// GET all users
router.get("/", async (req, res) => {
  try {
    const users = await UserModel.find();
    res.json(users);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

// PUT (update) an existing user record by userID
router.put("/:userID", async (req, res) => {
  try {
    const userID = req.params.userID;
    const user = await UserModel.findById(userID);

    // Check if the provided user ID is a valid ObjectId
    if (!ObjectId.isValid(userID)) {
      return res.status(400).json({ error: "Invalid User ID" });
    }

    // Check if the update includes a password field
    if (req.body.password) {
      // Hash the password before updating
      const hashedPassword = await bcrypt.hash(req.body.password, 10);
      req.body.password = hashedPassword;
    }

    const updatedUserRecord = await UserModel.findOneAndUpdate(
      { _id: new ObjectId(userID) },
      req.body,
      { new: true }
    );

    if (!updatedUserRecord) {
      return res.status(404).json({ error: "User record not found" });
    }

    await ActivityLog.create({
      user: req.user._id,
      action: "Update User Record",
      details: `User record updated: ${user.firstname} ${user.lastname}`,
      status: "success",
    });

    res.json(updatedUserRecord);
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Update User Record",
      details: `Error updating user record ${userID}: ${error.message}`,
      status: "failure",
    });

    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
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

    const user = await UserModel.findOne({ _id: new ObjectId(userID) });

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

// POST a new user with hashed password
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

    // Ensure email uniqueness
    try {
      const savedUser = await newUser.save();

      await ActivityLog.create({
        user: req.user._id,
        action: "Create New User",
        details: `New user created: ${newUser.firstname} ${newUser.lastname}`,
        status: "success",
      });

      const admins = await getUsersWithAdminRole();

      const notification = `New User Created ${firstname} ${lastname} By ${req.user.firstname} ${req.user.lastname}`;
      admins.forEach(async (adminId) => {
        try {
          await sendNotification(adminId, notification);
        } catch (error) {
          await handleErrorAndLog(
            req,
            res,
            "New User Notification",
            `Error sending notification to admin: ${error}`,
            err
          );
        }
      });

      res.status(201).json(savedUser);
    } catch (error) {
      if (error.code === 11000 && error.keyPattern && error.keyPattern.email) {
        // Duplicate email error
        return res.status(400).json({ error: "Email must be unique" });
      }
      // Other errors
      res
        .status(500)
        .json({ error: "Internal Server Error", details: error.message });
    }
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Create New User",
      details: `Error creating new user: ${error.message}`,
      status: "failure",
    });

    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

// DELETE a user by UserID
router.delete("/:userID", async (req, res) => {
  try {
    const userID = req.params.userID;

    // Check if the provided user ID is a valid ObjectId
    if (!ObjectId.isValid(userID)) {
      return res.status(400).json({ error: "Invalid User ID" });
    }

    const deletedUser = await UserModel.findOneAndDelete({
      _id: new ObjectId(userID),
    });


    if (!deletedUser) {
      return res.status(404).json({ error: "User not found" });
    }

    await ActivityLog.create({
      user: req.user._id,
      action: "Delete User",
      details: `User deleted: ${deletedUser.firstname} ${deletedUser.lastname}`,
      status: "success",
    });

    const admins = await getUsersWithAdminRole();

    const notification = `User Deleted ${deletedUser.firstname} ${deletedUser.lastname} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
        await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "Delete User Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
    });

    res.json({ message: "User deleted" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Delete User",
      details: `Error deleting user ${req.params.userID}: ${error.message}`,
      status: "failure",
    });

    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// PUT (update) user status by userID
router.put("/:userID/status", async (req, res) => {
  try {
    const userID = req.params.userID;

    // Check if the provided user ID is a valid ObjectId
    if (!ObjectId.isValid(userID)) {
      return res.status(400).json({ error: "Invalid User ID" });
    }

    const user = await UserModel.findById(userID);
    const { status } = req.body;

    // Check if the request contains the 'status' field
    if (!status || (status !== "active" && status !== "inactive")) {
      return res.status(400).json({ error: "Invalid status value" });
    }

    const updatedUserRecord = await UserModel.findOneAndUpdate(
      { _id: new ObjectId(userID) },
      { status },
      { new: true }
    );

    if (!updatedUserRecord) {
      return res.status(404).json({ error: "User record not found" });
    }

    await ActivityLog.create({
      user: req.user._id,
      action: "Update User Status",
      details: `User status updated: ${user.firstname} ${user.lastname} (${status})`,
      status: "success",
    });

    res.json(updatedUserRecord);
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Update User Status",
      details: `Error updating user status ${userID}: ${error.message}`,
      status: "failure",
    });
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

module.exports = router;
