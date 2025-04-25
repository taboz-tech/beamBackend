const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const DistrictModel = require("../models/district_model");
const ActivityLog = require("../models/activity_model");
const ObjectId = mongoose.Types.ObjectId;

// **Create a new district**
router.post("/", async (req, res) => {
    try {
        const districtData = req.body;

        // Ensure required fields are provided
        const requiredFields = ["name", "region", "province"];
        
        for (const field of requiredFields) {
            if (!districtData[field]) {
                return res.status(400).json({ error: `${field} is required` });
            }
        }

        // Check if district with same name already exists
        const existingDistrict = await DistrictModel.findOne({ name: districtData.name });
        if (existingDistrict) {
            return res.status(409).json({ error: "District with this name already exists" });
        }

        // Create and save new district
        const newDistrict = new DistrictModel(districtData);
        const savedDistrict = await newDistrict.save();

        // Log the creation
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Create District",
            details: `District created: ${savedDistrict.name}`,
            status: "success",
        });

        res.status(201).json({ 
            message: "District created successfully", 
            district: savedDistrict 
        });
    } catch (error) {
        // Log the error
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Create District",
            details: `Error creating district: ${error.message}`,
            status: "failure",
        });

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

// **Get all districts**
router.get("/", async (req, res) => {
    try {
        // Handle query parameters for filtering
        const { region, province, status, sort = "name", limit = 100, page = 1 } = req.query;
        const skip = (page - 1) * parseInt(limit);
        
        // Build query
        const query = {};
        if (region) query.region = region;
        if (province) query.province = province;
        if (status) query.status = status;
        
        // Get total count for pagination
        const totalCount = await DistrictModel.countDocuments(query);
        
        // Get districts with pagination and sorting
        const districts = await DistrictModel.find(query)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit));
        
        res.json({
            totalCount,
            page: parseInt(page),
            limit: parseInt(limit),
            districts
        });
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// **Get a specific district by ID**
router.get("/:districtID", async (req, res) => {
    try {
        const districtID = req.params.districtID;

        if (!ObjectId.isValid(districtID)) {
            return res.status(400).json({ error: "Invalid District ID" });
        }

        const district = await DistrictModel.findById(districtID);
            
        if (!district) {
            return res.status(404).json({ error: "District not found" });
        }

        res.json(district);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// **Update an existing district by ID**
router.put("/:districtID", async (req, res) => {
    try {
        const districtID = req.params.districtID;
        const updatedData = req.body;

        if (!ObjectId.isValid(districtID)) {
            return res.status(400).json({ error: "Invalid District ID" });
        }

        // Check for unique constraints if updating name
        if (updatedData.name) {
            const existingDistrict = await DistrictModel.findOne({
                _id: { $ne: districtID },
                name: updatedData.name
            });
            
            if (existingDistrict) {
                return res.status(409).json({ error: "District with this name already exists" });
            }
        }

        const updatedDistrict = await DistrictModel.findByIdAndUpdate(
            districtID, 
            updatedData, 
            { new: true, runValidators: true }
        );

        if (!updatedDistrict) {
            return res.status(404).json({ error: "District not found" });
        }

        // Log the update
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Update District",
            details: `District updated: ${updatedDistrict.name}`,
            status: "success",
        });

        res.json({ 
            message: "District updated successfully", 
            district: updatedDistrict 
        });
    } catch (error) {
        // Log the error
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Update District",
            details: `Error updating district: ${error.message}`,
            status: "failure",
        });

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

// **Delete a district by ID**
router.delete("/:districtID", async (req, res) => {
    try {
        const districtID = req.params.districtID;

        if (!ObjectId.isValid(districtID)) {
            return res.status(400).json({ error: "Invalid District ID" });
        }

        const deletedDistrict = await DistrictModel.findByIdAndDelete(districtID);
        
        if (!deletedDistrict) {
            return res.status(404).json({ error: "District not found" });
        }

        // Log the deletion
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete District",
            details: `Deleted district: ${deletedDistrict.name}`,
            status: "success",
        });

        res.json({ message: "District deleted successfully" });
    } catch (error) {
        // Log the error
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete District",
            details: `Error deleting district: ${error.message}`,
            status: "failure",
        });

        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

module.exports = router;