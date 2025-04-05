const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PaymentSchema = new Schema(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    school: {
      type: Schema.Types.ObjectId,
      ref: "School",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentType: {
      type: String,
      enum: ["tuition", "examination", "transport", "uniform", "other"],
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "mobile_money", "cheque"],
      required: true,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    term: {
      type: String,
      required: true,
    },
    academicYear: {
      type: String,
      required: true,
    },
    receiptNumber: {
      type: String,
      unique: true,
      index: true,
      default: function() {
        return Math.floor(10000 + Math.random() * 90000).toString(); // Generates 5-digit number
      }},
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      default: "completed",
    },
    notes: {
      type: String,
    }
  },
  { timestamps: true }
);

// Add pre-save validation for uniqueness
PaymentSchema.pre('save', async function(next) {
  if (!this.isModified('receiptNumber')) return next();
  
  let attempts = 0;
  while (attempts < 5) {
    try {
      const existing = await this.constructor.findOne({ receiptNumber: this.receiptNumber });
      if (!existing) return next();
      this.receiptNumber = Math.floor(10000 + Math.random() * 90000).toString();
      attempts++;
    } catch (err) {
      return next(err);
    }
  }
  return next(new Error('Failed to generate unique receipt number after 5 attempts'));
});

module.exports = mongoose.model("Payment", PaymentSchema);