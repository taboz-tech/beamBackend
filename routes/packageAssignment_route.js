const express = require("express");
const router = express.Router();
const PackageAssignment = require("../models/packageAssignment_model");
const Package = require("../models/package_model");
const User = require("../models/user_model");
const ActivityLog = require("../models/activity_model");
const { sendNotification } = require("../socket");
const getUsersWithAdminRole = require("../Functions/User");
const {
  decreaseDailyReport,
  updateDailyReport,
} = require("../Functions/DailyReport");

// Route to create a new package assignment and update DeliveryPerson in Package model
router.post("/", async (req, res) => {
  const { packageId, assignedTo, additionalDetails, assignedToFullName } =
    req.body;
  const assignedBy = req.user._id;

  try {
    // Check if the package is already assigned
    const packageExists = await PackageAssignment.findOne({
      package: packageId,
    });
    if (packageExists) {
      return res
        .status(400)
        .json({ error: "Package is already assigned to someone." });
    }

    // Create the package assignment
    const newAssignment = await PackageAssignment.create({
      package: packageId,
      assignedTo,
      assignedBy,
      additionalDetails,
    });

    // Update the DeliveryPerson and deliveryStatus in the Package model
    await Package.findByIdAndUpdate(
      packageId,
      { deliveryPerson: assignedToFullName, deliveryStatus: "In Transit" },
      { new: true }
    );

    await ActivityLog.create({
      user: req.user._id,
      action: "Create Package Assignment",
      details: `Package assignment created for ${packageId} and assigned to ${assignedToFullName}`,
      status: "success",
    });

    const package = await Package.findById(packageId);

    // Send notification to the assigned user
    const notification = `New Package Assignement with ref:${package.ref} By ${req.user.firstname} ${req.user.lastname}`;
    await sendNotification(assignedTo, notification);

    res.status(201).json(newAssignment);
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Create Package Assignment",
      details: `Error creating package assignment: ${error.message}`,
      status: "failure",
    });
    res.status(500).json({ error: "Failed to create package assignment" });
  }
});

// Route to get all package assignments
router.get("/", async (req, res) => {
  try {
    const assignments = await PackageAssignment.find()
      .populate("package")
      .populate("assignedTo", "_id firstname lastname")
      .populate("assignedBy", "_id firstname lastname");
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch package assignments" });
  }
});

// Route to update a package assignment
router.patch("/:id", async (req, res) => {
  const assignmentId = req.params.id;
  const { assignedTo, additionalDetails } = req.body;

  try {
    // Find the current assignment and populate the 'package' field
    const currentAssignment = await PackageAssignment.findById(
      assignmentId
    ).populate("package");

    // Get the packageId from the populated 'package' field
    const packageId = currentAssignment.package._id;

    // Fetch the user details from the User schema
    const assignedUser = await User.findById(assignedTo);

    // Construct the full name of the assigned user
    const deliveryPerson = `${assignedUser.firstname} ${assignedUser.lastname}`;

    // Send notification to the user who was previously assigned to the package
    const notification = `You have been removed from the assignment of package ${currentAssignment.package.ref} by ${req.user.firstname} ${req.user.lastname}.`;
    await sendNotification(currentAssignment.assignedTo, notification);

    // Update the package assignment
    const updatedAssignment = await PackageAssignment.findByIdAndUpdate(
      assignmentId,
      { assignedTo, additionalDetails },
      { new: true }
    );

    // Update the DeliveryPerson in the Package model
    await Package.findOneAndUpdate({ _id: packageId }, { deliveryPerson });

    await ActivityLog.create({
      user: req.user._id,
      action: "Update Package Assignment",
      details: `Package assignment updated: ${assignmentId}`,
      status: "success",
    });

    // Send notification to the assigned user
    const assignedNotification = `New Package Assignement with ref:${currentAssignment.package.ref} By ${req.user.firstname} ${req.user.lastname}`;
    await sendNotification(assignedTo, assignedNotification);

    res.json(updatedAssignment);
  } catch (error) {
    console.log(error);
    await ActivityLog.create({
      user: req.user._id,
      action: "Update Package Assignment",
      details: `Error updating package assignment: ${error.message}`,
      status: "failure",
    });
    res.status(500).json({ error: "Failed to update package assignment" });
  }
});

// Route to delete a package assignment
router.delete("/:id", async (req, res) => {
  const assignmentId = req.params.id;

  try {
    // Find the package assignment to get the packageId
    const assignmentToDelete = await PackageAssignment.findById(
      assignmentId
    ).populate("package");
    const packageId = assignmentToDelete.package._id;

    // Delete the package assignment
    await PackageAssignment.findByIdAndDelete(assignmentId);

    // Remove the DeliveryPerson from the Package model based on packageId
    await Package.findByIdAndUpdate(packageId, {
      deliveryPerson: null,
      deliveryStatus: "Pending",
    });

    await ActivityLog.create({
      user: req.user._id,
      action: "Delete Package Assignment",
      details: `Package assignment deleted: ${assignmentId}`,
      status: "success",
    });

    // Send notification to the user who was previously assigned to the package
    const notification = `You have been removed from the assignment of package ${assignmentToDelete.package.ref} by ${req.user.firstname} ${req.user.lastname}.`;
    await sendNotification(assignmentToDelete.assignedTo, notification);

    res.json({ message: "Package assignment deleted successfully" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Delete Package Assignment",
      details: `Error deleting package assignment: ${error.message}`,
      status: "failure",
    });
    res.status(500).json({ error: "Failed to delete package assignment" });
  }
});

// Route to change the status of a package assignment
router.patch("/:id/status", async (req, res) => {
  const assignmentId = req.params.id;
  const { status } = req.body;

  try {
    // Find the current assignment to get the packageId and previous status
    const currentAssignment = await PackageAssignment.findById(
      assignmentId
    ).populate("package");
    const packageId = currentAssignment.package._id;
    const previousStatus = currentAssignment.status;

    // Update the status of the package assignment
    const updatedAssignment = await PackageAssignment.findByIdAndUpdate(
      assignmentId,
      { status },
      { new: true }
    );

    // Update the deliveryStatus and deliveryDate in the Package model if status is changed
    if (status !== previousStatus) {
      if (status === "Pending") {
        await decreaseDailyReport(
          "packagesDelivered",
          updatedAssignment.createdAt
        );
      } else if (status === "Completed") {
        await updateDailyReport(
          "packagesDelivered",
          1,
          updatedAssignment.createdAt
        );
      }
      let deliveryStatus = "";
      let deliveryDate = null;
      switch (status) {
        case "Pending":
          deliveryStatus = "Pending";
          break;
        case "In Transit":
          deliveryStatus = "In Transit";
          break;
        case "Completed":
          deliveryStatus = "Delivered";
          deliveryDate = new Date();
          break;
        default:
          break;
      }
      await Package.findByIdAndUpdate(packageId, {
        deliveryStatus,
        deliveryDate,
      });
    }

    await ActivityLog.create({
      user: req.user._id,
      action: "Update Package Assignment Status",
      details: `Package assignment status updated: ${assignmentId} - ${status}`,
      status: "success",
    });

    const admins = await getUsersWithAdminRole();

    const notification = `Package with ref ${currentAssignment.package.ref} has been delivered By ${req.user.firstname} ${req.user.lastname}`;
    admins.forEach(async (adminId) => {
      try {
        await sendNotification(adminId, notification);
      } catch (error) {
        await handleErrorAndLog(
          req,
          res,
          " Package Delivery Notification",
          `Error sending notification to admin: ${error}`,
          err
        );
      }
    });

    res.json(updatedAssignment);
  } catch (error) {
    await ActivityLog.create({
      user: req.user._id,
      action: "Update Package Assignment Status",
      details: `Error updating package assignment status: ${error.message}`,
      status: "error",
    });

    res
      .status(500)
      .json({ error: "Failed to update package assignment status" });
  }
});

module.exports = router;
