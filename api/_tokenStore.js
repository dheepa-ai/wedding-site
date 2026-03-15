// Shared token store — imported by all protected API routes
const validTokens = new Set();

function registerToken(token, expiryMs = 8 * 60 * 60 * 1000) {
  validTokens.add(token);
  setTimeout(() => validTokens.delete(token), expiryMs);
}

function verifyToken(req) {
  const token = req.headers["x-admin-token"];
  return token && validTokens.has(token);
}

module.exports = { validTokens, registerToken, verifyToken };
