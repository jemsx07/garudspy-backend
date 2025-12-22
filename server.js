require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Node 18+ has native fetch (Render uses Node 18)
const app = express();
app.use(cors());
app.use(express.json());

/* ================= ENV KEYS ================= */
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN  = process.env.IPINFO_TOKEN;

/* ================= HEALTH CHECK ================= */
app.get("/", (req, res) => {
  res.send("🛰️ GarudSpy Backend is Running");
});

/* ================= PHONE SCAN ================= */
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone || req.query.number;
    if (!number) {
      return res.status(400).json({ error: "Phone number required" });
    }

    // 🇮🇳 Auto India format
    if (/^[6-9]\d{9}$/.test(number)) {
      number = "+91" + number;
    }

    if (!PHONE_API_KEY) {
      return res.status(500).json({
        error: "PHONE_API_KEY not configured on server"
      });
    }

    const url = `https://apilayer.net/api/validate?access_key=${PHONE_API_KEY}&number=${encodeURIComponent(number)}`;
    const response = await fetch(url);
    const data = await response.json();

    // API-level error
    if (data.error) {
      return res.status(400).json({
        error: "Phone scan API error",
        details: data.error
      });
    }

    res.json(data);

  } catch (err) {
    res.status(500).json({
      error: "Phone scan failed",
      message: err.message
    });
  }
});

/* ================= EMAIL SCAN ================= */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    if (!EMAIL_API_KEY) {
      return res.status(500).json({
        error: "EMAIL_API_KEY not configured"
      });
    }

    const url = `https://emailvalidation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json(data);

  } catch (err) {
    res.status(500).json({
      error: "Email scan failed",
      message: err.message
    });
  }
});

/* ================= IP GEOLOCATOR ================= */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) {
      return res.status(400).json({ error: "IP required" });
    }

    if (!IPINFO_TOKEN) {
      return res.status(500).json({
        error: "IPINFO_TOKEN not configured"
      });
    }

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json(data);

  } catch (err) {
    res.status(500).json({
      error: "IP scan failed",
      message: err.message
    });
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
      { name: "GitHub", url: `https://github.com/${username}` },
      { name: "Reddit", url: `https://www.reddit.com/user/${username}` },
      { name: "Instagram", url: `https://www.instagram.com/${username}` },
      { name: "Twitter", url: `https://twitter.com/${username}` }
    ];

    const results = [];

    for (const p of platforms) {
      try {
        const r = await fetch(p.url, { method: "HEAD" });
        if (r.status === 200) {
          results.push({
            platform: p.name,
            found: true,
            profile_url: p.url
          });
        }
      } catch {}
    }

    res.json({
      handle: username,
      total_platforms_checked: platforms.length,
      platforms: results,
      status: results.length ? "TARGET_FOUND" : "NO_TRACE"
    });

  } catch (err) {
    res.status(500).json({
      error: "User recon failed",
      message: err.message
    });
  }
});

/* ================= START SERVER ================= */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 GarudSpy backend running on port ${PORT}`);
});
