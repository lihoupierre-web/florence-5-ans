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
let dishById = {};
const dishesOf = (p) => (p?.dishes || []).map((id) => dishById[id]).filter(Boolean);
// Photo du lieu, sinon celle d'un de ses plats.
const coverOf = (p) => p?.photo || dishesOf(p).find((d) => d.photo)?.photo;
const ui = { cat: "all", q: "" };

const PATHS = {
  walk: '<circle cx="13" cy="4" r="2"/><path d="M9 20l3-6 3 3v4M6 12l3-4 4 1 3 4M12 14l-1-5"/>',
  map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4zM8 2v16M16 6v16"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  web: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  apple: '<path d="M12 2l7 19-7-4-7 4z"/>',
  bus: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v3M16 18v3"/><circle cx="8.5" cy="14.5" r=".6"/><circle cx="15.5" cy="14.5" r=".6"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  chev: '<path d="M9 18l6-6-6-6"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  restaurant: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
  bar: '<path d="M8 22h8M12 15v7M17 2H7l-1 6a6 6 0 0 0 12 0z"/>',
  cafe: '<path d="M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM6 2v2M10 2v2M14 2v2"/>',
  shop: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>',
  hotel: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
  sight: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l9 5H3z"/>',
  transport: '<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n] || PATHS.pin}</svg>`;
const catIcon = (p) => ic(p ? p.category : "walk");
const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';

// ---------- Dates (heure de Florence) ----------
const romeDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
const romeTime = () => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(romeDate())) / 86400000);
const fmt = (iso, o) => new Intl.DateTimeFormat("fr-FR", { ...o, timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
const fmtDate = (iso) => fmt(iso, { weekday: "long", day: "numeric", month: "long" });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Liens ----------
const telHref = (p) => "tel:" + p.replace(/[^\d+]/g, "");
const mapsQ = (p) => enc(p.maps_query || `${p.name}, ${p.address || "Firenze"}`);
function links(p) {
  const q = mapsQ(p);
  return {
    maps: `https://www.google.com/maps/search/?api=1&query=${q}`,
    walk: `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=walking`,
    google: `https://www.google.com/search?q=${enc(p.name + " Firenze")}`,
    apple: `https://maps.apple.com/?q=${q}`,
    // Citymapper (marche + bus/tram) : ouvre l'appli si elle est installée, sinon le site ; il lui faut des coordonnées.
    citymapper: hasXY(p) ? `https://citymapper.com/directions?endcoord=${p.lat},${p.lng}&endname=${enc(p.name)}${p.address ? `&endaddress=${enc(p.address)}` : ""}` : null,
  };
}

// ---------- Rendu commun ----------
function setHeader(eyebrow, title) {
  $("#eyebrow").textContent = eyebrow;
  $("#view-title").textContent = title;
  document.title = title === "Florence" ? T.trip.title : `${title} · Florence`;
}

// Pastille de réservation ; dans le programme, seulement si la réservation est pour ce jour-là.
function resaTag(p, date) {
  const r = p && T.reservations.find((x) => x.place_id === p.id && (!date || x.date === date));
  if (!r) return "";
  return resaState(r).done ? ' <span class="tag ok">Réservé</span>' : ' <span class="tag">À réserver</span>';
}
const altsHtml = (s) => {
  const alts = (s.alternatives || []).map((id) => placeById[id]).filter(Boolean);
  return alts.length ? `<div class="alts">${esc(s.alt_label || "Sinon")} ${alts.map((a) => `<button data-place="${esc(a.id)}">${esc(a.name)}</button>`).join("")}</div>` : "";
};

// Étape mise en avant (en ce moment, ou moment fort) : grande carte avec photo.
function heroHtml(s, now) {
  const p = placeById[s.place_id];
  const place = p && !s.title.includes(p.name) ? `<p class="place">${esc(p.name)}</p>` : "";
  return `<li class="hero${now ? " now" : ""}">
    ${coverOf(p) ? `<img src="${esc(coverOf(p).src)}" alt="">` : ""}
    <div class="hero-in">
      <p class="hero-k">${esc(s.time)} · ${now ? "En ce moment" : "Moment fort"}</p>
      <h3>${esc(s.title)}${resaTag(p, s.date)}</h3>${place}
      ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}
      ${p ? `<div class="hero-go"><a class="pill dark" href="${links(p).walk}" target="_blank" rel="noopener">${ic("walk")} À pied</a>${links(p).citymapper ? `<a class="pill" href="${links(p).citymapper}" target="_blank" rel="noopener">${ic("bus")} Citymapper</a>` : ""}<button class="pill" data-place="${esc(p.id)}">${ic("info")} Détails</button></div>` : ""}
      ${altsHtml(s)}
    </div></li>`;
}

function rowHtml(s) {
  const p = placeById[s.place_id];
  const thumb = coverOf(p) ? `<img class="thumb" src="${esc(coverOf(p).src)}" alt="" loading="lazy">` : `<span class="thumb">${catIcon(p)}</span>`;
  const sub = [p && !s.title.includes(p.name) ? p.name : "", s.note].filter(Boolean).map(esc).join(" · ");
  const inner = `${thumb}<span class="row-tx"><span class="row-h">${esc(s.time)}</span><span class="row-n">${esc(s.title)}${resaTag(p, s.date)}</span>${sub ? `<span class="row-p">${sub}</span>` : ""}</span>`;
  return `<li>${p ? `<button class="row" data-place="${esc(p.id)}">${inner}${ic("chev")}</button>` : `<div class="row">${inner}</div>`}${altsHtml(s)}</li>`;
}
const stepHtml = (s, now) => (now || s.highlight ? heroHtml(s, now) : rowHtml(s));

// ---------- Écrans ----------
// Aujourd'hui et le programme ne font qu'un écran : les pastilles changent de jour.
function viewDay(dateArg) {
  const live = T.days.find((d) => d.date === romeDate());
  const day = T.days.find((d) => d.date === dateArg) || live || T.days[0];
  const i = T.days.indexOf(day);
  setHeader(`Jour ${i + 1} sur ${T.days.length}`, cap(fmt(day.date, { weekday: "long", day: "numeric" })));

  let banner = "";
  const n = daysUntil(T.trip.start);
  if (!live && n > 0) {
    const todo = T.reservations.filter((r) => !resaState(r).done).length;
    banner = `<a class="banner" href="#resas"><span><b>Départ dans ${n} jour${n > 1 ? "s" : ""}</b>
      <span>Arrivée le ${esc(fmt(T.trip.arrival.date, { weekday: "short", day: "numeric" }))} à ${esc(T.trip.arrival.time)}${todo ? ` · ${todo} réservation${todo > 1 ? "s" : ""} à faire` : ""}</span></span>${ic("chev")}</a>`;
  }
  const pills = T.days.map((d) => `<a class="daypill" href="#programme/${d.date}" aria-current="${d === day}" aria-label="${esc(fmtDate(d.date))}">${esc(cap(fmt(d.date, { weekday: "short" }).replace(".", "")))}<b>${esc(fmt(d.date, { day: "numeric" }))}</b></a>`).join("");

  day.steps.forEach((s) => (s.date = day.date));
  let nowIdx = -1;
  if (day === live) { const t = romeTime(); day.steps.forEach((s, k) => { if (s.time <= t) nowIdx = k; }); }
  let list;
  if (nowIdx >= 0) {
    const before = day.steps.slice(0, nowIdx), after = day.steps.slice(nowIdx + 1);
    list = `<ol class="timeline">${heroHtml(day.steps[nowIdx], true)}</ol>
      ${after.length ? `<p class="sec">Ensuite</p><ol class="timeline">${after.map((s) => stepHtml(s)).join("")}</ol>` : ""}
      ${before.length ? `<details class="earlier"><summary>Plus tôt (${before.length})</summary><ol class="timeline">${before.map(rowHtml).join("")}</ol></details>` : ""}`;
  } else {
    list = `<ol class="timeline">${day.steps.map((s) => stepHtml(s)).join("")}</ol>`;
  }
  return `<p class="sub">${esc(day.title)}</p>${banner}<nav class="days" aria-label="Jours">${pills}</nav>${list}
    <p class="status">Coucher du soleil ${esc(T.trip.sunset)} · ${esc(T.trip.weather)}</p>`;
}

function viewPlaces() {
  setHeader(`${visiblePlaces().length} adresses`, "Lieux");
  const cats = Object.entries(T.categories).filter(([k]) => visiblePlaces().some((p) => p.category === k));
  const chips = [["all", "Tout"], ...cats].map(([k, v]) => `<button class="chip" data-cat="${esc(k)}" aria-pressed="${ui.cat === k}">${esc(v)}</button>`).join("");
  return `<input class="search" type="search" id="q" placeholder="Rechercher un lieu, un quartier…" value="${esc(ui.q)}" aria-label="Rechercher un lieu" autocomplete="off">
    <div class="chips">${chips}</div>
    <ul class="cards" id="cards">${placeCards()}</ul>`;
}
// Logement : seul l'hôtel réservé ; les autres hôtels restent dans trip.json (phase de choix).
const visiblePlaces = () => T.places.filter((p) => p.status !== "retiré" && (p.category !== "hotel" || p.status === "réservé"));
function placeCards() {
  const q = ui.q.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const list = visiblePlaces().filter((p) => (ui.cat === "all" || p.category === ui.cat) &&
    (!q || [p.name, p.area, p.why, p.address].some((f) => norm(f).includes(q))));
  if (!list.length) return `<li class="empty">Aucun lieu ne correspond.</li>`;
  return list.map((p) => `<li><button class="row card" data-place="${esc(p.id)}">
      ${coverOf(p) ? `<img class="thumb" src="${esc(coverOf(p).src)}" alt="" loading="lazy">` : `<span class="thumb">${catIcon(p)}</span>`}
      <span class="row-tx"><span class="row-h">${esc(T.categories[p.category] || p.category)}</span><span class="row-n">${esc(p.name)}</span>
      <span class="row-p">${esc(p.area || "")}${p.status && p.status !== "retenu" ? ` · <span class="status-txt">${esc(p.status)}</span>` : ""}</span></span>${ic("chev")}
    </button></li>`).join("");
}

// ---------- Carte ----------
// Étapes du jour qui ont un lieu, dans l'ordre, sans répéter deux fois de suite le même lieu.
// Les jours où l'hôtel n'est pas au programme, on part de l'hôtel (étape 1).
function dayStops(day) {
  const home = placeById[T.trip.hotel_choice.place_id];
  const stops = home && !day.steps.some((s) => s.place_id === home.id) ? [{ s: null, p: home }] : [];
  for (const s of day.steps) { const p = placeById[s.place_id]; if (p && p !== stops.at(-1)?.p) stops.push({ s, p }); }
  return stops;
}
const walkRoute = (ps) => `https://www.google.com/maps/dir/?api=1&origin=${mapsQ(ps[0])}&destination=${mapsQ(ps.at(-1))}` +
  (ps.length > 2 ? `&waypoints=${ps.slice(1, -1).map(mapsQ).join("%7C")}` : "") + "&travelmode=walking";
const hasXY = (p) => p.lat != null && p.lng != null;

function viewMap(date) {
  const day = T.days.find((d) => d.date === date);
  const pills = [["", "Tout", "Tous les lieux"], ...T.days.map((d) => [d.date, fmt(d.date, { weekday: "short" }).replace(".", ""), fmtDate(d.date)])]
    .map(([d, l, aria]) => `<a class="daypill" href="#carte${d ? "/" + d : ""}" aria-current="${(day?.date || "") === d}" aria-label="${esc(aria)}">${d ? `${esc(cap(l))}<b>${esc(fmt(d, { day: "numeric" }))}</b>` : `<b>${l}</b>`}</a>`).join("");
  const off = `<p class="map-off" id="map-off" hidden>La carte demande du réseau (fond OpenStreetMap).${day ? " Les étapes restent ci-dessous." : ` Toutes les adresses restent dans l'onglet <a href="#lieux">Lieux</a>.`}</p>`;
  if (!day) {
    setHeader(`${visiblePlaces().filter(hasXY).length} adresses`, "Carte");
    return `<nav class="days five" aria-label="Jours">${pills}</nav><div class="map" id="map" role="region" aria-label="Carte des lieux"></div>${off}`;
  }
  const stops = dayStops(day);
  setHeader(`${cap(fmtDate(day.date))} · ${stops.length} étapes`, "Carte");
  const list = stops.map(({ s, p }, k) => `<li><button class="row" data-place="${esc(p.id)}"><span class="thumb num">${k + 1}</span>
    <span class="row-tx"><span class="row-h">${s ? esc(s.time) : "Départ"}</span><span class="row-n">${esc(p.name)}</span>${hasXY(p) ? "" : `<span class="row-p">Pas sur la carte</span>`}</span>${ic("chev")}</button></li>`).join("");
  return `<nav class="days five" aria-label="Jours">${pills}</nav><div class="map" id="map" role="region" aria-label="Trajet du jour"></div>${off}
    ${stops.length > 1 ? `<a class="pill dark go" href="${walkRoute(stops.map((x) => x.p))}" target="_blank" rel="noopener">${ic("walk")} Itinéraire à pied dans Google Maps</a>` : ""}
    <ol class="timeline">${list}</ol>`;
}

let map;
function mountMap(date) {
  const box = $("#map");
  if (!box) return;
  const offline = () => { box.hidden = true; $("#map-off").hidden = false; };
  // Les tuiles OSM ne sont pas mises en cache (politique d'usage d'OSM) : hors ligne, on affiche un message.
  if (!navigator.onLine || !window.L) return offline();
  map = L.map(box, { zoomControl: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' })
    .on("tileerror", () => { if (!navigator.onLine) offline(); }).addTo(map);
  // Zone de tap = taille du repère : des zones de 44 px se chevaucheraient et ouvriraient le mauvais lieu (la liste garde des cibles de 44 px).
  const SIZE = { num: 32, home: 28, dot: 24 };
  const pin = (p, n, cls) => L.marker([p.lat, p.lng], { title: p.name, alt: p.name, keyboard: true,
    zIndexOffset: cls === "home" ? 1e5 : n ? (100 - n) * 1000 : 0, // l'hôtel et les premières étapes au-dessus
    icon: L.divIcon({ className: "pin " + cls, html: `<span>${n ?? ""}</span>`, iconSize: [SIZE[cls], SIZE[cls]] }) })
    .on("click", () => openPlace(p.id)).addTo(map);
  const day = T.days.find((d) => d.date === date);
  if (day) {
    const stops = dayStops(day).map((x, k) => ({ ...x, n: k + 1 })).filter((x) => hasXY(x.p));
    const pts = stops.map((x) => [x.p.lat, x.p.lng]);
    L.polyline(pts, { color: getComputedStyle(box).getPropertyValue("--verde").trim(), weight: 3, opacity: .8 }).addTo(map);
    stops.forEach((x) => pin(x.p, x.n, "num"));
    map.fitBounds(pts, { padding: [32, 32], maxZoom: 16 });
  } else {
    const ps = visiblePlaces().filter(hasXY), home = placeById[T.trip.hotel_choice.place_id];
    ps.forEach((p) => pin(p, p === home ? "" : null, p === home ? "home" : "dot"));
    // Cadrage sur le centre : l'aéroport et ce qui est très loin de l'hôtel n'élargissent pas la vue.
    map.fitBounds(ps.filter((p) => map.distance([p.lat, p.lng], [home.lat, home.lng]) < 4000).map((p) => [p.lat, p.lng]), { padding: [20, 20] });
  }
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
      <div class="row-btns">
        ${r.url ? `<a class="pill dark" href="${esc(r.url)}" target="_blank" rel="noopener">${ic("web")} Réserver en ligne</a>` : ""}
        ${phone ? `<a class="pill${r.url ? "" : " dark"}" href="${telHref(phone[0])}">${ic("phone")} Appeler</a>` : ""}
        ${p ? `<button class="pill" data-place="${esc(p.id)}">${ic("info")} Fiche du lieu</button>` : ""}
      </div>
    </li>`;
  }).join("")}</ul>`;
}

function viewInfos() {
  setHeader("Bon à savoir", "Infos pratiques");
  const tr = T.transport;
  const theme = store.get("theme", "auto"), apple = store.get("apple", false);
  const seg = (name, val, opts) => `<span class="seg">${opts.map(([v, l]) => `<button data-set="${name}" data-val="${v}" aria-pressed="${String(val) === v}">${l}</button>`).join("")}</span>`;
  const credits = [...T.places, ...(T.dishes || [])].filter((p) => p.photo).map((p) => `<li>${esc(p.name)} : ${esc(p.photo.credit)}, <a href="${esc(p.photo.source)}" target="_blank" rel="noopener">${esc(p.photo.license)}</a></li>`).join("");
  const eatHere = (d) => T.places.filter((p) => p.status !== "retiré" && (p.dishes || []).includes(d.id));
  const dishes = (T.dishes || []).map((d) => `<li class="dish">${d.photo ? `<img src="${esc(d.photo.src)}" alt="" loading="lazy">` : ""}<b>${esc(d.name)}</b><span>${esc(d.fr)}</span>
    ${eatHere(d).map((p) => `<button class="where" data-place="${esc(p.id)}">${esc(p.name)} ›</button>`).join("")}</li>`).join("");
  return `
  <section class="block"><h2>Avant de partir</h2>
    <p>Dans Google Maps, téléchargez la carte de Florence (photo de profil → Cartes hors connexion → Sélectionner votre carte). L'itinéraire à pied marchera alors sans réseau.</p>
    <p class="muted">Adresses, horaires, téléphones et réservations restent lisibles ici en mode avion.</p></section>
  <section class="block"><h2>À goûter à Florence</h2><ul class="dishes">${dishes}</ul></section>
  <section class="block"><h2>Taxis</h2>
    <div class="actions">${tr.taxi_phones.map((t) => `<a class="pill dark" href="${telHref(t.phone)}">${ic("phone")} ${esc(t.phone.replace("+39 ", ""))}</a>`).join("")}</div>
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
  const fact = (icon, v, small) => (v ? `<div class="fact">${ic(icon)}<div>${esc(v)}${small ? `<small>${small}</small>` : ""}</div></div>` : "");
  const ds = dishesOf(p), dishShots = ds.filter((d) => d.photo);
  const slides = [...(p.photo ? [{ photo: p.photo, alt: p.name, label: dishShots.length ? p.name : "" }] : []),
    ...dishShots.map((d) => ({ photo: d.photo, alt: d.name, label: d.name }))];
  const act = (href, icon, label, main) => `<a class="act${main ? " main" : ""}" href="${href}"${href.startsWith("tel:") ? "" : ' target="_blank" rel="noopener"'}><span>${ic(icon)}</span>${label}</a>`;
  const sheet = $("#sheet");
  sheet.innerHTML = `<div class="sheet">
    ${slides.length ? `<div class="sheet-photo">${slides.map((s, k) => `<figure><img src="${esc(s.photo.src)}" alt="${esc(s.alt)}"${k ? ' loading="lazy"' : ""}>${s.label ? `<figcaption>${esc(s.label)}${slides.length > 1 ? ` · ${k + 1}/${slides.length}` : ""}</figcaption>` : ""}</figure>`).join("")}</div>` : ""}
    <button class="close" data-close aria-label="Fermer">${ic("close")}</button>
    <div class="sheet-in">
      <p class="kicker">${esc(T.categories[p.category] || "")}${p.area ? " · " + esc(p.area) : ""}</p>
      <h2 id="sheet-title">${esc(p.name)}${resaTag(p)}</h2>
      ${p.why ? `<p class="sub">${esc(p.why)}</p>` : ""}
      <div class="acts">
        ${act(l.walk, "walk", "À pied", true)}${l.citymapper ? act(l.citymapper, "bus", "Citymapper") : ""}${act(l.maps, "map", "Carte")}${act(l.google, "star", "Photos, avis")}
        ${p.phone ? act(telHref(p.phone), "phone", "Appeler") : ""}${p.website ? act(esc(p.website), "web", "Site") : ""}
        ${apple ? act(l.apple, "apple", "Plans") : ""}
      </div>
      ${ds.length ? `<p class="taste"><b>À goûter ici</b> ${ds.map((d) => esc(d.name)).join(" · ")}</p>` : ""}
      ${p.tip ? `<p class="tip"><b>Astuce.</b> ${esc(p.tip)}</p>` : ""}
      <div class="facts">
        ${fact("clock", p.hours)}${fact("tag", p.price)}
        ${p.address ? `<button class="fact" data-copy="${esc(p.address)}">${ic("pin")}<div>${esc(p.address)}<small>Toucher pour copier l'adresse</small></div></button>` : ""}
        ${fact("phone", p.phone)}
      </div>
      ${slides.length ? `<p class="credit">Photos Wikimedia Commons${dishShots.length ? " (plats : photos d'illustration, pas forcément prises ici)" : ""} : ${slides.map((s) => `${esc(s.photo.credit)}, <a href="${esc(s.photo.source)}" target="_blank" rel="noopener">${esc(s.photo.license)}</a>`).join(" · ")}</p>` : ""}
    </div>
  </div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

// ---------- Routeur ----------
function render() {
  const [route, arg] = location.hash.slice(1).split("/");
  const views = { aujourdhui: () => viewDay(), programme: () => viewDay(arg), lieux: viewPlaces, carte: () => viewMap(arg), resas: viewResas, infos: viewInfos };
  const key = views[route] ? route : "aujourdhui";
  if (map) { map.remove(); map = null; }
  $("#view").innerHTML = views[key]();
  if (key === "carte") mountMap(arg);
  const tab = key === "programme" ? "aujourdhui" : key;
  document.querySelectorAll(".tabs a").forEach((a) => (a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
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
  } else if (el.dataset.cat) {
    // Pas de render() : la rangée de pastilles garde sa position de défilement.
    ui.cat = el.dataset.cat;
    document.querySelectorAll("[data-cat]").forEach((c) => c.setAttribute("aria-pressed", c === el));
    $("#cards").innerHTML = placeCards();
    el.scrollIntoView({ inline: "nearest", block: "nearest" });
  }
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
  dishById = Object.fromEntries((T.dishes || []).map((d) => [d.id, d]));
  render();
  setInterval(() => { if (/^#?(aujourdhui)?$/.test(location.hash) && !$("#sheet").open) render(); }, 60000); // « En ce moment » à jour
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
