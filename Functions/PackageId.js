const moment = require("moment");
const Package = require("../models/package_model");

async function generatePackageId() {
  try {
    const now = moment(); // Get current moment
    const year = now.format("YYYY"); // Get current year as 4-digit string
    const month = now.format("MM"); // Get current month as 2-digit string

    // Find the latest Package ID for the current month and year
    const latestPackage = await Package.findOne({
      ref: new RegExp(`^PKG${year}${month}`),
    })
      .sort({ ref: -1 })
      .limit(1);

    let latestCount = 0;
    if (latestPackage) {
      // Extract the last 3 digits of the package ID and increment
      const lastCountStr = latestPackage.ref.slice(-3);
      latestCount = parseInt(lastCountStr, 10) + 1;
    }

    // Format the new package ID
    const newPackageId = `PKG${year}${month}${latestCount
      .toString()
      .padStart(3, "0")}`;
    return newPackageId;
  } catch (error) {
    console.error("Error generating package ID:", error);
    throw error;
  }
}

module.exports = { generatePackageId };
