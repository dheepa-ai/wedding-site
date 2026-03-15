const crypto = require("crypto");
const { registerToken, validTokens } = require("./_tokenStore");
const { setCors } = require("./_security");

module.exports = async (req, res) => {
  setCors(req, res);
  if (req.method === "OPTIONS") return res.status(200).end();

  // POST /api/auth/login
  if (req.method === "POST" && req.url.includes("login")) {
    const { password } = req.body;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      return res.status(500).json({ error: "Admin password not configured on server." });
    }

    // Reject suspiciously long passwords immediately
    if (!password || typeof password !== "string" || password.length > 200) {
      return res.status(401).json({ error: "Incorrect password." });
    }

    // Timing-safe comparison prevents brute-force timing attacks
    const inputBuffer = Buffer.from(password);
    const correctBuffer = Buffer.from(adminPassword);
    const maxLen = Math.max(inputBuffer.length, correctBuffer.length);
    const a = Buffer.alloc(maxLen);
    const b = Buffer.alloc(maxLen);
    inputBuffer.copy(a);
    correctBuffer.copy(b);

    if (crypto.timingSafeEqual(a, b)) {
      const token = crypto.randomBytes(32).toString("hex");
      registerToken(token);
      return res.json({ token });
    } else {
      return res.status(401).json({ error: "Incorrect password." });
    }
  }

  // POST /api/auth/verify
  if (req.method === "POST" && req.url.includes("verify")) {
    const { token } = req.body;
    if (token && validTokens.has(token)) {
      return res.json({ valid: true });
    }
    return res.status(401).json({ valid: false });
  }

  return res.status(405).json({ error: "Method not allowed." });
};
