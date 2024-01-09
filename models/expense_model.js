const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ExpenseSchema = new Schema({
  name: String,
  category: String,
  amount: Number,
  description: String,
}, { timestamps: true });

module.exports = mongoose.model("expenses", ExpenseSchema);
