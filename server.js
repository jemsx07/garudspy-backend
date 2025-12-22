require("dotenv").config();

const express = require("express");
const cors = require("cors");

const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());

const PORT = 3000;

/* ================= MOCK DATA ================= */

const mockPhone = number => ({
  valid: true,
  international_format: number,
  country_name: "India",
  location: "Gujarat",
  carrier: "Jio / Airtel",
  line_type: "mobile",
  country_prefix: "+91"
});

const mockEmail = email => ({
  email_address: email,
  email_deliverability: { status: "DELIVERABLE" },
  email_quality: { is_disposable: false },
  email_risk: { address_risk: "LOW" },
  email_breaches: { total_breaches: 0 }
});

const mockIP = ip => ({
  ip,
  city: "Ahmedabad",
  region: "Gujarat",
  country: "IN",
  org: "Mock ISP",
  loc: "23.0225,72.5714",
  timezone: "Asia/Kolkata"
});

/* ================= PHONE ================= */

app.get("/phone-scan", async (req, res) => {
  let number = req.query.phone || req.query.number;
  if (!number) return res.json({ error: "Phone required" });

  if (/^[6-9]\d{9}$/.test(number)) number = "+91" + number;

  if (!process.env.PHONE_API_KEY) {
    return res.json(mockPhone(number));
  }

  try {
    const url = `https://apilayer.net/api/validate?access_key=${process.env.PHONE_API_KEY}&number=${encodeURIComponent(number)}`;
    const r = await fetch(url);
    const data = await r.json();
    res.json(data.success === false ? mockPhone(number) : data);
  } catch {
    res.json(mockPhone(number));
  }
});

/* ================= EMAIL ================= */

app.get("/email-scan", async (req, res) => {
  const email = req.query.email;
  if (!email) return res.json({ error: "Email required" });

  if (!process.env.EMAIL_API_KEY) {
    return res.json(mockEmail(email));
  }

  try {
    const url = `https://emailreputation.abstractapi.com/v1/?api_key=${process.env.EMAIL_API_KEY}&email=${encodeURIComponent(email)}`;
    const r = await fetch(url);
    res.json(await r.json());
  } catch {
    res.json(mockEmail(email));
  }
});

/* ================= IP ================= */

app.get("/ip-scan", async (req, res) => {
  const ip = req.query.ip;
  if (!ip) return res.json({ error: "IP required" });

  if (!process.env.IPINFO_TOKEN) {
    return res.json(mockIP(ip));
  }

  try {
    const r = await fetch(`https://ipinfo.io/${ip}?token=${process.env.IPINFO_TOKEN}`);
    res.json(await r.json());
  } catch {
    res.json(mockIP(ip));
  }
});

/* ================= USER RECON ================= */

const platforms = [
  ["GitHub", u => `https://github.com/${u}`],
  ["GitLab", u => `https://gitlab.com/${u}`],
  ["Reddit", u => `https://www.reddit.com/user/${u}`],
  ["Twitter", u => `https://twitter.com/${u}`],
  ["Instagram", u => `https://www.instagram.com/${u}`],
  ["Facebook", u => `https://www.facebook.com/${u}`],
  ["LinkedIn", u => `https://www.linkedin.com/in/${u}`],
  ["Medium", u => `https://medium.com/@${u}`],
  ["Dev.to", u => `https://dev.to/${u}`],
  ["HackerOne", u => `https://hackerone.com/${u}`]
];

app.get("/user-recon", async (req, res) => {
  const username = req.query.username;
  if (!username) return res.json({ error: "Username required" });

  const results = [];

  for (const [name, fn] of platforms) {
    const link = fn(username);
    try {
      const r = await fetch(link, { method: "HEAD" });
      results.push({ platform: name, found: r.status === 200, link });
    } catch {
      results.push({ platform: name, found: false, link });
    }
  }

  res.json({
    username,
    results,
    status: results.some(r => r.found) ? "TARGET_FOUND" : "NO_TRACE"
  });
});

/* ================= START ================= */

app.listen(PORT, () =>
  console.log(`✔ GarudSpy running at http://localhost:${PORT}`)
);
