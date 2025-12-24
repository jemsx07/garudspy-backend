require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3000;
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN = process.env.IPINFO_TOKEN;

console.log("PHONE_API_KEY =", PHONE_API_KEY);
console.log("EMAIL_API_KEY =", EMAIL_API_KEY);
console.log("IPINFO_TOKEN =", IPINFO_TOKEN);

/* ================= PHONE SCAN ================= */
app.get("/phone-scan", async (req, res) => {
  try {
    let number = req.query.phone;
    if (!number) return res.status(400).json({ error: "Phone required" });

    if (/^[6-9]\d{9}$/.test(number)) number = "+91" + number;

    const response = await fetch(
      `https://api.apilayer.com/number_verification/validate?number=${encodeURIComponent(number)}`,
      {
        headers: {
          apikey: PHONE_API_KEY
        }
      }
    );

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Phone scan failed", details: err.message });
  }
});

/* ================= EMAIL SCAN ================= */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) return res.status(400).json({ error: "Email required" });

    const response = await fetch(
      `https://emailreputation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`
    );

    const data = await response.json();
    res.json(data);
  } catch {
    res.status(500).json({ error: "Email scan failed" });
  }
});

/* ================= IP SCAN ================= */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) return res.status(400).json({ error: "IP required" });

    const response = await fetch(`https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`);
    const data = await response.json();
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
        results.push({ platform: p.name, found: r.status === 200 });
      } catch {
        results.push({ platform: p.name, found: false });
      }
    }

    res.json({
      username,
      results,
      status: results.some(r => r.found) ? "TARGET_FOUND" : "NO_TRACE"
    });
  } catch {
    res.status(500).json({ error: "User recon failed" });
  }
});

app.listen(PORT, () => {
  console.log(`✔ GarudSpy backend running at https://garudspy-api.onrender.com`);
});

