const { google } = require("googleapis");
const { verifyToken } = require("./_tokenStore");
const { setCors, sanitizeGuests } = require("./_security");

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const SHEET_NAME = "guests";

async function getSheets() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

module.exports = async (req, res) => {
  setCors(req, res);
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const sheets = await getSheets();

    if (req.method === "GET") {
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A:D`,
      });
      const rows = response.data.values || [];
      const [headers, ...data] = rows;
      if (!headers) return res.json({ guests: [] });
      const guests = data.map(row => ({
        id:     row[0] || "",
        name:   row[1] || "",
        email:  row[2] || "",
        events: row[3] ? row[3].split(",") : [],
      }));
      return res.json({ guests });
    }

    if (req.method === "POST") {
      if (!verifyToken(req)) return res.status(401).json({ error: "Unauthorized." });

      const { valid, errors, guests } = sanitizeGuests(req.body.guests);
      if (!valid) return res.status(400).json({ error: errors.join(" ") });

      const values = [
        ["id", "name", "email", "events"],
        ...guests.map(g => [g.id, g.name, g.email || "", (g.events || []).join(",")]),
      ];

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A:D`,
      });
      await sheets.spreadsheets.values.update({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A1`,
        valueInputOption: "RAW",
        requestBody: { values },
      });
      return res.json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed." });
  } catch (err) {
    console.error("guests error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
};
