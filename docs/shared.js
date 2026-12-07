/* Shared by the sales workspace (demo.html) and the client portal (portal.html).
   Both read and write the same browser storage, so a message sent on one side
   appears on the other, live if they are open in two tabs. */

const STORE = "lozada-demo-v2";
const SLA_HOURS = { URGENT: 4, HIGH: 12, MEDIUM: 48, LOW: 96 };

// [accountId, from, name, text, hoursAgo]
const MESSAGE_ROWS = [
  ["northgate", "client", "Anika Shah", "The trace export keeps timing out and we need it for the recall file.", 5],
  ["northgate", "team", "Sarah Beltrán", "I've escalated it to engineering. I'll send you a manual export by 2pm.", 4],
  ["northgate", "client", "Anika Shah", "Thank you. Can the export include the vehicle ID for each reading?", 1],
  ["harbourline", "client", "Ollie Strand", "We've had a fire in cold store 2. The sensors there are down.", 3],
  ["brindle", "client", "Carys Morgan", "Please don't reconnect anything until our IT team clears it.", 6],
  ["polarcrate", "client", "Hannah Voss", "Newport install dates look good to us.", 27],
  ["polarcrate", "team", "Dan Whitlock", "Great, I'll book the engineers and confirm.", 25],
];

function seed() {
  return {
    deals: DEAL_ROWS.map(([id, account, name, value, stage, closeIn, contact, next]) => ({ id, account, name, value, stage, closeIn, contact, next })),
    tickets: TICKET_ROWS.map(([id, account, subject, priority, status, hours, contact, detail]) => ({ id, account, subject, priority, status, hours, contact, detail })),
    followups: FOLLOWUP_ROWS.map(([id, account, contact, type, title, due, why]) => ({ id, account, contact, type, title, due, why, done: false })),
    activity: ACTIVITY_ROWS.map(([account, daysAgo, type, who, text]) => ({ account, daysAgo, type, who, text })),
    messages: MESSAGE_ROWS.map(([account, from, who, text, hours]) => ({ account, from, who, text, at: Date.now() - hours * 3600000 })),
    read: [],
    handled: [],
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && saved.deals && saved.followups && saved.messages) return saved;
  } catch (e) { /* fall back to fresh data */ }
  return seed();
}

const ACCOUNTS = ACCOUNT_ROWS.map(([id, team, name, city, owner, value, status, health, depots, vehicles, renewal, products, summary]) =>
  ({ id, team, name, city, owner, value, status, health, depots, vehicles, renewal, products, summary }));
const byId = Object.fromEntries(ACCOUNTS.map(a => [a.id, a]));
const CONTACTS = CONTACT_ROWS.map(([account, name, role, kind, last], i) => ({
  account, name, role, kind, last,
  email: name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]/g, "").replace(/ /g, ".") + "@" + account + ".example",
  phone: "07700 900" + String(101 + i),
}));

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initials = n => n.split(" ").map(w => w[0]).slice(0, 2).join("");
const clock = at => {
  const mins = Math.max(0, Math.round((Date.now() - at) / 60000));
  return mins < 1 ? "Just now" : mins < 60 ? `${mins}m ago` : mins < 1440 ? `${Math.round(mins / 60)}h ago` : `${Math.round(mins / 1440)}d ago`;
};

// Message bubbles. `side` is who is looking, so their own messages sit on the right.
function threadHtml(messages, side) {
  if (!messages.length) return `<p class="empty">No messages yet. Say hello.</p>`;
  return `<div class="thread">${messages.map(m => `<div class="msg ${m.from === side ? "mine" : ""}">
    <div class="bubble">${esc(m.text)}</div><div class="meta">${esc(m.who)} · ${clock(m.at)}</div></div>`).join("")}</div>`;
}

// Open conversations at the newest message.
const scrollThreads = () => document.querySelectorAll(".thread").forEach(t => { t.scrollTop = t.scrollHeight; });

// Re-render without losing what someone is halfway through typing.
function keepTyping(render) {
  const active = document.activeElement;
  const box = document.querySelector("[data-keep]");
  const value = box ? box.value : "";
  const key = box ? box.dataset.keep : "";
  const focused = box && active === box;
  render();
  const next = document.querySelector("[data-keep]");
  if (next && next.dataset.keep === key) {
    next.value = value;
    if (focused) next.focus();
  }
}
