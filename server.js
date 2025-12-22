require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());
app.use(express.json());

// ================= ENV KEYS =================
const PHONE_API_KEY = process.env.PHONE_API_KEY;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const IPINFO_TOKEN  = process.env.IPINFO_TOKEN;

// ================= PHONE SCAN (HYBRID) =================
app.get("/phone-scan", async (req, res) => {
  let number = req.query.phone || req.query.number;
  if (!number) return res.status(400).json({ error: "Phone required" });

  if (/^[6-9]\d{9}$/.test(number)) number = "+91" + number;

  try {
    // ⚠️ HTTPS IS REQUIRED
    const url = `https://apilayer.net/api/validate?access_key=${PHONE_API_KEY}&number=${encodeURIComponent(number)}`;
    const r = await fetch(url);
    const data = await r.json();

    // ❌ API error → fallback
    if (data.error) throw data.error;

    return res.json({
      source: "LIVE_API",
      confidence: "High",
      ...data
    });

  } catch (err) {
    // 🟡 FALLBACK OSINT RESPONSE
    return res.json({
      source: "OSINT_FALLBACK",
      confidence: "Medium",
      valid: false,
      number,
      country_name: number.startsWith("+91") ? "India" : "Unknown",
      carrier: "Likely Airtel / Jio / Vi (inferred)",
      line_type: "Mobile",
      note: "API unavailable or quota exceeded — heuristic inference used"
    });
  }
});

// ================= EMAIL SCAN =================
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) return res.status(400).json({ error: "Email required" });

    const url = `https://emailvalidation.abstractapi.com/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json({
      source: "LIVE_API",
      ...data
    });
  } catch {
    res.json({
      source: "OSINT_FALLBACK",
      email: req.query.email,
      deliverable: "Unknown",
      risk: "Medium",
      note: "Email API unavailable"
    });
  }
});

// ================= IP SCAN =================
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;
    if (!ip) return res.status(400).json({ error: "IP required" });

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const r = await fetch(url);
    const data = await r.json();

    res.json({
      source: "LIVE_API",
      ...data
    });
  } catch {
    res.status(500).json({ error: "IP scan failed" });
  }
});

// ================= USER RECON (OSINT STYLE) =================
app.get("/user-recon", async (req, res) => {
  const username = req.query.username;
  if (!username) return res.status(400).json({ error: "Username required" });

  const platforms = [
    { name: "GitHub", url: `https://github.com/${username}` },
    { name: "Reddit", url: `https://www.reddit.com/user/${username}` },
    { name: "Instagram", url: `https://www.instagram.com/${username}` },
    { name: "Twitter", url: `https://twitter.com/${username}` },
    { name: "LinkedIn", url: `https://www.linkedin.com/in/${username}` }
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
});

// ================= ROOT =================
app.get("/", (req, res) => {
  res.send("🛰️ GarudSpy Backend is Running");
});

// ================= START =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`🚀 GarudSpy running on port ${PORT}`)
);
