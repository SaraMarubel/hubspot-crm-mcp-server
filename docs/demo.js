/* Sales workspace demo. Plain JavaScript, no build step. Changes are kept in
   this browser only (localStorage). Data comes from demo-data.js. */

const STORE = "larderline-demo-v1";
const DAY = 86400000;

// ---------- data ----------
function seed() {
  return {
    deals: DEAL_ROWS.map(([id, account, name, value, stage, closeIn, contact, next]) => ({ id, account, name, value, stage, closeIn, contact, next })),
    tickets: TICKET_ROWS.map(([id, account, subject, priority, status, hours, contact, detail]) => ({ id, account, subject, priority, status, hours, contact, detail })),
    followups: FOLLOWUP_ROWS.map(([id, account, contact, type, title, due, why]) => ({ id, account, contact, type, title, due, why, done: false })),
    activity: ACTIVITY_ROWS.map(([account, daysAgo, type, who, text]) => ({ account, daysAgo, type, who, text })),
    read: [],
    handled: [],
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && saved.deals && saved.followups) return saved;
  } catch (e) { /* fall back to fresh data */ }
  return seed();
}
let db = load();
const save = () => localStorage.setItem(STORE, JSON.stringify(db));

const ACCOUNTS = ACCOUNT_ROWS.map(([id, team, name, city, owner, value, status, health, depots, vehicles, renewal, products, summary]) =>
  ({ id, team, name, city, owner, value, status, health, depots, vehicles, renewal, products, summary }));
const byId = Object.fromEntries(ACCOUNTS.map(a => [a.id, a]));
const CONTACTS = CONTACT_ROWS.map(([account, name, role, kind, last], i) => ({
  account, name, role, kind, last,
  email: name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]/g, "").replace(/ /g, ".") + "@" + account + ".example",
  phone: "07700 900" + String(101 + i),
}));

let team = "all";
let ticketFilter = "open";
let alertFilter = "all";

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const gbp = n => "£" + Math.round(n).toLocaleString("en-GB");
const initials = n => n.split(" ").map(w => w[0]).slice(0, 2).join("");
const dateIn = days => new Date(Date.now() + days * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const ago = h => h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
const dueLabel = d => d < 0 ? `${-d}d overdue` : d === 0 ? "Today" : d === 1 ? "Tomorrow" : dateIn(d);
const stageName = s => (STAGES.find(x => x[0] === s) || [s, s])[1];
const inTeam = accountId => team === "all" || byId[accountId].team === team;
const accounts = () => ACCOUNTS.filter(a => team === "all" || a.team === team);
const openTickets = () => db.tickets.filter(t => t.status !== "Resolved" && inTeam(t.account));
const openFollowups = () => db.followups.filter(f => !f.done && inTeam(f.account)).sort((a, b) => a.due - b.due);
const openDeals = () => db.deals.filter(d => d.stage !== "closedwon" && inTeam(d.account));
const alertsNow = () => ALERT_ROWS.filter(n => inTeam(n.account));
const PRIORITY_ORDER = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const SLA_HOURS = { URGENT: 4, HIGH: 12, MEDIUM: 48, LOW: 96 };

const healthPill = h => `<span class="pill h-${h}">${{ healthy: "Healthy", watch: "Watch", "at-risk": "At risk" }[h]}</span>`;
const prioPill = p => `<span class="pill p-${p.toLowerCase()}">${p[0] + p.slice(1).toLowerCase()}</span>`;
const accLink = id => `<a href="#account/${id}">${esc(byId[id].name)}</a>`;
const slaText = t => {
  if (t.status === "Resolved") return `<span class="muted">Resolved</span>`;
  const left = SLA_HOURS[t.priority] - t.hours;
  return left < 0 ? `<span class="bad">Breached by ${-left}h</span>` : `<span class="${left <= 2 ? "warn" : "muted"}">${left}h left</span>`;
};

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2600);
}

function logActivity(account, type, text) {
  db.activity.unshift({ account, daysAgo: 0, type, who: ME.name, text });
}

// ---------- shared blocks ----------
function followupRow(f) {
  return `<li class="fu ${f.due < 0 ? "overdue" : ""}">
    <button type="button" class="check" data-act="complete" data-id="${f.id}" aria-label="Log outcome and complete: ${esc(f.title)}"></button>
    <div class="fu-body">
      <div class="fu-title">${esc(f.title)}</div>
      <div class="meta">${accLink(f.account)} · ${esc(f.contact)} · ${esc(f.type)}</div>
      <div class="why">${esc(f.why)}</div>
    </div>
    <div class="fu-side">
      <span class="due">${dueLabel(f.due)}</span>
      <span class="row-actions">
        <button type="button" class="link-btn" data-act="draft" data-id="${f.id}">Draft email</button>
        <button type="button" class="link-btn" data-act="snooze" data-id="${f.id}">Snooze 2d</button>
      </span>
    </div>
  </li>`;
}

function ticketTable(list) {
  if (!list.length) return `<p class="empty">No tickets here.</p>`;
  return `<div class="table-wrap"><table>
    <thead><tr><th>Ticket</th><th>Subject</th><th>Account</th><th>Priority</th><th>Status</th><th>Response time</th></tr></thead>
    <tbody>${list.map(t => `<tr class="clickable" data-act="ticket" data-id="${t.id}">
      <td class="mono">${t.id}</td>
      <td><button type="button" class="link-btn strong" data-act="ticket" data-id="${t.id}">${esc(t.subject)}</button></td>
      <td>${accLink(t.account)}</td>
      <td>${prioPill(t.priority)}</td><td>${esc(t.status)}</td><td>${slaText(t)}</td></tr>`).join("")}
    </tbody></table></div>`;
}

const head = (title, sub, extra = "") => `<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`;
const teamLabel = () => team === "all" ? "All teams" : TEAMS[team].name;

// ---------- product brief ----------
// Market and legal facts are real and sourced. Larderline, its clients and its pricing are fictional.
const SOURCES = {
  fsa: "https://www.gov.uk/government/publications/food-standards-agency-june-2025-board-meeting/annual-report-of-incidents-resilience-and-prevention-202425-to-the-food-standards-agency-board",
  law: "https://www.food.gov.uk/sites/default/files/media/document/Quick-reference-guide-Food-traceability-withdrawals-and-recalls.pdf",
  defra: "https://www.gov.uk/government/statistics/agriculture-in-the-united-kingdom-2025/chapter-14-the-food-chain",
  count: "https://statista.com/statistics/292473/food-beverages-tobacco-number-of-wholesalers-in-the-united-kingdom-uk",
};
const src = (key, label) => `<a href="${SOURCES[key]}" target="_blank" rel="noopener">${label}</a>`;

function briefIntro() {
  return `<section class="card intro" id="tour-intro">
    <p><b>The problem this solves.</b> Larderline is a fictional company selling cold-chain monitoring and traceability software to UK food distributors: dairy, frozen and seafood firms, fresh produce suppliers and foodservice wholesalers.
    By law, a food business with unsafe food has to withdraw or recall it immediately, and the Food Standards Agency was notified of 1,825 food and feed safety incidents in 2024/25.
    When one hits a client, the account team needs to know what happened, what is already broken and who to call. In a typical setup that is spread across news sites, a CRM, a help desk and an inbox.
    This workspace puts the alert, the account, its open tickets, a response plan and a draft message on one screen, so the rep can make a useful first call within the hour.
    The market is large: food and drink wholesale added £18.3bn to the UK economy in 2024.</p>
    <div class="head-actions"><a class="btn" href="#brief">Read the product brief</a>
    <button type="button" class="btn primary" data-act="alert" data-id="n2">Run the recall scenario</button></div>
  </section>`;
}

function viewBrief() {
  const avg = ACCOUNTS.reduce((s, a) => s + a.value, 0) / ACCOUNTS.length;
  const rows = [
    ["Client records and deal pipeline", "Kept by hand", "Yes", "Yes"],
    ["Open tickets beside the account", "No", "Depends on plan and setup", "Yes"],
    ["Incident news tied to the account", "No", "Usually an integration or a manual search", "Yes (sample stories here)"],
    ["Response plan and draft message", "No", "Team builds its own templates", "Ready on each alert"],
  ];
  return head("Product brief", "The problem, who has it, and how we would prove this solves it.",
    `<button type="button" class="btn primary" data-act="alert" data-id="n2">Run the recall scenario</button>`) + `
  <div class="brief">
    <section class="card"><h2>Industry and problem</h2>
      <p>UK food businesses must be able to trace who supplied them and which businesses they supplied, and must immediately withdraw or recall unsafe food and tell the authorities and their business customers (${src("law", "FSA and Food Standards Scotland guide")}). The FSA was notified of 1,825 food and feed safety incidents in England, Wales and Northern Ireland in 2024/25 (${src("fsa", "FSA incidents report")}).</p>
      <p><b>The job to be done:</b> "When one of my clients has an incident, help me get them the right data and the right person before they have to chase me."</p></section>

    <section class="card"><h2>Users and client base</h2>
      <ul class="bullets">
        <li><b>Account executive (primary user):</b> owns the relationship and the renewal, and is the person the client calls.</li>
        <li><b>Sales team lead:</b> needs to see which accounts are at risk across the team.</li>
        <li><b>Support engineer:</b> needs to know which ticket is blocking a client in a crisis.</li>
        <li><b>Client base in this demo:</b> 12 fictional distributors in three segments (Cold Chain, Fresh Produce, Foodservice and Wholesale).</li>
      </ul></section>

    <section class="card"><h2>Customer reach</h2>
      <ul class="bullets">
        <li>Food and drink wholesale added <b>£18.3bn</b> of gross value in the UK in 2024, and had <b>232,000</b> employee jobs in Great Britain in 2025 (${src("defra", "Defra, Agriculture in the UK 2025")}).</li>
        <li>There were about <b>17,000</b> food, drink and tobacco wholesalers in the UK in 2021 (${src("count", "Statista, from ONS data")}).</li>
        <li><b>Illustrative only:</b> winning 1% of them would be about 170 clients. At this demo's made-up average of ${gbp(avg)} a year, that is about £${(170 * avg / 1e6).toFixed(1)}m in annual revenue. Real pricing and the share that run chilled fleets are not yet known.</li>
        <li><b>Start narrow:</b> chilled and frozen distributors first, where a temperature failure is most costly.</li>
      </ul></section>

    <section class="card"><h2>Compared with other options</h2>
      <div class="table-wrap"><table><thead><tr><th>What the rep needs</th><th>Spreadsheet and inbox</th><th>General CRM as it comes</th><th>This workspace</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table></div>
      <p>General CRMs such as HubSpot can be configured to do much of this. The bet is that having it ready for food incidents saves setup effort and response time. In this demo it takes one click to go from an alert to the tickets, the plan and a drafted message. That has not been benchmarked against another tool.</p></section>

    <section class="card"><h2>How we would measure success</h2>
      <ul class="bullets">
        <li><b>North star:</b> time from a critical alert to first contact with the client. Target: under one hour.</li>
        <li>Share of critical alerts actioned the same day.</li>
        <li>Follow-ups completed by their due date.</li>
        <li>Renewal rate of accounts that had an incident.</li>
        <li><b>Guardrail:</b> share of alerts that reps mark as irrelevant.</li>
      </ul></section>

    <section class="card"><h2>Assumptions to test and risks</h2>
      <ul class="bullets">
        <li><b>Not yet validated with users.</b> First step: interview five account managers and walk through their last client incident.</li>
        <li>Assumes information really is spread across several tools and that this slows reps down.</li>
        <li>News matched to the wrong company would cost trust quickly, so matching needs testing before alerts are automated.</li>
        <li>Contacting a client mid-crisis can look like selling. Response plans put help first and pause sales steps.</li>
      </ul></section>

    <section class="card"><h2>Scope</h2>
      <p><b>Built:</b> a front-end prototype on fictional data. <b>Next:</b> connect real HubSpot records through a secure backend, then add one news source and test how well it matches accounts. <b>Not in scope yet:</b> automated outreach.</p></section>
  </div>`;
}

// ---------- views ----------
function viewToday() {
  const fus = openFollowups();
  const due = fus.filter(f => f.due <= 0);
  const urgent = openTickets().filter(t => t.priority === "URGENT" || t.priority === "HIGH");
  const pipeline = openDeals().reduce((s, d) => s + d.value, 0);
  const risk = accounts().filter(a => a.health === "at-risk");
  const crises = alertsNow().filter(n => (n.severity === "critical" || n.severity === "high") && !db.handled.includes(n.id));
  const renewals = accounts().filter(a => a.renewal && a.renewal <= 90).sort((a, b) => a.renewal - b.renewal);
  const hour = new Date().getHours();

  return head(`Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}, ${ME.name.split(" ")[0]}`,
    `${teamLabel()} · ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`) + briefIntro() + `
    <div class="kpis">
      <a class="kpi" href="#followups"><span>Follow-ups due</span><b>${due.length}</b><small>${fus.filter(f => f.due < 0).length} overdue</small></a>
      <a class="kpi" href="#tickets"><span>Urgent and high tickets</span><b>${urgent.length}</b><small>${urgent.filter(t => t.hours > SLA_HOURS[t.priority]).length} past response time</small></a>
      <a class="kpi" href="#pipeline"><span>Open pipeline</span><b>${gbp(pipeline)}</b><small>${openDeals().length} deals</small></a>
      <a class="kpi" href="#accounts"><span>Accounts at risk</span><b>${risk.length}</b><small>${gbp(risk.reduce((s, a) => s + a.value, 0))} a year</small></a>
    </div>
    <section class="card" id="tour-crisis">
      <h2>Clients who need help now</h2>
      ${crises.length ? `<ul class="crisis">${crises.map(n => `<li class="sev-${n.severity}">
        <div><div class="meta">${accLink(n.account)} · ${ago(n.hours)}</div><div class="fu-title">${esc(n.headline)}</div><div class="why">First move: ${esc(n.play[0])}</div></div>
        <button type="button" class="btn primary" data-act="alert" data-id="${n.id}">Open response plan</button></li>`).join("")}</ul>`
      : `<p class="empty">No open crises for this team.</p>`}
    </section>
    <div class="cols">
      <section class="card" id="tour-followups"><h2>Your next follow-ups</h2>
        <ul class="fu-list">${fus.slice(0, 5).map(followupRow).join("") || `<p class="empty">All caught up.</p>`}</ul>
        <a class="more" href="#followups">See all follow-ups</a></section>
      <section class="card"><h2>Renewals in the next 90 days</h2>
        <ul class="plain">${renewals.map(a => `<li><div>${accLink(a.id)}<div class="meta">${esc(a.owner)} · ${gbp(a.value)}</div></div><div class="right">${healthPill(a.health)}<div class="meta">${a.renewal} days</div></div></li>`).join("") || `<p class="empty">None.</p>`}</ul></section>
    </div>`;
}

function viewFollowups() {
  const fus = openFollowups();
  const groups = [["Overdue", f => f.due < 0], ["Today", f => f.due === 0], ["Next 7 days", f => f.due > 0 && f.due <= 7], ["Later", f => f.due > 7]];
  const done = db.followups.filter(f => f.done && inTeam(f.account));
  return head("Follow-ups", "Tick the circle to log what happened and book the next step, so nothing goes quiet.") +
    groups.map(([label, test]) => {
      const items = fus.filter(test);
      return items.length ? `<section class="card"><h2>${label} <span class="count">${items.length}</span></h2><ul class="fu-list">${items.map(followupRow).join("")}</ul></section>` : "";
    }).join("") +
    (fus.length ? "" : `<section class="card"><p class="empty">All caught up.</p></section>`) +
    (done.length ? `<p class="muted">${done.length} completed in this session.</p>` : "");
}

function viewPipeline() {
  const deals = db.deals.filter(d => inTeam(d.account));
  return head("Deal pipeline", "Drag a card, or use its stage menu. Every card shows the next step.") +
    `<div class="board">${STAGES.map(([key, label]) => {
      const col = deals.filter(d => d.stage === key);
      return `<div class="col" data-stage="${key}"><div class="col-head"><b>${label}</b><span>${col.length} · ${gbp(col.reduce((s, d) => s + d.value, 0))}</span></div>
        ${col.map(d => `<article class="deal" draggable="true" data-id="${d.id}" style="--team:${TEAMS[byId[d.account].team].color}">
          <div class="deal-name">${esc(d.name)}</div><div class="meta">${accLink(d.account)}</div>
          <div class="deal-value">${gbp(d.value)} <span class="meta">${d.closeIn < 0 ? "closed " : "closes "}${dateIn(d.closeIn)}</span></div>
          <div class="next">Next: ${esc(d.next)}</div>
          <select data-change="stage" data-id="${d.id}" aria-label="Stage for ${esc(d.name)}">${STAGES.map(([k, l]) => `<option value="${k}" ${k === d.stage ? "selected" : ""}>${l}</option>`).join("")}</select>
        </article>`).join("")}</div>`;
    }).join("")}</div>`;
}

function viewTickets() {
  const all = db.tickets.filter(t => inTeam(t.account));
  const filters = { open: ["Open", t => t.status !== "Resolved"], urgent: ["Urgent and high", t => t.status !== "Resolved" && PRIORITY_ORDER[t.priority] < 2], all: ["All", () => true] };
  const list = all.filter(filters[ticketFilter][1]).sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  return head("Support tickets", "Know what your client is waiting on before you call them.",
    `<div class="seg">${Object.entries(filters).map(([k, [l]]) => `<button type="button" data-act="tfilter" data-id="${k}" class="${k === ticketFilter ? "on" : ""}">${l}</button>`).join("")}</div>`) +
    `<section class="card">${ticketTable(list)}</section>`;
}

function viewAccounts() {
  const teams = team === "all" ? Object.keys(TEAMS) : [team];
  return head("Accounts", "Twelve food distribution clients across three sales teams.") + teams.map(k => `
    <section class="card"><h2><span class="dot" style="background:${TEAMS[k].color}"></span>${TEAMS[k].name}</h2>
      <p class="meta">${TEAMS[k].focus} · Team lead ${TEAMS[k].lead}</p>
      <div class="table-wrap"><table><thead><tr><th>Account</th><th>Status</th><th>Health</th><th>Annual value</th><th>Open deals</th><th>Open tickets</th><th>Owner</th></tr></thead><tbody>
      ${ACCOUNTS.filter(a => a.team === k).map(a => `<tr class="clickable" data-act="goto" data-id="account/${a.id}">
        <td><a href="#account/${a.id}"><b>${esc(a.name)}</b></a><div class="meta">${a.city}</div></td><td>${a.status}</td><td>${healthPill(a.health)}</td>
        <td class="num">${gbp(a.value)}</td><td class="num">${db.deals.filter(d => d.account === a.id && d.stage !== "closedwon").length}</td>
        <td class="num">${db.tickets.filter(t => t.account === a.id && t.status !== "Resolved").length}</td><td>${esc(a.owner)}</td></tr>`).join("")}
      </tbody></table></div></section>`).join("");
}

function viewContacts() {
  const list = CONTACTS.filter(c => inTeam(c.account));
  return head("Contacts", "Who decides, who champions you, and who has gone quiet.") + `<section class="card"><div class="table-wrap"><table>
    <thead><tr><th>Name</th><th>Role</th><th>Account</th><th>Buying role</th><th>Email</th><th>Phone</th><th>Last contact</th></tr></thead>
    <tbody>${list.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.role)}</td><td>${accLink(c.account)}</td><td>${c.kind}</td>
      <td class="mono">${c.email}</td><td class="mono">${c.phone}</td><td class="${c.last > 14 ? "warn" : ""}">${c.last === 0 ? "Today" : c.last + "d ago"}</td></tr>`).join("")}</tbody></table></div></section>`;
}

function viewAccount(id) {
  const a = byId[id];
  if (!a) return head("Account not found", "") ;
  const deals = db.deals.filter(d => d.account === id);
  const tickets = db.tickets.filter(t => t.account === id);
  const fus = db.followups.filter(f => f.account === id && !f.done).sort((x, y) => x.due - y.due);
  const acts = db.activity.filter(x => x.account === id).sort((x, y) => x.daysAgo - y.daysAgo);
  const news = ALERT_ROWS.filter(n => n.account === id);
  return head(esc(a.name), `${a.city} · ${TEAMS[a.team].name} · Owner ${esc(a.owner)}`,
    `<div class="head-actions"><button type="button" class="btn" data-act="brief" data-id="${id}">Account brief</button>
     <button type="button" class="btn primary" data-act="new-fu" data-id="${id}">Add follow-up</button></div>`) + `
    <section class="card summary"><div>${healthPill(a.health)} <span class="pill neutral">${a.status}</span><p>${esc(a.summary)}</p></div>
      <dl><dt>Annual value</dt><dd>${gbp(a.value)}</dd><dt>Depots</dt><dd>${a.depots}</dd><dt>Vehicles</dt><dd>${a.vehicles}</dd>
      <dt>Renewal</dt><dd>${a.renewal ? `${dateIn(a.renewal)} (${a.renewal} days)` : "Not a customer yet"}</dd><dt>Uses</dt><dd>${a.products.join(", ") || "Nothing yet"}</dd></dl></section>
    ${news.map(n => `<section class="card news-strip sev-${n.severity}"><div><div class="meta">${n.severity === "opportunity" ? "Opportunity" : "Alert"} · ${esc(n.source)} · ${ago(n.hours)}</div><b>${esc(n.headline)}</b></div>
      <button type="button" class="btn" data-act="alert" data-id="${n.id}">Open response plan</button></section>`).join("")}
    <div class="cols">
      <div>
        <section class="card"><h2>Follow-ups</h2><ul class="fu-list">${fus.map(followupRow).join("") || `<p class="empty">No follow-up booked. Add one so this account does not go quiet.</p>`}</ul></section>
        <section class="card"><h2>Timeline</h2><ol class="timeline">${acts.map(x => `<li><span class="when">${x.daysAgo === 0 ? "Today" : x.daysAgo + "d ago"}</span><div><b>${esc(x.type)}</b> <span class="meta">${esc(x.who)}</span><p>${esc(x.text)}</p></div></li>`).join("") || `<p class="empty">No activity yet.</p>`}</ol></section>
      </div>
      <div>
        <section class="card"><h2>Contacts</h2><ul class="plain">${CONTACTS.filter(c => c.account === id).map(c => `<li><div><b>${esc(c.name)}</b><div class="meta">${esc(c.role)}</div><div class="meta mono">${c.email}</div></div><div class="right"><span class="pill neutral">${c.kind}</span><div class="meta">${c.last}d ago</div></div></li>`).join("")}</ul></section>
        <section class="card"><h2>Deals</h2><ul class="plain">${deals.map(d => `<li><div><b>${esc(d.name)}</b><div class="meta">Next: ${esc(d.next)}</div></div><div class="right"><b>${gbp(d.value)}</b><div class="meta">${stageName(d.stage)}</div></div></li>`).join("") || `<p class="empty">No deals.</p>`}</ul></section>
        <section class="card"><h2>Tickets</h2><ul class="plain">${tickets.map(t => `<li><div><button type="button" class="link-btn strong" data-act="ticket" data-id="${t.id}">${esc(t.subject)}</button><div class="meta">${t.id} · ${esc(t.status)}</div></div><div class="right">${prioPill(t.priority)}</div></li>`).join("") || `<p class="empty">No tickets.</p>`}</ul></section>
      </div>
    </div>`;
}

// ---------- alerts panel ----------
function renderAlerts() {
  const list = alertsNow().filter(n => alertFilter === "all" || (alertFilter === "crisis" ? n.severity !== "opportunity" && n.severity !== "medium" : n.severity === "opportunity"));
  const unread = alertsNow().filter(n => !db.read.includes(n.id)).length;
  $("bellCount").textContent = unread || "";
  $("alerts").innerHTML = `<div class="alerts-head"><h2>Client alerts</h2><button type="button" class="link-btn close-alerts" data-act="toggle-alerts">Close</button></div>
    <p class="meta">News about your accounts. Sample stories from made-up publications.</p>
    <div class="seg">${[["all", "All"], ["crisis", "Crisis"], ["opp", "Opportunity"]].map(([k, l]) => `<button type="button" data-act="afilter" data-id="${k}" class="${k === alertFilter ? "on" : ""}">${l}</button>`).join("")}</div>
    <ul>${list.map(n => `<li><button type="button" class="alert sev-${n.severity} ${db.read.includes(n.id) ? "read" : ""}" data-act="alert" data-id="${n.id}">
      <span class="alert-top"><span class="sev-label">${n.severity}</span><span>${ago(n.hours)}</span></span>
      <b>${esc(n.headline)}</b><span class="meta">${esc(byId[n.account].name)} · ${esc(n.source)}${db.handled.includes(n.id) ? " · Handled" : ""}</span></button></li>`).join("") || `<p class="empty">Nothing in this filter.</p>`}</ul>`;
}

// ---------- drawer ----------
function openDrawer(html) {
  $("drawer").innerHTML = `<button type="button" class="link-btn drawer-close" data-act="close">Close</button>${html}`;
  $("drawer").hidden = false;
  $("scrim").hidden = false;
  $("drawer").querySelector("button").focus();
}
function closeDrawer() { $("drawer").hidden = true; $("scrim").hidden = true; }

function emailDraft(account, contactName, subject, lines) {
  const c = CONTACTS.find(x => x.account === account && x.name === contactName) || { email: "" };
  return `<label>To<input value="${esc(c.email)}" readonly></label>
    <label>Subject<input id="draftSubject" value="${esc(subject)}"></label>
    <label>Message<textarea id="draftBody" rows="9">${esc(`Hi ${contactName.split(" ")[0]},\n\n${lines}\n\nBest,\n${ME.name}`)}</textarea></label>
    <div class="drawer-actions"><button type="button" class="btn" data-act="copy">Copy text</button>
    <button type="button" class="btn primary" data-act="log-sent" data-id="${account}">Log as sent</button></div>
    <p class="meta">Demo only: nothing is emailed. Logging adds it to the account timeline.</p>`;
}

function showAlert(id) {
  const n = ALERT_ROWS.find(x => x.id === id);
  if (!db.read.includes(id)) { db.read.push(id); save(); renderAlerts(); }
  const a = byId[n.account];
  const related = db.tickets.filter(t => t.account === n.account && t.status !== "Resolved");
  const opening = n.severity === "opportunity" || n.severity === "medium"
    ? `I saw the news: ${n.headline}. Congratulations.\n\nI have a couple of ideas on how we can support this. Do you have 20 minutes this week?`
    : `I have just seen the news and wanted to check you and the team are all right.\n\nWe can help straight away. Is there a good time to speak today?`;
  openDrawer(`<div class="meta"><span class="sev-label sev-${n.severity}">${n.severity}</span> ${esc(n.source)} · ${ago(n.hours)}</div>
    <h2>${esc(n.headline)}</h2><p>${esc(n.body)}</p>
    <p class="meta">${accLink(n.account)} · ${gbp(a.value)} a year · ${a.renewal ? `renews in ${a.renewal} days` : "prospect"}</p>
    <h3>Why it matters</h3><p>${esc(n.why)}</p>
    ${related.length ? `<h3>Open tickets on this account</h3><ul class="plain">${related.map(t => `<li><div><b>${esc(t.subject)}</b><div class="meta">${t.id} · ${esc(t.status)}</div></div><div class="right">${prioPill(t.priority)}</div></li>`).join("")}</ul>` : ""}
    <h3>Response plan</h3><ol class="play">${n.play.map(p => `<li><label class="tick"><input type="checkbox"> ${esc(p)}</label></li>`).join("")}</ol>
    <div class="drawer-actions"><button type="button" class="btn" data-act="alert-fu" data-id="${id}">Add follow-up for today</button>
    <button type="button" class="btn" data-act="handled" data-id="${id}">${db.handled.includes(id) ? "Handled" : "Mark handled"}</button></div>
    <h3>Outreach to ${esc(n.contact)}</h3>${emailDraft(n.account, n.contact, n.severity === "opportunity" ? "Congratulations, and one idea" : "Checking in, how can we help?", opening)}`);
}

function showTicket(id) {
  const t = db.tickets.find(x => x.id === id);
  openDrawer(`<div class="meta mono">${t.id}</div><h2>${esc(t.subject)}</h2>
    <p class="meta">${accLink(t.account)} · raised by ${esc(t.contact)} ${ago(t.hours)}</p><p>${prioPill(t.priority)} ${slaText(t)}</p><p>${esc(t.detail)}</p>
    <label>Status<select data-change="status" data-id="${t.id}">${["New", "Waiting on us", "Waiting on client", "Resolved"].map(s => `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}</select></label>
    <label>Add a note<textarea id="note" rows="4" placeholder="What did you do or learn?"></textarea></label>
    <div class="drawer-actions"><button type="button" class="btn primary" data-act="note" data-id="${t.id}">Save note to timeline</button></div>`);
}

function showComplete(id) {
  const f = db.followups.find(x => x.id === id);
  openDrawer(`<h2>Log outcome</h2><p class="meta">${esc(f.title)} · ${esc(byId[f.account].name)} · ${esc(f.contact)}</p>
    <label>What happened?<textarea id="outcome" rows="4" placeholder="Spoke to them, agreed next step..."></textarea></label>
    <label>Next follow-up<input id="nextTitle" placeholder="Leave empty if none is needed"></label>
    <label>Due<select id="nextDue"><option value="2">In 2 days</option><option value="7" selected>In 1 week</option><option value="14">In 2 weeks</option><option value="30">In a month</option></select></label>
    <div class="drawer-actions"><button type="button" class="btn primary" data-act="finish" data-id="${id}">Complete follow-up</button></div>`);
}

function showNewFollowup(accountId) {
  openDrawer(`<h2>Add follow-up</h2><p class="meta">${esc(byId[accountId].name)}</p>
    <label>What needs to happen?<input id="nfTitle" placeholder="e.g. Send revised quote"></label>
    <label>Contact<select id="nfContact">${CONTACTS.filter(c => c.account === accountId).map(c => `<option>${esc(c.name)}</option>`).join("")}</select></label>
    <label>Type<select id="nfType"><option>Call</option><option>Email</option><option>Meeting</option></select></label>
    <label>Due<select id="nfDue"><option value="0">Today</option><option value="1">Tomorrow</option><option value="7" selected>In 1 week</option><option value="30">In a month</option></select></label>
    <div class="drawer-actions"><button type="button" class="btn primary" data-act="save-fu" data-id="${accountId}">Save follow-up</button></div>`);
}

function showBrief(accountId) {
  const a = byId[accountId];
  const c = CONTACTS.find(x => x.account === accountId && x.kind === "Decision maker") || CONTACTS.find(x => x.account === accountId);
  const deals = db.deals.filter(d => d.account === accountId);
  const tickets = db.tickets.filter(t => t.account === accountId);
  const text = [`# Account Summary: ${c.name}`, `Email: ${c.email}  |  Company: ${a.name}  |  Title: ${c.role}`, "",
    `## Deals (${deals.length})`, ...deals.map(d => `- ${d.name}: ${gbp(d.value)}, ${d.stage}`), "",
    `## Support tickets (${tickets.length})`, ...(tickets.length ? tickets.map(t => `- ${t.subject} [${t.priority}]`) : ["None on record."])].join("\n");
  openDrawer(`<h2>Account brief</h2><p class="meta">Laid out like the output of this project's <code>get_account_summary</code> tool, built here from demo data.</p><pre>${esc(text)}</pre>`);
}

// ---------- walkthrough ----------
const TOUR = [
  ["today", "#tour-intro", "The problem", "What this product is for. Run the recall scenario to see it end to end."],
  ["today", "#teamSelect", "Switch teams", "Three sales teams share this workspace. Pick one to see only its accounts, deals, tickets and alerts."],
  ["today", "#tour-crisis", "Start with who needs help", "Clients in trouble are listed first, each with the first move to make."],
  ["today", "#tour-followups", "Follow-up queue", "Tick the circle to log what happened and book the next step in one go."],
  ["today", "#alerts", "Client alerts", "News about your accounts. Open one for why it matters, a response plan and a draft message."],
  ["pipeline", ".board", "Deal pipeline", "Drag deals between stages. Each card shows its next step."],
  ["account/northgate", ".summary", "One account, one page", "Health, contacts, deals, tickets, timeline and news together. Try the Account brief button."],
];
let tourStep = -1;

function showTour(i) {
  document.querySelectorAll(".spot").forEach(e => e.classList.remove("spot"));
  tourStep = i;
  if (i < 0 || i >= TOUR.length) { $("tour").hidden = true; document.body.classList.remove("alerts-open"); return; }
  const [route, target, title, text] = TOUR[i];
  if (location.hash.slice(1) !== route) { location.hash = route; render(); }
  document.body.classList.toggle("alerts-open", target === "#alerts");
  const el = document.querySelector(target);
  if (el) { el.classList.add("spot"); el.scrollIntoView({ block: "nearest" }); }
  $("tour").hidden = false;
  $("tour").innerHTML = `<div class="meta">Step ${i + 1} of ${TOUR.length}</div><b>${title}</b><p>${text}</p>
    <div class="drawer-actions"><button type="button" class="link-btn" data-act="tour-end">Skip</button>
    ${i ? `<button type="button" class="btn" data-act="tour-back">Back</button>` : ""}
    <button type="button" class="btn primary" data-act="tour-next">${i === TOUR.length - 1 ? "Finish" : "Next"}</button></div>`;
}

// ---------- routing ----------
const NAV = [["brief", "Product brief"], ["today", "Today"], ["followups", "Follow-ups"], ["pipeline", "Pipeline"], ["tickets", "Tickets"], ["accounts", "Accounts"], ["contacts", "Contacts"]];

function render() {
  const [route, arg] = (location.hash.slice(1) || "today").split("/");
  const views = { brief: viewBrief, today: viewToday, followups: viewFollowups, pipeline: viewPipeline, tickets: viewTickets, accounts: viewAccounts, contacts: viewContacts };
  $("view").innerHTML = route === "account" ? viewAccount(arg) : (views[route] || viewToday)();
  const counts = { followups: openFollowups().filter(f => f.due <= 0).length, tickets: openTickets().length };
  const current = route === "account" ? "accounts" : (views[route] ? route : "today");
  $("nav").innerHTML = NAV.map(([k, l]) => `<a href="#${k}" class="${k === current ? "on" : ""}">${l}${counts[k] ? `<span class="count">${counts[k]}</span>` : ""}</a>`).join("");
  renderAlerts();
}

function commit(message) { save(); render(); if (message) toast(message); }

// ---------- events ----------
document.addEventListener("click", e => {
  if (!e.target.closest(".search-wrap")) $("searchResults").hidden = true;
  if (e.target.id === "scrim") return closeDrawer();
  const el = e.target.closest("[data-act]");
  if (!el || (e.target.closest("a") && el.tagName === "TR")) return;
  const { act, id } = el.dataset;
  const fu = () => db.followups.find(f => f.id === id);

  switch (act) {
    case "close": closeDrawer(); break;
    case "goto": location.hash = id; break;
    case "tfilter": ticketFilter = id; render(); break;
    case "afilter": alertFilter = id; renderAlerts(); break;
    case "toggle-alerts": document.body.classList.toggle("alerts-open"); break;
    case "alert": showAlert(id); break;
    case "ticket": showTicket(id); break;
    case "complete": showComplete(id); break;
    case "snooze": { const f = fu(); f.due = Math.max(f.due, 0) + 2; commit(`Snoozed to ${dueLabel(f.due)}`); break; }
    case "draft": { const f = fu(); openDrawer(`<h2>Draft email</h2><p class="meta">${esc(f.title)}</p>${emailDraft(f.account, f.contact, f.title, `Following up on this: ${f.title.toLowerCase()}.\n\nDoes this week work for a short call?`)}`); break; }
    case "finish": {
      const f = fu();
      f.done = true;
      logActivity(f.account, f.type, $("outcome").value.trim() || `Completed: ${f.title}`);
      const next = $("nextTitle").value.trim();
      if (next) db.followups.push({ id: "f" + Date.now(), account: f.account, contact: f.contact, type: f.type, title: next, due: Number($("nextDue").value), why: "Booked after: " + f.title, done: false });
      closeDrawer(); commit(next ? "Logged, next step booked" : "Follow-up completed"); break;
    }
    case "new-fu": showNewFollowup(id); break;
    case "save-fu": {
      const title = $("nfTitle").value.trim();
      if (!title) { $("nfTitle").focus(); toast("Add what needs to happen"); break; }
      db.followups.push({ id: "f" + Date.now(), account: id, contact: $("nfContact").value, type: $("nfType").value, title, due: Number($("nfDue").value), why: "Added by " + ME.name, done: false });
      closeDrawer(); commit("Follow-up added"); break;
    }
    case "alert-fu": {
      const n = ALERT_ROWS.find(x => x.id === id);
      if (db.followups.some(f => f.alert === id && !f.done)) { toast("Already in your follow-ups"); break; }
      db.followups.push({ id: "f" + Date.now(), alert: id, account: n.account, contact: n.contact, type: "Call", title: n.play[0], due: 0, why: n.headline, done: false });
      commit("Added to today's follow-ups"); break;
    }
    case "handled":
      if (!db.handled.includes(id)) db.handled.push(id);
      el.textContent = "Handled"; commit("Marked handled"); break;
    case "note": {
      const t = db.tickets.find(x => x.id === id);
      const text = $("note").value.trim();
      if (!text) { $("note").focus(); break; }
      logActivity(t.account, "Note", `${t.id}: ${text}`); closeDrawer(); commit("Note saved to timeline"); break;
    }
    case "copy":
      navigator.clipboard.writeText(`${$("draftSubject").value}\n\n${$("draftBody").value}`).then(() => toast("Copied"), () => toast("Copy not available")); break;
    case "log-sent":
      logActivity(id, "Email", "Sent: " + $("draftSubject").value);
      closeDrawer(); commit("Logged to timeline"); break;
    case "brief": showBrief(id); break;
    case "tour": closeDrawer(); showTour(0); break;
    case "tour-next": showTour(tourStep + 1); break;
    case "tour-back": showTour(tourStep - 1); break;
    case "tour-end": showTour(-1); break;
    case "reset":
      if (confirm("Reset the demo back to its starting data?")) { db = seed(); closeDrawer(); commit("Demo data reset"); }
      break;
  }
});

document.addEventListener("change", e => {
  const { change, id } = e.target.dataset;
  if (e.target.id === "teamSelect") { team = e.target.value; render(); }
  if (change === "stage") moveDeal(id, e.target.value);
  if (change === "status") {
    const t = db.tickets.find(x => x.id === id);
    t.status = e.target.value;
    logActivity(t.account, "Note", `${t.id} moved to ${t.status}`);
    commit("Ticket updated");
  }
});

function moveDeal(id, stage) {
  const d = db.deals.find(x => x.id === id);
  if (!d || d.stage === stage) return;
  d.stage = stage;
  logActivity(d.account, "Note", `${d.name} moved to ${stageName(stage)}`);
  commit(`Moved to ${stageName(stage)}`);
}

document.addEventListener("dragstart", e => {
  const card = e.target.closest && e.target.closest(".deal");
  if (card) e.dataTransfer.setData("text/plain", card.dataset.id);
});
document.addEventListener("dragover", e => { if (e.target.closest && e.target.closest(".col")) e.preventDefault(); });
document.addEventListener("drop", e => {
  const col = e.target.closest && e.target.closest(".col");
  if (col) { e.preventDefault(); moveDeal(e.dataTransfer.getData("text/plain"), col.dataset.stage); }
});

$("search").addEventListener("input", e => {
  const q = e.target.value.trim().toLowerCase();
  const box = $("searchResults");
  if (!q) { box.hidden = true; return; }
  const hits = [
    ...ACCOUNTS.filter(a => a.name.toLowerCase().includes(q)).map(a => [a.id, a.name, a.city]),
    ...CONTACTS.filter(c => c.name.toLowerCase().includes(q)).map(c => [c.account, c.name, byId[c.account].name]),
  ].slice(0, 7);
  box.innerHTML = hits.map(([id, label, sub]) => `<a href="#account/${id}"><b>${esc(label)}</b><span class="meta">${esc(sub)}</span></a>`).join("") || `<p class="empty">No matches.</p>`;
  box.hidden = false;
});

document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDrawer(); showTour(-1); $("searchResults").hidden = true; } });

window.addEventListener("hashchange", () => {
  closeDrawer();
  $("searchResults").hidden = true;
  $("search").value = "";
  render();
  window.scrollTo(0, 0);
  // re-rendering drops the highlight, so restore it, or end the tour if the user navigated away
  if (tourStep >= 0) showTour(location.hash.slice(1) === TOUR[tourStep][0] ? tourStep : -1);
});

// ---------- init ----------
$("teamSelect").innerHTML = `<option value="all">All teams</option>` + Object.entries(TEAMS).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join("");
$("meAvatar").textContent = initials(ME.name);
$("meName").textContent = ME.name;
$("meRole").textContent = ME.role;
render();
