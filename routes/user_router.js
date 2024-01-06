const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const UserModel = require("../models/user_model");
const ObjectId = mongoose.Types.ObjectId;
const bcrypt = require("bcrypt");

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

    res.json(updatedUserRecord);
  } catch (error) {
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
    const { firstname, lastname, email, password, mobile, gender } = req.body;

    if (!firstname || !lastname || !email || !password || !mobile || !gender) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const newUser = new UserModel({
      firstname,
      lastname,
      email,
      password, // It will be hashed in the pre-save hook
      mobile,
      gender,
    });

    // Ensure email uniqueness
    try {
      const savedUser = await newUser.save();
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

    res.json({ message: "User deleted" });
  } catch (error) {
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

    res.json(updatedUserRecord);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

module.exports = router;
