const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../models/user_model");

// Login Route
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find the user by email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Check if the user is active
    if (user.status !== "active") {
      return res.status(401).json({
        message: "Inactive user. Contact administrator for assistance.",
      });
    }

    // Compare the provided password with the hashed password in the database
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Generate a JWT token with userId, role, and gender in the payload
    const token = jwt.sign(
      {
        userId: user._id,
        username: user.firstname,
        role: user.roles,
        gender: user.gender,
      },
      process.env.SECRET_KEY,
      { expiresIn: "30m" }
    );

    const refreshToken = jwt.sign(
      {
        userId: user._id,
        username: user.firstname,
        role: user.roles,
        gender: user.gender,
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // Update last login timestamp in the database
    user.lastLogin = new Date();
    await user.save();

    // Send the token in the response
    res.json({ token, refreshToken });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

router.post("/refresh-token", async (req, res) => {
  const { refreshToken } = req.body;

  try {
    // Verify the refresh token
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    // Use the information from the decoded refresh token to generate a new access token
    const newToken = jwt.sign(
      {
        userId: decoded.userId,
        username: decoded.username,
        role: decoded.role,
        gender: decoded.gender,
      },
      process.env.SECRET_KEY,
      { expiresIn: "30m" }
    );

    res.json({ token: newToken });
  } catch (error) {
    console.error(error);
    res.status(401).json({ message: "Invalid refresh token" });
  }
});

module.exports = router;
