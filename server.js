require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());

// 🔐 REPLACE WITH YOUR REAL API KEYS
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN  = process.env.IPINFO_TOKEN;

/* ================= PHONE SCAN ================= */
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone || req.query.number;
    if (!number) return res.status(400).json({ error: "Phone required" });

    if (/^[6-9]\d{9}$/.test(number)) number = "+91" + number;

    const url = `http://apilayer.net/api/validate?access_key=${PHONE_API_KEY}&number=${encodeURIComponent(number)}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json(data);
  } catch {
    res.status(500).json({ error: "Phone scan failed" });
  }
});

/* ================= EMAIL SCAN ================= */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) return res.status(400).json({ error: "Email required" });

    const url = `https://emailreputation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json(data);
  } catch {
    res.status(500).json({ error: "Email scan failed" });
  }
});

/* ================= IP GEOLOCATOR ================= */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) return res.status(400).json({ error: "IP required" });

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json(data);
  } catch {
    res.status(500).json({ error: "IP scan failed" });
  }
});

/* ================= USER RECON ================= */
app.get("/user-recon", async (req, res) => {
  try {
    const username = req.query.username;
    if (!username) return res.status(400).json({ error: "Username required" });

    const results = [];

    // GitHub check
    const gh = await fetch(`https://api.github.com/users/${username}`);
    if (gh.status === 200) {
      results.push({
        platform: "GitHub",
        found: true,
        link: `https://github.com/${username}`
      });
    }

    // Reddit check
    const rd = await fetch(`https://www.reddit.com/user/${username}/about.json`);
    if (rd.status === 200) {
      results.push({
        platform: "Reddit",
        found: true,
        link: `https://www.reddit.com/user/${username}`
      });
    }

    res.json({
      username,
      results,
      status: results.length ? "TARGET_LOCKED" : "NO_TRACE"
    });
  } catch {
    res.status(500).json({ error: "User recon failed" });
  }
});

/* ================= START SERVER ================= */
app.listen(3000, () => {
  console.log("✔ GarudSpy backend running at http://localhost:3000");
});
