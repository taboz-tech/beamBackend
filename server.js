const express = require("express");
const mongoose = require("mongoose");
const { authenticateToken, isAdmin } = require("./authMiddleware");

require("dotenv").config();
const app = express();
const cors = require("cors");
const prefix = "/beam";
app.use(
  cors({
    origin: "*",
  })
);

app.use(express.json());
mongoose.connect(process.env.DB_URL);

const db = mongoose.connection;
db.on("error", console.error.bind(console, "connection error: "));
db.once("open", function () {
  console.log("Database Connected successfully");
});

//---- ROUTER IMPORTS ------

const users_router = require("./routes/user_router");
const auth_router = require("./routes/authentication_router");
const user_router = require("./routes/user_personal_route");
const log_router = require("./routes/activity_route");
const analytics_router = require("./routes/analytics_route");
const initialize_router = require("./routes/initial_user");
const student_router = require("./routes/student_router");
const school_router = require("./routes/school_router");
const payments_router = require("./routes/payment_router");
const districts_router = require("./routes/district_routes");
const allocations_router = require("./routes/allocations_router");
const audit_router = require('./routes/audit_router');
const { initSocket } = require("./socket");

//---- ROUTER APP USE IMPLEMENTATION ------

// Use authenticateToken middleware for all routes
app.use(`${prefix}/*`, authenticateToken);

app.use(`${prefix}/users`, isAdmin, users_router);
app.use(`${prefix}/`, auth_router);
app.use(`${prefix}/user`, user_router);
app.use(`${prefix}/logs`, log_router);
app.use(`${prefix}/analytics`, analytics_router);
app.use(`${prefix}/initialize`, initialize_router);
app.use(`${prefix}/students`, student_router);
app.use(`${prefix}/schools`, school_router);
app.use(`${prefix}/payments`, payments_router);
app.use(`${prefix}/districts`, districts_router);
app.use(`${prefix}/budget-allocations`, allocations_router)
app.use(`${prefix}/audit-trails`, audit_router);

const server = app.listen(3067, () => {
  console.log("Server is running at port 3067");
});

const io = initSocket(server);
