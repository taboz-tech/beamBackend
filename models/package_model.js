const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const packageSchema = new Schema(
  {
    senderName: {
      type: String,
    },
    senderAddress: {
      type: String,
    },
    recipientName: {
      type: String,
    },
    recipientAddress: {
      type: String,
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
    currency: {
      type: String,
      enum: ["USD", "ZIG"], // Add more currencies if needed
      default: "USD", // Default currency
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);
module.exports = mongoose.model("Packages", packageSchema);
