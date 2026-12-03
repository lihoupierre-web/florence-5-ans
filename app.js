// Florence, nos 5 ans : tout le contenu vient de data/trip.json (seule source de vérité).
"use strict";

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enc = encodeURIComponent;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible : on continue sans */ } },
};

let T; // le contenu de trip.json
let placeById = {};
const ui = { day: null, cat: "all", q: "" };

const ICON = {
  map: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  walk: '<svg viewBox="0 0 24 24"><circle cx="13" cy="4" r="2"/><path d="M10 22l2-7 3 3v4M9 12l2-4 4 2 2 3M11 8l-3 2-1 4"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
  web: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
  apple: '<svg viewBox="0 0 24 24"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>',
};
const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';

// ---------- Dates (heure de Florence) ----------
const romeDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
const romeTime = () => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(romeDate())) / 86400000);
const fmtDate = (iso) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

// ---------- Liens ----------
const telHref = (p) => "tel:" + p.replace(/[^\d+]/g, "");
function links(p) {
  const q = enc(p.maps_query || `${p.name}, ${p.address || "Firenze"}`);
  return {
    maps: `https://www.google.com/maps/search/?api=1&query=${q}`,
    walk: `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=walking`,
    google: `https://www.google.com/search?q=${enc(p.name + " Firenze")}`,
    apple: `https://maps.apple.com/?q=${q}`,
  };
}

// ---------- Rendu commun ----------
function setHeader(eyebrow, title) {
  $("#eyebrow").textContent = eyebrow;
  $("#view-title").textContent = title;
  document.title = title === "Florence" ? T.trip.title : `${title} · Florence`;
}

function stepHtml(s, nowIdx, i) {
  const p = placeById[s.place_id];
  const alts = (s.alternatives || []).map((id) => placeById[id]).filter(Boolean);
  const cls = ["step", s.highlight && "fort", i === nowIdx && "now"].filter(Boolean).join(" ");
  return `<li class="${cls}">
    <time>${esc(s.time)}</time>
    <div class="step-body">
      ${i === nowIdx ? '<span class="now-tag">En ce moment</span>' : ""}
      <h3>${esc(s.title)}</h3>
      ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}
      ${p ? `<button class="place-link" data-place="${esc(p.id)}">${ICON.map.replace("<svg", '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"')} ${esc(p.name)}</button>` : ""}
      ${alts.length ? `<div class="alts">Sinon :${alts.map((a) => `<button data-place="${esc(a.id)}">${esc(a.name)}</button>`).join("")}</div>` : ""}
    </div>
  </li>`;
}

function dayHtml(day, live) {
  let nowIdx = -1;
  if (live) {
    const t = romeTime();
    day.steps.forEach((s, i) => { if (s.time <= t) nowIdx = i; });
  }
  return `<div class="day-head"><p class="eyebrow">${esc(day.label)} · ${esc(fmtDate(day.date))}</p><h2>${esc(day.title)}</h2></div>
    <ol class="timeline">${day.steps.map((s, i) => stepHtml(s, nowIdx, i)).join("")}</ol>`;
}

// ---------- Écrans ----------
function viewToday() {
  const today = romeDate();
  const live = T.days.find((d) => d.date === today);
  const day = live || T.days[0];
  const n = daysUntil(T.trip.start);
  let banner = "";
  if (!live && n > 0) {
    const todo = T.reservations.filter((r) => !resaState(r).done).length;
    banner = `<div class="banner"><b>Départ dans ${n} jour${n > 1 ? "s" : ""}</b>
      <span>Vol de ${esc(T.trip.arrival.from)} : arrivée le ${esc(fmtDate(T.trip.arrival.date))} à ${esc(T.trip.arrival.time)}.</span>
      ${todo ? `<a href="#resas">${todo} réservation${todo > 1 ? "s" : ""} encore à faire</a>` : ""}</div>`;
  } else if (!live) {
    banner = `<div class="banner"><b>Le voyage est passé</b><span>Voici le premier jour, pour le souvenir.</span></div>`;
  }
  setHeader(live ? "Aujourd'hui" : "Premier jour", "Florence");
  return `${banner}${dayHtml(day, !!live)}
    <p class="status">Coucher du soleil ${esc(T.trip.sunset)} · ${esc(T.trip.weather)}</p>`;
}

function viewProgram(dateArg) {
  const day = T.days.find((d) => d.date === dateArg) || T.days.find((d) => d.date === ui.day) || T.days.find((d) => d.date === romeDate()) || T.days[0];
  ui.day = day.date;
  setHeader("Les 4 jours", "Programme");
  const tabs = T.days.map((d) => `<a class="chip" href="#programme/${d.date}" aria-current="${d.date === day.date}">${esc(d.label)}</a>`).join("");
  return `<div class="chips" role="tablist">${tabs}</div>${dayHtml(day, day.date === romeDate())}`;
}

function viewPlaces() {
  setHeader(`${visiblePlaces().length} adresses`, "Lieux");
  const cats = Object.entries(T.categories).filter(([k]) => visiblePlaces().some((p) => p.category === k));
  const chips = [["all", "Tout"], ...cats].map(([k, v]) => `<button class="chip" data-cat="${esc(k)}" aria-pressed="${ui.cat === k}">${esc(v)}</button>`).join("");
  return `<input class="search" type="search" id="q" placeholder="Rechercher un lieu, un quartier…" value="${esc(ui.q)}" aria-label="Rechercher un lieu" autocomplete="off">
    <div class="chips">${chips}</div>
    <ul class="cards" id="cards">${placeCards()}</ul>`;
}
const visiblePlaces = () => T.places.filter((p) => p.status !== "retiré");
function placeCards() {
  const q = ui.q.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const list = visiblePlaces().filter((p) => (ui.cat === "all" || p.category === ui.cat) &&
    (!q || [p.name, p.area, p.why, p.address].some((f) => norm(f).includes(q))));
  if (!list.length) return `<li class="empty">Aucun lieu ne correspond.</li>`;
  return list.map((p) => `<li><button class="card" data-place="${esc(p.id)}">
      <span class="txt"><span class="kind">${esc(T.categories[p.category] || p.category)}</span><b>${esc(p.name)}</b>
      <span class="area">${esc(p.area || "")}${p.status && p.status !== "retenu" ? ` · <span class="status">${esc(p.status)}</span>` : ""}</span></span>
      ${p.photo ? `<img src="${esc(p.photo.src)}" alt="" loading="lazy">` : ""}
    </button></li>`).join("");
}

function resaState(r) { return store.get("resa:" + r.id, { done: r.status === "fait", conf: r.confirmation || "", note: "" }); }
function viewResas() {
  const done = T.reservations.filter((r) => resaState(r).done).length;
  setHeader(`${done} sur ${T.reservations.length} faites`, "Réservations");
  const sorted = [...T.reservations].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  return `<ul class="cards">${sorted.map((r) => {
    const s = resaState(r), p = placeById[r.place_id];
    const phone = (r.how || "").match(/\+39[\d\s]+\d/);
    return `<li class="resa${s.done ? " done" : ""}" data-resa="${esc(r.id)}">
      <div class="resa-top">
        <label class="check" aria-label="Fait"><input type="checkbox" data-field="done" ${s.done ? "checked" : ""}><span class="box">${CHECK}</span></label>
        <div><h3>${esc(r.label)}</h3><p class="when">${esc(fmtDate(r.date))}${r.time ? ` · ${esc(r.time)}` : ""}</p><p class="when">${esc(r.how || "")}</p></div>
      </div>
      <label class="field">N° de confirmation<input type="text" data-field="conf" value="${esc(s.conf)}" autocomplete="off" inputmode="text"></label>
      <label class="field">Note<textarea data-field="note">${esc(s.note)}</textarea></label>
      <span class="saved" aria-live="polite"></span>
      <div class="row">
        ${phone ? `<a class="btn call" href="${telHref(phone[0])}">${ICON.phone} Appeler</a>` : ""}
        ${p ? `<button class="btn" data-place="${esc(p.id)}">${ICON.map} Fiche du lieu</button>` : ""}
      </div>
    </li>`;
  }).join("")}</ul>`;
}

function viewInfos() {
  setHeader("Bon à savoir", "Infos pratiques");
  const tr = T.transport;
  const theme = store.get("theme", "auto"), apple = store.get("apple", false);
  const seg = (name, val, opts) => `<span class="seg">${opts.map(([v, l]) => `<button data-set="${name}" data-val="${v}" aria-pressed="${String(val) === v}">${l}</button>`).join("")}</span>`;
  const credits = T.places.filter((p) => p.photo).map((p) => `<li>${esc(p.name)} : ${esc(p.photo.credit)}, <a href="${esc(p.photo.source)}" target="_blank" rel="noopener">${esc(p.photo.license)}</a></li>`).join("");
  return `
  <section class="block"><h2>Avant de partir</h2>
    <p>Dans Google Maps, téléchargez la carte de Florence (photo de profil → Cartes hors connexion → Sélectionner votre carte). L'itinéraire à pied marchera alors sans réseau.</p>
    <p class="muted">Adresses, horaires, téléphones et réservations restent lisibles ici en mode avion.</p></section>
  <section class="block"><h2>Taxis</h2>
    <div class="actions">${tr.taxi_phones.map((t) => `<a class="btn call" href="${telHref(t.phone)}">${ICON.phone} ${esc(t.phone.replace("+39 ", ""))}</a>`).join("")}</div>
    <p class="muted">${tr.taxi_phones.map((t) => `${esc(t.name)} : appli ${esc(t.app)}`).join(" · ")}</p>
    ${tr.taxi_apps ? `<p>${esc(tr.taxi_apps)}</p>` : ""}
    <p>${esc(tr.taxi_prices)}</p><p>${esc(tr.taxi_ranks)}</p></section>
  <section class="block"><h2>Se déplacer</h2><p>${esc(tr.walking)}</p><p>${esc(tr.bus_tram)}</p>
    ${tr.delivery_apps ? `<p>${esc(tr.delivery_apps)}</p>` : ""}</section>
  <section class="block"><h2>Petit lexique</h2><ul class="lexique">${T.phrases.map((x) => `<li><span class="it" lang="it">${esc(x.it)}</span><span class="fr">${esc(x.fr)}</span></li>`).join("")}</ul></section>
  <section class="block"><h2>Pièges à éviter</h2><ul class="traps">${T.traps.map((x) => `<li><span class="no">${esc(x.no)}</span><span class="yes">${esc(x.yes)}</span></li>`).join("")}</ul></section>
  <section class="block"><h2>Réglages</h2>
    <div class="setting"><span>Thème</span>${seg("theme", theme, [["auto", "Auto"], ["light", "Clair"], ["dark", "Sombre"]])}</div>
    <div class="setting"><span>Bouton Apple Plans</span>${seg("apple", apple, [["false", "Non"], ["true", "Oui"]])}</div></section>
  <section class="block"><h2>Photos</h2><ul class="credits">${credits}</ul><p class="credits">Données relevées le ${esc(T.meta.updated)}. ${esc(T.meta.note)}</p></section>`;
}

// ---------- Fiche d'un lieu ----------
function openPlace(id) {
  const p = placeById[id];
  if (!p) return;
  const l = links(p), apple = store.get("apple", false);
  const fact = (k, v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "");
  const sheet = $("#sheet");
  sheet.innerHTML = `<div class="sheet">
    ${p.photo ? `<figure class="sheet-photo"><img src="${esc(p.photo.src)}" alt="${esc(p.name)}"><figcaption>Photo : ${esc(p.photo.credit)}, <a href="${esc(p.photo.source)}" target="_blank" rel="noopener">${esc(p.photo.license)}</a></figcaption></figure>` : ""}
    <div class="sheet-head"><div><p class="eyebrow">${esc(T.categories[p.category] || "")}${p.area ? " · " + esc(p.area) : ""}</p><h2 id="sheet-title">${esc(p.name)}</h2></div>
      <button class="close" data-close aria-label="Fermer">×</button></div>
    <div class="actions">
      <a class="btn primary" href="${l.maps}" target="_blank" rel="noopener">${ICON.map} Maps</a>
      <a class="btn primary" href="${l.walk}" target="_blank" rel="noopener">${ICON.walk} Y aller à pied</a>
      <a class="btn" href="${l.google}" target="_blank" rel="noopener">${ICON.search} Avis Google</a>
      ${p.phone ? `<a class="btn call" href="${telHref(p.phone)}">${ICON.phone} Appeler</a>` : ""}
      ${p.website ? `<a class="btn" href="${esc(p.website)}" target="_blank" rel="noopener">${ICON.web} Site</a>` : ""}
      ${p.address ? `<button class="btn" data-copy="${esc(p.address)}">${ICON.copy} Copier l'adresse</button>` : ""}
      ${apple ? `<a class="btn" href="${l.apple}" target="_blank" rel="noopener">${ICON.apple} Apple Plans</a>` : ""}
    </div>
    ${p.why ? `<p class="why">${esc(p.why)}</p>` : ""}
    ${p.tip ? `<p class="tip"><b>Astuce · </b>${esc(p.tip)}</p>` : ""}
    <dl class="facts">${fact("Adresse", p.address)}${fact("Horaires", p.hours)}${fact("Prix", p.price)}${fact("Téléphone", p.phone)}</dl>
  </div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

// ---------- Routeur ----------
function render() {
  const [route, arg] = location.hash.slice(1).split("/");
  const views = { aujourdhui: viewToday, programme: () => viewProgram(arg), lieux: viewPlaces, resas: viewResas, infos: viewInfos };
  const key = views[route] ? route : "aujourdhui";
  $("#view").innerHTML = views[key]();
  document.querySelectorAll(".tabs a").forEach((a) => (a.dataset.tab === key ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.role = "status"; t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 1800);
}

function applyTheme() {
  const t = store.get("theme", "auto");
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset.theme = t;
}

// ---------- Événements ----------
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-place],[data-close],[data-copy],[data-cat],[data-set]");
  if (!el) return;
  if (el.dataset.place) openPlace(el.dataset.place);
  else if (el.hasAttribute("data-close")) $("#sheet").close();
  else if (el.dataset.copy) {
    try { await navigator.clipboard.writeText(el.dataset.copy); toast("Adresse copiée"); }
    catch { toast(el.dataset.copy); }
  } else if (el.dataset.cat) { ui.cat = el.dataset.cat; render(); }
  else if (el.dataset.set) {
    const v = el.dataset.val;
    store.set(el.dataset.set, v === "true" ? true : v === "false" ? false : v);
    applyTheme(); render();
  }
});
$("#sheet").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }); // tap sur le fond
document.addEventListener("input", (e) => {
  if (e.target.id === "q") { ui.q = e.target.value; $("#cards").innerHTML = placeCards(); return; }
  const card = e.target.closest("[data-resa]");
  if (!card) return;
  const r = T.reservations.find((x) => x.id === card.dataset.resa);
  const s = resaState(r);
  const f = e.target.dataset.field;
  s[f] = f === "done" ? e.target.checked : e.target.value;
  store.set("resa:" + r.id, s);
  card.classList.toggle("done", s.done);
  $(".saved", card).textContent = "Enregistré sur ce téléphone";
  if (f === "done") setHeader(`${T.reservations.filter((x) => resaState(x).done).length} sur ${T.reservations.length} faites`, "Réservations");
});
window.addEventListener("hashchange", () => { if ($("#sheet").open) $("#sheet").close(); render(); window.scrollTo(0, 0); });

const showOnline = () => { $("#offline").hidden = navigator.onLine; };
window.addEventListener("online", showOnline);
window.addEventListener("offline", showOnline);

// ---------- Démarrage ----------
(async function start() {
  applyTheme(); showOnline();
  try {
    T = await (await fetch("data/trip.json")).json();
  } catch {
    $("#view").innerHTML = `<p class="empty">Impossible de charger le programme. Ouvrez l'app une fois avec du réseau.</p>`;
    return;
  }
  placeById = Object.fromEntries(T.places.map((p) => [p.id, p]));
  render();
  setInterval(() => { if (/^#?(aujourdhui)?$/.test(location.hash) && !$("#sheet").open) render(); }, 60000); // « En ce moment » à jour
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
