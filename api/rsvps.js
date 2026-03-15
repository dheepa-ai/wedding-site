const { google } = require("googleapis");
const { setCors, sanitizeRsvps } = require("./_security");

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const SHEET_NAME = "rsvps";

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
        range: `${SHEET_NAME}!A:C`,
      });
      const rows = response.data.values || [];
      const [headers, ...data] = rows;
      if (!headers) return res.json({ rsvps: {} });

      const rsvps = {};
      data.forEach(row => {
        const [guestId, eventId, status] = row;
        if (!guestId || !eventId) return;
        if (!rsvps[guestId]) rsvps[guestId] = {};
        rsvps[guestId][eventId] = status;
      });
      return res.json({ rsvps });
    }

    if (req.method === "POST") {
      // Guests submit their own RSVPs (no token needed)
      // Sanitize and validate all input before writing
      const { valid, errors, rsvps } = sanitizeRsvps(req.body.rsvps);
      if (!valid) return res.status(400).json({ error: errors.join(" ") });

      const rows = [["guestId", "eventId", "status"]];
      Object.entries(rsvps).forEach(([guestId, events]) => {
        Object.entries(events).forEach(([eventId, status]) => {
          rows.push([guestId, eventId, status]);
        });
      });

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A:C`,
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
    console.error("rsvps error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
};
