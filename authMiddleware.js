const jwt = require("jsonwebtoken");
const User = require("./models/user_model");

const authenticateToken = async (req, res, next) => {
  
  // Skip authentication for the login route
  if (req.originalUrl === "/inventory/login" && req.method === "POST") {
    return next();
  }

  const token = req.header("Authorization");

  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const decodedToken = jwt.verify(token, process.env.SECRET_KEY);

    // Attach user information to the request for later use
    req.user = await User.findById(decodedToken.userId);

    next();
  } catch (error) {
    console.error(error);
    res.status(403).json({ message: "Invalid token" });
  }
};

const isAdmin = (req, res, next) => {
  const user = req.user;

  if (!user || !user.roles.includes("admin")) {
    return res.status(403).json({ message: "Access denied. Admins only." });
  }

  next();
};

module.exports = { authenticateToken, isAdmin };
