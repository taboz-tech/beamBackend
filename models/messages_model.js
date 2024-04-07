const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const MessagesSchema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "delivered", "read"],
      default: "pending",
    },
    timeReceived: { type: Date },
    timeRead: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", MessagesSchema);
