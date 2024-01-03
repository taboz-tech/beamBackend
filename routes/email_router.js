const express = require("express");
const router = express.Router();
const axios = require("axios");
const nodemailer = require("nodemailer");

// POST route for sending the email
router.post("/send", async (req, res) => {
  try {
    const { template_params } = req.body;

    if (!template_params || !template_params.message_content) {
      return res.status(400).json({ message: "Invalid request data" });
    }

    await sendEmail(template_params.message_content);

    res.status(200).json({ message: "Email sent successfully" });
    console.log('send')
  } catch (error) {
    console.error("Error:", error);
    res
      .status(500)
      .json({ message: "An error occurred while sending the email." });
  }
});

async function sendEmail(content) {
  const transporter = nodemailer.createTransport({
    service: "Gmail",
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  const emailContent = {
    from: process.env.EMAIL_USERNAME,
    to: "mafurataboz@gmail.com",
    subject: "Dashboard Stats",
    text: content,
  };

  await transporter.sendMail(emailContent);
}

module.exports = router;
