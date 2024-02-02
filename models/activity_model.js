const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define the schema for the ActivityLog collection
const ActivityLogSchema = new Schema({
  user: { 
    type: Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  action: {
    type: String,
    required: true
  },
  details: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ["success", "failure"],
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Create a model for the schema
const ActivityLog = mongoose.model("ActivityLog", ActivityLogSchema);

module.exports = ActivityLog;
