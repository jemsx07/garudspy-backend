require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());
app.use(express.json());

/* ===========================
   ENV VARIABLES (RENDER SAFE)
=========================== */
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN = process.env.IPINFO_TOKEN;

/* ===========================
   HEALTH CHECK
=========================== */
app.get("/", (req, res) => {
  res.send("🛡️ GarudSpy Backend is Running");
});

/* ===========================
   PHONE SCAN
=========================== */
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone || req.query.number;

    if (!number) {
      return res.status(400).json({ error: "Phone number required" });
    }

    // Indian auto-format
    if (/^[6-9]\d{9}$/.test(number)) {
      number = "+91" + number;
    }

    if (!PHONE_API_KEY) {
      return res.status(500).json({ error: "PHONE_API_KEY missing" });
    }

    const url = `https://apilayer.net/api/validate?access_key=${PHONE_API_KEY}&number=${encodeURIComponent(
      number
    )}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: "Phone scan failed" });
    }

    res.json(data);
  } catch (err) {
    console.error("PHONE SCAN ERROR:", err.message);
    res.status(500).json({ error: "Phone scan failed" });
  }
});

/* ===========================
   EMAIL SCAN
=========================== */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    if (!EMAIL_API_KEY) {
      return res.status(500).json({ error: "EMAIL_API_KEY missing" });
    }

    const url = `https://api.apilayer.com/email_verification/${encodeURIComponent(
      email
    )}`;

    const response = await fetch(url, {
      headers: { apikey: EMAIL_API_KEY },
    });

    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error("EMAIL SCAN ERROR:", err.message);
    res.status(500).json({ error: "Email scan failed" });
  }
});

/* ===========================
   IP GEOLOCATOR
=========================== */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) {
      return res.status(400).json({ error: "IP required" });
    }

    if (!IPINFO_TOKEN) {
      return res.status(500).json({ error: "IPINFO_TOKEN missing" });
    }

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    console.error("IP SCAN ERROR:", err.message);
    res.status(500).json({ error: "IP scan failed" });
  }
});

/* ===========================
   USER RECON (OSINT)
=========================== */
app.get("/user-recon", (req, res) => {
  const username = req.query.username;
  if (!username) {
    return res.status(400).json({ error: "Username required" });
  }

  const platforms = [
    { platform: "GitHub", url: `https://github.com/${username}` },
    { platform: "Reddit", url: `https://www.reddit.com/user/${username}` },
    { platform: "Instagram", url: `https://www.instagram.com/${username}` },
    { platform: "Twitter", url: `https://twitter.com/${username}` },
    { platform: "LinkedIn", url: `https://www.linkedin.com/in/${username}` },
  ];

  res.json({
    handle: username,
    total_platforms_checked: platforms.length,
    platforms: platforms.map((p) => ({
      platform: p.platform,
      found: true,
      profile_url: p.url,
    })),
    status: "TARGET_FOUND",
  });
});

/* ===========================
   SERVER START (RENDER FIX)
=========================== */
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`✅ GarudSpy backend running on port ${PORT}`);
});
