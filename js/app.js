(() => {
  "use strict";

  const LANGS = ["en", "ja", "es"];
  const app = document.getElementById("app");
  const toastEl = document.getElementById("toast");

  // ---------- small helpers ----------
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }

  let lang = store.get("lang");
  if (!LANGS.includes(lang)) {
    const nav = (navigator.language || "en").slice(0, 2);
    lang = LANGS.includes(nav) ? nav : "en";
  }

  const t = (key, ...args) => {
    const v = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key];
    return typeof v === "function" ? v(...args) : v;
  };
  const loc = (obj) => (obj && (obj[lang] || obj.en)) || "";
  const LOCALES = { en: "en-GB", ja: "ja-JP", es: "es-PE" };
  const fmtDate = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Intl.DateTimeFormat(LOCALES[lang], { year: "numeric", month: "long", day: "numeric" }).format(new Date(y, m - 1, d));
  };

  // A spot can hold photos directly (older entries) and/or a list of dated visits.
  // An entry is either one shot ({src, thumb, caption}) or a stack of shots of the
  // same moment ({caption, shots: [{src, thumb}, ...]}), shown as a single card.
  // Every entry gets its visit date attached so the lightbox can show it.
  const spotVisits = (s) => (s.visits || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const spotItems = (s) => [
    ...(s.photos || []),
    ...spotVisits(s).flatMap((v) => (v.photos || []).map((p) => ({ ...p, date: v.date })))
  ];
  const shotsOf = (it) => (it.shots && it.shots.length
    ? it.shots.map((sh, i) => ({ ...it, ...sh, shots: undefined, shot: i + 1, of: it.shots.length }))
    : [it]);
  const spotPhotos = (s) => spotItems(s).flatMap(shotsOf);
  // Cover: the photo named in "cover", else the first real (non-test) photo.
  const coverOf = (photos, cover) =>
    (cover && photos.find((p) => p.src === cover)) || photos.find((p) => !p.test) || photos[0];

  // ---------- countries and their regions ----------
  // C[slug] = { ...config, R: slug -> region, byCode: code -> region,
  //             data, visited: Map(regionSlug -> place), nextSet, nextSpots, features, muni }
  const C = {};
  for (const cfg of COUNTRIES) {
    // cfg.data is the album file's path; c.data becomes its loaded contents.
    const c = { ...cfg, dataFile: cfg.data, R: {}, byCode: {}, data: null, visited: new Map(), nextSet: new Set(), nextSpots: [], features: null };
    for (const [code, slug, en, ja, es, group] of cfg.regions) {
      const info = { code, slug, names: { en, ja, es }, group };
      c.R[slug] = info; c.byCode[code] = info;
    }
    C[cfg.slug] = c;
  }
  const regionName = (info) => info.names[lang] || info.names.en;
  const regionAlt = (info) => (lang === "ja" ? info.names.en : info.names.ja);
  const countryName = (c) => loc(c.names);
  const unit = (c, plural) => (c.unit[lang] || c.unit.en)[plural ? 1 : 0];
  const groupName = (c, i) => (c.groups[lang] || c.groups.en)[i];
  const regionOf = (p) => p.region || p.prefecture; // Japan's file says "prefecture"

  function setData(c, data) {
    c.data = data;
    for (const p of data.places || []) if (c.R[regionOf(p)]) c.visited.set(regionOf(p), p);
    for (const s of data.next || []) {
      if (typeof s === "string") c.nextSet.add(s);
      else if (s && typeof s.lat === "number") c.nextSpots.push(s);
    }
  }

  // Region shapes load the first time a country is opened.
  const mapLoading = {};
  function loadMap(c) {
    if (!mapLoading[c.slug]) {
      mapLoading[c.slug] = fetch(c.map.file).then((r) => r.json()).then((geo) => {
        const feats = c.map.object ? topojson.feature(geo, geo.objects[c.map.object]).features : geo.features;
        c.features = {};
        for (const f of feats) c.features[f.id] = f;
        render();
      }).catch((e) => console.error(e));
    }
  }
  // Japan's city/ward layer, loaded on the first Japanese region page.
  let MUNI = null, muniLoading = null;
  function loadMuni() {
    if (!muniLoading) {
      muniLoading = fetch("data/municipalities.topo.json").then((r) => r.json()).then((topo) => {
        MUNI = topojson.feature(topo, topo.objects.municipalities).features;
        render();
      }).catch((e) => console.error(e));
    }
  }
  function muniName(f) {
    const n = MUNI_NAMES[f.id];
    return n ? (n[lang] || n.en) : f.properties.n;
  }

  // ---------- theme ----------
  const themeBtn = document.getElementById("themeBtn");
  function currentTheme() {
    const set = document.documentElement.dataset.theme;
    if (set) return set;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  themeBtn.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    store.set("theme", next);
  });

  // ---------- language ----------
  document.querySelectorAll("[data-lang]").forEach((b) =>
    b.addEventListener("click", () => {
      lang = b.dataset.lang;
      store.set("lang", lang);
      render();
    })
  );

  // ---------- mobile menu ----------
  const menuBtn = document.getElementById("menuBtn");
  const siteNav = document.getElementById("siteNav");
  function closeMenu() {
    if (!menuBtn || !siteNav) return;
    siteNav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  if (menuBtn && siteNav) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !siteNav.classList.contains("open");
      siteNav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    siteNav.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeMenu();
    });
    document.addEventListener("click", (e) => {
      if (siteNav.classList.contains("open") && !e.target.closest(".topbar")) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && siteNav.classList.contains("open")) closeMenu();
    });
  }

  // On small screens the language switch moves into the drawer to free the top bar.
  const langBox = document.querySelector(".lang");
  const controlsBox = document.querySelector(".controls");
  if (siteNav && langBox && controlsBox && window.matchMedia) {
    const mq = window.matchMedia("(max-width: 820px)");
    const placeLang = () => { if (mq.matches) siteNav.append(langBox); else controlsBox.prepend(langBox); };
    mq.addEventListener("change", placeLang);
    placeLang();
  }

  function applyStatic() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    themeBtn.setAttribute("aria-label", t("theme"));
    themeBtn.title = t("theme");
    document.querySelector(".lang").setAttribute("aria-label", t("language"));
    if (siteNav) siteNav.setAttribute("aria-label", t("navLabel"));
    if (menuBtn) { menuBtn.setAttribute("aria-label", t("navMenu")); menuBtn.title = t("navMenu"); }
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
  }

  // ---------- placeholder "postcard" art ----------
  const PALETTES = [
    ["#f6bd60", "#f28482", "#84a59d", "#f7ede2"],
    ["#ffcdb2", "#e5989b", "#6d6875", "#fff1e6"],
    ["#a8dadc", "#457b9d", "#1d3557", "#f1faee"],
    ["#ffd6a5", "#e76f51", "#2a9d8f", "#fefae0"],
    ["#cdb4db", "#ffafcc", "#7b6d8d", "#fdf0f5"],
    ["#e9c46a", "#f4a261", "#264653", "#fbf3e4"]
  ];
  function hash(s) { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; }
  function postcard(seed) {
    const n = hash(seed);
    const [sky, sun, hill, light] = PALETTES[n % PALETTES.length];
    const sx = 30 + (n % 50), sy = 28 + ((n >> 3) % 18);
    const peak = 38 + ((n >> 5) % 20);
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      `<defs><linearGradient id="g${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${sky}"/></linearGradient></defs>` +
      `<rect width="100" height="100" fill="url(#g${n})"/>` +
      `<circle cx="${sx}" cy="${sy}" r="11" fill="${sun}" opacity=".9"/>` +
      `<path d="M0 72 L${peak - 18} 50 L${peak} ${40 + (n % 8)} L${peak + 20} 56 L70 48 L100 66 V100 H0Z" fill="${hill}" opacity=".55"/>` +
      `<path d="M0 82 Q25 70 50 80 T100 76 V100 H0Z" fill="${hill}"/>` +
      `<path d="M8 90 h18 M40 93 h22 M72 89 h16" stroke="${light}" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`;
    return svg;
  }

  // ---------- map drawing ----------
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };

  // Every map shape carries its own name in data-name, so the tooltip just reads it.
  function attachTip(card, svg) {
    const tip = h("div", { class: "map-tip" });
    card.append(tip);
    svg.addEventListener("pointermove", (e) => {
      const text = (e.target.dataset || {}).name || "";
      if (!text) { tip.style.opacity = "0"; return; }
      const r = card.getBoundingClientRect();
      tip.textContent = text;
      tip.style.left = `${e.clientX - r.left}px`;
      tip.style.top = `${e.clientY - r.top}px`;
      tip.style.opacity = "1";
    });
    svg.addEventListener("pointerleave", () => { tip.style.opacity = "0"; });
  }

  // The polygons of a shape, dropping specks smaller than minShare of its largest part.
  function mainPolys(geometry, minShare) {
    const polys = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    const areas = polys.map((p) => d3.geoArea({ type: "Polygon", coordinates: p }));
    const max = Math.max(...areas);
    return polys.filter((_, i) => areas[i] >= max * minShare);
  }
  // Bounds that ignore tiny far-off islands (so Tokyo isn't zoomed out to Ogasawara).
  function focusShape(feature, spots, minShare = 0.15) {
    const geoms = [{ type: "MultiPolygon", coordinates: mainPolys(feature.geometry, minShare) }];
    if (spots.length) geoms.push({ type: "MultiPoint", coordinates: spots.map((s) => [s.lon, s.lat]) });
    return { type: "GeometryCollection", geometries: geoms };
  }

  // A whole country, regions colored by visited / next trip / not yet.
  function countryMap(c) {
    const [W, H] = c.size;
    const feats = Object.values(c.features);
    let fit;
    if (c.extent) fit = { type: "MultiPoint", coordinates: c.extent };
    else {
      // Fit the mainland: skip regions' tiny islands so the map isn't mostly sea.
      const polys = feats.filter((f) => f.id !== c.inset).flatMap((f) => mainPolys(f.geometry, 0.05));
      fit = { type: "MultiPolygon", coordinates: polys };
    }
    const main = d3.geoMercator().fitExtent([[18, 18], [W - 18, H - 18]], fit);
    const pathMain = d3.geoPath(main);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": countryName(c) });
    const layer = svgEl("g", { class: "zoom-layer" });
    svg.append(layer);

    let pathInset = null;
    if (c.inset && c.features[c.inset]) {
      const inset = d3.geoMercator().fitExtent([[36, 62], [296, 262]], focusShape(c.features[c.inset], [], 0.05));
      pathInset = d3.geoPath(inset);
      layer.append(svgEl("rect", { class: "inset-box", x: 22, y: 22, width: 290, height: 254, rx: 8 }));
      const lbl = svgEl("text", { class: "inset-label", x: 36, y: 52 });
      lbl.textContent = regionName(c.byCode[c.inset]);
      layer.append(lbl);
    }

    const labels = [];
    for (const f of feats) {
      const info = c.byCode[f.id];
      if (!info) continue;
      const isVisited = c.visited.has(info.slug);
      const pathFn = f.id === c.inset && pathInset ? pathInset : pathMain;
      const d = pathFn(f);
      if (isVisited) {
        const [x, y] = pathFn.centroid({ type: "MultiPolygon", coordinates: mainPolys(f.geometry, 0.3) });
        const weight = (c.visited.get(info.slug).spots || []).reduce((n, s) => n + spotPhotos(s).length, 0);
        // The inset already carries its region's name.
        if (f.id !== c.inset) labels.push({ x, y, name: regionName(info), weight, open: () => go(c, info.slug) });
      }
      const cls = "pref" + (isVisited ? " visited" : c.nextSet.has(info.slug) ? " next" : "");
      const p = svgEl("path", { d, class: cls, "data-name": regionName(info) });
      const title = svgEl("title");
      title.textContent = regionName(info);
      p.append(title);
      if (isVisited) {
        p.setAttribute("tabindex", "0");
        p.setAttribute("role", "link");
        p.setAttribute("aria-label", regionName(info));
        p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(c, info.slug); } });
      }
      p.addEventListener("click", () => (isVisited ? go(c, info.slug) : toast(`${regionName(info)} — ${t("notYet")}`)));
      layer.append(p);
    }
    addMapLabels(svg, labels);
    enableZoom(svg, layer, W, H, c.slug);
    return svg;
  }

  // Names written on the map for the places you can open. The ones with the most
  // photos come first; a name that would overlap another stays hidden until you zoom in.
  function addMapLabels(svg, labels) {
    for (const l of labels.slice().sort((a, b) => b.weight - a.weight)) {
      if (!isFinite(l.x) || !isFinite(l.y)) continue;
      const text = svgEl("text", { class: "map-label", x: l.x, y: l.y, "data-x": l.x, "data-y": l.y, "text-anchor": "middle", "data-name": l.name });
      text.textContent = l.name;
      text.addEventListener("click", l.open);
      svg.append(text);
    }
  }

  // One region, with its neighbours faded, (for Japan) its cities/wards, and the place pins.
  // Sticker icons for famous things (Tokyo Tower, Hachikō...), see landmarks.js.
  // `keep(lm)` filters, `open(lm)` returns the click action for one landmark.
  function addLandmarks(svg, slug, proj, W, H, keep, open) {
    const LM = window.Landmarks;
    const shown = new Set();
    for (const lm of (LM && LM.LANDMARKS[slug]) || []) {
      if (keep && !keep(lm)) continue;
      const [x, y] = proj([lm.lon, lm.lat]);
      if (!(x > 20 && y > 40 && x < W - 20 && y < H - 4)) continue;
      // "Tokyo Tower · Minato": the ward is what the map names, so say which one it is.
      const ward = MUNI && MUNI.find((f) => d3.geoContains(f, [lm.lon, lm.lat]));
      const g = LM.sticker(lm, ward ? `${loc(lm.name)} · ${muniName(ward)}` : loc(lm.name), open(lm));
      g.dataset.x = x; g.dataset.y = y; g.dataset.dx = lm.dx || 0; g.dataset.dy = lm.dy || 0; g.dataset.size = lm.size || 36;
      svg.append(g);
      if (lm.spot) shown.add(lm.spot);
    }
    return shown;
  }

  function regionMap(c, info, place) {
    const W = 600, H = 520;
    const spots = place.spots || [];
    const muni = c.municipalities ? MUNI : null;
    const zoomKey = `${c.slug}/${info.slug}`;
    const zoomed = place.zoom && zoomState[zoomKey] !== "all";
    const zoomTo = zoomed && muni ? muni.filter((f) => f.id.startsWith(place.zoom)) : null;
    // `zoomBox` ([west, south, east, north]) frames just the busy part of a big area (Kyoto city).
    const zb = place.zoomBox;
    const fitShape = zoomed && zb
      ? { type: "MultiPoint", coordinates: [[zb[0], zb[1]], [zb[2], zb[3]]] }
      : zoomTo && zoomTo.length
      ? { type: "FeatureCollection", features: zoomTo }
      : focusShape(c.features[info.code], spots);
    const proj = d3.geoMercator().fitExtent([[40, 40], [W - 40, H - 40]], fitShape);
    const path = d3.geoPath(proj);
    const nexts = c.nextSpots.filter((n) => regionOf(n) === info.slug);
    const groups = place.split && muni ? areaGroups(c, info, place) : null;
    const groupOf = groups ? new Map(groups.filter((g) => g.feature).map((g) => [g.feature.id, g])) : null;
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": regionName(info) });
    // Shapes live in one layer that is scaled when zooming; pins sit on top and
    // are only moved, so dots and labels keep their size at any zoom.
    const layer = svgEl("g", { class: "zoom-layer" });
    svg.append(layer);

    for (const [code, f] of Object.entries(c.features)) {
      if (code === info.code) continue;
      const other = c.byCode[code];
      layer.append(svgEl("path", { d: path(f), class: "pref context", "data-name": other ? regionName(other) : "" }));
    }
    layer.append(svgEl("path", { d: path(c.features[info.code]), class: "pref focus", "data-name": regionName(info) }));

    if (muni) {
      const areas = new Set(place.areas || []);
      for (const f of muni) {
        if (f.id.slice(0, 2) !== info.code) continue;
        const hit = areas.has(f.id) || spots.some((s) => d3.geoContains(f, [s.lon, s.lat]));
        const el = svgEl("path", { d: path(f), class: "muni" + (hit ? " visited" : ""), "data-name": muniName(f) });
        const g = groupOf && groupOf.get(f.id);
        if (g) {
          el.classList.add("link");
          el.setAttribute("tabindex", "0");
          el.setAttribute("role", "link");
          el.setAttribute("aria-label", g.name);
          const open = () => { location.hash = `#/trips/${c.slug}/${info.slug}/${g.key}`; };
          el.addEventListener("click", open);
          el.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
        }
        layer.append(el);
      }
    }
    // Hand-made areas (no border on the map) get one pin each.
    for (const g of groups ? groups.filter((x) => x.custom && x.shape) : []) {
      const el = svgEl("path", { d: path(g.shape), class: "muni visited link custom-area", tabindex: "0", role: "link", "aria-label": g.name, "data-name": g.name });
      const open = () => { location.hash = `#/trips/${c.slug}/${info.slug}/${g.key}`; };
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
      layer.append(el);
    }
    for (const g of groups ? groups.filter((x) => x.custom && !x.shape) : []) {
      const lon = g.spots.reduce((a, { s }) => a + s.lon, 0) / g.spots.length;
      const lat = g.spots.reduce((a, { s }) => a + s.lat, 0) / g.spots.length;
      const [x, y] = proj([lon, lat]);
      const pin = svgEl("g", { class: "pin area-pin", tabindex: "0", role: "link", "aria-label": g.name, "data-x": x, "data-y": y });
      pin.append(svgEl("circle", { cx: x, cy: y, r: 11, "data-name": g.name }));
      const label = svgEl("text", { x: x + 17, y: y + 10 });
      label.textContent = g.name;
      pin.append(label);
      const open = () => { location.hash = `#/trips/${c.slug}/${info.slug}/${g.key}`; };
      pin.addEventListener("click", open);
      pin.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
      svg.append(pin);
    }

    // In the zoomed-out view of an area that has a close-up, only the "wide" landmarks (Great Wall) are shown.
    const drawn = addLandmarks(svg, info.slug, proj, W, H, place.zoom && !zoomed ? (lm) => lm.wide : null, (lm) => {
      const g = groups && groups.find((x) => x.spots.some(({ s }) => s.id === lm.spot));
      if (g) return () => { location.hash = `#/trips/${c.slug}/${info.slug}/${g.key}`; };
      const i = spots.findIndex((s) => s.id === lm.spot);
      return i < 0 ? null : () => document.getElementById(`spot-${i}`)?.scrollIntoView({ behavior: "smooth" });
    });

    nexts.forEach((s) => {
      const [x, y] = proj([s.lon, s.lat]);
      const g = svgEl("g", { class: "pin next-pin", "data-x": x, "data-y": y });
      g.append(svgEl("circle", { cx: x, cy: y, r: 11, "data-name": `${loc(s.name)}?` }));
      const label = svgEl("text", { x: x + 17, y: y + 10 });
      label.textContent = `${loc(s.name)}?`;
      g.append(label);
      svg.append(g);
    });

    if (!place.split) spots.forEach((s, i) => {
      if (drawn.has(s.id)) return; // a landmark already stands on this spot
      const [x, y] = proj([s.lon, s.lat]);
      const g = svgEl("g", { class: "pin", tabindex: "0", role: "link", "aria-label": loc(s.name), "data-x": x, "data-y": y });
      g.append(svgEl("circle", { cx: x, cy: y, r: 11, "data-name": loc(s.name) }));
      const label = svgEl("text", { x: x + 17, y: y + 10 });
      label.textContent = loc(s.name);
      g.append(label);
      const jump = () => document.getElementById(`spot-${i}`)?.scrollIntoView({ behavior: "smooth" });
      g.addEventListener("click", jump);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter") jump(); });
      svg.append(g);
    });
    if (groups) addMapLabels(svg, groups.filter((g) => g.feature || g.shape).map((g) => {
      const [x, y] = path.centroid(g.feature ? { type: "MultiPolygon", coordinates: mainPolys(g.feature.geometry, 0.3) } : g.shape);
      const weight = g.spots.reduce((n, { s }) => n + spotPhotos(s).length, 0);
      return { x, y, name: g.name, weight, open: () => { location.hash = `#/trips/${c.slug}/${info.slug}/${g.key}`; } };
    }));
    svg.querySelectorAll(".landmark").forEach((g) => svg.append(g)); // drawings above the dots
    enableZoom(svg, layer, W, H, `${c.slug}/${info.slug}`);
    // Labels can only be measured once the map is on the page (and again once the font loads).
    if (document.fonts) document.fonts.ready.then(() => placeLabels(svg, W, H));
    return svg;
  }

  // ---------- zoom and pan (region maps) ----------
  // Mouse: wheel or double-click to zoom, drag to move. Touch: pinch to zoom,
  // drag to move once zoomed in (at full view one finger still scrolls the page).
  // Buttons call svg.zoomApi. The view is remembered per region during the visit.
  const zoomView = {}; // "country/region" -> { k, x, y }
  const MAX_ZOOM = 16;
  function enableZoom(svg, layer, W, H, key) {
    const st = zoomView[key] || (zoomView[key] = { k: 1, x: 0, y: 0 });
    const pins = [...svg.querySelectorAll(".pin")];
    const names = [...svg.querySelectorAll(".map-label")];
    const marks = [...svg.querySelectorAll(".landmark")];
    let raf = 0;
    // Landmark drawings stand on their spot, nudged aside where two would overlap (a thin
    // line still points to the real place). They grow a little as you zoom in, up to 2.4x.
    const placeMarks = () => {
      const width = svg.getBoundingClientRect().width;
      if (!width) return;
      const unit = (W / width) * (width > 480 ? 1 : 0.85);
      const grow = Math.min(2.4, 1 + 0.4 * (st.k - 1));
      for (const m of marks) {
        const x = st.x + st.k * +m.dataset.x, y = st.y + st.k * +m.dataset.y;
        const f = (+m.dataset.size / 48) * unit * grow;
        const dx = +m.dataset.dx * unit, dy = +m.dataset.dy * unit;
        m.setAttribute("transform", `translate(${x} ${y})`);
        m.querySelector(".lm-body").setAttribute("transform", `translate(${dx} ${dy}) scale(${f}) translate(-24 -48)`);
        const lead = m.querySelector(".lm-lead");
        lead.setAttribute("x2", dx); lead.setAttribute("y2", dy);
        m.dataset.cx = x + dx; m.dataset.cy = y + dy - 24 * f; m.dataset.r = 20 * f;
      }
    };
    // Names keep their on-screen size, so re-place them when the map is resized.
    if (window.ResizeObserver) new ResizeObserver(() => { placeMarks(); placeLabels(svg, W, H); }).observe(svg);
    const apply = () => {
      st.k = Math.min(MAX_ZOOM, Math.max(1, st.k));
      st.x = Math.min(0, Math.max(W - W * st.k, st.x));
      st.y = Math.min(0, Math.max(H - H * st.k, st.y));
      layer.setAttribute("transform", `translate(${st.x} ${st.y}) scale(${st.k})`);
      for (const g of pins) {
        const x = st.x + st.k * +g.dataset.x, y = st.y + st.k * +g.dataset.y;
        const circle = g.querySelector("circle");
        circle.setAttribute("cx", x); circle.setAttribute("cy", y);
      }
      for (const n of names) {
        n.setAttribute("x", st.x + st.k * +n.dataset.x); n.setAttribute("y", st.y + st.k * +n.dataset.y);
      }
      placeMarks();
      svg.classList.toggle("zoomed", st.k > 1);
      svg.style.touchAction = st.k > 1 ? "none" : "pan-y";
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => placeLabels(svg, W, H));
    };
    const toSvg = (cx, cy) => {
      const p = svg.createSVGPoint(); p.x = cx; p.y = cy;
      return p.matrixTransform(svg.getScreenCTM().inverse());
    };
    const zoomAt = (factor, px, py) => {
      const k = Math.min(MAX_ZOOM, Math.max(1, st.k * factor));
      const r = k / st.k;
      st.x = px - (px - st.x) * r; st.y = py - (py - st.y) * r; st.k = k;
      apply();
    };
    svg.zoomApi = {
      by: (f) => zoomAt(f, W / 2, H / 2),
      reset: () => { st.k = 1; st.x = 0; st.y = 0; apply(); }
    };

    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      const p = toSvg(e.clientX, e.clientY);
      zoomAt(Math.exp(-e.deltaY * 0.002), p.x, p.y);
    }, { passive: false });
    svg.addEventListener("dblclick", (e) => {
      e.preventDefault();
      const p = toSvg(e.clientX, e.clientY);
      zoomAt(2, p.x, p.y);
    });

    // Dragging and pinching. Listening on window keeps the drag going outside the map;
    // the listeners remove themselves once this map is no longer on the page.
    const ptrs = new Map();
    let moved = 0, pinchDist = 0;
    const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    svg.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) moved = 0;
      if (ptrs.size === 2) pinchDist = dist();
    });
    const onMove = (e) => {
      if (!svg.isConnected) return cleanup();
      const prev = ptrs.get(e.pointerId);
      if (!prev) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const d = dist(), [a, b] = [...ptrs.values()];
        const p = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
        if (pinchDist) zoomAt(d / pinchDist, p.x, p.y);
        pinchDist = d; moved += 10;
        e.preventDefault();
      } else if (st.k > 1) {
        const s = W / svg.getBoundingClientRect().width;
        const dx = (e.clientX - prev.x) * s, dy = (e.clientY - prev.y) * s;
        moved += Math.abs(dx) + Math.abs(dy);
        st.x += dx; st.y += dy;
        apply();
      }
    };
    const onUp = (e) => {
      if (!svg.isConnected) return cleanup();
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinchDist = 0;
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    // A drag that ends on a pin should not count as a click on it.
    svg.addEventListener("click", (e) => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
    apply();
  }

  // Keep pin labels from piling up where places are close together (central Tokyo):
  // each label tries right, left, above, then below its pin and takes the first free
  // spot. If none is free it hides; the name still shows on hover/tap via the map tooltip.
  // Visited places are placed first, "next trip?" pins after.
  function placeLabels(svg, W, H) {
    if (!svg.isConnected) return;
    const pins = [...svg.querySelectorAll(".pin:not(.next-pin)"), ...svg.querySelectorAll(".pin.next-pin")];
    const dots = pins.map((g) => {
      const c = g.querySelector("circle");
      return { x: +c.getAttribute("cx"), y: +c.getAttribute("cy"), r: 13 };
    });
    const placed = [];
    for (const m of svg.querySelectorAll(".landmark")) {
      const r = +m.dataset.r + 2, cx = +m.dataset.cx, cy = +m.dataset.cy;
      if (isFinite(cx) && isFinite(cy)) placed.push({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r });
    }
    const clash = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    pins.forEach((g, i) => {
      const text = g.querySelector("text");
      if (!text) return;
      text.removeAttribute("display");
      const bb = text.getBBox();
      const w = bb.width + 4, h = bb.height;
      const { x, y } = dots[i];
      const tries = [[x + 17, y + 10, "start"], [x - 17, y + 10, "end"], [x, y - 18, "middle"], [x, y + 40, "middle"]];
      for (const [tx, ty, anchor] of tries) {
        const left = anchor === "start" ? tx : anchor === "end" ? tx - w : tx - w / 2;
        const box = { x: left, y: ty - h * 0.78, w, h };
        const inside = box.x >= 0 && box.y >= 0 && box.x + w <= W && box.y + h <= H;
        const free = !placed.some((p) => clash(box, p)) &&
          !dots.some((d, j) => j !== i && clash(box, { x: d.x - d.r, y: d.y - d.r, w: 2 * d.r, h: 2 * d.r }));
        if (inside && free) {
          text.setAttribute("x", tx); text.setAttribute("y", ty); text.setAttribute("text-anchor", anchor);
          placed.push(box);
          return;
        }
      }
      text.setAttribute("display", "none");
    });
    // Area names: centered on their area, about 12px on screen whatever the map's size.
    const width = svg.getBoundingClientRect().width;
    if (!width) return;
    const s = W / width;
    for (const text of svg.querySelectorAll(".map-label")) {
      text.removeAttribute("display");
      text.style.fontSize = `${(width > 480 ? 13.5 : 12) * s}px`;
      const x = +text.getAttribute("x"), y = +text.getAttribute("y");
      const bb = text.getBBox();
      const w = bb.width + 3 * s, h = bb.height * 0.62; // the letters, not the whole line box
      const box = { x: x - w / 2, y: y - h / 2, w, h };
      const inside = box.x >= 0 && box.y >= 0 && box.x + w <= W && box.y + h <= H;
      const free = !placed.some((p) => clash(box, p)) &&
        !dots.some((d) => clash(box, { x: d.x - d.r, y: d.y - d.r, w: 2 * d.r, h: 2 * d.r }));
      if (inside && free) placed.push(box);
      else text.setAttribute("display", "none");
    }
  }

  // ---------- shared bits ----------
  const arrowSvg = (dir) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.setAttribute("viewBox", "0 0 24 24"); el.setAttribute("aria-hidden", "true"); el.setAttribute("class", "ico");
    el.innerHTML = dir === "left"
      ? '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    return el;
  };
  const backLink = (href, label) => h("a", { class: "back", href, "aria-label": t("backTo", label) }, arrowSvg("left"), h("span", {}, label));
  const loading = () => h("p", { class: "muted" }, t("loading"));
  const progressBar = (n, total) => {
    const bar = h("div", { class: "bar" }, h("span", { style: "width:0" }));
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.firstChild.style.width = `${(n / total) * 100}%`; }));
    return bar;
  };
  const countryPhotos = (c) => [...c.visited.values()].flatMap((p) => (p.spots || []).flatMap(spotPhotos));

  // ---------- views ----------
  function chapterArt(kind) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 160 100");
    svg.setAttribute("aria-hidden", "true");
    if (kind === "music") {
      svg.innerHTML =
        '<rect width="160" height="100" fill="var(--paper-2)"/>' +
        '<g stroke="var(--line)" stroke-width="1" opacity=".55">' +
        '<path d="M0 18h160M0 24h160M0 30h160M0 36h160M0 42h160"/>' +
        '<path d="M0 64h160M0 70h160M0 76h160M0 82h160M0 88h160"/></g>' +
        '<rect x="30" y="19" width="100" height="62" rx="7" fill="var(--ink)" opacity=".92"/>' +
        '<rect x="38" y="25" width="84" height="33" rx="3" fill="var(--card)"/>' +
        '<rect x="38" y="25" width="84" height="9" rx="3" fill="var(--accent)"/>' +
        '<rect x="52" y="40" width="56" height="14" rx="7" fill="var(--paper-2)" stroke="var(--line)"/>' +
        '<circle cx="63" cy="47" r="5" fill="var(--ink)"/><circle cx="63" cy="47" r="2" fill="var(--card)"/>' +
        '<circle cx="97" cy="47" r="5" fill="var(--ink)"/><circle cx="97" cy="47" r="2" fill="var(--card)"/>' +
        '<path d="M52 74l5-10h46l5 10z" fill="var(--paper-2)" opacity=".28"/>';
    } else {
      svg.innerHTML =
        '<rect width="160" height="100" fill="var(--paper-2)"/>' +
        '<rect x="34" y="16" width="92" height="68" rx="4" fill="var(--card)" stroke="var(--line)" stroke-width="1.5"/>' +
        '<line x1="80" y1="16" x2="80" y2="84" stroke="var(--line)" stroke-width="1.5"/>' +
        '<path d="M84 16h8v20l-4-3.5-4 3.5z" fill="var(--accent)"/>' +
        '<g stroke="var(--line)" stroke-width="1.5" stroke-linecap="round">' +
        '<path d="M44 31h26M44 41h26M44 51h20M44 61h24"/>' +
        '<path d="M90 44h26M90 54h26M90 64h18"/></g>' +
        '<circle cx="57" cy="72" r="5" fill="var(--next)" opacity=".85"/>' +
        '<path d="M114 26l12-12 5 5-12 12-6 1z" fill="var(--pin)"/>';
    }
    return svg;
  }

  // The newest pages across trips, food and events, for the home page.
  const isoDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  const fmtShort = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Intl.DateTimeFormat(LOCALES[lang], { year: "numeric", month: "short", day: "numeric" }).format(new Date(y, m - 1, d));
  };
  // A link straight to one visit of one spot: the page scrolls to it and highlights it.
  // Split places (Tokyo) forward it to the area page that holds the spot.
  const momentHref = (c, slug, spotId, date) =>
    `#/trips/${c.slug}/${slug}?spot=${encodeURIComponent(spotId)}${date ? `&day=${date}` : ""}`;
  // Ties on the same day: the later photo (file names start with the time taken) comes first.
  const fileKey = (p) => (p && p.src ? p.src.split("/").pop() : "");
  const byNewest = (x, y) => y.date.localeCompare(x.date) || y.tie.localeCompare(x.tie);
  // Every dated visit of every spot in one place, newest first.
  function placeMoments(place) {
    const out = [];
    for (const s of place.spots || []) {
      for (const v of spotVisits(s)) {
        if (!isoDay(v.date)) continue;
        const photos = (v.photos || []).flatMap(shotsOf).filter((p) => !p.test);
        if (!photos.length) continue;
        out.push({ spot: s, date: v.date, photo: photos[0], tie: photos.map(fileKey).sort().pop(), srcs: photos.map((p) => p.src) });
      }
    }
    return out.sort(byNewest);
  }
  function recentItems(limit) {
    const items = [];
    for (const c of Object.values(C)) {
      for (const [slug, place] of c.visited) {
        for (const m of placeMoments(place)) {
          items.push({ ...m, trip: true, title: loc(m.spot.name), kind: regionName(c.R[slug]), href: momentHref(c, slug, m.spot.id, m.date) });
        }
      }
    }
    const add = (list, kind, href, titleOf) => {
      for (const e of list || []) {
        const shots = (e.photos || []).flatMap(shotsOf);
        if (!shots.length || !isoDay(e.date)) continue;
        // A revisit (photos dated after the entry, like a new bowl at the same shop) counts as new.
        const later = shots.filter((p) => isoDay(p.date) && p.date > e.date).sort((a, b) => b.date.localeCompare(a.date));
        const photo = later[0] || shots[0], date = later.length ? photo.date : e.date;
        const title = later.length ? loc(e.shop) || titleOf(e) : titleOf(e);
        items.push({ date, tie: fileKey(photo), photo, title, kind, srcs: shots.map((p) => p.src), href: e.id ? `${href}?entry=${encodeURIComponent(e.id)}` : href });
      }
    };
    if (FOOD) add(FOOD.entries, t("navFood"), "#/food", (e) => loc(e.dish) || loc(e.shop));
    if (EVENTS) add(EVENTS.entries, t("navEvents"), "#/events", (e) => loc(e.title));
    // Food and event entries often reuse a trip visit's photos (a ramen shop, a Christmas
    // market). Show that moment once: the entry wins over the trip visit it shares photos with,
    // and no photo appears on two cards.
    const entrySrcs = new Set(items.filter((it) => !it.trip).flatMap((it) => it.srcs));
    const seen = new Set();
    return items
      .filter((it) => !(it.trip && it.srcs.some((s) => entrySrcs.has(s))))
      .sort(byNewest)
      .filter((it) => !seen.has(it.photo.src) && seen.add(it.photo.src))
      .slice(0, limit);
  }
  const musicReady = () => !!(MUSIC && !MUSIC.draft && ((MUSIC.onRepeat || []).length || (MUSIC.playlists || []).length));

  // Home: the diary's cover — a greeting, the newest pages, then one card per chapter.
  function homeView() {
    if (!FOOD) loadFood();
    if (!EVENTS) loadEvents();
    const all = Object.values(C);
    const withPlaces = all.filter((c) => c.visited.size);
    const placeCount = withPlaces.reduce((n, c) => n + [...c.visited.values()].reduce((m, p) => m + (p.spots || []).length, 0), 0);
    const photoCount = withPlaces.reduce((n, c) => n + countryPhotos(c).filter((p) => !p.test).length, 0);

    const byDate = (list) => (list || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const photosIn = (list) => list.reduce((n, e) => n + (e.photos || []).flatMap(shotsOf).length, 0);
    const firstPhoto = (list) => { const e = list.find((x) => (x.photos || []).length); return e ? shotsOf(e.photos[0])[0] : null; };
    const tripsCover = C.japan ? coverOf(countryPhotos(C.japan), C.japan.data.cover) : null;
    const foodEntries = FOOD ? byDate(FOOD.entries) : [];
    const eventEntries = EVENTS ? byDate(EVENTS.entries) : [];

    const chapterCard = ({ href, kind, title, desc, meta, cover, art }) => {
      const pic = h("div", { class: "pic" });
      if (cover) pic.append(h("img", { src: cover.thumb || cover.src, alt: "", loading: "lazy" }));
      else if (art) pic.append(art);
      else pic.append(postcard(kind));
      return h("a", { class: `chapter-card chapter-${kind}`, href },
        pic,
        h("div", { class: "chapter-body" },
          h("h3", {}, title),
          h("p", {}, desc),
          h("div", { class: "chapter-foot" },
            h("span", { class: "chapter-meta" }, meta || ""),
            h("span", { class: "chapter-go" }, arrowSvg("right")))));
    };

    const recent = recentItems(6);
    const chapters = [
      chapterCard({
        href: "#/trips", kind: "trips", title: t("tripsTitle"), desc: t("homeTripsDesc"),
        meta: t("stats", withPlaces.length, placeCount, photoCount), cover: tripsCover
      }),
      chapterCard({
        href: "#/food", kind: "food", title: t("foodTitle"), desc: t("homeFoodDesc"),
        meta: foodEntries.length ? t("foodStats", foodEntries.length, photosIn(foodEntries)) : "", cover: firstPhoto(foodEntries)
      }),
      chapterCard({
        href: "#/events", kind: "events", title: t("eventsTitle"), desc: t("homeEventsDesc"),
        meta: eventEntries.length ? t("eventsStats", eventEntries.length, photosIn(eventEntries)) : "", cover: firstPhoto(eventEntries)
      }),
      musicReady() ? chapterCard({
        href: "#/music", kind: "music", title: t("musicTitle"), desc: t("homeMusicDesc"),
        meta: (MUSIC.onRepeat || []).length ? t("musicStats", MUSIC.onRepeat.length, (MUSIC.playlists || []).length) : "", art: chapterArt("music")
      }) : null
    ].filter(Boolean);

    return [
      h("section", { class: "hero home-hero" },
        h("h1", {}, t("title")),
        h("p", {}, t("homeGreeting")),
        h("p", { class: "home-about" }, h("a", { href: "#/about" }, t("aboutTitle"), arrowSvg("right")))),
      recent.length ? h("h2", { class: "section-title" }, t("homeRecent")) : null,
      recent.length ? h("div", { class: "grid recent" }, recent.map((it) =>
        h("a", { class: "polaroid", href: it.href },
          h("div", { class: "pic" }, h("img", { src: it.photo.thumb || it.photo.src, alt: "", loading: "lazy" })),
          h("div", { class: "cap" }, it.title),
          h("div", { class: "sub" }, `${it.kind} · ${fmtShort(it.date)}`)))) : null,
      h("h2", { class: "section-title" }, t("homeChapters")),
      h("div", { class: "chapter-grid" }, chapters)
    ].filter(Boolean);
  }

  // Trips: every country as a card.
  function tripsView() {
    const all = Object.values(C);
    const withPlaces = all.filter((c) => c.visited.size);
    const placeCount = withPlaces.reduce((n, c) => n + [...c.visited.values()].reduce((m, p) => m + (p.spots || []).length, 0), 0);
    const photoCount = withPlaces.reduce((n, c) => n + countryPhotos(c).filter((p) => !p.test).length, 0);

    const cards = all.map((c) => {
      const cover = coverOf(countryPhotos(c), c.data.cover);
      const pic = h("div", { class: "pic" });
      if (cover) pic.append(h("img", { src: cover.thumb || cover.src, alt: "", loading: "lazy" }));
      else pic.append(postcard(c.slug));
      const sub = c.visited.size
        ? t("regionCount", c.visited.size, c.regions.length, unit(c, true))
        : t("photosSoonCountry");
      return h("a", { class: "polaroid", href: `#/trips/${c.slug}` },
        pic, h("div", { class: "cap" }, countryName(c)), h("div", { class: "sub" }, sub));
    });

    return [
      h("section", { class: "hero" }, h("h1", {}, t("tripsTitle")), h("p", {}, t("tripsSubtitle"))),
      h("p", { class: "stats" }, t("stats", withPlaces.length, placeCount, photoCount)),
      h("h2", { class: "section-title" }, t("countriesTitle")),
      h("div", { class: "grid countries" }, cards)
    ];
  }

  function regionCard(c, info, place) {
    const cover = coverOf((place.spots || []).flatMap(spotPhotos), place.cover);
    const pic = h("div", { class: "pic" });
    if (cover) pic.append(h("img", { src: cover.thumb || cover.src, alt: "", loading: "lazy" }));
    else pic.append(postcard(info.slug));
    const n = (place.spots || []).length;
    return h("a", { class: "polaroid", href: `#/trips/${c.slug}/${info.slug}` },
      pic,
      h("div", { class: "cap" }, regionName(info)),
      h("div", { class: "sub" }, n ? t("spotsCount", n) : regionAlt(info)));
  }

  // A country: its map, progress, next trips and region albums.
  function countryView(c) {
    const head = [
      backLink("#/trips", t("allCountries")),
      h("h1", { class: "chapter" }, countryName(c))
    ];
    if (!c.features) { loadMap(c); return [...head, loading()]; }

    const total = c.regions.length;
    const n = c.visited.size;
    const card = h("div", { class: "map-card country" });
    const svg = countryMap(c);
    card.append(svg);
    attachTip(card, svg);
    const zbtn = (label, text, fn) => h("button", { type: "button", "aria-label": label, title: label, onclick: fn }, text);
    card.append(h("div", { class: "zoom-ctrl" },
      zbtn(t("zoomInBtn"), "+", () => svg.zoomApi.by(2)),
      zbtn(t("zoomOutBtn"), "−", () => svg.zoomApi.by(0.5)),
      zbtn(t("zoomReset"), "⟲", () => svg.zoomApi.reset())));
    if (n) card.append(h("p", { class: "map-hint tap" }, t("tapHint", unit(c, false))));
    card.append(h("p", { class: "map-hint" }, t("zoomHint")));

    const legend = h("div", { class: "legend" },
      h("span", {}, h("i", { style: "background:var(--visited)" }), t("legendVisited")),
      h("span", {}, h("i", { style: "background:var(--next)" }), t("legendNext")),
      h("span", {}, h("i", { style: "background:var(--none)" }), t("legendNone")));

    const nextItems = (c.data.next || []).map((x) => {
      if (typeof x === "string") return c.R[x] ? h("li", {}, regionName(c.R[x])) : null;
      const pi = c.R[regionOf(x)];
      return h("li", {}, loc(x.name), pi ? h("small", {}, ` · ${regionName(pi)}`) : null);
    }).filter(Boolean);

    // Region albums in the country's own order (Japan: north to south).
    const cards = c.regions.filter(([, slug]) => c.visited.has(slug)).map(([, slug]) => regionCard(c, c.R[slug], c.visited.get(slug)));

    return [
      ...head,
      h("div", { class: "counter" }, h("strong", {}, t("counter", n, total, unit(c, true))), progressBar(n, total)),
      card,
      legend,
      nextItems.length ? h("h2", { class: "section-title" }, t("nextTitle")) : null,
      nextItems.length ? h("div", { class: "next-card" }, h("ul", { class: "next-list" }, nextItems)) : null,
      h("h2", { class: "section-title" }, t("visitedTitle", unit(c, true))),
      cards.length ? h("div", { class: "grid" }, cards) : h("p", { class: "muted" }, t("photosSoonCountry"))
    ].filter(Boolean);
  }

  // Names of the cities/wards colored on the map (Japan only).
  function areaChips(c, info, place) {
    if (!c.municipalities || !MUNI) return null;
    const spots = place.spots || [];
    const areas = new Set(place.areas || []);
    const hits = MUNI.filter((f) => f.id.slice(0, 2) === info.code &&
      (areas.has(f.id) || spots.some((s) => d3.geoContains(f, [s.lon, s.lat]))));
    if (!hits.length) return null;
    return h("div", { class: "areas" },
      h("h2", {}, `${t("areasTitle")} · ${hits.length}`),
      h("ul", {}, hits.map((f) => h("li", {}, muniName(f)))));
  }

  // ---------- areas (prefectures split into wards / cities) ----------
  // A place with "split" groups its spots by the municipality they sit in.
  // split.custom adds hand-made areas (e.g. Odaiba) and split.assign fixes spots
  // the simplified borders miss. Order: municipality code, custom areas after the 23 wards.
  const areaKey = (f) => (MUNI_NAMES[f.id]?.en || f.properties.n).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  // A hand-drawn outline ([[lon, lat], ...]) as a GeoJSON feature with d3's winding.
  function customShape(custom) {
    if (!custom.shape) return null;
    let ring = custom.shape.slice();
    let f = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
    if (d3.geoArea(f) > 2 * Math.PI) f.geometry.coordinates = [ring.reverse()];
    return f;
  }
  function areaGroups(c, info, place) {
    if (!MUNI) return null;
    if (place._groups && place._groups.lang === lang) return place._groups.list;
    const split = place.split || {};
    const munis = MUNI.filter((f) => f.id.slice(0, 2) === info.code);
    const byKey = new Map();
    const add = (key, make, sp, i) => {
      if (!byKey.has(key)) byKey.set(key, { key, spots: [], ...make() });
      byKey.get(key).spots.push({ s: sp, i });
    };
    (place.spots || []).forEach((sp, i) => {
      const custom = (split.custom || []).find((g) => (g.spots || []).includes(sp.id));
      if (custom) return add(custom.key, () => ({ name: loc(custom.name), alt: lang === "ja" ? custom.name.en : custom.name.ja, order: custom.order || "1312z", custom, shape: customShape(custom) }), sp, i);
      let f = split.assign && split.assign[sp.id] ? munis.find((m) => m.id === split.assign[sp.id]) : null;
      if (!f) f = munis.find((m) => d3.geoContains(m, [sp.lon, sp.lat]));
      if (!f) { // nearest municipality as a last resort
        let best = Infinity;
        for (const m of munis) { const d = d3.geoDistance(d3.geoCentroid(m), [sp.lon, sp.lat]); if (d < best) { best = d; f = m; } }
      }
      const n = MUNI_NAMES[f.id];
      add(areaKey(f), () => ({ name: muniName(f), alt: n ? (lang === "ja" ? n.en : n.ja) : "", order: f.id, feature: f }), sp, i);
    });
    const list = [...byKey.values()].sort((a, b) => a.order.localeCompare(b.order));
    place._groups = { lang, list };
    return list;
  }

  function areaCard(c, info, g) {
    const photos = g.spots.flatMap(({ s }) => spotPhotos(s));
    const cover = photos[0] ? coverOf(photos, null) : null;
    const pic = h("div", { class: "pic" });
    if (cover) pic.append(h("img", { src: cover.thumb || cover.src, alt: "", loading: "lazy" }));
    else pic.append(postcard(info.slug + g.key));
    return h("a", { class: "polaroid", href: `#/trips/${c.slug}/${info.slug}/${g.key}` },
      pic,
      h("div", { class: "cap" }, g.name),
      h("div", { class: "sub" }, `${t("spotsCount", g.spots.length)} · ${t("photosCount", photos.length)}`),
      h("div", { class: "open-cta" }, t("openArea"), arrowSvg("right")));
  }

  // The overview of a split place: the map links to areas, cards replace the albums.
  const LATEST_VISITS = 6;
  function splitView(c, info, place, back, mapCard, note) {
    const groups = areaGroups(c, info, place);
    const head = h("div", { class: "pref-head" }, h("h1", {}, regionName(info)), h("div", { class: "alt" }, `${regionAlt(info)} · ${groupName(c, info.group)}`));
    if (!groups) return [back, head, loading()];
    // The newest visits first, so they can be found without knowing their ward.
    const areaOf = new Map(groups.flatMap((g) => g.spots.map(({ s }) => [s.id, g.name])));
    const latest = placeMoments(place).slice(0, LATEST_VISITS);
    return [
      back, head,
      h("div", { class: "pref-layout" }, mapCard, h("div", {}, note)),
      latest.length ? h("h2", { class: "section-title" }, t("latestVisits")) : null,
      latest.length ? h("div", { class: "grid recent" }, latest.map((m) =>
        h("a", { class: "polaroid", href: momentHref(c, info.slug, m.spot.id, m.date) },
          h("div", { class: "pic" }, h("img", { src: m.photo.thumb || m.photo.src, alt: "", loading: "lazy" })),
          h("div", { class: "cap" }, loc(m.spot.name)),
          h("div", { class: "sub" }, [areaOf.get(m.spot.id), fmtShort(m.date)].filter(Boolean).join(" · "))))) : null,
      h("h2", { class: "section-title" }, t("areasPick")),
      h("div", { class: "grid area-grid" }, groups.map((g) => areaCard(c, info, g))),
      c.visited.size > 1 ? regionNav(c, info.slug) : null
    ].filter(Boolean);
  }

  // One area: its own zoomed map with dots, and only its albums.
  function areaMap(c, info, place, g) {
    const W = 600, H = 520;
    const pts = g.spots.map(({ s }) => [s.lon, s.lat]);
    const lons = pts.map((p) => p[0]), lats = pts.map((p) => p[1]), pad = 0.012;
    const box = { type: "MultiPoint", coordinates: [[Math.min(...lons) - pad, Math.min(...lats) - pad], [Math.max(...lons) + pad, Math.max(...lats) + pad]] };
    const own = g.feature ? { type: "MultiPolygon", coordinates: mainPolys(g.feature.geometry, 0.15) } : g.shape ? g.shape.geometry : null;
    const fit = own ? { type: "GeometryCollection", geometries: [own, box] } : box;
    const proj = d3.geoMercator().fitExtent([[40, 40], [W - 40, H - 40]], fit);
    const path = d3.geoPath(proj);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": g.name });
    const layer = svgEl("g", { class: "zoom-layer" });
    svg.append(layer);
    for (const [code, f] of Object.entries(c.features)) {
      const other = c.byCode[code];
      layer.append(svgEl("path", { d: path(f), class: "pref context", "data-name": other ? regionName(other) : "" }));
    }
    for (const f of MUNI) {
      if (f.id.slice(0, 2) !== info.code) continue;
      const mine = g.feature && f.id === g.feature.id;
      layer.append(svgEl("path", { d: path(f), class: "muni" + (mine ? " visited" : " area-context"), "data-name": muniName(f) }));
    }
    if (g.shape) layer.append(svgEl("path", { d: path(g.shape), class: "muni visited custom-area", "data-name": g.name }));
    addLandmarks(svg, info.slug, proj, W, H, (lm) => g.spots.some(({ s }) => s.id === lm.spot), (lm) => {
      const hit = g.spots.find(({ s }) => s.id === lm.spot);
      return () => document.getElementById(`spot-${hit.i}`)?.scrollIntoView({ behavior: "smooth" });
    });
    g.spots.forEach(({ s, i }) => {
      const [x, y] = proj([s.lon, s.lat]);
      const pin = svgEl("g", { class: "pin", tabindex: "0", role: "link", "aria-label": loc(s.name), "data-x": x, "data-y": y });
      pin.append(svgEl("circle", { cx: x, cy: y, r: 11, "data-name": loc(s.name) }));
      const label = svgEl("text", { x: x + 17, y: y + 10 });
      label.textContent = loc(s.name);
      pin.append(label);
      const jump = () => document.getElementById(`spot-${i}`)?.scrollIntoView({ behavior: "smooth" });
      pin.addEventListener("click", jump);
      pin.addEventListener("keydown", (e) => { if (e.key === "Enter") jump(); });
      svg.append(pin);
    });
    enableZoom(svg, layer, W, H, `${c.slug}/${info.slug}/${g.key}`);
    if (document.fonts) document.fonts.ready.then(() => placeLabels(svg, W, H));
    return svg;
  }

  function areaView(c, slug, key) {
    const info = c.R[slug];
    const place = c.visited.get(slug);
    if (!info || !place) return [backLink(`#/trips/${c.slug}`, countryName(c)), h("p", {}, t("notFound"))];
    const back = backLink(`#/trips/${c.slug}/${slug}`, regionName(info));
    if (!c.features) { loadMap(c); return [back, loading()]; }
    if (!MUNI) { loadMuni(); return [back, loading()]; }
    const groups = areaGroups(c, info, place);
    const gi = groups.findIndex((g) => g.key === key);
    if (gi < 0) return [back, h("p", {}, t("notFound"))];
    const g = groups[gi];

    const mapCard = h("div", { class: "map-card solo" });
    const svg = areaMap(c, info, place, g);
    mapCard.append(svg);
    attachTip(mapCard, svg);
    const zbtn = (label, text, fn) => h("button", { type: "button", "aria-label": label, title: label, onclick: fn }, text);
    mapCard.append(h("div", { class: "zoom-ctrl" },
      zbtn(t("zoomInBtn"), "+", () => svg.zoomApi.by(2)),
      zbtn(t("zoomOutBtn"), "−", () => svg.zoomApi.by(0.5)),
      zbtn(t("zoomReset"), "⟲", () => svg.zoomApi.reset())));
    mapCard.append(h("p", { class: "map-hint tap" }, t("pinsHint")));
    mapCard.append(h("p", { class: "map-hint" }, t("zoomHint")));

    const prev = groups[(gi - 1 + groups.length) % groups.length], next = groups[(gi + 1) % groups.length];
    const nav = groups.length > 1 ? h("nav", { class: "pref-nav" },
      prev === next ? h("span") : h("a", { href: `#/trips/${c.slug}/${slug}/${prev.key}`, class: "prev" }, arrowSvg("left"), h("span", {}, prev.name)),
      h("a", { href: `#/trips/${c.slug}/${slug}/${next.key}`, class: "next" }, h("span", {}, next.name), arrowSvg("right"))) : null;

    const photos = g.spots.reduce((n, { s }) => n + spotPhotos(s).length, 0);
    return [
      back,
      h("div", { class: "pref-head" }, h("h1", {}, g.name),
        h("div", { class: "alt" }, [g.alt, regionName(info)].filter(Boolean).join(" · "))),
      h("div", { class: "area-stats" }, `${t("spotsCount", g.spots.length)} · ${t("photosCount", photos)}`),
      mapCard,
      h("h2", { class: "section-title" }, t("spots")),
      ...g.spots.map(({ s, i }) => spotSection(s, i, slug + i)),
      nav
    ].filter(Boolean);
  }

  // Previous / next visited region in the same country.
  function regionNav(c, slug) {
    const order = c.regions.map((r) => r[1]).filter((s) => c.visited.has(s));
    const i = order.indexOf(slug);
    const prev = order[(i - 1 + order.length) % order.length], next = order[(i + 1) % order.length];
    return h("nav", { class: "pref-nav" },
      // With only two regions, "previous" and "next" are the same one: show it once.
      prev === next ? h("span") : h("a", { href: `#/trips/${c.slug}/${prev}`, class: "prev" }, arrowSvg("left"), h("span", {}, regionName(c.R[prev]))),
      h("a", { href: `#/trips/${c.slug}/${next}`, class: "next" }, h("span", {}, regionName(c.R[next])), arrowSvg("right")));
  }

  // One place's album: its photos grouped by visit date. Long albums show the
  // first ALBUM_PREVIEW cards and a "See all" button.
  const ALBUM_PREVIEW = 6;
  function spotSection(s, i, seed) {

          // One flat list of shots per spot, so the lightbox pages through everything;
          // each card remembers where its first shot starts in that list.
          const items = spotItems(s);
          const all = [], start = new Map();
          for (const it of items) { start.set(it, all.length); all.push(...shotsOf(it)); }
          const card = (it) => {
            const first = shotsOf(it)[0], n = it.shots ? it.shots.length : 1;
            return h("button", { class: "polaroid" + (n > 1 ? " stack" : ""), type: "button", onclick: () => openLightbox(all, start.get(it)) },
              h("div", { class: "pic" },
                h("img", { src: first.thumb || first.src, alt: loc(it.caption) || loc(s.name), loading: "lazy" }),
                n > 1 ? h("span", { class: "stack-badge", "aria-label": t("photosCount", n) }, `×${n}`) : null),
              it.caption ? h("div", { class: "cap" }, loc(it.caption)) : null,
              it.credit ? h("div", { class: "sub" }, `📷 ${it.credit.author}`) : null);
          };
          const loose = items.filter((p) => !p.date);
          const blocks = [];
          if (loose.length) blocks.push(h("div", { class: "grid" }, loose.map(card)));
          for (const v of spotVisits(s)) {
            const vp = items.filter((p) => p.date === v.date);
            const count = vp.reduce((n, p) => n + (p.shots ? p.shots.length : 1), 0);
            blocks.push(h("div", { class: "visit", "data-date": v.date },
              h("h4", {}, fmtDate(v.date), count ? h("small", {}, t("photosCount", count)) : null),
              loc(v.note) ? h("p", { class: "visit-note" }, loc(v.note)) : null,
              vp.length ? h("div", { class: "grid" }, vp.map(card)) : null));
          }
          if (!blocks.length) blocks.push(h("div", { class: "grid" }, h("div", { class: "polaroid" },
            h("div", { class: "pic" }, postcard(seed)),
            h("div", { class: "cap" }, loc(s.name)),
            h("div", { class: "sub" }, t("photoSoon")))));
          let shown = 0, hidden = 0;
          for (const b of blocks) {
            const cards = [...b.querySelectorAll(".polaroid")];
            let extra = 0;
            for (const el of cards) { if (shown >= ALBUM_PREVIEW) { el.classList.add("extra"); extra++; hidden++; } else shown++; }
            if (cards.length && extra === cards.length) b.classList.add("extra");
          }
          const sec = h("section", { class: "spot collapsed", id: `spot-${i}`, "data-spot": s.id },
            h("h3", {}, loc(s.name), s.name && lang !== "ja" && s.name.ja ? h("small", {}, s.name.ja) : null),
            ...blocks);
          if (hidden) {
            const total = spotPhotos(s).length;
            const more = h("button", { type: "button", class: "see-all" }, t("seeAll", total));
            more.addEventListener("click", () => {
              const open = sec.classList.toggle("collapsed") === false;
              more.textContent = open ? t("showLess") : t("seeAll", total);
              if (!open) sec.scrollIntoView({ behavior: "smooth", block: "start" });
            });
            sec.append(more);
          }
          return sec;
  }

  function regionView(c, slug) {
    const info = c.R[slug];
    const place = c.visited.get(slug);
    const back = backLink(`#/trips/${c.slug}`, countryName(c));
    if (!info || !place) return [back, h("p", {}, t("notFound"))];
    if (!c.features) { loadMap(c); return [back, loading()]; }
    if (c.municipalities && !MUNI) loadMuni();

    const mapCard = h("div", { class: "map-card" + (window.Landmarks && window.Landmarks.LANDMARKS[slug] ? " big" : "") });
    if (place.zoom) {
      const key = `${c.slug}/${slug}`;
      const cur = zoomState[key] === "all" ? "all" : "zoom";
      const btn = (mode, label) => h("button", {
        type: "button", "aria-pressed": String(cur === mode),
        onclick: () => { zoomState[key] = mode; delete zoomView[key]; render(); }
      }, label);
      mapCard.append(h("div", { class: "zoom-toggle", role: "group" },
        btn("zoom", loc(place.zoomLabel) || t("zoomIn")), btn("all", t("viewAll"))));
    }
    const svg = regionMap(c, info, place);
    mapCard.append(svg);
    attachTip(mapCard, svg);
    const zbtn = (label, text, fn) => h("button", { type: "button", "aria-label": label, title: label, onclick: fn }, text);
    mapCard.append(h("div", { class: "zoom-ctrl" },
      zbtn(t("zoomInBtn"), "+", () => svg.zoomApi.by(2)),
      zbtn(t("zoomOutBtn"), "−", () => svg.zoomApi.by(0.5)),
      zbtn(t("zoomReset"), "⟲", () => svg.zoomApi.reset())));
    if (place.split) mapCard.append(h("p", { class: "map-hint tap" }, t("areasMapHint")));
    else if ((place.spots || []).length) mapCard.append(h("p", { class: "map-hint tap" }, t("pinsHint")));
    mapCard.append(h("p", { class: "map-hint" }, t("zoomHint")));

    const noteText = loc(place.note);
    const note = h("div", { class: "note" },
      h("h2", {}, `✎ ${t("notes")}`),
      noteText ? noteText.split(/\n+/).map((para) => h("p", {}, para)) : h("p", { class: "muted" }, t("noNote")));

    const spots = place.spots || [];
    if (place.split) return splitView(c, info, place, back, mapCard, note);
    const spotSections = spots.length
      ? spots.map((sp, i) => spotSection(sp, i, slug + i))
      : [h("p", { class: "muted" }, t("noSpots"))];

    return [
      back,
      h("div", { class: "pref-head" }, h("h1", {}, regionName(info)), h("div", { class: "alt" }, `${regionAlt(info)} · ${groupName(c, info.group)}`)),
      h("div", { class: "pref-layout" }, mapCard, h("div", {}, note, areaChips(c, info, place))),
      h("h2", { class: "section-title" }, t("spots")),
      ...spotSections,
      c.visited.size > 1 ? regionNav(c, slug) : null
    ].filter(Boolean);
  }

  // ---------- lightbox ----------
  const lb = h("div", { class: "lightbox", role: "dialog", "aria-modal": "true" });
  const lbImg = h("img", { alt: "", draggable: "false" });
  const lbCap = h("p");
  const lbCredit = h("a", { class: "lb-credit", target: "_blank", rel: "noopener" });
  const lbClose = h("button", { type: "button", class: "lb-close", "aria-label": "Close" }, "×");
  const lbPrev = h("button", { type: "button", class: "lb-nav prev" }, arrowSvg("left"));
  const lbNext = h("button", { type: "button", class: "lb-nav next" }, arrowSvg("right"));
  const lbCount = h("span", { class: "lb-count" });
  lb.append(lbClose, lbPrev, lbNext, lbImg, lbCap, lbCount, lbCredit);
  document.body.append(lb);
  let lbList = [], lbIndex = 0;
  // Opening the viewer adds a history entry, so the phone's back button closes the photo
  // instead of leaving the page. Closing it any other way takes that entry back out.
  let lbEntry = false;
  const closeLb = () => {
    if (!lb.classList.contains("open")) return;
    lb.classList.remove("open"); lbImg.src = ""; resetZoom();
    if (lbEntry) { lbEntry = false; history.back(); }
  };
  window.addEventListener("popstate", () => { if (lb.classList.contains("open")) { lbEntry = false; closeLb(); } });

  // Zoom inside the viewer. Mouse: wheel or double-click to zoom, drag to move.
  // Touch: pinch to zoom, drag to move, double-tap to reset. Keys: + - 0.
  // The photo is scaled from its top-left corner and kept from sliding past its own frame.
  const LB_MAX = 6;
  const zm = { k: 1, x: 0, y: 0 };
  function applyZoom() {
    const w = lbImg.offsetWidth, hgt = lbImg.offsetHeight;
    zm.k = Math.min(LB_MAX, Math.max(1, zm.k));
    if (zm.k === 1) { zm.x = 0; zm.y = 0; }
    zm.x = Math.min(0, Math.max(w * (1 - zm.k), zm.x));
    zm.y = Math.min(0, Math.max(hgt * (1 - zm.k), zm.y));
    lbImg.style.transform = zm.k === 1 ? "" : `translate(${zm.x}px, ${zm.y}px) scale(${zm.k})`;
    lb.classList.toggle("zoomed", zm.k > 1);
  }
  function resetZoom() { zm.k = 1; applyZoom(); }
  function zoomAt(factor, cx, cy) {
    const r = lbImg.getBoundingClientRect(); // already includes the current transform
    const left = r.left - zm.x, top = r.top - zm.y;
    if (cx == null) { cx = left + lbImg.offsetWidth / 2; cy = top + lbImg.offsetHeight / 2; }
    const k = Math.min(LB_MAX, Math.max(1, zm.k * factor));
    const u = (cx - left - zm.x) / zm.k, v = (cy - top - zm.y) / zm.k;
    zm.x = cx - left - u * k; zm.y = cy - top - v * k; zm.k = k;
    applyZoom();
  }
  lbImg.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY);
  }, { passive: false });
  lbImg.addEventListener("dblclick", (e) => {
    if (zm.k > 1) resetZoom(); else zoomAt(2.5, e.clientX, e.clientY);
  });
  // Drag and pinch with pointer events (mouse, pen and fingers alike).
  const ptrs = new Map();
  let pinch = null, lastTap = 0;
  lbImg.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lbImg.setPointerCapture(e.pointerId);
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    if (e.pointerType === "touch" && ptrs.size === 1) {
      const now = Date.now();
      if (now - lastTap < 300) { if (zm.k > 1) resetZoom(); else zoomAt(2.5, e.clientX, e.clientY); }
      lastTap = now;
    }
  });
  lbImg.addEventListener("pointermove", (e) => {
    const prev = ptrs.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    ptrs.set(e.pointerId, cur);
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.d > 0) zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.d = d;
    } else if (ptrs.size === 1 && zm.k > 1) {
      zm.x += cur.x - prev.x; zm.y += cur.y - prev.y;
      applyZoom();
    }
  });
  const endPtr = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
  lbImg.addEventListener("pointerup", endPtr);
  lbImg.addEventListener("pointercancel", endPtr);
  window.addEventListener("resize", () => { if (zm.k > 1) applyZoom(); });
  const step = (d) => { if (lbList.length > 1) showLb((lbIndex + d + lbList.length) % lbList.length); };
  lbPrev.addEventListener("click", () => step(-1));
  lbNext.addEventListener("click", () => step(1));
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target === lbClose) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "+" || e.key === "=") zoomAt(1.5);
    else if (e.key === "-") zoomAt(1 / 1.5);
    else if (e.key === "0") resetZoom();
  });
  // Swipe left/right on phones.
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches.length === 1 && zm.k === 1 ? e.touches[0].clientX : null; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX == null || zm.k > 1 || e.touches.length) { touchX = null; return; }
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    touchX = null;
  });
  function showLb(i) {
    lbIndex = i;
    resetZoom();
    const ph = lbList[i];
    lbImg.src = ph.src;
    lbImg.alt = loc(ph.caption);
    lbCap.textContent = [loc(ph.caption), ph.of ? `${ph.shot}/${ph.of}` : "", ph.date ? fmtDate(ph.date) : ""].filter(Boolean).join(" · ");
    const multi = lbList.length > 1;
    lbPrev.hidden = lbNext.hidden = lbCount.hidden = !multi;
    lbPrev.setAttribute("aria-label", t("photoPrev"));
    lbNext.setAttribute("aria-label", t("photoNext"));
    lbCount.textContent = `${i + 1} / ${lbList.length}`;
    const c = ph.credit;
    lbCredit.hidden = !c;
    if (c) { lbCredit.textContent = `📷 ${c.author} · ${c.license}`; lbCredit.href = c.url; }
  }
  function openLightbox(list, i) {
    lbList = list; showLb(Math.max(0, i));
    if (!lb.classList.contains("open") && !lbEntry) { history.pushState({ lightbox: true }, ""); lbEntry = true; }
    lb.classList.add("open");
  }

  // ---------- food journal ----------
  let FOOD = null, foodLoading = null, foodCat = "all";
  function loadFood() {
    if (!foodLoading) {
      foodLoading = fetch("data/food.json")
        .then((r) => r.json())
        .then((d) => { FOOD = d; render(); })
        .catch((e) => {
          console.error(e);
          FOOD = { categories: [], entries: [] };
          render();
        });
    }
  }

  const pinSvg = () => {
    const el = document.createElementNS(NS, "svg");
    el.setAttribute("viewBox", "0 0 24 24"); el.setAttribute("aria-hidden", "true"); el.setAttribute("class", "ico");
    el.innerHTML = '<path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" fill="currentColor"/>';
    return el;
  };
  const extSvg = () => {
    const el = document.createElementNS(NS, "svg");
    el.setAttribute("viewBox", "0 0 24 24"); el.setAttribute("aria-hidden", "true"); el.setAttribute("class", "ico");
    el.innerHTML = '<path d="M14 4h6v6M20 4l-9 9M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    return el;
  };

  function foodEntryCard(entry, catMap, inCollection) {
    const rawPhotos = (entry.photos || []).flatMap(shotsOf).map((p) => ({
      ...p,
      date: p.date || entry.date,
      caption: p.caption || entry.dish || entry.shop
    }));
    const first = rawPhotos[0];
    const n = rawPhotos.length;

    const polaroid = first
      ? h("button", {
          class: "polaroid" + (n > 1 ? " stack" : ""),
          type: "button",
          onclick: () => openLightbox(rawPhotos, 0)
        },
        h("div", { class: "pic" },
          h("img", { src: first.thumb || first.src, alt: loc(entry.dish) || loc(entry.shop), loading: "lazy" }),
          n > 1 ? h("span", { class: "stack-badge", "aria-label": t("photosCount", n) }, `×${n}`) : null),
        h("div", { class: "cap" }, loc(entry.dish) || loc(first.caption) || loc(entry.shop)))
      : h("div", { class: "polaroid" },
        h("div", { class: "pic" }, postcard(entry.id || loc(entry.shop))),
        h("div", { class: "cap" }, loc(entry.dish) || loc(entry.shop)));

    const catInfo = catMap[entry.category];
    const kicker = [catInfo && loc(catInfo.name), loc(entry.style)].filter(Boolean).join(" · ");

    const metaBits = [
      loc(entry.area) ? h("span", { class: "food-area" }, pinSvg(), loc(entry.area)) : null,
      entry.date ? h("span", { class: "food-date" }, /^\d{4}-\d{2}-\d{2}$/.test(entry.date) ? fmtDate(entry.date) : entry.date) : null,
      entry.mapsUrl ? h("a", {
        class: "food-maps",
        href: entry.mapsUrl,
        target: "_blank",
        rel: "noopener noreferrer"
      }, t("foodMaps"), extSvg()) : null
    ].filter(Boolean);
    const coll = !inCollection && entry.collection ? (FOOD.collections || []).find((c) => c.id === entry.collection) : null;
    if (coll) metaBits.push(h("a", { class: "food-maps", href: `#/food/${coll.id}` }, loc(coll.name), arrowSvg("right")));

    const tasting = loc(entry.tastingNote);
    const placeNote = loc(entry.placeNote);
    const perks = (entry.perks || []).map((p) => loc(p)).filter(Boolean);

    const details = h("div", { class: "food-card note" },
      kicker ? h("div", { class: "kicker" }, kicker) : null,
      h("h2", {}, loc(entry.shop)),
      metaBits.length ? h("div", { class: "food-meta" }, metaBits) : null,
      tasting ? tasting.split(/\n+/).map((para) => h("p", {}, para)) : null,
      placeNote ? placeNote.split(/\n+/).map((para) => h("p", { class: "aside" }, para)) : null,
      perks.length ? h("ul", { class: "plus-list" }, perks.map((txt) => h("li", {}, txt))) : null
    );

    return h("article", { class: "food-entry", id: entry.id ? `food-${entry.id}` : null },
      h("div", { class: "food-photo" }, polaroid),
      details);
  }

  // ---------- food collections (e.g. every shop on Tokyo Ramen Street) ----------
  // A collection is a set of food entries that share "collection": "<id>". Its page is a
  // stamp card (one stamp per shop, in the order I ate there) followed by the entries.
  const collectionEntries = (coll) => (FOOD.entries || []).filter((e) => e.collection === coll.id)
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  function collectionBanner(coll) {
    const entries = collectionEntries(coll);
    const cover = (coll.boards || [])[0] || ((entries[0] || {}).photos || []).flatMap(shotsOf)[0];
    return h("a", { class: "coll-banner", href: `#/food/${coll.id}` },
      cover ? h("img", { src: cover.thumb || cover.src, alt: "", loading: "lazy" }) : null,
      h("div", { class: "coll-banner-text" },
        h("div", { class: "kicker" }, t("collKicker")),
        h("h2", {}, loc(coll.name)),
        h("p", {}, t("collCount", entries.length), coll.complete ? h("span", { class: "coll-done" }, `✓ ${t("collComplete")}`) : null)),
      h("span", { class: "coll-go" }, t("collOpen"), arrowSvg("right")));
  }

  function collectionView(coll, catMap) {
    const entries = collectionEntries(coll);
    const boards = (coll.boards || []).map((p) => ({ ...p }));
    // Stamps follow the street's own shop board: "slot" is the shop's number on that board, so a
    // visiting shop that later takes over a slot gets the same number. Entries below stay in date order.
    const bySlot = entries.map((e, i) => ({ e, no: e.slot || i + 1 }))
      .sort((a, b) => a.no - b.no || (a.e.date || "").localeCompare(b.e.date || ""));
    const stamps = bySlot.map(({ e, no }) => {
      const first = (e.photos || []).flatMap(shotsOf)[0];
      return h("a", { class: "stamp", href: `#food-${e.id}`, onclick: (ev) => {
        ev.preventDefault();
        document.getElementById(`food-${e.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      } },
        h("div", { class: "stamp-ring" },
          first ? h("img", { src: first.thumb || first.src, alt: "", loading: "lazy" }) : null,
          h("span", { class: "stamp-no" }, String(no))),
        h("div", { class: "stamp-name" }, loc(e.shop)),
        h("div", { class: "stamp-sub" }, [loc(e.style), /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") ? fmtDate(e.date) : e.date].filter(Boolean).join(" · ")));
    });
    const board = boards.length ? h("div", { class: "coll-board" },
      h("button", { class: "polaroid" + (boards.length > 1 ? " stack" : ""), type: "button", onclick: () => openLightbox(boards, 0) },
        h("div", { class: "pic" },
          h("img", { src: boards[0].thumb || boards[0].src, alt: loc(boards[0].caption) || "", loading: "lazy" }),
          boards.length > 1 ? h("span", { class: "stack-badge", "aria-label": t("photosCount", boards.length) }, `×${boards.length}`) : null),
        h("div", { class: "cap" }, loc(boards[0].caption)))) : null;
    return [
      backLink("#/food", t("foodTitle")),
      h("section", { class: "hero" },
        h("div", { class: "kicker" }, [t("collKicker"), loc(coll.place)].filter(Boolean).join(" · ")),
        h("h1", {}, loc(coll.name)),
        loc(coll.note) ? h("p", {}, loc(coll.note)) : null),
      h("div", { class: "stamp-card" },
        h("div", { class: "stamp-head" },
          h("strong", {}, t("collCount", entries.length)),
          coll.complete ? h("span", { class: "coll-done" }, `✓ ${t("collComplete")}`) : null,
          loc(coll.detail) ? h("small", {}, loc(coll.detail)) : null),
        h("div", { class: "stamp-grid" }, stamps),
        h("p", { class: "map-hint tap" }, t("collHint"))),
      board,
      h("h2", { class: "section-title" }, t("collBowls")),
      h("div", { class: "food-list" }, entries.map((e) => foodEntryCard(e, catMap, true)))
    ].filter(Boolean);
  }

  function foodView(routeCat) {
    const hero = h("section", { class: "hero" }, h("h1", {}, t("foodTitle")), h("p", {}, t("foodSubtitle")));
    if (!FOOD) {
      loadFood();
      return [hero, h("p", { class: "muted", style: "text-align:center" }, t("foodLoading"))];
    }

    const cats = FOOD.categories || [];
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c]));
    const openColl = (FOOD.collections || []).find((c) => c.id === routeCat);
    if (openColl) return collectionView(openColl, catMap);
    if (routeCat && catMap[routeCat]) foodCat = routeCat;
    if (foodCat !== "all" && !catMap[foodCat]) foodCat = "all";

    const entries = (FOOD.entries || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const totalPhotos = entries.reduce((n, e) => n + (e.photos || []).flatMap(shotsOf).length, 0);

    const filterBtn = (id, label, count) => h("button", {
      type: "button",
      class: "filter-pill",
      "aria-pressed": String(foodCat === id),
      onclick: () => {
        foodCat = id;
        const target = id === "all" ? "#/food" : `#/food/${id}`;
        if (location.hash !== target) history.replaceState(null, "", target);
        render();
      }
    }, label, count != null ? h("span", { class: "pill-count" }, count) : null);

    const filterBar = h("div", { class: "food-filters", role: "group", "aria-label": t("foodTitle") },
      filterBtn("all", t("foodAll"), entries.length),
      ...cats.map((c) => [c, entries.filter((e) => e.category === c.id).length]).filter(([, n]) => n).map(([c, n]) => filterBtn(c.id, loc(c.name), n))
    );

    const shown = foodCat === "all" ? entries : entries.filter((e) => e.category === foodCat);
    const list = shown.length
      ? h("div", { class: "food-list" }, shown.map((e) => foodEntryCard(e, catMap)))
      : h("p", { class: "muted", style: "text-align:center;margin-top:24px" }, t("foodEmpty"));

    return [
      hero,
      h("p", { class: "stats" }, t("foodStats", entries.length, totalPhotos)),
      filterBar,
      ...(FOOD.collections || []).filter((c) => foodCat === "all" || collectionEntries(c).some((e) => e.category === foodCat)).map(collectionBanner),
      list
    ];
  }

  // ---------- events & seasons ----------
  let EVENTS = null, eventsLoading = null, eventsCat = "all";
  function loadEvents() {
    if (!eventsLoading) {
      eventsLoading = fetch("data/events.json")
        .then((r) => r.json())
        .then((d) => { EVENTS = d; render(); })
        .catch((e) => {
          console.error(e);
          EVENTS = { categories: [], entries: [] };
          render();
        });
    }
  }

  function eventEntryCard(entry, catMap) {
    const rawPhotos = (entry.photos || []).flatMap(shotsOf).map((p) => ({
      ...p,
      date: p.date || entry.date,
      caption: p.caption || entry.title
    }));
    const first = rawPhotos[0];
    const n = rawPhotos.length;

    const polaroid = first
      ? h("button", {
          class: "polaroid" + (n > 1 ? " stack" : ""),
          type: "button",
          onclick: () => openLightbox(rawPhotos, 0)
        },
        h("div", { class: "pic" },
          h("img", { src: first.thumb || first.src, alt: loc(entry.title), loading: "lazy" }),
          n > 1 ? h("span", { class: "stack-badge", "aria-label": t("photosCount", n) }, `×${n}`) : null),
        h("div", { class: "cap" }, loc(first.caption) || loc(entry.title)))
      : h("div", { class: "polaroid" },
        h("div", { class: "pic" }, postcard(entry.id || loc(entry.title))),
        h("div", { class: "cap" }, loc(entry.title)));

    const catInfo = catMap[entry.category];
    const kicker = [catInfo && loc(catInfo.name), loc(entry.tag)].filter(Boolean).join(" · ");

    const metaBits = [
      loc(entry.place) ? h("span", { class: "food-area" }, pinSvg(), loc(entry.place)) : null,
      entry.date ? h("span", { class: "food-date" }, /^\d{4}-\d{2}-\d{2}$/.test(entry.date) ? fmtDate(entry.date) : entry.date) : null,
      entry.mapsUrl ? h("a", {
        class: "food-maps",
        href: entry.mapsUrl,
        target: "_blank",
        rel: "noopener noreferrer"
      }, t("foodMaps"), extSvg()) : null
    ].filter(Boolean);

    const noteText = loc(entry.note);
    const highlights = (entry.highlights || []).map((x) => loc(x)).filter(Boolean);

    const details = h("div", { class: "food-card event-card note" },
      kicker ? h("div", { class: "kicker" }, kicker) : null,
      h("h2", {}, loc(entry.title)),
      metaBits.length ? h("div", { class: "food-meta" }, metaBits) : null,
      noteText ? noteText.split(/\n+/).map((para) => h("p", {}, para)) : null,
      highlights.length ? h("ul", { class: "plus-list stars" }, highlights.map((txt) => h("li", {}, txt))) : null
    );

    return h("article", { class: "food-entry event-entry", id: entry.id ? `event-${entry.id}` : null },
      h("div", { class: "food-photo" }, polaroid),
      details);
  }

  function eventsView(routeCat) {
    const hero = h("section", { class: "hero" }, h("h1", {}, t("eventsTitle")), h("p", {}, t("eventsSubtitle")));
    if (!EVENTS) {
      loadEvents();
      return [hero, h("p", { class: "muted", style: "text-align:center" }, t("eventsLoading"))];
    }

    const cats = EVENTS.categories || [];
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c]));
    if (routeCat && catMap[routeCat]) eventsCat = routeCat;
    if (eventsCat !== "all" && !catMap[eventsCat]) eventsCat = "all";

    const entries = (EVENTS.entries || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const totalPhotos = entries.reduce((n, e) => n + (e.photos || []).flatMap(shotsOf).length, 0);

    const filterBtn = (id, label, count) => h("button", {
      type: "button",
      class: "filter-pill",
      "aria-pressed": String(eventsCat === id),
      onclick: () => {
        eventsCat = id;
        const target = id === "all" ? "#/events" : `#/events/${id}`;
        if (location.hash !== target) history.replaceState(null, "", target);
        render();
      }
    }, label, count != null ? h("span", { class: "pill-count" }, count) : null);

    const filterBar = h("div", { class: "food-filters", role: "group", "aria-label": t("eventsTitle") },
      filterBtn("all", t("eventsAll"), entries.length),
      ...cats.map((c) => [c, entries.filter((e) => e.category === c.id).length]).filter(([, n]) => n).map(([c, n]) => filterBtn(c.id, loc(c.name), n))
    );

    const shown = eventsCat === "all" ? entries : entries.filter((e) => e.category === eventsCat);
    const groups = [];
    if (shown.length) {
      const byYear = new Map();
      for (const e of shown) {
        const y = (e.date || "").slice(0, 4) || "—";
        if (!byYear.has(y)) byYear.set(y, []);
        byYear.get(y).push(e);
      }
      for (const [year, list] of byYear) {
        groups.push(h("section", { class: "event-year" },
          h("h2", { class: "year-heading" }, h("span", {}, year)),
          h("div", { class: "food-list" }, list.map((e) => eventEntryCard(e, catMap)))));
      }
    } else {
      groups.push(h("p", { class: "muted", style: "text-align:center;margin-top:24px" }, t("eventsEmpty")));
    }

    return [
      hero,
      h("p", { class: "stats" }, t("eventsStats", entries.length, totalPhotos)),
      filterBar,
      ...groups
    ];
  }

  // ---------- music ----------
  let MUSIC = null, musicLoading = null, musicMood = "all", statsPeriod = "all", statsView = 0, statsCountry = 0;
  function loadMusic() {
    if (!musicLoading) {
      const stats = fetch("data/music-stats.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
      musicLoading = Promise.all([fetch("data/music.json").then((r) => r.json()), stats])
        .then(([d, st]) => { MUSIC = d; MUSIC.stats = st; render(); })
        .catch((e) => {
          console.error(e);
          MUSIC = { moods: [], onRepeat: [], playlists: [] };
          render();
        });
    }
  }

  const vinylSvg = () => {
    const el = document.createElementNS(NS, "svg");
    el.setAttribute("viewBox", "0 0 64 64"); el.setAttribute("aria-hidden", "true"); el.setAttribute("class", "vinyl");
    el.innerHTML =
      '<circle cx="32" cy="32" r="30" fill="#2a221d"/>' +
      '<circle cx="32" cy="32" r="24" fill="none" stroke="#463932" stroke-width="1"/>' +
      '<circle cx="32" cy="32" r="19" fill="none" stroke="#463932" stroke-width="1"/>' +
      '<circle cx="32" cy="32" r="11" fill="var(--accent)"/>' +
      '<circle cx="32" cy="32" r="3" fill="var(--card)"/>';
    return el;
  };

  function listenLinks(item) {
    const links = [
      item.spotifyUrl ? h("a", { class: "music-link", href: item.spotifyUrl, target: "_blank", rel: "noopener noreferrer" }, "Spotify", extSvg()) : null,
      item.youtubeUrl ? h("a", { class: "music-link", href: item.youtubeUrl, target: "_blank", rel: "noopener noreferrer" }, "YouTube", extSvg()) : null,
      item.appleUrl ? h("a", { class: "music-link", href: item.appleUrl, target: "_blank", rel: "noopener noreferrer" }, "Apple Music", extSvg()) : null
    ].filter(Boolean);
    return links;
  }

  function trackCard(tr) {
    const links = listenLinks(tr);
    return h("article", { class: "track-card note" },
      h("div", { class: "track-top" },
        vinylSvg(),
        h("div", { class: "track-info" },
          h("h3", {}, tr.title),
          h("div", { class: "track-artist" }, tr.artist),
          (tr.plays || loc(tr.tag)) ? h("div", { class: "kicker" }, tr.plays ? t("musicPlays", tr.plays) : loc(tr.tag)) : null)),
      loc(tr.note) ? h("p", { class: "track-note" }, loc(tr.note)) : null,
      links.length ? h("div", { class: "music-actions" }, links) : null);
  }

  function cassetteCard(pl, moodMap) {
    const moodInfo = moodMap[pl.mood];
    const links = listenLinks(pl);
    const tracks = pl.tracks || [];
    const embedBox = h("div", { class: "embed-box", hidden: true });
    let embedBtn = null;
    if (pl.embedUrl) {
      embedBtn = h("button", {
        type: "button",
        class: "music-link preview-btn",
        onclick: () => {
          const open = embedBox.hidden;
          embedBox.hidden = !open;
          embedBtn.textContent = open ? t("musicPreviewHide") : t("musicPreviewShow");
          if (open && !embedBox.firstChild) {
            embedBox.append(h("iframe", {
              src: pl.embedUrl,
              loading: "lazy",
              allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
              title: loc(pl.title)
            }));
          }
        }
      }, t("musicPreviewShow"));
    }

    return h("article", { class: `cassette-card tape-${pl.color || "terracotta"}` },
      h("div", { class: "cassette-stripe" },
        h("span", { class: "tape-reels", "aria-hidden": "true" }, h("i"), h("i")),
        moodInfo ? h("span", { class: "tape-mood" }, loc(moodInfo.name)) : null),
      h("div", { class: "cassette-body" },
        h("h3", {}, loc(pl.title)),
        loc(pl.note) ? h("p", { class: "cassette-note" }, loc(pl.note)) : null,
        tracks.length ? h("ol", { class: "tape-tracks" },
          tracks.map((tr) => h("li", {},
            h("strong", {}, tr.title),
            tr.artist ? h("span", {}, ` — ${tr.artist}`) : null))) : null,
        (links.length || embedBtn) ? h("div", { class: "music-actions" }, ...links, embedBtn) : null,
        pl.embedUrl ? embedBox : null));
  }

  // Small inline flags (emoji flags do not render on Windows).
  const FLAGS = {
    peru: '<rect width="3" height="2" fill="#d91023"/><rect x="1" width="1" height="2" fill="#fff"/>',
    japan: '<rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r=".6" fill="#bc002d"/>'
  };
  function flagSvg(id) {
    if (!FLAGS[id]) return null;
    const el = document.createElementNS(NS, "svg");
    el.setAttribute("viewBox", "0 0 3 2"); el.setAttribute("aria-hidden", "true"); el.setAttribute("class", "flag");
    el.innerHTML = FLAGS[id];
    return el;
  }

  // Listening history: rankings only (no play counts), built by inbox/music/scripts/export_site.py.
  function statsSection(st, songList) {
    const periods = [{ id: "all", label: t("musicAll"), songs: st.topSongs || [], artists: st.topArtists || [] }]
      .concat((st.years || []).map((y) => ({ id: y.year, label: y.year, songs: y.songs || [], artists: y.artists || [] })));
    if (!periods.some((x) => x.id === statsPeriod)) statsPeriod = "all";
    const artistList = (items) => h("ol", { class: "rank-list" }, items.map((a) =>
      h("li", {}, h("div", {}, h("span", { class: "rank-title" }, a.artist)))));
    const column = (title, list) => h("div", { class: "stats-col" }, h("h3", { class: "stats-sub" }, title), list);
    const pair = (a, b) => h("div", { class: "stats-pair" }, a, b);
    // On phones a two-column pair shows one column at a time, picked with these pills.
    // Desktop never shows the pills and keeps both columns side by side.
    function phoneSwitch(labels, get, set, target) {
      const btns = labels.map((label, i) => h("button", {
        type: "button", class: "filter-pill", "aria-pressed": "false",
        onclick: () => { set(i); apply(); }
      }, label));
      function apply() {
        btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === get())));
        const el = target();
        if (el) el.dataset.show = String(get());
      }
      const bar = h("div", { class: "food-filters stats-switch", role: "group" }, btns);
      bar.apply = apply;
      return bar;
    }

    const box = h("div", { class: "stats-period" });
    const viewSwitch = phoneSwitch([t("statsTopSongs"), t("statsTopArtists")],
      () => statsView, (i) => { statsView = i; }, () => box.firstChild);
    const bar = h("div", { class: "food-filters", role: "group", "aria-label": t("statsTitle", (st.since || "").slice(0, 4)) },
      periods.map((x) => h("button", {
        type: "button", class: "filter-pill", "data-period": x.id, "aria-pressed": "false",
        onclick: () => { statsPeriod = x.id; show(); }
      }, x.label)));
    function show() {
      const x = periods.find((y) => y.id === statsPeriod);
      const p = pair(column(t("statsTopSongs"), songList(x.songs)), column(t("statsTopArtists"), artistList(x.artists)));
      p.classList.add("stats-switched");
      box.replaceChildren(p);
      viewSwitch.apply();
      bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.period === statsPeriod)));
    }
    show();

    const country = (id) => (st.countries || []).find((c) => c.id === id);
    const peru = country("peru"), japan = country("japan");
    const countryCol = (c, name) => h("div", { class: "stats-col" },
      h("h3", { class: "stats-sub stats-country" }, flagSvg(c.id), name),
      h("p", { class: "stats-mini kicker" }, t("statsTopSongs")),
      songList(c.songs || []),
      (c.artists || []).length ? h("p", { class: "stats-mini kicker" }, t("statsTopArtists")) : null,
      (c.artists || []).length ? artistList(c.artists) : null);
    const countryPair = (peru && japan) ? pair(countryCol(peru, t("statsPeru")), countryCol(japan, t("statsJapan"))) : null;
    let countrySwitch = null;
    if (countryPair) {
      countryPair.classList.add("stats-switched");
      countrySwitch = phoneSwitch([[flagSvg("peru"), t("statsPeru")], [flagSvg("japan"), t("statsJapan")]],
        () => statsCountry, (i) => { statsCountry = i; }, () => countryPair);
      countrySwitch.apply();
    }

    return [
      h("h2", { class: "section-title" }, t("statsTitle", (st.since || "").slice(0, 4))),
      periods.length > 1 ? bar : null,
      viewSwitch,
      box,
      (peru || japan) ? h("h2", { class: "section-title" }, t("statsCountries")) : null,
      countrySwitch,
      countryPair || (peru ? pair(countryCol(peru, t("statsPeru"))) : japan ? pair(countryCol(japan, t("statsJapan"))) : null)
    ].flat().filter(Boolean);
  }

  function musicView(routeMood) {
    const hero = h("section", { class: "hero" }, h("h1", {}, t("musicTitle")), h("p", {}, t("musicSubtitle")));
    if (!MUSIC) {
      loadMusic();
      return [hero, h("p", { class: "muted", style: "text-align:center" }, t("musicLoading"))];
    }

    const moods = MUSIC.moods || [];
    const moodMap = Object.fromEntries(moods.map((m) => [m.id, m]));
    if (routeMood && moodMap[routeMood]) musicMood = routeMood;
    if (musicMood !== "all" && !moodMap[musicMood]) musicMood = "all";

    // One note for the whole page: where the rankings come from and when they were last refreshed.
    const updated = [MUSIC.stats && MUSIC.stats.updated, MUSIC.onRepeatPeriod && MUSIC.onRepeatPeriod.to]
      .filter(Boolean).sort().pop();
    hero.append(h("p", { class: "hero-note" }, t("musicSource"),
      updated ? h("span", { class: "hero-updated" }, t("statsUpdated", fmtDate(updated))) : null));

    const repeat = MUSIC.onRepeat || [];
    const playlists = MUSIC.playlists || [];

    const filterBtn = (id, label, count) => h("button", {
      type: "button",
      class: "filter-pill",
      "aria-pressed": String(musicMood === id),
      onclick: () => {
        musicMood = id;
        const target = id === "all" ? "#/music" : `#/music/${id}`;
        if (location.hash !== target) history.replaceState(null, "", target);
        render();
      }
    }, label, count != null ? h("span", { class: "pill-count" }, count) : null);

    const filterBar = h("div", { class: "food-filters", role: "group", "aria-label": t("musicPlaylistsTitle") },
      filterBtn("all", t("musicAll"), playlists.length),
      ...moods.map((m) => [m, playlists.filter((p) => p.mood === m.id).length]).filter(([, n]) => n).map(([m, n]) => filterBtn(m.id, loc(m.name), n))
    );

    const shown = musicMood === "all" ? playlists : playlists.filter((p) => p.mood === musicMood);

    // Plain numbered lists: title and artist, nothing else.
    const songList = (tracks) => h("ol", { class: "rank-list" }, tracks.map((tr) =>
      h("li", {}, h("div", {},
        h("span", { class: "rank-title" }, tr.title),
        tr.artist ? h("span", { class: "rank-artist" }, tr.artist) : null))));
    const mix = (pl) => {
      const links = listenLinks(pl);
      return h("section", { class: "mix" },
        h("h3", {}, loc(pl.title)),
        loc(pl.note) ? h("p", { class: "mix-note" }, loc(pl.note)) : null,
        songList(pl.tracks || []),
        links.length ? h("div", { class: "music-actions" }, links) : null);
    };

    return [
      hero,
      repeat.length ? h("h2", { class: "section-title" }, t("musicRepeatTitle")) : null,
      repeat.length ? songList(repeat) : null,
      MUSIC.stats ? statsSection(MUSIC.stats, songList) : null,
      playlists.length ? h("h2", { class: "section-title" }, t("musicPlaylistsTitle")) : null,
      playlists.length > 4 ? filterBar : null,
      shown.length
        ? shown.map(mix)
        : (playlists.length ? h("p", { class: "muted", style: "text-align:center;margin-top:24px" }, t("musicEmpty")) : null)
    ].flat().filter(Boolean);
  }

  // ---------- about me ----------
  let ABOUT = null, aboutLoading = null;
  function loadAbout() {
    if (!aboutLoading) {
      aboutLoading = fetch("data/about.json")
        .then((r) => r.json())
        .then((d) => { ABOUT = d; render(); })
        .catch((e) => {
          console.error(e);
          ABOUT = {};
          render();
        });
    }
  }

  function aboutView() {
    const hero = h("section", { class: "hero" }, h("h1", {}, t("aboutTitle")), h("p", {}, t("aboutSubtitle")));
    if (!ABOUT) {
      loadAbout();
      return [hero, h("p", { class: "muted", style: "text-align:center" }, t("aboutLoading"))];
    }

    const pic = h("div", { class: "pic" });
    if (ABOUT.photo) pic.append(h("img", { src: ABOUT.photo, alt: ABOUT.name || t("title") }));
    else pic.append(chapterArt("about"));
    const polaroid = h("div", { class: "polaroid about-polaroid" },
      pic,
      h("div", { class: "cap" }, loc(ABOUT.photoCaption) || ABOUT.name || t("title")));

    const facts = ABOUT.facts || [];
    const factsCard = facts.length ? h("div", { class: "note about-facts" },
      h("h2", {}, t("aboutFactsTitle")),
      h("dl", {}, facts.flatMap((f) => [h("dt", {}, loc(f.label)), h("dd", {}, loc(f.value))]))) : null;

    const bioText = loc(ABOUT.bio);
    const interests = (ABOUT.interests || []).map((x) => loc(x)).filter(Boolean);
    const bioCard = h("div", { class: "note about-bio" },
      loc(ABOUT.headline) ? h("h2", {}, loc(ABOUT.headline)) : null,
      ...(bioText ? bioText.split(/\n+/).map((para) => h("p", {}, para)) : []),
      interests.length ? h("div", { class: "about-interests" },
        h("h3", {}, t("aboutInterestsTitle")),
        h("ul", {}, interests.map((x) => h("li", {}, x)))) : null);

    const colophon = loc(ABOUT.colophon) ? h("div", { class: "note about-colophon" },
      h("h2", {}, t("aboutColophonTitle")),
      h("p", {}, loc(ABOUT.colophon))) : null;

    const links = (ABOUT.links || []).filter((l) => l && l.url);
    const linksCard = links.length ? h("div", { class: "note about-links" },
      h("h2", {}, t("aboutLinksTitle")),
      h("div", { class: "music-actions" },
        links.map((l) => h("a", { class: "music-link", href: l.url, target: "_blank", rel: "noopener noreferrer" }, loc(l.label) || l.label, extSvg())))) : null;

    return [
      hero,
      h("div", { class: "about-layout" },
        h("div", { class: "about-side" }, polaroid, factsCard),
        h("div", { class: "about-main" }, bioCard, colophon, linksCard))
    ];
  }

  // ---------- routing ----------
  // #/                       home (diary cover & chapters)
  // #/trips                  all countries
  // #/trips/japan            a country
  // #/trips/japan/tokyo      a region of that country
  // #/food                   food journal (optional #/food/<category>)
  // #/events                 events & seasons (optional #/events/<category>)
  // #/music                  music & playlists (optional #/music/<mood>)
  // #/about                  about me
  // A page link can end in ?spot=<id>&day=<date> (one visit of a spot) or ?entry=<id>
  // (one food or event entry): the page then scrolls to it and highlights it.
  function go(c, slug) { location.hash = `#/trips/${c.slug}/${slug}`; }
  function route() {
    const [path, qs = ""] = location.hash.split("?");
    const q = new URLSearchParams(qs);
    const focus = { spot: q.get("spot"), day: q.get("day"), entry: q.get("entry"), qs };
    const r = routePath(path);
    return { ...r, ...focus };
  }
  function routePath(path) {
    const tm = path.match(/^#\/trips(?:\/([a-z]+)(?:\/([a-z-]+)(?:\/([a-z0-9-]+))?)?)?\/?$/);
    if (tm) {
      if (tm[1] && C[tm[1]]) {
        if (tm[3]) return { view: "area", c: C[tm[1]], slug: tm[2], key: tm[3] };
        return tm[2] ? { view: "region", c: C[tm[1]], slug: tm[2] } : { view: "country", c: C[tm[1]] };
      }
      return { view: "trips" };
    }
    const fm = path.match(/^#\/food(?:\/([a-z0-9-]+))?/);
    if (fm) return { view: "food", cat: fm[1] || null };
    const em = path.match(/^#\/events(?:\/([a-z0-9-]+))?/);
    if (em) return { view: "events", cat: em[1] || null };
    const mm = path.match(/^#\/music(?:\/([a-z0-9-]+))?/);
    if (mm) return { view: "music", mood: mm[1] || null };
    if (/^#\/about\/?$/.test(path)) return { view: "about" };
    // Quietly upgrade any legacy #/japan or #/japan/tokyo link to #/trips/...
    const legacy = path.match(/^#\/([a-z]+)(?:\/([a-z-]+))?/);
    if (legacy && C[legacy[1]]) {
      const upgraded = `#/trips/${legacy[1]}${legacy[2] ? `/${legacy[2]}` : ""}`;
      history.replaceState(null, "", upgraded);
      return legacy[2] ? { view: "region", c: C[legacy[1]], slug: legacy[2] } : { view: "country", c: C[legacy[1]] };
    }
    return { view: "home" };
  }
  function sectionOf(r) {
    if (r.view === "food") return "food";
    if (r.view === "events") return "events";
    if (r.view === "music") return "music";
    if (r.view === "about") return "about";
    if (r.view === "trips" || r.view === "country" || r.view === "region" || r.view === "area") return "trips";
    return "home";
  }
  // Scroll to the spot visit or entry a link points at, opening a collapsed album if the
  // visit is hidden behind "See all". Returns false while the page is still loading.
  function focusTarget(r) {
    let el = null;
    if (r.spot) {
      const sec = app.querySelector(`section.spot[data-spot="${CSS.escape(r.spot)}"]`);
      if (!sec) return false;
      el = (r.day && sec.querySelector(`.visit[data-date="${CSS.escape(r.day)}"]`)) || sec;
      if (sec.classList.contains("collapsed") && (el.classList.contains("extra") || el.querySelector(".polaroid.extra"))) {
        sec.querySelector(".see-all")?.click();
      }
    } else if (r.entry) {
      el = document.getElementById(`${r.view === "events" ? "event" : "food"}-${r.entry}`);
      if (!el) return false;
    } else return true;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: "smooth", block: r.spot ? "start" : "center" });
      el.classList.remove("flash");
      void el.offsetWidth; // restart the highlight
      el.classList.add("flash");
    });
    return true;
  }

  let lastRoute = "", focused = true;
  const zoomState = {}; // "country/region" -> "all" | "zoom" (for regions with a zoomed view)
  function render() {
    applyStatic();
    closeMenu();
    let r = route();
    // A spot link to a split place (Tokyo) goes to the area page that holds the spot.
    if (r.view === "region" && r.spot && loaded) {
      const place = r.c.visited.get(r.slug), info = r.c.R[r.slug];
      if (place && info && place.split) {
        if (!MUNI) loadMuni();
        const g = MUNI && (areaGroups(r.c, info, place) || []).find((x) => x.spots.some(({ s }) => s.id === r.spot));
        if (g) {
          history.replaceState(history.state, "", `#/trips/${r.c.slug}/${r.slug}/${g.key}?${r.qs}`);
          r = route();
        }
      }
    }
    if ((r.view === "food" || r.view === "events") && r.entry) {
      // Show every entry, so the one linked to is not hidden by a category filter.
      if (r.view === "food" && !r.cat) foodCat = "all";
      if (r.view === "events" && !r.cat) eventsCat = "all";
    }
    const sec = sectionOf(r);
    document.body.dataset.section = sec;
    const creditEl = document.querySelector(".footer .credit");
    if (creditEl) {
      const creditText = (r.view === "country" || r.view === "region" || r.view === "area") && r.c ? loc(r.c.credit) : "";
      creditEl.hidden = !creditText;
      creditEl.textContent = creditText;
    }
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === sec) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
      if (a.dataset.nav === "music") a.hidden = !musicReady() && sec !== "music";
    });
    const standalone = r.view === "food" || r.view === "events" || r.view === "music" || r.view === "about";
    if (!loaded && !standalone) return;
    const view = r.view === "food" ? foodView(r.cat)
      : r.view === "events" ? eventsView(r.cat)
      : r.view === "music" ? musicView(r.mood)
      : r.view === "about" ? aboutView()
      : r.view === "trips" ? tripsView()
      : r.view === "region" ? regionView(r.c, r.slug)
      : r.view === "area" ? areaView(r.c, r.slug, r.key)
      : r.view === "country" ? countryView(r.c)
      : homeView();
    app.replaceChildren(...view);
    // Filters within a section keep the scroll position, but a food collection (Tokyo Ramen
    // Street) is its own page, so opening it starts at the top.
    const isCollection = r.view === "food" && FOOD && (FOOD.collections || []).some((c) => c.id === r.cat);
    const key = (isCollection ? `#/food/${r.cat}` : standalone ? `#/${r.view}` : location.hash.split("?")[0]) + (r.qs ? `?${r.qs}` : "");
    if (key !== lastRoute) { window.scrollTo(0, 0); lastRoute = key; focused = false; }
    if (!focused) focused = focusTarget(r);
    const info = r.view === "region" || r.view === "area" ? r.c.R[r.slug] : null;
    const areaName = r.view === "area" && info && MUNI ? (areaGroups(r.c, info, r.c.visited.get(r.slug) || {}) || []).find((g) => g.key === r.key)?.name : null;
    document.title = r.view === "food" ? `${t("foodTitle")} · ${t("title")}`
      : r.view === "events" ? `${t("eventsTitle")} · ${t("title")}`
      : r.view === "music" ? `${t("musicTitle")} · ${t("title")}`
      : r.view === "about" ? `${t("aboutTitle")} · ${t("title")}`
      : r.view === "trips" ? `${t("tripsTitle")} · ${t("title")}`
      : areaName ? `${areaName} · ${regionName(info)} · ${t("title")}`
      : info ? `${regionName(info)} · ${t("title")}`
      : r.view === "country" ? `${countryName(r.c)} · ${t("title")}` : t("title");
  }
  window.addEventListener("hashchange", render);

  // ---------- load ----------
  // Every country's album file is small, so they all load up front (the home page
  // needs their counts and covers). The maps load only when a country is opened.
  let loaded = false;
  applyStatic();
  loadMusic();
  Promise.all(Object.values(C).map((c) => fetch(c.dataFile).then((r) => r.json()).then((d) => setData(c, d))))
    .then(() => { loaded = true; render(); })
    .catch((err) => {
      app.replaceChildren(h("p", { class: "muted" }, "Could not load the diary."));
      console.error(err);
    });
})();
