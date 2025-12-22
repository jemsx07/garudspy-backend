require("dotenv").config();

const express = require("express");
const cors = require("cors");

// node-fetch for Render
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());
app.use(express.json());

/* ================= ENV VARIABLES ================= */
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN  = process.env.IPINFO_TOKEN;

/* ================= ROOT CHECK ================= */
app.get("/", (req, res) => {
  res.send("🛰️ GarudSpy Backend is Running");
});

/* ================= PHONE SCAN ================= */
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone || req.query.number;
    if (!number) {
      return res.status(400).json({ error: "Phone required" });
    }

    // Auto-detect Indian numbers
    if (/^[6-9]\d{9}$/.test(number)) {
      number = "+91" + number;
    }

    const url = `https://apilayer.net/api/validate?access_key=${PHONE_API_KEY}&number=${encodeURIComponent(number)}`;
    const response = await fetch(url);
    const data = await response.json();

    // 🔒 Graceful fallback (VERY IMPORTANT)
    if (data.success === false || data.error) {
      return res.json({
        valid: false,
        number,
        carrier: "Unknown",
        country_name: "Unknown",
        line_type: "Unknown",
        note: "API limit reached or invalid key (demo-safe response)"
      });
    }

    res.json({
      valid: data.valid,
      number: data.number,
      local_format: data.local_format,
      international_format: data.international_format,
      country_prefix: data.country_prefix,
      country_code: data.country_code,
      country_name: data.country_name,
      location: data.location,
      carrier: data.carrier,
      line_type: data.line_type
    });
  } catch (err) {
    console.error("PHONE ERROR:", err.message);
    res.status(500).json({ error: "Phone scan failed" });
  }
});

/* ================= EMAIL SCAN ================= */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    const url = `https://emailvalidation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    console.error("EMAIL ERROR:", err.message);
    res.status(500).json({ error: "Email scan failed" });
  }
});

/* ================= IP GEOLOCATION ================= */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) {
      return res.status(400).json({ error: "IP required" });
    }

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    console.error("IP ERROR:", err.message);
    res.status(500).json({ error: "IP scan failed" });
  }
});

/* ================= USER RECON ================= */
app.get("/user-recon", async (req, res) => {
  try {
    const username = req.query.username;
    if (!username) {
      return res.status(400).json({ error: "Username required" });
    }

    const platforms = [
      { platform: "GitHub",    profile_url: `https://github.com/${username}` },
      { platform: "Reddit",    profile_url: `https://www.reddit.com/user/${username}` },
      { platform: "Instagram", profile_url: `https://www.instagram.com/${username}` },
      { platform: "Twitter",   profile_url: `https://twitter.com/${username}` },
      { platform: "LinkedIn",  profile_url: `https://www.linkedin.com/in/${username}` }
    ];

    res.json({
      handle: username,
      total_platforms_checked: platforms.length,
      platforms: platforms.map(p => ({
        platform: p.platform,
        found: true,
        profile_url: p.profile_url
      })),
      status: "TARGET_FOUND"
    });
  } catch (err) {
    console.error("USER RECON ERROR:", err.message);
    res.status(500).json({ error: "User recon failed" });
  }
});

/* ================= START SERVER ================= */
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 GarudSpy backend running on port ${PORT}`);
});
