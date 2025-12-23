// ================= ENV SETUP =================
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");

// node-fetch for Node 18+
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3000;

// ================= DEBUG (SAFE TO KEEP) =================
console.log("PHONE_API_KEY =", process.env.PHONE_API_KEY);
console.log("EMAIL_API_KEY =", process.env.EMAIL_API_KEY);
console.log("IPINFO_TOKEN =", process.env.IPINFO_TOKEN);

// ================= ROOT ROUTE (IMPORTANT FOR RENDER) =================
app.get("/", (req, res) => {
  res.send("✅ GarudSpy backend is running");
});

// ================= PHONE SCAN =================
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone;
    if (!number) {
      return res.status(400).json({ error: "Phone number required" });
    }

    // Auto Indian format
    if (/^[6-9]\d{9}$/.test(number)) {
      number = "+91" + number;
    }

    const response = await fetch(
      `https://api.apilayer.com/number_verification/validate?number=${encodeURIComponent(
        number
      )}`,
      {
        headers: {
          apikey: process.env.PHONE_API_KEY
        }
      }
    );

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({
      error: "Phone scan failed",
      details: err.message
    });
  }
});

// ================= IP SCAN =================
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) {
      return res.status(400).json({ error: "IP required" });
    }

    const response = await fetch(
      `https://ipinfo.io/${ip}?token=${process.env.IPINFO_TOKEN}`
    );

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({
      error: "IP scan failed",
      details: err.message
    });
  }
});

// ================= EMAIL SCAN =================
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    const response = await fetch(
      `https://emailreputation.abstractapi.com/v1/?api_key=${process.env.EMAIL_API_KEY}&email=${encodeURIComponent(
        email
      )}`
    );

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({
      error: "Email scan failed",
      details: err.message
    });
  }
});

// ================= USER RECON =================
app.get("/user-recon", async (req, res) => {
  try {
    const username = req.query.username;
    if (!username) {
      return res.status(400).json({ error: "Username required" });
    }

    const platforms = [
      { name: "GitHub", url: `https://api.github.com/users/${username}` },
      { name: "Reddit", url: `https://www.reddit.com/user/${username}/about.json` },
      { name: "Twitter", url: `https://twitter.com/${username}` },
      { name: "Instagram", url: `https://www.instagram.com/${username}` }
    ];

    const results = [];

    for (const p of platforms) {
      try {
        const r = await fetch(p.url);
        results.push({
          platform: p.name,
          found: r.status === 200,
          link: p.url
        });
      } catch {
        results.push({
          platform: p.name,
          found: false,
          link: p.url
        });
      }
    }

    res.json({
      username,
      results,
      status: results.some(r => r.found)
        ? "TARGET_FOUND"
        : "NO_TRACE"
    });
  } catch (err) {
    res.status(500).json({
      error: "User recon failed",
      details: err.message
    });
  }
});

// ================= START SERVER =================
app.listen(PORT, () => {
  console.log(`✔ GarudSpy backend running on port ${PORT}`);
});
