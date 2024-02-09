const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define a schema for pending notifications
const NotificationSchema = new Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    notification: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// Create a model for pending notifications
module.exports = mongoose.model(
  "Notification",
  NotificationSchema
);
