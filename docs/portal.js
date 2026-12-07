/* Client portal: what a Lozada customer sees. It deliberately shows no internal
   sales information (health scores, deal values, notes or response plans). */

let db = load();
const save = () => localStorage.setItem(STORE, JSON.stringify(db));

const requested = new URLSearchParams(location.search).get("account");
const forAccount = CONTACTS.filter(c => c.account === (byId[requested] ? requested : "northgate"));
let me = forAccount.find(c => c.kind === "Champion") || forAccount[0];

const STEPS = ["Received", "Being worked on", "Waiting for you", "Resolved"];
const STEP_OF = { "New": 0, "Waiting on us": 1, "Waiting on client": 2, "Resolved": 3 };
const PROBLEMS = [["Temperature alert", "URGENT"], ["Possible product recall", "URGENT"], ["System is down", "URGENT"], ["Delivery disruption", "HIGH"], ["Something else", "HIGH"]];

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2800);
}

function slots() {
  const out = [];
  const d = new Date();
  let offset = 0;
  while (out.length < 6) {
    offset += 1;
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    out.push([`${day}, 10:00`, offset], [`${day}, 14:00`, offset]);
  }
  return out;
}

function post(text) {
  db.messages.push({ account: me.account, from: "client", who: me.name, text, at: Date.now() });
}

function render() {
  const a = byId[me.account];
  const tickets = db.tickets.filter(t => t.account === a.id).sort((x, y) => (x.status === "Resolved") - (y.status === "Resolved") || x.hours - y.hours);
  const messages = db.messages.filter(m => m.account === a.id).sort((x, y) => x.at - y.at);
  const booked = db.followups.filter(f => f.account === a.id && f.booking && !f.done);

  $("portal").innerHTML = `
    <section class="p-hero">
      <div><p class="hero-date">${esc(a.name)}</p><h1>Hi ${esc(me.name.split(" ")[0])}, how can we help?</h1>
      <p>Tell us what is happening and your account team sees it straight away.</p></div>
      <div class="head-actions"><button type="button" class="btn danger" data-act="report">Report an urgent problem</button>
      <a class="btn light" href="#messages">Send a message</a></div>
    </section>
    <div class="p-grid">
      <div>
        <section class="card" id="messages"><h2>Messages with your account team</h2>
          ${threadHtml(messages, "client")}
          <form class="composer" data-form="message"><label class="sr-only" for="msgBox">Your message</label>
            <textarea id="msgBox" data-keep="${a.id}" rows="2" placeholder="Write to ${esc(a.owner.split(" ")[0])}..."></textarea>
            <button type="submit" class="btn primary">Send</button></form></section>
        <section class="card"><h2>Your support requests</h2>
          ${tickets.map(t => `<article class="request">
            <div class="request-head"><div><b>${esc(t.subject)}</b><div class="meta">${t.id} · raised by ${esc(t.contact)}</div></div>
              <span class="pill p-${t.priority.toLowerCase()}">${t.priority[0] + t.priority.slice(1).toLowerCase()}</span></div>
            <ol class="steps-track">${STEPS.map((s, i) => `<li class="${i <= STEP_OF[t.status] ? "done" : ""}" ${i === STEP_OF[t.status] ? 'aria-current="step"' : ""}>${s}</li>`).join("")}</ol>
          </article>`).join("") || `<p class="empty">No requests. Everything looks quiet.</p>`}</section>
      </div>
      <div>
        <section class="card manager"><span class="avatar big">${esc(initials(a.owner))}</span>
          <div><div class="meta">Your account manager</div><b>${esc(a.owner)}</b><div class="meta">Urgent requests: we aim to respond within ${SLA_HOURS.URGENT} hours</div></div></section>
        <section class="card"><h2>Book a call</h2>
          ${booked.length ? `<ul class="plain">${booked.map(b => `<li><div><b>${esc(b.booking)}</b><div class="meta">With ${esc(a.owner)}</div></div></li>`).join("")}</ul>` : ""}
          <div class="slots">${slots().map(([label, days]) => `<button type="button" class="btn" data-act="book" data-id="${esc(label)}" data-days="${days}" ${booked.some(b => b.booking === label) ? "disabled" : ""}>${label}</button>`).join("")}</div></section>
        <section class="card"><h2>Your services</h2>
          ${a.products.length ? `<ul class="plain">${a.products.map(p => `<li><div><b>${p}</b><div class="meta">${a.depots} depot${a.depots > 1 ? "s" : ""} · ${a.vehicles} vehicles</div></div><span class="pill p-low">Active</span></li>`).join("")}</ul>`
          : `<p class="empty">You're trying us out. Ask your account manager about a pilot.</p>`}</section>
      </div>
    </div>`;
  scrollThreads();
}

function openReport() {
  $("drawer").innerHTML = `<button type="button" class="link-btn drawer-close" data-act="close">Close</button>
    <h2>Report an urgent problem</h2><p class="meta">This goes to your account manager and opens a support request.</p>
    <form data-form="report">
      <label>What is happening?<select id="rType">${PROBLEMS.map(([p]) => `<option>${p}</option>`).join("")}</select></label>
      <label>Tell us more<textarea id="rDetail" rows="5" required placeholder="Which depot or vehicle, since when, and what you need first"></textarea></label>
      <div class="drawer-actions"><button type="submit" class="btn danger">Send to my account team</button></div>
    </form>`;
  $("drawer").hidden = false;
  $("scrim").hidden = false;
  $("rType").focus();
}
function close() { $("drawer").hidden = true; $("scrim").hidden = true; }

document.addEventListener("click", e => {
  if (e.target.id === "scrim") return close();
  const el = e.target.closest("[data-act]");
  if (!el) return;
  if (el.dataset.act === "report") openReport();
  if (el.dataset.act === "close") close();
  if (el.dataset.act === "book") {
    const label = el.dataset.id;
    db = load();
    db.followups.push({ id: "f" + Date.now(), account: me.account, contact: me.name, type: "Meeting", title: `Client booked a call: ${label}`, due: Number(el.dataset.days), why: "Booked by the client in the portal", booking: label, done: false });
    post(`I've booked a call for ${label}.`);
    save(); keepTyping(render); toast("Call booked");
  }
});

document.addEventListener("submit", e => {
  e.preventDefault();
  db = load();
  if (e.target.dataset.form === "message") {
    const text = $("msgBox").value.trim();
    if (!text) return;
    post(text);
    $("msgBox").value = "";
    save(); render(); toast("Sent to your account team");
  }
  if (e.target.dataset.form === "report") {
    const detail = $("rDetail").value.trim();
    if (!detail) return;
    const type = $("rType").value;
    const priority = PROBLEMS.find(p => p[0] === type)[1];
    const id = "T-" + (2050 + db.tickets.filter(t => t.fromClient).length);
    db.tickets.unshift({ id, account: me.account, subject: type, priority, status: "New", hours: 0, contact: me.name, detail, fromClient: true });
    db.followups.push({ id: "f" + Date.now(), account: me.account, contact: me.name, type: "Call", title: `Call back: ${type.toLowerCase()}`, due: 0, why: `${me.name} reported this in the portal (${id})`, done: false });
    db.activity.unshift({ account: me.account, daysAgo: 0, type: "Portal report", who: me.name, text: `${type}: ${detail}` });
    post(`Urgent: ${type}. ${detail}`);
    save(); close(); keepTyping(render); toast(`Sent. Your reference is ${id}`);
  }
});

document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
window.addEventListener("storage", e => { if (e.key === STORE) { db = load(); keepTyping(render); } });

$("viewer").innerHTML = CONTACTS.map((c, i) => `<option value="${i}" ${c === me ? "selected" : ""}>${esc(c.name)}, ${esc(byId[c.account].name)}</option>`).join("");
$("viewer").addEventListener("change", e => { me = CONTACTS[Number(e.target.value)]; close(); render(); });
save();
render();
