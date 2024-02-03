const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const packageSchema = new Schema(
  {
    senderName: {
      type: String,
      required: true,
    },
    senderAddress: {
      type: String,
      required: true,
    },
    recipientName: {
      type: String,
      required: true,
    },
    recipientAddress: {
      type: String,
      required: true,
    },
    deliveryStatus: {
      type: String,
      enum: ["Pending", "In Transit", "Delivered"],
      required: true,
    },
    deliveryDate: {
      type: Date,
    },
    senderLocation: {
      type: String,
      required: true,
    },
    recipientLocation: {
      type: String,
      required: true,
    },
    additionalNotes: String,
    ref: {
      type: String,
      required: true,
    },
    weight: {
      type: Number,
      required: true,
    },
    senderPhone: {
      type: String,
      required: true,
    },
    recipientPhone: {
      type: String,
      required: true,
    },
    packageDescription: {
      type: String,
      required: true,
    },
    deliveryPerson: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);
module.exports = mongoose.model("Packages", packageSchema);
