const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ItemsSchema = new Schema(
  {
    code: { type: String, unique: true },
    name: { type: String, unique: true },
    quantity: Number,
    unitPrice: String,
    description: String,
    cost: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model("items", ItemsSchema);
