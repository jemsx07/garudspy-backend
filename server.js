require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();
app.use(cors());
app.use(express.json());

const ABSTRACT_PHONE_KEY = process.env.ABSTRACT_PHONE_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN = process.env.IPINFO_TOKEN;
const PORT = process.env.PORT || 3000;

/* ================= PHONE SCAN (ABSTRACT) ================= */
app.get("/phone-scan", async (req, res) => {
  try {
    let phone = req.query.phone || req.query.number;
    if (!phone) {
      return res.status(400).json({ success: false, error: "Phone required" });
    }

    // 🇮🇳 Indian auto-detect
    if (/^[6-9]\d{9}$/.test(phone)) {
      phone = "+91" + phone;
    }

    const url = `https://phonevalidation.abstractapi.com/v1/?api_key=${ABSTRACT_PHONE_KEY}&phone=${encodeURIComponent(phone)}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: "Phone scan failed" });
  }
});

/* ================= EMAIL SCAN ================= */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).json({ success: false, error: "Email required" });
    }

    const url = `https://emailvalidation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json({ success: true, data });
  } catch {
    res.status(500).json({ success: false, error: "Email scan failed" });
  }
});

/* ================= IP GEOLOCATOR ================= */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) {
      return res.status(400).json({ success: false, error: "IP required" });
    }

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json({ success: true, data });
  } catch {
    res.status(500).json({ success: false, error: "IP scan failed" });
  }
});

/* ================= USER RECON ================= */
app.get("/user-recon", async (req, res) => {
  try {
    const username = req.query.username;
    if (!username) {
      return res.status(400).json({ success: false, error: "Username required" });
    }

    const platforms = [
      { name: "GitHub", url: `https://api.github.com/users/${username}`, profile: `https://github.com/${username}` },
      { name: "Reddit", url: `https://www.reddit.com/user/${username}/about.json`, profile: `https://www.reddit.com/user/${username}` },
      { name: "Twitter/X", url: `https://twitter.com/${username}`, profile: `https://twitter.com/${username}` },
      { name: "Instagram", url: `https://www.instagram.com/${username}/`, profile: `https://www.instagram.com/${username}` }
    ];

    const results = [];

    for (const p of platforms) {
      try {
        const r = await fetch(p.url);
        results.push({
          platform: p.name,
          found: r.status === 200,
          link: r.status === 200 ? p.profile : null
        });
      } catch {
        results.push({ platform: p.name, found: false, link: null });
      }
    }

    res.json({
      success: true,
      username,
      results,
      status: results.some(r => r.found) ? "TARGET_LOCKED" : "NO_TRACE"
    });

  } catch {
    res.status(500).json({ success: false, error: "User recon failed" });
  }
});

/* ================= START SERVER ================= */
app.listen(PORT, () => {
  console.log(`✔ GarudSpy backend running → http://localhost:${PORT}`);
});
