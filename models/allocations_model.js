const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const BudgetAllocationSchema = new Schema(
  {
    fiscalYear: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      enum: ["Tuition", "Exam Fees", "Sports Fees"],
      trim: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    description: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ["pending", "approved", "disbursed", "completed"],
      default: "pending"
    }
  },
  { timestamps: true }
);

// Create indexes for better query performance
BudgetAllocationSchema.index({ fiscalYear: 1 });
BudgetAllocationSchema.index({ category: 1 });
BudgetAllocationSchema.index({ status: 1 });

module.exports = mongoose.model("BudgetAllocation", BudgetAllocationSchema);