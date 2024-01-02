const express = require("express");
const mongoose = require("mongoose");
const axios = require("axios");
const nodemailer = require("nodemailer");
const { authenticateToken, isAdmin } = require("./authMiddleware");

require("dotenv").config();
const app = express();
const cors = require("cors");
const prefix = "/inventory";
app.use(
  cors({
    origin: "*",
  })
);

app.use(express.json());
mongoose.connect(`${process.env.DB_URL}`, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const db = mongoose.connection;
db.on("error", console.error.bind(console, "connection error: "));
db.once("open", function () {
  console.log("Database Connected successfully");
});

//---- ROUTER IMPORTS ------

const transactions_router = require("./routes/transactions_router");
const items_router = require("./routes/items_router");
const analytics_router = require("./routes/analytics_router");
const email_router = require("./routes/email_router");
const assets_router = require("./routes/assets_router");
const assets_maintanance_router = require("./routes/assets_maintanance_router");
const assets_trans_router = require("./routes/assets_trans_router");
const assets_category_router = require("./routes/assets_category_router");
const expense_category_router = require("./routes/expense_category_router");
const expense_router = require("./routes/expenses_router");
const users_router = require("./routes/user_router");
const auth_router = require("./routes/authentication_router");
const user_router = require("./routes/user_personal_route")

//---- ROUTER APP USE IMPLEMENTATION ------

// Use authenticateToken middleware for all routes
app.use(`${prefix}/*`, authenticateToken);

app.use(`${prefix}/transactions`, transactions_router);
app.use(`${prefix}/items`, items_router);
app.use(`${prefix}/analytics`, analytics_router);
app.use(`${prefix}/email`, email_router);
app.use(`${prefix}/assets`, assets_router);
app.use(`${prefix}/assetMaintenance`, assets_maintanance_router);
app.use(`${prefix}/assetTransactions`, assets_trans_router);
app.use(`${prefix}/assetCategories`, assets_category_router);
app.use(`${prefix}/expenseCategories`, expense_category_router);
app.use(`${prefix}/expenses`, expense_router);
app.use(`${prefix}/users`, isAdmin, users_router);
app.use(`${prefix}/`, auth_router);
app.use(`${prefix}/user`,user_router)

app.listen(3061, () => {
  console.log("Server is running at port 3061");
});
