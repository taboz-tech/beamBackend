const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DailyReportSchema = new Schema(
  {
    totalSales: {
      type: Number,
      required: true,
    },
    totalExpenses: {
      type: Number,
      required: true,
    },
    packagesReceived: {
      type: Number,
      required: true,
    },
    packagesDelivered: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);
module.exports = mongoose.model("DailyReport", DailyReportSchema);
