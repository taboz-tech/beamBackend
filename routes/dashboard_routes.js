const express = require("express");
const router = express.Router();
const PaymentModel = require("../models/payment_model");
const StudentModel = require("../models/student_model");
const SchoolModel = require("../models/school_model");

// Financial Summary Dashboard
router.get("/summary", async (req, res) => {
  try {
    const [
      totalRevenue,
      schoolFinancials,
      paymentStatusDistribution,
      recentPayments,
      studentStats,
      recentActivities
    ] = await Promise.all([
      PaymentModel.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]),
      
      PaymentModel.aggregate([
        { $match: { status: "completed" } },
        { $group: { 
          _id: "$school",
          total: { $sum: "$amount" },
          count: { $sum: 1 }
        }},
        { $lookup: {
          from: "schools",
          localField: "_id",
          foreignField: "_id",
          as: "school"
        }},
        { $unwind: "$school" }
      ]),

      PaymentModel.aggregate([
        { $group: { 
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }}
      ]),

      PaymentModel.find()
        .sort({ paymentDate: -1 })
        .limit(10)
        .populate(['student', 'school']),

      StudentModel.aggregate([
        { $group: { 
          _id: "$school",
          total: { $sum: 1 },
          verified: { $sum: { $cond: ["$isVerified", 1, 0] } }
        }}
      ]),

      ActivityLog.find()
        .sort({ timestamp: -1 })
        .limit(10)
        .populate('user', 'firstname lastname')
    ]);

    res.json({
      totalRevenue: totalRevenue[0]?.total || 0,
      schoolFinancials,
      paymentStatusDistribution,
      recentPayments,
      studentStats,
      recentActivities
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// School-wise Student Financials
router.get("/school-finances", async (req, res) => {
  try {
    const schoolData = await SchoolModel.aggregate([
      {
        $lookup: {
          from: "payments",
          localField: "_id",
          foreignField: "school",
          as: "payments"
        }
      },
      {
        $project: {
          name: 1,
          totalStudents: { $size: "$students" },
          totalRevenue: { $sum: "$payments.amount" },
          pendingPayments: {
            $sum: {
              $cond: [{ $eq: ["$payments.status", "pending"] }, "$payments.amount", 0]
            }
          }
        }
      }
    ]);

    res.json(schoolData);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

module.exports = router;