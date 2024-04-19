const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Package = require("../models/package_model");
const ActivityLog = require("../models/activity_model");
const { sendNotification } = require("../socket");
const getUsersWithAdminRole = require("../Functions/User");
const { generatePackageId } = require("../Functions/PackageId");
const {
  updateDailyReport,
  decreaseDailyReport,
} = require("../Functions/DailyReport");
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
    senderLocation,
    recipientLocation,
    additionalNotes,
    weight,
    senderPhone,
    recipientPhone,
    packageDescription,
    price,
    currency,
  } = req.body;

  const ref = await generatePackageId();
  const deliveryStatus = "Pending";

  const package = new Package({
    deliveryStatus,
    senderLocation,
    recipientLocation,
    additionalNotes,
    ref,
    weight,
    senderPhone,
    recipientPhone,
    packageDescription,
    price,
    currency,
  });

  try {
    const newPackage = await package.save();
    await handleErrorAndLog(
      req,
      res,
      "Create New Package",
      `New package created: ${ref} `,
      null
    );

    // Send notification to user (assuming you have the userId)
    const admins = await getUsersWithAdminRole();

    const notification = `New Package Created ${ref} By ${req.user.firstname} ${req.user.lastname}`;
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
    await updateDailyReport("totalSales", price);
    await updateDailyReport("packagesReceived");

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
    await decreaseDailyReport(
      "totalSales",
      deletedPackage.createdAt,
      deletedPackage.price
    );
    await decreaseDailyReport("packagesReceived", deletedPackage.createdAt);

    await handleErrorAndLog(
      req,
      res,
      "Delete Package",
      `Package deleted: ${deletedPackage.ref}`,
      null
    );

    const admins = await getUsersWithAdminRole();

    const notification = `Package Deleted ${deletedPackage.ref} By ${req.user.firstname} ${req.user.lastname}`;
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
    await decreaseDailyReport("totalSales", package.createdAt, package.price);
    const updatedPackage = await Package.findByIdAndUpdate(
      packageId,
      req.body,
      { new: true }
    );
    await updateDailyReport(
      "totalSales",
      updatedPackage.price,
      updatedPackage.createdAt
    );

    await handleErrorAndLog(
      req,
      res,
      "Update Package Record",
      `Package record updated: ${package.ref}`,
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
