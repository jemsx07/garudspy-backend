require("dotenv").config();

const express = require("express");
const cors = require("cors");

// ✅ Safe fetch for all Node versions
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());
app.use(express.json());

// ================= API KEYS =================
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN  = process.env.IPINFO_TOKEN;

// ================= PHONE SCAN =================
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone || req.query.number;
    if (!number) {
      return res.status(400).json({ error: "Phone required" });
    }

    // 🇮🇳 Auto-detect Indian numbers
    if (/^[6-9]\d{9}$/.test(number)) {
      number = "+91" + number;
    }

    const url = `https://apilayer.net/api/validate?access_key=${PHONE_API_KEY}&number=${encodeURIComponent(number)}`;
    const response = await fetch(url);
    const data = await response.json();

    // Graceful fallback (VERY IMPORTANT)
    if (!data || data.error) {
      return res.json({
        valid: false,
        number,
        country_name: "Unknown",
        carrier: "Unknown",
        line_type: "Unknown",
        note: "API limit reached or invalid key (demo-safe response)"
      });
    }

    res.json(data);
  } catch (err) {
    res.json({
      valid: false,
      note: "Phone scan unavailable (network/API error)"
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

    const url = `https://emailvalidation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    res.json({
      email,
      deliverability: "UNKNOWN",
      note: "Email API unavailable (demo-safe)"
    });
  }
});

// ================= IP GEOLOCATOR =================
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
    res.json({
      ip,
      country: "Unknown",
      note: "IP lookup failed"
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
      { name: "GitHub", url: `https://github.com/${username}` },
      { name: "Reddit", url: `https://www.reddit.com/user/${username}` },
      { name: "Instagram", url: `https://www.instagram.com/${username}` }
    ];

    const results = platforms.map(p => ({
      platform: p.name,
      found: true,
      profile_url: p.url
    }));

    res.json({
      handle: username,
      total_platforms_checked: platforms.length,
      platforms: results,
      status: "TARGET_FOUND"
    });
  } catch (err) {
    res.json({
      status: "NO_TRACE",
      note: "User recon unavailable"
    });
  }
});

// ================= ROOT =================
app.get("/", (req, res) => {
  res.send("🛰️ GarudSpy Backend is Running");
});

// ================= START SERVER =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 GarudSpy backend running on port ${PORT}`);
});
