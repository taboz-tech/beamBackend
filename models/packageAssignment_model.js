const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const packageAssignmentSchema = new Schema(
  {
    package: {
      type: Schema.Types.ObjectId,
      ref: "Packages",
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Cancelled"],
      default: "Pending",
    },
    additionalDetails: String,
  },
  {
    timestamps: true,
  }
);
module.exports = mongoose.model("PackageAssignment", packageAssignmentSchema);
