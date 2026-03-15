import { useState, useEffect } from "react";

// ── Public read API helper ────────────────────────────────────────────────────
async function apiFetch(path) {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const EVENTS = [
  { id: "indian", label: "Indian Wedding", icon: "🪔", color: "#b8860b" },
  { id: "american", label: "American Wedding", icon: "💍", color: "#8b7355" },
  { id: "sangeet", label: "Sangeet / Mehndi", icon: "🌿", color: "#7a6b3a" },
];

const DEFAULT_EVENT_DETAILS = {
  indian: { date: "", time: "", venue: "", address: "" },
  american: { date: "", time: "", venue: "", address: "" },
  sangeet: { date: "", time: "", venue: "", address: "" },
};

// ── Authenticated API helper ─────────────────────────────────────────────────
async function adminFetch(path, options = {}) {
  const token = sessionStorage.getItem("wedding_admin_token");
  const res = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      "x-admin-token": token || "",
    },
    ...options,
  });
  if (res.status === 401) throw new Error("Unauthorized — please log in again.");
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── Decorative SVG ───────────────────────────────────────────────────────────
function Ornament({ size = 60 }) {
  return (
    <svg width={size} height={size / 2} viewBox="0 0 120 40" style={{ display: "block" }}>
      <line x1="0" y1="20" x2="42" y2="20" stroke="#c9a84c" strokeWidth="0.8" opacity="0.7" />
      <line x1="78" y1="20" x2="120" y2="20" stroke="#c9a84c" strokeWidth="0.8" opacity="0.7" />
      <circle cx="60" cy="20" r="5" fill="none" stroke="#c9a84c" strokeWidth="0.8" />
      <circle cx="60" cy="20" r="2" fill="#c9a84c" opacity="0.7" />
      <circle cx="46" cy="20" r="2" fill="none" stroke="#c9a84c" strokeWidth="0.8" />
      <circle cx="74" cy="20" r="2" fill="none" stroke="#c9a84c" strokeWidth="0.8" />
      <path d="M50 20 Q55 14 60 20 Q65 14 70 20" fill="none" stroke="#c9a84c" strokeWidth="0.8" opacity="0.6" />
    </svg>
  );
}

function CornerFlourish() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" style={{ position: "absolute", top: 0, left: 0, opacity: 0.35 }}>
      <path d="M2 2 Q2 40 40 40" stroke="#c9a84c" strokeWidth="1" fill="none" />
      <path d="M2 2 Q40 2 40 40" stroke="#c9a84c" strokeWidth="1" fill="none" />
      <circle cx="2" cy="2" r="3" fill="#c9a84c" />
      <circle cx="40" cy="40" r="2" fill="#c9a84c" opacity="0.5" />
    </svg>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Cinzel:wght@400;500&family=EB+Garamond:ital@0;1&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --cream: #faf6ef; --cream-dark: #f0e8d8;
    --gold: #c9a84c; --gold-dark: #9a7a2e; --gold-light: #e8d5a3;
    --brown: #5c4a2a; --text: #3a2e1e; --text-light: #7a6b50;
  }
  body { background: var(--cream); font-family: 'EB Garamond', Georgia, serif; color: var(--text); }
  .page { min-height: 100vh; }
  .hero {
    min-height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center; text-align: center;
    padding: 40px 24px;
    background: radial-gradient(ellipse at 50% 0%, #f5edd8 0%, var(--cream) 60%);
    position: relative; overflow: hidden;
  }
  .hero::before {
    content: ''; position: absolute; inset: 0;
    background-image:
      radial-gradient(circle at 20% 20%, rgba(201,168,76,0.07) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(201,168,76,0.07) 0%, transparent 50%);
  }
  .hero-border { position: absolute; inset: 16px; border: 1px solid rgba(201,168,76,0.3); pointer-events: none; }
  .hero-border::before, .hero-border::after {
    content: ''; position: absolute; width: 20px; height: 20px;
    border-color: var(--gold); border-style: solid;
  }
  .hero-border::before { top: -1px; left: -1px; border-width: 1px 0 0 1px; }
  .hero-border::after { bottom: -1px; right: -1px; border-width: 0 1px 1px 0; }
  .eyebrow { font-family: 'Cinzel', serif; font-size: 10px; letter-spacing: 4px; text-transform: uppercase; color: var(--gold-dark); margin-bottom: 20px; animation: fadeUp 1s ease both; }
  .hero-names { font-family: 'Cormorant Garamond', serif; font-size: clamp(52px, 10vw, 90px); font-weight: 300; line-height: 1.05; color: var(--text); letter-spacing: -1px; animation: fadeUp 1s ease 0.2s both; }
  .hero-names em { font-style: italic; color: var(--gold-dark); }
  .hero-sub { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: 20px; color: var(--text-light); margin-top: 12px; animation: fadeUp 1s ease 0.4s both; }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
  .btn { font-family: 'Cinzel', serif; font-size: 11px; letter-spacing: 2.5px; text-transform: uppercase; padding: 13px 32px; border: 1px solid var(--gold); background: transparent; color: var(--brown); cursor: pointer; transition: all 0.25s ease; }
  .btn:hover { background: var(--gold); color: white; }
  .btn-filled { background: var(--gold); color: white; }
  .btn-filled:hover { background: var(--gold-dark); border-color: var(--gold-dark); }
  .btn-sm { font-size: 10px; padding: 9px 20px; }
  .btn-danger { border-color: #c0392b; color: #c0392b; }
  .btn-danger:hover { background: #c0392b; color: white; }
  .input { font-family: 'EB Garamond', serif; font-size: 16px; padding: 12px 16px; border: 1px solid var(--gold-light); background: white; color: var(--text); width: 100%; outline: none; transition: border-color 0.2s; }
  .input:focus { border-color: var(--gold); }
  .input::placeholder { color: var(--text-light); }
  .card { background: white; border: 1px solid var(--cream-dark); padding: 32px; position: relative; }
  .card-sm { padding: 20px 24px; }
  .section { max-width: 680px; margin: 0 auto; padding: 60px 24px; }
  .section-title { font-family: 'Cormorant Garamond', serif; font-size: 36px; font-weight: 300; text-align: center; margin-bottom: 8px; }
  .section-title em { font-style: italic; color: var(--gold-dark); }
  .event-pill { display: inline-block; font-family: 'Cinzel', serif; font-size: 9px; letter-spacing: 2px; text-transform: uppercase; padding: 4px 12px; border: 1px solid var(--gold-light); color: var(--gold-dark); background: rgba(201,168,76,0.06); }
  .event-card { border: 1px solid var(--cream-dark); background: white; padding: 28px 32px; margin-bottom: 20px; position: relative; transition: box-shadow 0.2s; }
  .event-card:hover { box-shadow: 0 4px 24px rgba(0,0,0,0.06); }
  .event-card-title { font-family: 'Cormorant Garamond', serif; font-size: 26px; font-weight: 400; }
  .event-icon { font-size: 28px; margin-right: 12px; }
  .rsvp-yes { color: #2d6a4f; font-weight: 500; }
  .rsvp-no { color: #c0392b; }
  .rsvp-pending { color: var(--text-light); font-style: italic; }
  .admin-table { width: 100%; border-collapse: collapse; font-size: 14px; }
  .admin-table th { font-family: 'Cinzel', serif; font-size: 9px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-light); padding: 10px 12px; border-bottom: 1px solid var(--cream-dark); text-align: left; }
  .admin-table td { padding: 10px 12px; border-bottom: 1px solid var(--cream-dark); vertical-align: middle; }
  .admin-table tr:hover td { background: var(--cream); }
  .tab-nav { display: flex; gap: 0; border-bottom: 1px solid var(--cream-dark); margin-bottom: 32px; }
  .tab-btn { font-family: 'Cinzel', serif; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; padding: 12px 20px; border: none; background: none; color: var(--text-light); cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all 0.2s; }
  .tab-btn.active { color: var(--gold-dark); border-bottom-color: var(--gold); }
  .check-grid { display: flex; flex-wrap: wrap; gap: 8px; }
  .check-item { display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; padding: 6px 12px; border: 1px solid var(--cream-dark); transition: all 0.15s; }
  .check-item:hover { border-color: var(--gold-light); }
  .check-item.checked { border-color: var(--gold); background: rgba(201,168,76,0.08); }
  .alert { padding: 12px 16px; font-size: 14px; margin: 12px 0; }
  .alert-err { background: #fdf0ee; border-left: 3px solid #c0392b; color: #7a2419; }
  .alert-ok { background: #f0f7f4; border-left: 3px solid #2d6a4f; color: #1a4a35; }
  .divider { height: 1px; background: var(--cream-dark); margin: 24px 0; }
  .top-nav { position: fixed; top: 0; left: 0; right: 0; z-index: 100; display: flex; justify-content: space-between; align-items: center; padding: 14px 28px; background: rgba(250,246,239,0.92); backdrop-filter: blur(8px); border-bottom: 1px solid rgba(201,168,76,0.15); }
  .nav-brand { font-family: 'Cormorant Garamond', serif; font-size: 20px; font-style: italic; color: var(--brown); }
  .fade-in { animation: fadeUp 0.5s ease both; }
  .overlay { position: fixed; inset: 0; z-index: 200; background: rgba(50,35,15,0.45); display: flex; align-items: center; justify-content: center; padding: 24px; }
  .modal { background: var(--cream); max-width: 480px; width: 100%; padding: 40px; position: relative; max-height: 90vh; overflow-y: auto; }
  .modal-close { position: absolute; top: 16px; right: 20px; background: none; border: none; font-size: 22px; color: var(--text-light); cursor: pointer; }
  label { font-family: 'Cinzel', serif; font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text-light); display: block; margin-bottom: 6px; }
  .gap-16 { display: flex; flex-direction: column; gap: 16px; }
  .spinner { display: inline-block; width: 18px; height: 18px; border: 2px solid var(--gold-light); border-top-color: var(--gold); border-radius: 50%; animation: spin 0.7s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
`;

// ── Main App ─────────────────────────────────────────────────────────────────
export default function WeddingApp() {
  const [view, setView] = useState("home");
  const [guests, setGuests] = useState([]);
  const [rsvps, setRsvps] = useState({});
  const [eventDetails, setEventDetails] = useState(DEFAULT_EVENT_DETAILS);
  const [currentGuest, setCurrentGuest] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [g, r, e] = await Promise.all([
        apiFetch("/api/guests"),
        apiFetch("/api/rsvps"),
        apiFetch("/api/events"),
      ]);
      setGuests(g.guests || []);
      setRsvps(r.rsvps || {});
      setEventDetails({ ...DEFAULT_EVENT_DETAILS, ...(e.events || {}) });
    } catch (err) {
      console.error("Failed to load data", err);
    }
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--cream)", fontFamily: "Cormorant Garamond, serif", fontSize: 22, color: "var(--text-light)", fontStyle: "italic", flexDirection: "column", gap: 16 }}>
      <style>{css}</style>
      <div className="spinner" style={{ width: 32, height: 32 }} />
      Loading…
    </div>
  );

  return (
    <div className="page">
      <style>{css}</style>
      {view !== "home" && (
        <nav className="top-nav">
          <span className="nav-brand">The Wedding</span>
          <div style={{ display: "flex", gap: 12 }}>
            <button className="btn btn-sm" onClick={() => setView("lookup")}>RSVP</button>
            <button className="btn btn-sm" onClick={() => setView("admin-login")}>Admin</button>
          </div>
        </nav>
      )}
      {view === "home" && <HeroPage onLookup={() => setView("lookup")} onAdmin={() => setView("admin-login")} />}
      {view === "lookup" && <LookupPage guests={guests} rsvps={rsvps} eventDetails={eventDetails} onFound={(g) => { setCurrentGuest(g); setView("guest"); }} />}
      {view === "guest" && currentGuest && <GuestPage guest={currentGuest} rsvps={rsvps} eventDetails={eventDetails} onSaveRsvp={async (updated) => { setRsvps(updated); await apiFetch("/api/rsvps", { method: "POST", body: JSON.stringify({ rsvps: updated }) }); }} onBack={() => setView("lookup")} />}
      {view === "admin-login" && <AdminLogin onSuccess={() => setView("admin")} onBack={() => setView("home")} />}
      {view === "admin" && <AdminPage guests={guests} rsvps={rsvps} eventDetails={eventDetails} onSaveGuests={async (g) => { setGuests(g); await adminFetch("/api/guests", { method: "POST", body: JSON.stringify({ guests: g }) }); }} onSaveRsvps={async (r) => { setRsvps(r); await adminFetch("/api/rsvps", { method: "POST", body: JSON.stringify({ rsvps: r }) }); }} onSaveEventDetails={async (e) => { setEventDetails(e); await adminFetch("/api/events", { method: "POST", body: JSON.stringify({ events: e }) }); }} onBack={() => setView("home")} />}
    </div>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────
function HeroPage({ onLookup, onAdmin }) {
  return (
    <div className="hero">
      <div className="hero-border" />
      <div style={{ position: "absolute", top: 24, left: 24, opacity: 0.4 }}><CornerFlourish /></div>
      <div style={{ position: "absolute", top: 24, right: 24, transform: "scaleX(-1)", opacity: 0.4 }}><CornerFlourish /></div>
      <div style={{ position: "absolute", bottom: 24, left: 24, transform: "scaleY(-1)", opacity: 0.4 }}><CornerFlourish /></div>
      <div style={{ position: "absolute", bottom: 24, right: 24, transform: "scale(-1)", opacity: 0.4 }}><CornerFlourish /></div>
      <p className="eyebrow">Together with their families</p>
      <div className="hero-names">
        <em>Bride</em>
        <div style={{ fontSize: "clamp(20px,4vw,32px)", fontFamily: "Cormorant Garamond, serif", fontStyle: "normal", fontWeight: 300, letterSpacing: 6, color: "var(--gold)", margin: "8px 0" }}>&amp;</div>
        <em>Groom</em>
      </div>
      <p className="hero-sub">request the pleasure of your company</p>
      <div style={{ margin: "28px 0" }}><Ornament size={140} /></div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        {EVENTS.map(e => <span key={e.id} className="event-pill">{e.icon} {e.label}</span>)}
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 40, flexWrap: "wrap", justifyContent: "center" }}>
        <button className="btn btn-filled" onClick={onLookup}>Find Your Invitation</button>
        <button className="btn" onClick={onAdmin}>Admin</button>
      </div>
    </div>
  );
}

// ── Lookup ────────────────────────────────────────────────────────────────────
function LookupPage({ guests, rsvps, eventDetails, onFound }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const handleLookup = () => {
    setError("");
    const q = name.trim().toLowerCase();
    const qe = email.trim().toLowerCase();
    if (!q && !qe) { setError("Please enter your name or email."); return; }
    const match = guests.find(g =>
      (q && g.name.toLowerCase().includes(q)) ||
      (qe && g.email && g.email.toLowerCase() === qe)
    );
    if (!match) { setError("We couldn't find you on the guest list. Please check with the couple."); return; }
    onFound(match);
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 24px 40px" }}>
      <div style={{ maxWidth: 440, width: "100%" }} className="fade-in">
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <Ornament size={100} />
          <h1 className="section-title" style={{ marginTop: 16 }}>Find Your <em>Invitation</em></h1>
          <p style={{ color: "var(--text-light)", fontStyle: "italic", marginTop: 8, fontSize: 17 }}>Enter your name or email address</p>
        </div>
        <div className="card">
          <div className="gap-16">
            <div>
              <label>Your Name</label>
              <input className="input" placeholder="e.g. Priya Sharma" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLookup()} />
            </div>
            <div>
              <label>Or Email Address</label>
              <input className="input" placeholder="e.g. priya@email.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLookup()} />
            </div>
            {error && <div className="alert alert-err">{error}</div>}
            <button className="btn btn-filled" onClick={handleLookup} style={{ width: "100%", marginTop: 4 }}>View My Invitation</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Guest View ────────────────────────────────────────────────────────────────
function GuestPage({ guest, rsvps, eventDetails, onSaveRsvp, onBack }) {
  const guestRsvps = rsvps[guest.id] || {};
  const [localRsvps, setLocalRsvps] = useState(guestRsvps);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggle = (eventId, val) => { setLocalRsvps(prev => ({ ...prev, [eventId]: val })); setSaved(false); };

  const handleSave = async () => {
    setSaving(true);
    const updated = { ...rsvps, [guest.id]: localRsvps };
    await onSaveRsvp(updated);
    setSaved(true);
    setSaving(false);
  };

  const invitedEvents = EVENTS.filter(e => guest.events?.includes(e.id));

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", paddingTop: 80 }}>
      <div className="section fade-in">
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <p style={{ fontFamily: "Cinzel, serif", fontSize: 10, letterSpacing: 3, color: "var(--gold-dark)", textTransform: "uppercase", marginBottom: 12 }}>Your Personal Invitation</p>
          <h1 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 42, fontWeight: 300 }}>Welcome, <em style={{ fontStyle: "italic", color: "var(--gold-dark)" }}>{guest.name}</em></h1>
          <div style={{ marginTop: 16 }}><Ornament size={120} /></div>
          <p style={{ fontStyle: "italic", color: "var(--text-light)", marginTop: 12, fontSize: 17 }}>You are warmly invited to the following celebrations</p>
        </div>
        {invitedEvents.map(ev => {
          const details = eventDetails[ev.id] || {};
          const rsvpVal = localRsvps[ev.id];
          return (
            <div key={ev.id} className="event-card">
              <CornerFlourish />
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
                <span className="event-icon">{ev.icon}</span>
                <div>
                  <h2 className="event-card-title">{ev.label}</h2>
                  <div style={{ marginTop: 6, display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {details.date && <span className="event-pill">📅 {details.date}</span>}
                    {details.time && <span className="event-pill">🕐 {details.time}</span>}
                  </div>
                </div>
              </div>
              {details.venue && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontWeight: 500, color: "var(--brown)" }}>{details.venue}</p>
                  {details.address && <p style={{ fontSize: 14, color: "var(--text-light)" }}>{details.address}</p>}
                </div>
              )}
              <div className="divider" />
              <div>
                <p style={{ fontFamily: "Cinzel, serif", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "var(--text-light)", marginBottom: 10 }}>Your RSVP</p>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className={`btn btn-sm${rsvpVal === "yes" ? " btn-filled" : ""}`} onClick={() => toggle(ev.id, "yes")} style={{ flex: 1 }}>✓ Joyfully Accept</button>
                  <button className={`btn btn-sm${rsvpVal === "no" ? " btn-filled" : ""}`} onClick={() => toggle(ev.id, "no")} style={{ flex: 1, borderColor: rsvpVal === "no" ? "#c0392b" : undefined, background: rsvpVal === "no" ? "#c0392b" : undefined, color: rsvpVal === "no" ? "white" : undefined }}>✗ Regretfully Decline</button>
                </div>
              </div>
            </div>
          );
        })}
        {invitedEvents.length > 0 && (
          <div style={{ textAlign: "center", marginTop: 8 }}>
            {saved && <div className="alert alert-ok" style={{ textAlign: "center" }}>Your RSVP has been saved!</div>}
            <button className="btn btn-filled" onClick={handleSave} disabled={saving} style={{ marginTop: 12 }}>
              {saving ? "Saving…" : "Save My RSVP"}
            </button>
          </div>
        )}
        <div style={{ textAlign: "center", marginTop: 32 }}>
          <button className="btn btn-sm" onClick={onBack}>← Back</button>
        </div>
      </div>
    </div>
  );
}

// ── Admin Login ───────────────────────────────────────────────────────────────
function AdminLogin({ onSuccess, onBack }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!pw.trim()) { setError("Please enter a password."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        // Store token in sessionStorage (cleared when browser tab closes)
        sessionStorage.setItem("wedding_admin_token", data.token);
        onSuccess();
      } else {
        setError(data.error || "Incorrect password.");
      }
    } catch {
      setError("Could not connect. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ maxWidth: 380, width: "100%" }} className="fade-in">
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <Ornament size={100} />
          <h1 className="section-title" style={{ marginTop: 16 }}>Admin <em>Access</em></h1>
        </div>
        <div className="card">
          <div className="gap-16">
            <div>
              <label>Password</label>
              <input className="input" type="password" placeholder="Enter admin password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} />
            </div>
            {error && <div className="alert alert-err">{error}</div>}
            <button className="btn btn-filled" onClick={login} disabled={loading} style={{ width: "100%" }}>
              {loading ? "Verifying…" : "Enter"}
            </button>
            <button className="btn" onClick={onBack} style={{ width: "100%" }}>← Back</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Admin Panel ───────────────────────────────────────────────────────────────
function AdminPage({ guests, rsvps, eventDetails, onSaveGuests, onSaveRsvps, onSaveEventDetails, onBack }) {
  const [tab, setTab] = useState("guests");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editGuest, setEditGuest] = useState(null);
  const [editEventDetails, setEditEventDetails] = useState(eventDetails);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  const deleteGuest = async (id) => {
    if (!window.confirm("Remove this guest?")) return;
    const updated = guests.filter(g => g.id !== id);
    await onSaveGuests(updated);
    const updatedRsvps = { ...rsvps };
    delete updatedRsvps[id];
    await onSaveRsvps(updatedRsvps);
  };

  const saveEventDetailsAll = async () => {
    setSaving(true);
    await onSaveEventDetails(editEventDetails);
    setSaveMsg("Event details saved!");
    setSaving(false);
    setTimeout(() => setSaveMsg(""), 3000);
  };

  const rsvpSummary = (eventId) => {
    const invited = guests.filter(g => g.events?.includes(eventId));
    const yes = invited.filter(g => rsvps[g.id]?.[eventId] === "yes").length;
    const no = invited.filter(g => rsvps[g.id]?.[eventId] === "no").length;
    return { yes, no, pending: invited.length - yes - no, invited: invited.length };
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", paddingTop: 80 }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 24px" }} className="fade-in">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 36, fontWeight: 300 }}>Admin <em style={{ fontStyle: "italic", color: "var(--gold-dark)" }}>Dashboard</em></h1>
            <p style={{ color: "var(--text-light)", fontStyle: "italic", fontSize: 15 }}>Manage guests, events & RSVPs</p>
          </div>
          <button className="btn btn-sm" onClick={onBack}>← Exit Admin</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 16, marginBottom: 32 }}>
          {EVENTS.map(ev => {
            const s = rsvpSummary(ev.id);
            return (
              <div key={ev.id} className="card card-sm" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, marginBottom: 4 }}>{ev.icon}</div>
                <div style={{ fontFamily: "Cinzel, serif", fontSize: 10, letterSpacing: 1.5, color: "var(--text-light)", textTransform: "uppercase", marginBottom: 8 }}>{ev.label}</div>
                <div style={{ display: "flex", justifyContent: "center", gap: 12, fontSize: 13 }}>
                  <span className="rsvp-yes">✓ {s.yes}</span>
                  <span className="rsvp-no">✗ {s.no}</span>
                  <span className="rsvp-pending">? {s.pending}</span>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-light)", marginTop: 4 }}>{s.invited} invited</div>
              </div>
            );
          })}
        </div>

        <div className="tab-nav">
          {[["guests", "Guests"], ["events", "Event Details"], ["rsvps", "RSVP Report"]].map(([id, label]) => (
            <button key={id} className={`tab-btn${tab === id ? " active" : ""}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>

        {tab === "guests" && (
          <div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
              <button className="btn btn-sm btn-filled" onClick={() => { setEditGuest(null); setShowAddModal(true); }}>+ Add Guest</button>
            </div>
            {guests.length === 0 ? (
              <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--text-light)", fontStyle: "italic" }}>No guests yet. Add your first guest above.</div>
            ) : (
              <div className="card" style={{ padding: 0, overflow: "auto" }}>
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Events</th><th>RSVP</th><th></th></tr></thead>
                  <tbody>
                    {guests.map(g => (
                      <tr key={g.id}>
                        <td style={{ fontWeight: 500 }}>{g.name}</td>
                        <td style={{ color: "var(--text-light)", fontSize: 13 }}>{g.email || "—"}</td>
                        <td>
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            {(g.events || []).map(eid => { const ev = EVENTS.find(e => e.id === eid); return ev ? <span key={eid} className="event-pill" style={{ fontSize: 8 }}>{ev.icon} {ev.label}</span> : null; })}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {(g.events || []).map(eid => { const ev = EVENTS.find(e => e.id === eid); const status = rsvps[g.id]?.[eid]; return <span key={eid} style={{ fontSize: 11, whiteSpace: "nowrap" }}>{ev?.icon} <span className={status === "yes" ? "rsvp-yes" : status === "no" ? "rsvp-no" : "rsvp-pending"}>{status === "yes" ? "Accept" : status === "no" ? "Decline" : "Pending"}</span></span>; })}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button className="btn btn-sm" onClick={() => { setEditGuest(g); setShowAddModal(true); }}>Edit</button>
                            <button className="btn btn-sm btn-danger" onClick={() => deleteGuest(g.id)}>Remove</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "events" && (
          <div className="gap-16">
            {EVENTS.map(ev => {
              const d = editEventDetails[ev.id] || {};
              const upd = (field, val) => setEditEventDetails(prev => ({ ...prev, [ev.id]: { ...prev[ev.id], [field]: val } }));
              return (
                <div key={ev.id} className="card">
                  <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 24, marginBottom: 20 }}>{ev.icon} {ev.label}</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div><label>Date</label><input className="input" value={d.date || ""} onChange={e => upd("date", e.target.value)} placeholder="e.g. Saturday, Nov 15" /></div>
                    <div><label>Time</label><input className="input" value={d.time || ""} onChange={e => upd("time", e.target.value)} placeholder="e.g. 6:00 PM" /></div>
                    <div><label>Venue Name</label><input className="input" value={d.venue || ""} onChange={e => upd("venue", e.target.value)} placeholder="e.g. The Grand Ballroom" /></div>
                    <div><label>Address</label><input className="input" value={d.address || ""} onChange={e => upd("address", e.target.value)} placeholder="e.g. 123 Main St, New York, NY" /></div>
                  </div>
                </div>
              );
            })}
            {saveMsg && <div className="alert alert-ok">{saveMsg}</div>}
            <div style={{ textAlign: "right" }}>
              <button className="btn btn-filled" onClick={saveEventDetailsAll} disabled={saving}>{saving ? "Saving…" : "Save Event Details"}</button>
            </div>
          </div>
        )}

        {tab === "rsvps" && (
          <div>
            {EVENTS.map(ev => {
              const invitedGuests = guests.filter(g => g.events?.includes(ev.id));
              return (
                <div key={ev.id} style={{ marginBottom: 28 }}>
                  <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 26, marginBottom: 12 }}>{ev.icon} {ev.label}</h3>
                  {invitedGuests.length === 0 ? (
                    <p style={{ color: "var(--text-light)", fontStyle: "italic", fontSize: 14 }}>No guests invited to this event yet.</p>
                  ) : (
                    <div className="card" style={{ padding: 0, overflow: "auto" }}>
                      <table className="admin-table">
                        <thead><tr><th>Guest</th><th>Email</th><th>RSVP</th></tr></thead>
                        <tbody>
                          {invitedGuests.map(g => {
                            const status = rsvps[g.id]?.[ev.id];
                            return (
                              <tr key={g.id}>
                                <td style={{ fontWeight: 500 }}>{g.name}</td>
                                <td style={{ color: "var(--text-light)", fontSize: 13 }}>{g.email || "—"}</td>
                                <td><span className={status === "yes" ? "rsvp-yes" : status === "no" ? "rsvp-no" : "rsvp-pending"}>{status === "yes" ? "✓ Accepted" : status === "no" ? "✗ Declined" : "⋯ Pending"}</span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showAddModal && (
        <GuestModal
          guest={editGuest}
          onSave={async (g) => {
            const updated = editGuest ? guests.map(x => x.id === g.id ? g : x) : [...guests, { ...g, id: Date.now().toString() }];
            await onSaveGuests(updated);
            setShowAddModal(false);
          }}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </div>
  );
}

// ── Guest Modal ───────────────────────────────────────────────────────────────
function GuestModal({ guest, onSave, onClose }) {
  const [name, setName] = useState(guest?.name || "");
  const [email, setEmail] = useState(guest?.email || "");
  const [events, setEvents] = useState(guest?.events || []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleEvent = (id) => setEvents(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);

  const handleSave = async () => {
    if (!name.trim()) { setError("Name is required."); return; }
    if (events.length === 0) { setError("Please assign at least one event."); return; }
    setSaving(true);
    await onSave({ ...(guest || {}), name: name.trim(), email: email.trim(), events });
    setSaving(false);
  };

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-in">
        <button className="modal-close" onClick={onClose}>×</button>
        <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 28, marginBottom: 24 }}>{guest ? "Edit" : "Add"} <em style={{ fontStyle: "italic", color: "var(--gold-dark)" }}>Guest</em></h2>
        <div className="gap-16">
          <div><label>Full Name *</label><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Priya Sharma" /></div>
          <div><label>Email Address</label><input className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="e.g. priya@email.com" /></div>
          <div>
            <label>Invited Events *</label>
            <div className="check-grid" style={{ marginTop: 8 }}>
              {EVENTS.map(ev => (
                <div key={ev.id} className={`check-item${events.includes(ev.id) ? " checked" : ""}`} onClick={() => toggleEvent(ev.id)}>
                  <span>{ev.icon}</span>
                  <span style={{ fontSize: 13 }}>{ev.label}</span>
                  {events.includes(ev.id) && <span style={{ color: "var(--gold-dark)", fontSize: 12 }}>✓</span>}
                </div>
              ))}
            </div>
          </div>
          {error && <div className="alert alert-err">{error}</div>}
          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button className="btn btn-filled" onClick={handleSave} disabled={saving} style={{ flex: 1 }}>{saving ? "Saving…" : "Save Guest"}</button>
            <button className="btn" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
