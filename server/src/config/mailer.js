const nodemailer = require("nodemailer");
const https = require("https");
require("dotenv").config();

// Create the transporter using Brevo SMTP (for local / non-blocked environments)
const smtpTransporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 587,
  secure: false, // STARTTLS is used on port 587
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const parseSender = (from) => {
  const match = String(from || "").match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || "YouTube Clone").trim(),
      email: match[2].trim(),
    };
  }
  const fallbackEmail = process.env.MAIL_USER || process.env.EMAIL_USER;
  return { name: "YouTube Clone", email: (from || fallbackEmail || "").trim() };
};

const sendViaBrevoApi = (apiKey, { from, to, subject, html }) =>
  new Promise((resolve, reject) => {
    const sender = parseSender(from);
    const recipients = (Array.isArray(to) ? to : [to]).map((email) => ({
      email: String(email).trim(),
    }));

    const payload = JSON.stringify({
      sender,
      to: recipients,
      subject,
      htmlContent: html,
    });

    const req = https.request(
      "https://api.brevo.com/v3/smtp/email",
      {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": apiKey,
          "content-length": Buffer.byteLength(payload),
        },
        timeout: 15000,
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(body ? JSON.parse(body) : { ok: true });
          } else {
            reject(new Error(`Brevo API error (${res.statusCode}): ${body}`));
          }
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("Brevo API request timed out"));
    });
    req.on("error", reject);
    req.write(payload);
    req.end();
  });

const transporter = {
  sendMail: async (mailOptions) => {
    const apiKey =
      process.env.BREVO_API_KEY ||
      (String(process.env.EMAIL_PASS || "").startsWith("xkeysib-")
        ? process.env.EMAIL_PASS
        : "");

    if (apiKey) {
      return sendViaBrevoApi(apiKey, mailOptions);
    }

    return smtpTransporter.sendMail(mailOptions);
  },
};

module.exports = transporter;
