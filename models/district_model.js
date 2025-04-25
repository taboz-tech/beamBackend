const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DistrictSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    region: {
      type: String,
      required: true,
      trim: true
    },
    province: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    },
    district: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'District',
        required: true
      }
  },
  { timestamps: true }
);

// Create a text index for search functionality
DistrictSchema.index({ name: "text", region: "text", province: "text" });

module.exports = mongoose.model("District", DistrictSchema);