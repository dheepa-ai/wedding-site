const { google } = require("googleapis");
const { verifyToken } = require("./_tokenStore");
const { setCors, sanitizeEvents } = require("./_security");

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const SHEET_NAME = "events";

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
        range: `${SHEET_NAME}!A:E`,
      });
      const rows = response.data.values || [];
      const [headers, ...data] = rows;
      if (!headers) return res.json({ events: {} });

      const events = {};
      data.forEach(row => {
        const [id, date, time, venue, address] = row;
        if (!id) return;
        events[id] = {
          date:    date    || "",
          time:    time    || "",
          venue:   venue   || "",
          address: address || "",
        };
      });
      return res.json({ events });
    }

    if (req.method === "POST") {
      if (!verifyToken(req)) return res.status(401).json({ error: "Unauthorized." });

      const { valid, errors, events } = sanitizeEvents(req.body.events);
      if (!valid) return res.status(400).json({ error: errors.join(" ") });

      const rows = [
        ["id", "date", "time", "venue", "address"],
        ...Object.entries(events).map(([id, d]) => [
          id, d.date, d.time, d.venue, d.address,
        ]),
      ];

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A:E`,
      });
      await sheets.spreadsheets.values.update({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: rows },
      });
      return res.json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed." });
  } catch (err) {
    console.error("events error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
};
