const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const StudentSchema = new Schema(
  {
    firstname: {
      type: String,
      required: true,
    },
    lastname: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      unique: true,
      required: true,
      index: true
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: true,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    mobile: {
      type: String,
      required: false,
    },
    address: {
      type: String,
      required: false,
    },
    school: { 
        type: Schema.Types.ObjectId, 
        ref: "School", 
        required: true 
    },
    grade: {
      type: String,
      required: true,
    },
    guardianName: {
      type: String,
      required: true,
    },
    guardianContact: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "graduated"],
      default: "active",
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    // Birth certificate fields
    birthCertificate: {
      data: Buffer,
      contentType: String,
      fileName: String,
      fileSize: Number,
      uploadDate: Date
    },
    // Death certificate fields (if applicable)
    deathCertificate: {
      data: Buffer,
      contentType: String,
      fileName: String,
      fileSize: Number,
      uploadDate: Date
    }
  },
  { timestamps: true }
);

// Add compound index for duplicate prevention
StudentSchema.index(
  { firstname: 1, lastname: 1, school: 1 }, 
  { 
    unique: true, 
    partialFilterExpression: { 
      school: { $exists: true },
      status: { $ne: "inactive" } // Optional: only enforce for active students
    } 
  }
);

module.exports = mongoose.model("Student", StudentSchema);
