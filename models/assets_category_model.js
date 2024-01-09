const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AssetsCategorySchema = new Schema({
  name: String,
  description: String
}, { timestamps: true });

module.exports = mongoose.model("asset_category", AssetsCategorySchema);
