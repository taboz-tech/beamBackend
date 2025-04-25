const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AuditTrailSchema = new Schema(
  {
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true
    },
    auditType: {
      type: String,
      required: true,
      enum: ["Financial", "Academic", "Administrative", "Compliance", "Other"],
      trim: true
    },
    summary: {
      type: String,
      required: true,
      trim: true
    },
    findings: [{
      type: {
        type: String,
        required: true,
        enum: ["Observation", "NonCompliance", "Recommendation", "PositiveFinding"],
        trim: true
      },
      description: {
        type: String,
        required: true,
        trim: true
      },
      severity: {
        type: String,
        enum: ["Low", "Medium", "High", "Critical"],
        default: "Medium"
      }
    }],
    auditor: {
      type: String,
      required: true,
      trim: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: ["Draft", "Completed", "ReviewRequired", "ActionRequired", "Closed"],
      default: "Draft"
    }
  },
  { 
    timestamps: true // Automatically creates createdAt and updatedAt fields
  }
);

// Create indexes for better query performance
AuditTrailSchema.index({ institution: 1 });
AuditTrailSchema.index({ auditType: 1 });
AuditTrailSchema.index({ startDate: 1 });
AuditTrailSchema.index({ status: 1 });

module.exports = mongoose.model("AuditTrail", AuditTrailSchema);