const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define the schema for the School collection
const SchoolSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    address: {
      type: String,
      required: true,
    },
    contactNumber: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true // Add index for faster lookups
    },
    principal: {
      type: String,
      required: true,
    },
    district: {
      type: Schema.Types.ObjectId,
      ref: "District",
      required: true,
    }
  },
  {
    timestamps: true, // Automatically creates createdAt and updatedAt fields
  }
);

// Create a model for the schema
const School = mongoose.model("School", SchoolSchema);

module.exports = School;
