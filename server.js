const express = require("express");
const mongoose = require("mongoose");
const { authenticateToken, isAdmin } = require("./authMiddleware");

require("dotenv").config();
const app = express();
const cors = require("cors");
const prefix = "/hotCourier";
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
const package_router = require("./routes/package_route");
const log_router = require("./routes/activity_route");
const packageAssignment_router = require("./routes/packageAssignment_route");
const analytics_router = require("./routes/analytics_route");
const message_router = require("./routes/message_router");
const expense_category_router = require("./routes/expense_category_router");
const expense_router = require("./routes/expense_router");
const reports_router = require("./routes/daily_report");
const initialize_router = require("./routes/initial_user");
const { initSocket } = require("./socket");

//---- ROUTER APP USE IMPLEMENTATION ------

// Use authenticateToken middleware for all routes
app.use(`${prefix}/*`, authenticateToken);

app.use(`${prefix}/users`, isAdmin, users_router);
app.use(`${prefix}/`, auth_router);
app.use(`${prefix}/user`, user_router);
app.use(`${prefix}/packages`, package_router);
app.use(`${prefix}/logs`, log_router);
app.use(`${prefix}/assignment`, packageAssignment_router);
app.use(`${prefix}/analytics`, analytics_router);
app.use(`${prefix}/message`, message_router);
app.use(`${prefix}/expenseCategories`, expense_category_router);
app.use(`${prefix}/expenses`, expense_router);
app.use(`${prefix}/reports`, reports_router);
app.use(`${prefix}/initialize`, initialize_router);

const server = app.listen(3061, () => {
  console.log("Server is running at port 3061");
});

const io = initSocket(server);
