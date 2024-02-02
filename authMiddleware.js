const jwt = require("jsonwebtoken");
const User = require("./models/user_model");

// Define an array of routes to skip authentication
const excludedRoutes = [
  { url: "/hotCourier/login", method: "POST" },
  { url: "/hotCourier/refresh-token", method: "POST" },
];

const shouldSkipAuthentication = (req) => {
  return excludedRoutes.some(
    (route) => req.originalUrl === route.url && req.method === route.method
  );
};

const authenticateToken = async (req, res, next) => {
  // Skip authentication for specified routes
  if (shouldSkipAuthentication(req)) {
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
