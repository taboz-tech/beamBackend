const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const StudentModel = require("../models/student_model");
const SchoolModel = require("../models/school_model"); 
const ActivityLog = require("../models/activity_model");
const ObjectId = mongoose.Types.ObjectId;
const multer = require("multer");

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept only PDF files
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'), false);
        }
    }
});

// Upload fields configuration for multiple files
const certificateUpload = upload.fields([
    { name: 'birthCertificate', maxCount: 1 },
    { name: 'deathCertificate', maxCount: 1 }
]);

// **Create a new student with certificates**
router.post("/", certificateUpload, async (req, res) => {
    try {
        const studentData = req.body;

        // Ensure required fields are provided
        const requiredFields = [
            "firstname",
            "lastname",
            "email",
            "gender",
            "dateOfBirth",
            "school",
            "grade",
            "guardianName",
            "guardianContact",
        ];
        for (const field of requiredFields) {
            if (!studentData[field]) {
                return res.status(400).json({ error: `${field} is required` });
            }
        }

        // Validate if school exists
        if (!ObjectId.isValid(studentData.school)) {
            return res.status(400).json({ error: "Invalid School ID" });
        }

        const schoolExists = await SchoolModel.findById(studentData.school);
        if (!schoolExists) {
            return res.status(404).json({ error: "School not found" });
        }

        // Handle birth certificate if uploaded
        if (req.files && req.files.birthCertificate && req.files.birthCertificate[0]) {
            const file = req.files.birthCertificate[0];
            studentData.birthCertificate = {
                data: file.buffer,
                contentType: file.mimetype,
                fileName: file.originalname,
                fileSize: file.size,
                uploadDate: new Date()
            };
        }

        // Handle death certificate if uploaded
        if (req.files && req.files.deathCertificate && req.files.deathCertificate[0]) {
            const file = req.files.deathCertificate[0];
            studentData.deathCertificate = {
                data: file.buffer,
                contentType: file.mimetype,
                fileName: file.originalname,
                fileSize: file.size,
                uploadDate: new Date()
            };
        }

        const newStudent = new StudentModel(studentData);
        const savedStudent = await newStudent.save();

        // Populate school details before sending response
        const populatedStudent = await StudentModel.findById(savedStudent._id).populate('school');

        // Log the creation
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Create Student",
            details: `Student created: ${savedStudent.firstname} ${savedStudent.lastname}`,
            status: "success",
        });

        res.status(201).json({ message: "Student created successfully", student: populatedStudent });
    } catch (error) {
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Create Student",
            details: `Error creating student: ${error.message}`,
            status: "failure",
        });

        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern)[0];
            if (field === 'email') {
                return res.status(409).json({ error: "Email already exists" });
            }
            if (error.keyPattern.firstname && error.keyPattern.lastname && error.keyPattern.school) {
                return res.status(409).json({ 
                    error: "Student with same name already exists in this school" 
                });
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

// **Get all students**
router.get("/", async (req, res) => {
    try {
        const students = await StudentModel.find().populate('school');
        res.json(students);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// **Get a specific student by ID**
router.get("/:studentID", async (req, res) => {
    try {
        const studentID = req.params.studentID;

        if (!ObjectId.isValid(studentID)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }

        const student = await StudentModel.findById(studentID).populate('school');
        if (!student) {
            return res.status(404).json({ error: "Student not found" });
        }

        res.json(student);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// **Update an existing student by ID with certificates**
router.put("/:studentID", certificateUpload, async (req, res) => {
    try {
        const studentID = req.params.studentID;
        const updatedData = req.body;

        if (!ObjectId.isValid(studentID)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }

        // If school is being updated, validate it exists
        if (updatedData.school) {
            if (!ObjectId.isValid(updatedData.school)) {
                return res.status(400).json({ error: "Invalid School ID" });
            }

            const schoolExists = await SchoolModel.findById(updatedData.school);
            if (!schoolExists) {
                return res.status(404).json({ error: "School not found" });
            }
        }

        // Handle birth certificate if uploaded
        if (req.files && req.files.birthCertificate && req.files.birthCertificate[0]) {
            const file = req.files.birthCertificate[0];
            updatedData.birthCertificate = {
                data: file.buffer,
                contentType: file.mimetype,
                fileName: file.originalname,
                fileSize: file.size,
                uploadDate: new Date()
            };
        }

        // Handle death certificate if uploaded
        if (req.files && req.files.deathCertificate && req.files.deathCertificate[0]) {
            const file = req.files.deathCertificate[0];
            updatedData.deathCertificate = {
                data: file.buffer,
                contentType: file.mimetype,
                fileName: file.originalname,
                fileSize: file.size,
                uploadDate: new Date()
            };
        }

        const updatedStudent = await StudentModel.findByIdAndUpdate(
            studentID, 
            updatedData, 
            { new: true }
        ).populate('school');

        if (!updatedStudent) {
            return res.status(404).json({ error: "Student not found" });
        }

        // Log the update
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Update Student",
            details: `Student updated: ${updatedStudent.firstname} ${updatedStudent.lastname}`,
            status: "success",
        });

        res.json(updatedStudent);
    } catch (error) {
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Update Student",
            details: `Error updating student: ${error.message}`,
            status: "failure",
        });

        if (error.code === 11000) {
            if (error.keyPattern.email) {
                return res.status(409).json({ error: "Email already exists" });
            }
            if (error.keyPattern.firstname && error.keyPattern.lastname && error.keyPattern.school) {
                return res.status(409).json({ 
                    error: "Student with same name already exists in this school" 
                });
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

// **Delete a student by ID**
router.delete("/:studentID", async (req, res) => {
    try {
        const studentID = req.params.studentID;

        if (!ObjectId.isValid(studentID)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }

        const deletedStudent = await StudentModel.findByIdAndDelete(studentID);
        if (!deletedStudent) {
            return res.status(404).json({ error: "Student not found" });
        }

        // Log the deletion
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete Student",
            details: `Deleted student record: ${deletedStudent.firstname} ${deletedStudent.lastname}`,
            status: "success",
        });

        res.json({ message: "Student deleted successfully" });
    } catch (error) {
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete Student",
            details: `Error deleting student: ${error.message}`,
            status: "failure",
        });

        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// Verify Student
router.patch("/:studentID/verify", async (req, res) => {
    try {
      const studentID = req.params.studentID;
      
      if (!ObjectId.isValid(studentID)) {
        return res.status(400).json({ error: "Invalid Student ID" });
      }
  
      const student = await StudentModel.findByIdAndUpdate(
        studentID,
        { isVerified: true },
        { new: true }
      ).populate('school');
  
      if (!student) {
        return res.status(404).json({ error: "Student not found" });
      }
  
      await ActivityLog.create({
        user: req.user?._id,
        action: "Verify Student",
        details: `Verified student: ${student.firstname} ${student.lastname}`,
        status: "success",
      });
  
      res.json({ message: "Student verified", student });
    } catch (error) {
      res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
  });

  // **Get certificates for a specific student**
router.get("/:studentID/certificates/:certificateType", async (req, res) => {
    try {
        const { studentID, certificateType } = req.params;

        if (!ObjectId.isValid(studentID)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }

        if (!['birthCertificate', 'deathCertificate'].includes(certificateType)) {
            return res.status(400).json({ error: "Invalid certificate type" });
        }

        const student = await StudentModel.findById(studentID);
        if (!student) {
            return res.status(404).json({ error: "Student not found" });
        }

        const certificate = student[certificateType];
        if (!certificate || !certificate.data) {
            return res.status(404).json({ error: `${certificateType} not found for this student` });
        }

        // Set the appropriate headers for PDF download
        res.set({
            'Content-Type': certificate.contentType,
            'Content-Disposition': `inline; filename="${certificate.fileName || `${certificateType}.pdf`}"`,
            'Content-Length': certificate.fileSize
        });

        // Send the PDF file
        res.send(certificate.data);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// **Delete a specific certificate**
router.delete("/:studentID/certificates/:certificateType", async (req, res) => {
    try {
        const { studentID, certificateType } = req.params;

        if (!ObjectId.isValid(studentID)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }

        if (!['birthCertificate', 'deathCertificate'].includes(certificateType)) {
            return res.status(400).json({ error: "Invalid certificate type" });
        }

        const updateQuery = { $unset: {} };
        updateQuery.$unset[certificateType] = 1;

        const student = await StudentModel.findByIdAndUpdate(
            studentID,
            updateQuery,
            { new: true }
        );

        if (!student) {
            return res.status(404).json({ error: "Student not found" });
        }

        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete Certificate",
            details: `Deleted ${certificateType} for student: ${student.firstname} ${student.lastname}`,
            status: "success",
        });

        res.json({ message: `${certificateType} deleted successfully` });
    } catch (error) {
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete Certificate",
            details: `Error deleting certificate: ${error.message}`,
            status: "failure",
        });

        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

module.exports = router;
