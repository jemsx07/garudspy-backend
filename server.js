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

/* ======================================================
   PHONE SCAN — ABSTRACT (ROBUST + ERROR SAFE)
   ====================================================== */
app.get("/phone-scan", async (req, res) => {
  try {
    let phone = req.query.phone || req.query.number;

    if (!phone) {
      return res.status(400).json({
        success: false,
        error: "Phone number required"
      });
    }

    // 🇮🇳 Auto-detect Indian numbers
    if (/^[6-9]\d{9}$/.test(phone)) {
      phone = "+91" + phone;
    }

    if (!ABSTRACT_PHONE_KEY) {
      return res.status(500).json({
        success: false,
        error: "Server misconfigured: ABSTRACT_PHONE_KEY missing"
      });
    }

    const url =
      "https://phonevalidation.abstractapi.com/v1/?" +
      `api_key=${ABSTRACT_PHONE_KEY}&phone=${encodeURIComponent(phone)}`;

    const response = await fetch(url);
    const data = await response.json();

    // Abstract returns error inside JSON (not HTTP 4xx)
    if (data.error) {
      return res.status(400).json({
        success: false,
        provider: "AbstractAPI",
        error: data.error.message || "Phone validation failed"
      });
    }

    return res.json({
      success: true,
      provider: "AbstractAPI",
      data
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      error: "Phone scan crashed",
      message: err.message
    });
  }
});

/* ======================================================
   EMAIL SCAN — ABSTRACT
   ====================================================== */
app.get("/email-scan", async (req, res) => {
  try {
    const email = req.query.email;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: "Email required"
      });
    }

    const url =
      "https://emailvalidation.abstractapi.com/v1/?" +
      `api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({
        success: false,
        error: data.error.message || "Email scan failed"
      });
    }

    res.json({
      success: true,
      provider: "AbstractAPI",
      data
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: "Email scan crashed",
      message: err.message
    });
  }
});

/* ======================================================
   IP GEOLOCATION — IPINFO
   ====================================================== */
app.get("/ip-scan", async (req, res) => {
  try {
    const ip = req.query.ip;

    if (!ip) {
      return res.status(400).json({
        success: false,
        error: "IP required"
      });
    }

    const url = `https://ipinfo.io/${ip}?token=${IPINFO_TOKEN}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json({
      success: true,
      provider: "ipinfo.io",
      data
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: "IP scan crashed",
      message: err.message
    });
  }
});

/* ======================================================
   USERNAME RECON — MULTI PLATFORM
   ====================================================== */
app.get("/user-recon", async (req, res) => {
  try {
    const username = req.query.username;

    if (!username) {
      return res.status(400).json({
        success: false,
        error: "Username required"
      });
    }

    const platforms = [
      {
        name: "GitHub",
        api: `https://api.github.com/users/${username}`,
        link: `https://github.com/${username}`
      },
      {
        name: "Reddit",
        api: `https://www.reddit.com/user/${username}/about.json`,
        link: `https://www.reddit.com/user/${username}`
      },
      {
        name: "Twitter / X",
        api: `https://twitter.com/${username}`,
        link: `https://twitter.com/${username}`
      },
      {
        name: "Instagram",
        api: `https://www.instagram.com/${username}/`,
        link: `https://www.instagram.com/${username}`
      }
    ];

    const results = [];

    for (const p of platforms) {
      try {
        const r = await fetch(p.api, { method: "GET" });
        results.push({
          platform: p.name,
          found: r.status === 200,
          link: r.status === 200 ? p.link : null
        });
      } catch {
        results.push({
          platform: p.name,
          found: false,
          link: null
        });
      }
    }

    res.json({
      success: true,
      username,
      results,
      status: results.some(r => r.found)
        ? "TARGET_LOCKED"
        : "NO_TRACE"
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: "User recon crashed",
      message: err.message
    });
  }
});

/* ======================================================
   START SERVER
   ====================================================== */
app.listen(PORT, () => {
  console.log(`✔ GarudSpy backend running on port ${PORT}`);
});
