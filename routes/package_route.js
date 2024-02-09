const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Package = require("../models/package_model");
const ActivityLog = require("../models/activity_model");
const { sendNotification } = require("../socket");
const getUsersWithAdminRole = require("../Functions/User");
const ObjectId = mongoose.Types.ObjectId;

// Function to handle errors and log activity
const handleErrorAndLog = async (req, res, action, details, error) => {
  try {
    await ActivityLog.create({
      user: req.user._id,
      action: action,
      details: details,
      status: error ? "failure" : "success",
    });

    if (error) {
      console.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  } catch (err) {
    console.error("Error logging activity:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Route to get all packages
router.get("/", async (req, res) => {
  try {
    const packages = await Package.find();
    res.json(packages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Route to create a new package
router.post("/", async (req, res) => {
  const {
    senderName,
    senderAddress,
    recipientName,
    recipientAddress,
    senderLocation,
    recipientLocation,
    additionalNotes,
    weight,
    senderPhone,
    recipientPhone,
    packageDescription,
  } = req.body;

  const date = new Date();
  const year = date.getFullYear().toString().substring(2);
  const month = ("0" + (date.getMonth() + 1)).slice(-2);

  // Find packages created within the current month
  const packagesWithinMonth = await Package.find({
    ref: { $regex: `PKG${month}${year}` },
  });

  let randomThreeDigits;
  let isUnique = false;

  // Generate random three-digit number and ensure uniqueness within the month
  do {
    randomThreeDigits = Math.floor(Math.random() * 1000); // Generate random three-digit number
    const formattedRandomThreeDigits = ("000" + randomThreeDigits).slice(-3);
    isUnique = !packagesWithinMonth.some((package) =>
      package.ref.endsWith(formattedRandomThreeDigits)
    );
  } while (!isUnique);

  const packageNumber = ("000" + randomThreeDigits).slice(-3);

  const ref = `PKG${month}${year}${packageNumber}`;
  const deliveryStatus = "Pending";

  const package = new Package({
    senderName,
    senderAddress,
    recipientName,
    recipientAddress,
    deliveryStatus,
    senderLocation,
    recipientLocation,
    additionalNotes,
    ref,
    weight,
    senderPhone,
    recipientPhone,
    packageDescription,
  });

  try {
    const newPackage = await package.save();
    await handleErrorAndLog(
      req,
      res,
      "Create New Package",
      `New package created: ${senderName} `,
      null
    );

    // Send notification to user (assuming you have the userId)
    const admins = await getUsersWithAdminRole();
    
    const notification = `New Package Created For ${senderName} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
          await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "New Package Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
  });

    res.status(201).json(newPackage);
  } catch (err) {
    await handleErrorAndLog(
      req,
      res,
      "Create New Package",
      `Error creating new package: ${err.message}`,
      err
    );
  }
});

// Route to delete a package
router.delete("/:id", async (req, res) => {
  try {
    const packageId = req.params.id;

    if (!ObjectId.isValid(packageId)) {
      return res.status(400).json({ error: "Invalid Package ID" });
    }

    const deletedPackage = await Package.findOneAndDelete({
      _id: new ObjectId(packageId),
    });

    if (!deletedPackage) {
      return res.status(404).json({ error: "Package not found" });
    }

    await handleErrorAndLog(
      req,
      res,
      "Delete Package",
      `Package deleted: ${deletedPackage.senderName}`,
      null
    );

    const admins = await getUsersWithAdminRole();
    
    const notification = `Package Deleted For ${deletedPackage.senderName} By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
          await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          "Delete Package Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
  });

    res.json({ message: "Package deleted" });
  } catch (error) {
    await handleErrorAndLog(
      req,
      res,
      "Delete Package",
      `Error deleting Package: ${error.message}`,
      error
    );
  }
});

// Route to update a package
router.patch("/:id", async (req, res) => {
  const packageId = req.params.id;

  try {
    const package = await Package.findById(packageId);
    const updatedPackage = await Package.findByIdAndUpdate(
      packageId,
      req.body,
      { new: true }
    );

    await handleErrorAndLog(
      req,
      res,
      "Update Package Record",
      `Package record updated: ${package.senderName}`,
      null
    );

    res.json(updatedPackage);
  } catch (err) {
    await handleErrorAndLog(
      req,
      res,
      "Update Package Record",
      `Error updating package record ${packageId}: ${err.message}`,
      err
    );
  }
});

module.exports = router;
