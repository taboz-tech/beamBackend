const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const MaintenanceSchema = new Schema(
  {
    name: String,
    serialNumber: String,
    description: String,
    staffName: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("asset_maintenance", MaintenanceSchema);
