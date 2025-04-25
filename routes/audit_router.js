const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const AuditTrailModel = require("../models/audit_trail_model");
const SchoolModel = require("../models/school_model");
const ActivityLog = require("../models/activity_model");

// Create a new audit trail
router.post("/", async (req, res) => {
  try {
    const auditData = req.body;

    // Basic validation
    if (!auditData.institution) {
      return res.status(400).json({ error: "Institution ID is required" });
    }

    if (!auditData.auditType) {
      return res.status(400).json({ error: "Audit type is required" });
    }

    if (!auditData.summary) {
      return res.status(400).json({ error: "Summary is required" });
    }

    // Validate institution ID
    if (!mongoose.Types.ObjectId.isValid(auditData.institution)) {
      return res.status(400).json({ error: "Invalid institution ID" });
    }
    
    const institutionExists = await SchoolModel.findById(auditData.institution);
    if (!institutionExists) {
      return res.status(404).json({ error: "Institution not found" });
    }

    // Validate dates
    if (!auditData.startDate || !auditData.endDate) {
      return res.status(400).json({ error: "Start and end dates are required" });
    }

    if (new Date(auditData.startDate) > new Date(auditData.endDate)) {
      return res.status(400).json({ error: "End date must be after start date" });
    }

    // Create new audit trail
    const newAudit = new AuditTrailModel(auditData);
    const savedAudit = await newAudit.save();

    // Log the creation
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Create Audit Trail",
      details: `Audit trail created for institution ${institutionExists.name}, Type: ${auditData.auditType}`,
      status: "success",
    });

    res.status(201).json({
      message: "Audit trail created successfully",
      audit: savedAudit
    });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Create Audit Trail",
      details: `Error creating audit trail: ${error.message}`,
      status: "failure",
    });

    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get all audit trails with filtering options
router.get("/", async (req, res) => {
  try {
    const { institution, auditType, status, startDate, endDate } = req.query;
    
    const filter = {};
    
    // Apply filters if provided
    if (institution) {
      if (!mongoose.Types.ObjectId.isValid(institution)) {
        return res.status(400).json({ error: "Invalid institution ID" });
      }
      filter.institution = institution;
    }
    
    if (auditType) filter.auditType = auditType;
    if (status) filter.status = status;
    
    // Date range filtering
    if (startDate || endDate) {
      filter.startDate = {};
      if (startDate) filter.startDate.$gte = new Date(startDate);
      if (endDate) filter.endDate = { $lte: new Date(endDate) };
    }

    const audits = await AuditTrailModel.find(filter)
      .populate('institution', 'name')
      .sort({ startDate: -1, createdAt: -1 });
    
    res.json(audits);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get audit trails for a specific institution
router.get("/institution/:institutionId", async (req, res) => {
  try {
    const institutionId = req.params.institutionId;
    
    if (!mongoose.Types.ObjectId.isValid(institutionId)) {
      return res.status(400).json({ error: "Invalid institution ID" });
    }

    // Check if institution exists
    const institutionExists = await SchoolModel.findById(institutionId);
    if (!institutionExists) {
      return res.status(404).json({ error: "Institution not found" });
    }

    const { auditType, status } = req.query;
    const filter = { institution: institutionId };
    
    if (auditType) filter.auditType = auditType;
    if (status) filter.status = status;

    const audits = await AuditTrailModel.find(filter)
      .populate('institution', 'name')
      .sort({ startDate: -1, createdAt: -1 });
    
    res.json(audits);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get audit trail by ID
router.get("/:auditId", async (req, res) => {
  try {
    const auditId = req.params.auditId;
    
    if (!mongoose.Types.ObjectId.isValid(auditId)) {
      return res.status(400).json({ error: "Invalid audit trail ID" });
    }

    const audit = await AuditTrailModel.findById(auditId)
      .populate('institution', 'name address contactNumber email principal');
    
    if (!audit) {
      return res.status(404).json({ error: "Audit trail not found" });
    }
    
    res.json(audit);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Update an audit trail
router.put("/:auditId", async (req, res) => {
  try {
    const auditId = req.params.auditId;
    
    if (!mongoose.Types.ObjectId.isValid(auditId)) {
      return res.status(400).json({ error: "Invalid audit trail ID" });
    }

    const auditData = req.body;
    
    // Don't allow changing the institution after creation
    if (auditData.institution !== undefined) {
      return res.status(400).json({ error: "Cannot change the associated institution" });
    }

    // Validate dates if provided
    if (auditData.startDate && auditData.endDate) {
      if (new Date(auditData.startDate) > new Date(auditData.endDate)) {
        return res.status(400).json({ error: "End date must be after start date" });
      }
    }

    const updatedAudit = await AuditTrailModel.findByIdAndUpdate(
      auditId,
      auditData,
      { new: true, runValidators: true }
    ).populate('institution', 'name');

    if (!updatedAudit) {
      return res.status(404).json({ error: "Audit trail not found" });
    }

    // Log the update
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Update Audit Trail",
      details: `Audit trail updated, ID: ${auditId}, Type: ${updatedAudit.auditType}, Status: ${updatedAudit.status}`,
      status: "success",
    });

    res.json({
      message: "Audit trail updated successfully",
      audit: updatedAudit
    });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Update Audit Trail",
      details: `Error updating audit trail: ${error.message}`,
      status: "failure",
    });

    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Add finding to an existing audit trail
router.post("/:auditId/findings", async (req, res) => {
  try {
    const auditId = req.params.auditId;
    const findingData = req.body;
    
    if (!mongoose.Types.ObjectId.isValid(auditId)) {
      return res.status(400).json({ error: "Invalid audit trail ID" });
    }

    // Validate finding data
    if (!findingData.type) {
      return res.status(400).json({ error: "Finding type is required" });
    }

    if (!findingData.description) {
      return res.status(400).json({ error: "Finding description is required" });
    }

    const audit = await AuditTrailModel.findById(auditId);
    
    if (!audit) {
      return res.status(404).json({ error: "Audit trail not found" });
    }

    // Don't allow adding findings to closed audits
    if (audit.status === "Closed") {
      return res.status(400).json({ error: "Cannot add findings to a closed audit" });
    }

    // Add the new finding
    audit.findings.push(findingData);
    await audit.save();

    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Add Audit Finding",
      details: `Added finding to audit ID: ${auditId}, Finding type: ${findingData.type}`,
      status: "success",
    });

    res.status(201).json({
      message: "Finding added successfully",
      audit: audit
    });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Add Audit Finding",
      details: `Error adding finding: ${error.message}`,
      status: "failure",
    });

    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Delete an audit trail
router.delete("/:auditId", async (req, res) => {
  try {
    const auditId = req.params.auditId;
    
    if (!mongoose.Types.ObjectId.isValid(auditId)) {
      return res.status(400).json({ error: "Invalid audit trail ID" });
    }

    // Find the audit before deleting to get details for logging
    const audit = await AuditTrailModel.findById(auditId)
      .populate('institution', 'name');
    
    if (!audit) {
      return res.status(404).json({ error: "Audit trail not found" });
    }

    // Prevent deletion of completed or closed audits
    if (["Completed", "Closed"].includes(audit.status)) {
      return res.status(400).json({ 
        error: `Cannot delete audit with status '${audit.status}'`,
        message: "Only draft or review required audits can be deleted"
      });
    }

    await AuditTrailModel.findByIdAndDelete(auditId);

    // Log the deletion
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Delete Audit Trail",
      details: `Deleted audit trail, ID: ${auditId}, Institution: ${audit.institution.name}, Type: ${audit.auditType}`,
      status: "success",
    });

    res.json({ message: "Audit trail deleted successfully" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Delete Audit Trail",
      details: `Error deleting audit trail: ${error.message}`,
      status: "failure",
    });

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get summary of audit findings by type
router.get("/summary/by-finding-type", async (req, res) => {
  try {
    const { institution } = req.query;
    
    const matchStage = {};
    if (institution) {
      if (!mongoose.Types.ObjectId.isValid(institution)) {
        return res.status(400).json({ error: "Invalid institution ID" });
      }
      matchStage.institution = mongoose.Types.ObjectId(institution);
    }
    
    const summary = await AuditTrailModel.aggregate([
      { $match: matchStage },
      { $unwind: "$findings" },
      {
        $group: {
          _id: "$findings.type",
          count: { $sum: 1 },
          highSeverity: { 
            $sum: { $cond: [{ $eq: ["$findings.severity", "High"] }, 1, 0] }
          },
          criticalSeverity: { 
            $sum: { $cond: [{ $eq: ["$findings.severity", "Critical"] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          _id: 0,
          findingType: "$_id",
          totalCount: "$count",
          highSeverityCount: "$highSeverity",
          criticalSeverityCount: "$criticalSeverity"
        }
      },
      { $sort: { totalCount: -1 } }
    ]);
    
    res.json(summary);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

// Get summary of audits by institution
router.get("/summary/by-institution", async (req, res) => {
  try {
    const summary = await AuditTrailModel.aggregate([
      {
        $group: {
          _id: "$institution",
          totalAudits: { $sum: 1 },
          completedAudits: { 
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] }
          },
          pendingAudits: {
            $sum: { $cond: [{ $ne: ["$status", "Completed"] }, 1, 0] }
          },
          findingsCount: { $sum: { $size: "$findings" } }
        }
      },
      {
        $lookup: {
          from: "schools",
          localField: "_id",
          foreignField: "_id",
          as: "institutionInfo"
        }
      },
      { $unwind: "$institutionInfo" },
      {
        $project: {
          _id: 0,
          institutionId: "$_id",
          institutionName: "$institutionInfo.name",
          totalAudits: 1,
          completedAudits: 1,
          pendingAudits: 1,
          findingsCount: 1
        }
      },
      { $sort: { totalAudits: -1 } }
    ]);
    
    res.json(summary);
  } catch (error) {
    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
});

module.exports = router;