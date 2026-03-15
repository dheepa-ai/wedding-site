// ── CORS ─────────────────────────────────────────────────────────────────────
function setCors(req, res) {
  const allowed = process.env.ALLOWED_ORIGIN || "*";
  const origin = req.headers.origin;

  if (allowed === "*") {
    res.setHeader("Access-Control-Allow-Origin", "*");
  } else {
    // Support comma-separated list of origins e.g. for preview deployments
    const allowedList = allowed.split(",").map(o => o.trim());
    if (origin && allowedList.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    } else {
      res.setHeader("Access-Control-Allow-Origin", allowedList[0]);
    }
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-admin-token");
}

// ── Sanitization ──────────────────────────────────────────────────────────────

const VALID_EVENT_IDS = ["indian", "american", "sangeet"];
const VALID_RSVP_STATUSES = ["yes", "no"];

/**
 * Strip HTML tags and trim whitespace to prevent XSS
 */
function stripHtml(str) {
  if (typeof str !== "string") return "";
  return str.replace(/<[^>]*>/g, "").trim();
}

/**
 * Truncate a string to a max length
 */
function maxLen(str, len) {
  return typeof str === "string" ? str.slice(0, len) : "";
}

/**
 * Sanitize and validate a guest object
 * Returns { valid, errors, guest }
 */
function sanitizeGuest(raw) {
  const errors = [];

  const name = maxLen(stripHtml(raw.name || ""), 100);
  if (!name) errors.push("Name is required.");

  const email = maxLen(stripHtml(raw.email || ""), 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("Invalid email format.");
  }

  const id = maxLen(stripHtml(raw.id || ""), 50);

  const events = Array.isArray(raw.events)
    ? raw.events.filter(e => VALID_EVENT_IDS.includes(e))
    : [];
  if (events.length === 0) errors.push("At least one valid event is required.");

  return {
    valid: errors.length === 0,
    errors,
    guest: { id, name, email, events },
  };
}

/**
 * Sanitize and validate the full guests array
 */
function sanitizeGuests(raw) {
  if (!Array.isArray(raw)) return { valid: false, errors: ["Guests must be an array."], guests: [] };
  if (raw.length > 1000) return { valid: false, errors: ["Too many guests (max 1000)."], guests: [] };

  const guests = [];
  const errors = [];

  raw.forEach((g, i) => {
    const result = sanitizeGuest(g);
    if (!result.valid) {
      errors.push(`Guest ${i + 1}: ${result.errors.join(" ")}`);
    } else {
      guests.push(result.guest);
    }
  });

  return { valid: errors.length === 0, errors, guests };
}

/**
 * Sanitize and validate the rsvps object
 * Shape: { [guestId]: { [eventId]: "yes"|"no" } }
 */
function sanitizeRsvps(raw) {
  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, errors: ["RSVPs must be an object."], rsvps: {} };
  }

  const rsvps = {};
  const errors = [];

  Object.entries(raw).forEach(([guestId, eventMap]) => {
    const cleanGuestId = maxLen(stripHtml(guestId), 50);
    if (!cleanGuestId) return;

    if (typeof eventMap !== "object" || Array.isArray(eventMap)) {
      errors.push(`Invalid RSVP map for guest ${cleanGuestId}.`);
      return;
    }

    rsvps[cleanGuestId] = {};
    Object.entries(eventMap).forEach(([eventId, status]) => {
      if (!VALID_EVENT_IDS.includes(eventId)) return; // silently drop unknown events
      if (!VALID_RSVP_STATUSES.includes(status)) return; // silently drop invalid statuses
      rsvps[cleanGuestId][eventId] = status;
    });
  });

  return { valid: errors.length === 0, errors, rsvps };
}

/**
 * Sanitize and validate event details object
 * Shape: { [eventId]: { date, time, venue, address } }
 */
function sanitizeEvents(raw) {
  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, errors: ["Events must be an object."], events: {} };
  }

  const events = {};
  VALID_EVENT_IDS.forEach(id => {
    const e = raw[id] || {};
    events[id] = {
      date:    maxLen(stripHtml(e.date    || ""), 100),
      time:    maxLen(stripHtml(e.time    || ""), 50),
      venue:   maxLen(stripHtml(e.venue   || ""), 200),
      address: maxLen(stripHtml(e.address || ""), 300),
    };
  });

  return { valid: true, errors: [], events };
}

module.exports = { setCors, stripHtml, maxLen, sanitizeGuest, sanitizeGuests, sanitizeRsvps, sanitizeEvents, VALID_EVENT_IDS, VALID_RSVP_STATUSES };
