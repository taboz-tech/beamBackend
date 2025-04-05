const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const PaymentModel = require("../models/payment_model");
const StudentModel = require("../models/student_model");
const SchoolModel = require("../models/school_model");
const ActivityLog = require("../models/activity_model");
const ObjectId = mongoose.Types.ObjectId;

// Create a new payment
router.post("/", async (req, res) => {
    try {
        const paymentData = req.body;

        // Ensure required fields are provided
        const requiredFields = [
            "student",
            "school",
            "amount",
            "paymentType",
            "paymentMethod",
            "term",
            "academicYear",
            "receiptNumber"
        ];
        
        for (const field of requiredFields) {
            if (!paymentData[field]) {
                return res.status(400).json({ error: `${field} is required` });
            }
        }

        // Validate if student exists
        if (!ObjectId.isValid(paymentData.student)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }
        const studentExists = await StudentModel.findById(paymentData.student);
        if (!studentExists) {
            return res.status(404).json({ error: "Student not found" });
        }

        // Validate if school exists
        if (!ObjectId.isValid(paymentData.school)) {
            return res.status(400).json({ error: "Invalid School ID" });
        }
        const schoolExists = await SchoolModel.findById(paymentData.school);
        if (!schoolExists) {
            return res.status(404).json({ error: "School not found" });
        }

        const newPayment = new PaymentModel(paymentData);
        const savedPayment = await newPayment.save();

        // Populate student and school details
        const populatedPayment = await PaymentModel.findById(savedPayment._id)
            .populate('student')
            .populate('school');

        // Log the creation
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Create Payment",
            details: `Payment created: ${savedPayment.receiptNumber} for student ${studentExists.firstname} ${studentExists.lastname}`,
            status: "success",
        });

        res.status(201).json({ 
            message: "Payment recorded successfully", 
            payment: populatedPayment 
        });
    } catch (error) {
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Create Payment",
            details: `Error creating payment: ${error.message}`,
            status: "failure",
        });

        if (error.code === 11000 && error.keyPattern && error.keyPattern.receiptNumber) {
            return res.status(400).json({ error: "Receipt number already exists" });
        }
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// Get all payments
router.get("/", async (req, res) => {
    try {
        const payments = await PaymentModel.find()
            .populate('student')
            .populate('school');
        res.json(payments);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// Get payments by student ID
router.get("/student/:studentId", async (req, res) => {
    try {
        const studentId = req.params.studentId;
        if (!ObjectId.isValid(studentId)) {
            return res.status(400).json({ error: "Invalid Student ID" });
        }

        const payments = await PaymentModel.find({ student: studentId })
            .populate('student')
            .populate('school');
        res.json(payments);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// Get a specific payment by ID
router.get("/:paymentId", async (req, res) => {
    try {
        const paymentId = req.params.paymentId;
        if (!ObjectId.isValid(paymentId)) {
            return res.status(400).json({ error: "Invalid Payment ID" });
        }

        const payment = await PaymentModel.findById(paymentId)
            .populate('student')
            .populate('school');
        
        if (!payment) {
            return res.status(404).json({ error: "Payment not found" });
        }

        res.json(payment);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// Delete a payment
router.delete("/:paymentId", async (req, res) => {
    try {
        const paymentId = req.params.paymentId;
        if (!ObjectId.isValid(paymentId)) {
            return res.status(400).json({ error: "Invalid Payment ID" });
        }

        const deletedPayment = await PaymentModel.findByIdAndDelete(paymentId);
        if (!deletedPayment) {
            return res.status(404).json({ error: "Payment not found" });
        }

        // Log the deletion
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete Payment",
            details: `Deleted payment record: ${deletedPayment.receiptNumber}`,
            status: "success",
        });

        res.json({ message: "Payment deleted successfully" });
    } catch (error) {
        await ActivityLog.create({
            user: req.user?._id || "system",
            action: "Delete Payment",
            details: `Error deleting payment: ${error.message}`,
            status: "failure",
        });
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
});

// Approve/Update Payment by Receipt Number
router.put("/receipt/:receiptNumber", async (req, res) => {
    try {
      const { status } = req.body;
      const { receiptNumber } = req.params;
  
      if (!["pending", "completed", "failed", "refunded"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
  
      const payment = await PaymentModel.findOneAndUpdate(
        { receiptNumber },
        { status },
        { new: true }
      ).populate(['student', 'school']);
  
      if (!payment) {
        return res.status(404).json({ error: "Payment not found" });
      }
  
      await ActivityLog.create({
        user: req.user?._id,
        action: "Update Payment Status",
        details: `Updated payment ${receiptNumber} to ${status}`,
        status: "success",
      });
  
      res.json({ message: "Payment status updated", payment });
    } catch (error) {
      res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
  });

module.exports = router;