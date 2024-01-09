const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AssetsSchema = new Schema({
  name: String,
  category: String,
  value: Number,
  purchaseDate: Date,
  serialNumber: { type: String, unique: true },
  description: String
}, { timestamps: true });

module.exports = mongoose.model("assets", AssetsSchema);
