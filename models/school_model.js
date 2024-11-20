const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define the schema for the School collection
const SchoolSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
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
    },
    principal: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true, // Automatically creates createdAt and updatedAt fields
  }
);

// Create a model for the schema
const School = mongoose.model("School", SchoolSchema);

module.exports = School;
