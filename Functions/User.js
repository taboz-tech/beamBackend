const User = require("../models/user_model");

async function getUsersWithAdminRole() {
  try {
    const admins = await User.find({ roles: "admin" }).select("_id");
    const adminIds = admins.map((admin) => admin._id.toString());
    return adminIds;
  } catch (error) {
    throw error;
  }
}

module.exports = getUsersWithAdminRole;
