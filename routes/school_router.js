const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const SchoolModel = require("../models/school_model");
const DistrictModel = require("../models/district_model");
const ActivityLog = require("../models/activity_model");

// **Create a new school**
router.post("/", async (req, res) => {
  try {
    const schoolData = req.body;

    // Ensure required fields are provided
    const requiredFields = ["name", "address", "contactNumber", "email", "principal", "district"];
    for (const field of requiredFields) {
      if (!schoolData[field]) {
        return res.status(400).json({ error: `${field} is required` });
      }
    }

    // Validate district ID
    if (!mongoose.Types.ObjectId.isValid(schoolData.district)) {
      return res.status(400).json({ error: "Invalid district ID" });
    }

    // Check if district exists
    const districtExists = await DistrictModel.findById(schoolData.district);
    if (!districtExists) {
      return res.status(404).json({ error: "District not found" });
    }

    const newSchool = new SchoolModel(schoolData);
    const savedSchool = await newSchool.save();

    // Log the creation
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Create School",
      details: `School created: ${savedSchool.name} in district: ${districtExists.name}`,
      status: "success",
    });

    res.status(201).json({ message: "School created successfully", school: savedSchool });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Create School",
      details: `Error creating school: ${error.message}`,
      status: "failure",
    });

    if (error.code === 11000) {
      if (error.keyPattern.name) {
        return res.status(409).json({ error: "School name already exists" });
      }
      if (error.keyPattern.email) {
        return res.status(409).json({ error: "School email already exists" });
      }
      return res.status(409).json({ error: "Duplicate record detected" });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ error: "Invalid data format" });
    }
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// **Get all schools**
router.get("/", async (req, res) => {
  try {
    const schools = await SchoolModel.find().populate('district', 'name region province');
    res.json(schools);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// **Get schools by district ID**
router.get("/by-district/:districtId", async (req, res) => {
  try {
    const districtId = req.params.districtId;

    if (!mongoose.Types.ObjectId.isValid(districtId)) {
      return res.status(400).json({ error: "Invalid District ID" });
    }

    // Check if district exists
    const districtExists = await DistrictModel.findById(districtId);
    if (!districtExists) {
      return res.status(404).json({ error: "District not found" });
    }

    const schools = await SchoolModel.find({ district: districtId }).populate('district', 'name region province');
    res.json(schools);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// **Get school by ID**
router.get("/:schoolID", async (req, res) => {
  try {
    const schoolID = req.params.schoolID;

    if (!mongoose.Types.ObjectId.isValid(schoolID)) {
      return res.status(400).json({ error: "Invalid School ID" });
    }

    const school = await SchoolModel.findById(schoolID).populate('district', 'name region province');
    
    if (!school) {
      return res.status(404).json({ error: "School not found" });
    }

    res.json(school);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// **Update an existing school by ID**
router.put("/:schoolID", async (req, res) => {
  try {
    const schoolID = req.params.schoolID;

    if (!mongoose.Types.ObjectId.isValid(schoolID)) {
      return res.status(400).json({ error: "Invalid School ID" });
    }

    const updatedData = req.body;
    
    // Validate district ID if provided
    if (updatedData.district) {
      if (!mongoose.Types.ObjectId.isValid(updatedData.district)) {
        return res.status(400).json({ error: "Invalid district ID" });
      }

      // Check if district exists
      const districtExists = await DistrictModel.findById(updatedData.district);
      if (!districtExists) {
        return res.status(404).json({ error: "District not found" });
      }
    }

    const updatedSchool = await SchoolModel.findByIdAndUpdate(schoolID, updatedData, {
      new: true,
    }).populate('district', 'name region province');

    if (!updatedSchool) {
      return res.status(404).json({ error: "School not found" });
    }

    // Log the update
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Update School",
      details: `Updated school record: ${updatedSchool.name}`,
      status: "success",
    });

    res.json({ message: "School updated successfully", school: updatedSchool });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Update School",
      details: `Error updating school: ${error.message}`,
      status: "failure",
    });

    if (error.code === 11000) {
      if (error.keyPattern.name) {
        return res.status(409).json({ error: "School name already exists" });
      }
      if (error.keyPattern.email) {
        return res.status(409).json({ error: "School email already exists" });
      }
      return res.status(409).json({ error: "Duplicate record detected" });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ error: "Invalid data format" });
    }
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// **Delete a school by ID**
router.delete("/:schoolID", async (req, res) => {
  try {
    const schoolID = req.params.schoolID;

    if (!mongoose.Types.ObjectId.isValid(schoolID)) {
      return res.status(400).json({ error: "Invalid School ID" });
    }

    const deletedSchool = await SchoolModel.findByIdAndDelete(schoolID);
    if (!deletedSchool) {
      return res.status(404).json({ error: "School not found" });
    }

    // Log the deletion
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Delete School",
      details: `Deleted school record: ${deletedSchool.name} from district: ${deletedSchool.district}`,
      status: "success",
    });

    res.json({ message: "School deleted successfully" });
  } catch (error) {
    await ActivityLog.create({
      user: req.user?._id || "system",
      action: "Delete School",
      details: `Error deleting school: ${error.message}`,
      status: "failure",
    });

    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

module.exports = router;