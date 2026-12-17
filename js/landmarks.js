// The panda's head is the Noto Emoji panda (Apache License 2.0), see img/CREDITS.txt.
// Little illustrated landmarks standing on the maps, so a ward name you don't know can
// be matched with something you do ("Minato" = Tokyo Tower). Each one is drawn in a
// 48x48 box, feet at the bottom middle, and moves a little (see css: .lm-*).
// Each landmark: icon, lat/lon, names, `size` (px at normal zoom), and `spot` (the album it opens).
// `dx`,`dy` push a drawing aside (px) when two would overlap; a thin line still points to the real place.
(() => {
  "use strict";

  const OUT = 'stroke="#3a2d22" stroke-width="1" stroke-linejoin="round"';

  const ART = {
    tower: `
      <rect x="23.3" y="0" width="1.4" height="9" fill="#d9d9d9" ${OUT}/>
      <path d="M21.6 9h4.8l1.2 10h-7.2z" fill="#e8472f" ${OUT}/>
      <rect x="18.5" y="19" width="11" height="3.2" fill="#fff" ${OUT}/>
      <path d="M20.2 22.2h7.6L30.6 32H17.4z" fill="#e8472f" ${OUT}/>
      <path d="M21 25.5h6M20 29h8" stroke="#fff" stroke-width="1.2"/>
      <rect x="15.6" y="32" width="16.8" height="3.4" fill="#fff" ${OUT}/>
      <path d="M17 35.4h14L38.5 48h-6.6l-3.4-6.2h-9L16.1 48H9.5z" fill="#e8472f" ${OUT}/>
      <path d="M20 41.8l8 5.2M28 41.8l-8 5.2" stroke="#fff" stroke-width="1"/>
      <g class="lm-blink"><circle cx="24" cy="1" r="1.6" fill="#ff3b30"/></g>`,

    skytree: `
      <rect x="23.5" y="0" width="1" height="9" fill="#9fb3c8" ${OUT}/>
      <path d="M22.7 9h2.6l.6 4h-3.8z" fill="#dce6f0" ${OUT}/>
      <ellipse class="lm-glow" cx="24" cy="14" rx="5.4" ry="2" fill="#7ec8ff" ${OUT}/>
      <path d="M22.4 16h3.2l.8 6h-4.8z" fill="#dce6f0" ${OUT}/>
      <ellipse class="lm-glow" cx="24" cy="23" rx="3.8" ry="1.5" fill="#7ec8ff" ${OUT}/>
      <path d="M21.3 24.5h5.4L30 48H18z" fill="#dce6f0" ${OUT}/>
      <path d="M24 25v23" stroke="#9fb3c8" stroke-width=".8"/>`,

    gate: `
      <path d="M3 14Q24 6 45 14l-2 5H5z" fill="#44403c" ${OUT}/>
      <rect x="7" y="19" width="34" height="6" fill="#d8402f" ${OUT}/>
      <rect x="9" y="26" width="30" height="2.6" fill="#d8402f" ${OUT}/>
      <rect x="9" y="19" width="5" height="29" fill="#d8402f" ${OUT}/>
      <rect x="34" y="19" width="5" height="29" fill="#d8402f" ${OUT}/>
      <g class="lm-swing"><path d="M24 28.6v2" stroke="#3a2d22" stroke-width="1.2"/>
        <ellipse cx="24" cy="38" rx="6.5" ry="8.5" fill="#e8472f" ${OUT}/>
        <path d="M18 33.5h12M17.6 38h12.8M18 42.5h12" stroke="#3a2d22" stroke-width="1"/></g>`,

    hachiko: `
      <rect x="5" y="43" width="38" height="5" rx="1" fill="#8f949a" ${OUT}/>
      <rect x="9" y="41.5" width="30" height="2" fill="#b3b8be" ${OUT}/>
      <path class="lm-tail" d="M16 38C8 38 6 28 11 24" fill="none" stroke="#b6884f" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M14 42C9 39 10 29 15 24 19 19 25 19 28 21l3 2c2 6 2 12 1 19z" fill="#d1a46c" ${OUT}/>
      <path d="M26 27h6l.5 15h-6.500z" fill="#e0b987" ${OUT}/>
      <path d="M28 22c5 3 5 11 3.500 19H28.500c.5-7 .5-13-.5-19z" fill="#f6eddc"/>
      <path d="M26 17h7l-1 7h-7z" fill="#d1a46c"/>
      <path d="M26 10l1-8 5 6zM33 8l4.500-5 .5 8z" fill="#b6884f" ${OUT}/>
      <ellipse cx="31" cy="14" rx="6.500" ry="6" fill="#d1a46c" ${OUT}/>
      <path d="M34 13.500c4 0 7 1.500 7.200 3.500-.2 2-3 3-6.500 2z" fill="#f6eddc" ${OUT}/>
      <circle cx="41" cy="16.500" r="1.400" fill="#2b2118"/>
      <circle cx="33.500" cy="12.500" r="1.100" fill="#2b2118"/>`,

    godzilla: `
      <rect x="0" y="44" width="48" height="4" fill="#8e9298" ${OUT}/>
      <path d="M4 30L2 46h18l1-9z" fill="#3a4540" ${OUT}/>
      <path class="lm-fin" d="M7 11L3 3l9 5zM4 19L0 12l7 3zM3 27L0 21l6 2z" fill="#9fe3ea" ${OUT}/>
      <path d="M4 28C3 15 12 8 22 8c9 0 17 4 21 11l1 5-32 3z" fill="#47554e" ${OUT}/>
      <path d="M14 28l29-4-3 7-24 2z" fill="#6b2323" ${OUT}/>
      <path d="M17 27.200l2 3.500 2-4 2 4 2-4.200 2 4 2-4.300 2 4 2-4.300 2 4 2-4.300" fill="#f4f0e6" ${OUT}/>
      <path d="M17 33l24-2.500-2 6-21 2.500z" fill="#47554e" ${OUT}/>
      <path d="M20 33l1.500-2.500 2 2.500 2-2.600 2 2.500 2-2.700 2 2.500 2-2.700" fill="#f4f0e6" ${OUT}/>
      <path d="M21 11.500l9 2" stroke="#2b3430" stroke-width="2" stroke-linecap="round"/>
      <ellipse class="lm-glow" cx="27" cy="15.500" rx="3" ry="2" fill="#ffb02e" ${OUT}/>
      <path d="M27 14v3" stroke="#2b2118" stroke-width="1"/>
      <circle cx="41" cy="19.500" r="1" fill="#2b2118"/>
      <g class="lm-breath"><path d="M43 27c3 0 4-1.500 5-2-.5 2-.5 4 0 5-1.500-.5-2.500-2-5-3z" fill="#7ee0ff" opacity=".9"/></g>`,

    cat: `
      <rect x="3" y="6" width="42" height="36" rx="3" fill="#1c2a4a" ${OUT}/>
      <rect x="5.5" y="8.5" width="37" height="31" rx="2" fill="#2f4a7d"/>
      <path d="M12 22L11 8l9 7zM36 22l1-14-9 7z" fill="#f6f0e4" ${OUT}/>
      <path d="M13.2 18l-.5-6 4 3zM34.8 18l.5-6-4 3z" fill="#f2a6a6"/>
      <ellipse cx="24" cy="29" rx="14" ry="11.5" fill="#f6f0e4" ${OUT}/>
      <path d="M12 26c1-6 5-8 9-8-1 4-3 7-9 8z" fill="#e8923a"/>
      <path d="M36 28c-1-5-4-7-6-8 0 4 2 7 6 8z" fill="#3b3b3b"/>
      <g class="lm-blinkeye"><ellipse cx="18.5" cy="28" rx="2.6" ry="3" fill="#44b377" ${OUT}/><ellipse cx="29.5" cy="28" rx="2.6" ry="3" fill="#44b377" ${OUT}/>
      <ellipse cx="18.5" cy="28" rx=".9" ry="2.3" fill="#1b1b1b"/><ellipse cx="29.5" cy="28" rx=".9" ry="2.3" fill="#1b1b1b"/></g>
      <path d="M22.4 32.5h3.2l-1.6 1.8z" fill="#f27f9a"/>
      <path d="M24 34.3v1.5M24 35.8q-2 1.5-3.5.3M24 35.8q2 1.5 3.5.3M8 33l8-1M8 36l8-1.5M40 33l-8-1M40 36l-8-1.5" stroke="#3a2d22" stroke-width=".8" fill="none"/>
      <rect x="20" y="42" width="8" height="4" fill="#44403c"/><rect x="14" y="46" width="20" height="2" rx="1" fill="#44403c"/>`,

    station: `
      <rect x="2" y="30" width="44" height="18" fill="#b34a3b" ${OUT}/>
      <path d="M1 30Q8 12 15 30z" fill="#6f9a90" ${OUT}/>
      <path d="M33 30Q40 12 47 30z" fill="#6f9a90" ${OUT}/>
      <path d="M17 30l7-12 7 12z" fill="#7aa89e" ${OUT}/>
      <rect x="15" y="30" width="18" height="18" fill="#c35b4a" ${OUT}/>
      <g fill="#ffe7a1"><rect x="5" y="34" width="3" height="4"/><rect x="10" y="34" width="3" height="4"/><rect x="35" y="34" width="3" height="4"/><rect x="40" y="34" width="3" height="4"/>
      <rect x="18" y="34" width="3" height="4"/><rect x="22.5" y="34" width="3" height="4"/><rect x="27" y="34" width="3" height="4"/>
      <rect x="5" y="41" width="3" height="4"/><rect x="10" y="41" width="3" height="4"/><rect x="35" y="41" width="3" height="4"/><rect x="40" y="41" width="3" height="4"/></g>
      <rect x="21.5" y="41" width="5" height="7" fill="#3a2d22"/>`,

    torii: `
      <circle cx="9" cy="30" r="9" fill="#4f8a55"/><circle cx="39" cy="30" r="9" fill="#4f8a55"/><circle cx="24" cy="26" r="8" fill="#5b9a60"/>
      <path d="M2 11c8 2 14 3 22 3s14-1 22-3l-1.5 5H3.5z" fill="#3b2f27" ${OUT}/>
      <rect x="7" y="18.5" width="34" height="3.6" fill="#6b4a32" ${OUT}/>
      <rect x="10" y="14" width="4.6" height="34" fill="#6b4a32" ${OUT}/>
      <rect x="33.4" y="14" width="4.6" height="34" fill="#6b4a32" ${OUT}/>
      <rect x="21.5" y="14" width="5" height="5" fill="#d4b483" ${OUT}/>`,

    bridge: `
      <rect x="0" y="41" width="48" height="7" fill="#4a86b8"/>
      <path d="M0 44q3-2 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0" stroke="#bfe3ff" stroke-width="1" fill="none"/>
      <rect x="0" y="35" width="48" height="3.2" fill="#e7edf4" ${OUT}/>
      <rect x="9" y="8" width="3.6" height="28" fill="#e7edf4" ${OUT}/>
      <rect x="35.4" y="8" width="3.6" height="28" fill="#e7edf4" ${OUT}/>
      <path d="M0 34Q8 24 10.8 9M10.8 9Q24 38 37.2 9M37.2 9Q40 24 48 34" fill="none" stroke="#fff" stroke-width="1.8"/>
      <path d="M0 34Q8 24 10.8 9M10.8 9Q24 38 37.2 9M37.2 9Q40 24 48 34" fill="none" stroke="#6d8aa8" stroke-width=".7"/>
      <path d="M16 31v4M20 34v1M28 34v1M32 31v4M13.5 24v11M34.5 24v11" stroke="#fff" stroke-width=".8"/>
      <g class="lm-blink"><circle cx="10.8" cy="7.5" r="1.7" fill="#ff5a3c"/><circle cx="37.2" cy="7.5" r="1.7" fill="#ff5a3c"/></g>`,

    gundam: `
      <path d="M24 2l-6-2 3 6zM24 2l6-2-3 6z" fill="#f5c542" ${OUT}/>
      <rect x="19.5" y="4" width="9" height="8" rx="1.5" fill="#f4f6f8" ${OUT}/>
      <rect x="20.5" y="7" width="7" height="2" fill="#2b2b2b"/>
      <g class="lm-glow"><rect x="21" y="7.3" width="2.2" height="1.3" fill="#ff4a3d"/><rect x="24.8" y="7.3" width="2.2" height="1.3" fill="#ff4a3d"/></g>
      <rect x="9" y="13" width="7" height="8" rx="1" fill="#2c5fa8" ${OUT}/>
      <rect x="32" y="13" width="7" height="8" rx="1" fill="#2c5fa8" ${OUT}/>
      <rect x="16" y="12" width="16" height="13" rx="1.5" fill="#f4f6f8" ${OUT}/>
      <rect x="19.5" y="14" width="9" height="5" fill="#2c5fa8"/><rect x="22.5" y="20" width="3" height="3" fill="#d8402f"/>
      <rect x="6" y="21" width="5.5" height="14" rx="1.5" fill="#f4f6f8" ${OUT}/>
      <rect x="36.5" y="21" width="5.5" height="14" rx="1.5" fill="#f4f6f8" ${OUT}/>
      <rect x="16.5" y="25" width="15" height="4" fill="#d8402f" ${OUT}/>
      <rect x="17" y="29" width="6.5" height="16" rx="1" fill="#f4f6f8" ${OUT}/>
      <rect x="24.5" y="29" width="6.5" height="16" rx="1" fill="#f4f6f8" ${OUT}/>
      <rect x="15.5" y="44" width="9" height="4" rx="1" fill="#2c5fa8" ${OUT}/>
      <rect x="23.5" y="44" width="9" height="4" rx="1" fill="#2c5fa8" ${OUT}/>`
,

    akihabara: `
      <rect x="2" y="12" width="4" height="24" fill="#ffd23a" ${OUT}/>
      <rect x="6" y="4" width="36" height="44" fill="#f6f6f6" ${OUT}/>
      <rect x="6" y="4" width="36" height="12" fill="#d8222a" ${OUT}/>
      <g class="lm-glow"><text x="24" y="13.800" font-size="9" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing=".3">GiGO</text></g>
      <rect x="9" y="18" width="30" height="19" fill="#ffd6e8" ${OUT}/>
      <ellipse cx="14" cy="29" rx="3.200" ry="6.500" fill="#ff7fb6"/>
      <ellipse cx="34" cy="29" rx="3.200" ry="6.500" fill="#ff7fb6"/>
      <ellipse cx="24" cy="24.500" rx="8.500" ry="6.500" fill="#ff7fb6"/>
      <circle cx="24" cy="28.500" r="6" fill="#ffe6d2"/>
      <path d="M17.500 25.500q6.500-5 13 0-6.500-1.500-13 0z" fill="#ff7fb6"/>
      <g class="lm-blinkeye"><ellipse cx="21.500" cy="29" rx="1.300" ry="1.900" fill="#3b6fd8"/><ellipse cx="26.500" cy="29" rx="1.300" ry="1.900" fill="#3b6fd8"/>
      <circle cx="21.900" cy="28.300" r=".5" fill="#fff"/><circle cx="26.900" cy="28.300" r=".5" fill="#fff"/></g>
      <ellipse cx="19.500" cy="31.200" rx="1.200" ry=".7" fill="#ff9db5"/><ellipse cx="28.500" cy="31.200" rx="1.200" ry=".7" fill="#ff9db5"/>
      <path d="M23 32.200q1 1 2 0" stroke="#c4506e" stroke-width=".7" fill="none"/>
      <path d="M21.500 20.500l2.500 1.500 2.500-1.500-2.500-1.800z" fill="#d8222a"/>
      <rect x="6" y="38" width="36" height="10" fill="#2f3350" ${OUT}/>
      <rect x="9" y="40" width="6" height="7" fill="#3ec9ee"/><rect x="17" y="40" width="6" height="7" fill="#ffd23a"/>
      <rect x="25" y="40" width="6" height="8" fill="#fff"/><rect x="33" y="40" width="6" height="7" fill="#ff6fb1"/>`,

    ueno: `
      <ellipse cx="24" cy="46.8" rx="17" ry="1.8" fill="#000" opacity=".15"/>
      <path d="M9.5 40C9.500 33 15 30 24 30s14.500 3 14.500 10c0 5-5 7-14.500 7S9.500 45 9.500 40z" fill="#fff" ${OUT}/>
      <path d="M10.500 32Q24 28 37.500 32" stroke="#2b2b2b" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M11.500 33Q9 40 17 42.500" stroke="#3a2d22" stroke-width="7.400" fill="none" stroke-linecap="round"/>
      <path d="M36.500 33Q39 40 31 42.500" stroke="#3a2d22" stroke-width="7.400" fill="none" stroke-linecap="round"/>
      <path d="M11.500 33Q9 40 17 42.500" stroke="#2b2b2b" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M36.500 33Q39 40 31 42.500" stroke="#2b2b2b" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="13.500" cy="45" rx="6" ry="3.500" fill="#2b2b2b" ${OUT} transform="rotate(-10 13.500 45)"/>
      <ellipse cx="34.500" cy="45" rx="6" ry="3.500" fill="#2b2b2b" ${OUT} transform="rotate(10 34.500 45)"/>
      <ellipse cx="12.500" cy="45.500" rx="2.300" ry="1.300" fill="#5a5a5a"/><ellipse cx="35.500" cy="45.500" rx="2.300" ry="1.300" fill="#5a5a5a"/>
      <image href="img/panda.svg" x="5" y="0" width="38" height="38"/>`,

    roppongi: `
      <rect x="25" y="7" width="15" height="41" fill="#86aed0" ${OUT}/>
      <path d="M25 7l15-3v3z" fill="#5f87aa" ${OUT}/>
      <path d="M32.500 4V0" stroke="#9aa5b1" stroke-width="1"/>
      <path d="M25 14h15M25 21h15M25 28h15M25 35h15M25 42h15M29 7v41M33 7v41M37 7v41" stroke="#d6e8f6" stroke-width=".6"/>
      <g class="lm-blink"><circle cx="32.500" cy="0.800" r="1.100" fill="#ff3b30"/></g>
      <path d="M13 33Q2 25 2 47M13 34Q6 31 6 47M13 34Q20 31 20 47M13 33Q24 25 24 47" stroke="#222" stroke-width="1.500" fill="none" stroke-linecap="round"/>
      <ellipse cx="13" cy="32" rx="5" ry="3.800" fill="#2b2b2b" ${OUT}/>
      <path d="M10 31q3-2 6 0" stroke="#777" stroke-width=".8" fill="none"/>`
  };

  const LANDMARKS = {
    tokyo: [
      { icon: "tower", size: 50, lat: 35.6586, lon: 139.7454, spot: "tokyo-tower", name: { en: "Tokyo Tower", ja: "東京タワー", es: "Torre de Tokio" } },
      { icon: "skytree", size: 56, lat: 35.7101, lon: 139.8107, dx: 4, dy: -2, spot: "tokyo-skytree", name: { en: "Tokyo Skytree", ja: "東京スカイツリー", es: "Tokyo Skytree" } },
      { icon: "gate", size: 34, lat: 35.7111, lon: 139.7966, dx: -22, dy: 2, spot: "asakusa", name: { en: "Sensō-ji, Kaminarimon", ja: "浅草寺・雷門", es: "Sensō-ji, Kaminarimon" } },
      { icon: "hachiko", size: 32, lat: 35.659, lon: 139.7005, dx: -10, dy: 6, spot: "shibuya", name: { en: "Hachikō statue", ja: "忠犬ハチ公像", es: "Estatua de Hachikō" } },
      { icon: "godzilla", size: 38, lat: 35.6955, lon: 139.702, dx: -20, dy: -14, spot: "shinjuku", name: { en: "Godzilla", ja: "ゴジラ", es: "Godzilla" } },
      { icon: "cat", size: 34, lat: 35.6912, lon: 139.7022, dx: 18, dy: -4, spot: "shinjuku", name: { en: "The giant 3D cat", ja: "新宿の巨大猫", es: "El gato gigante 3D" } },
      { icon: "station", size: 36, lat: 35.6812, lon: 139.7671, dx: 2, dy: -10, spot: "tokyo-station", name: { en: "Tokyo Station", ja: "東京駅", es: "Estación de Tokio" } },
      { icon: "torii", size: 32, lat: 35.6764, lon: 139.6993, dx: -22, dy: 10, spot: "meiji-jingu", name: { en: "Meiji Jingū", ja: "明治神宮", es: "Meiji Jingū" } },
      { icon: "bridge", size: 38, lat: 35.6365, lon: 139.7633, dx: -18, dy: 2, spot: "rainbow-bridge", name: { en: "Rainbow Bridge", ja: "レインボーブリッジ", es: "Rainbow Bridge" } },
      { icon: "gundam", size: 40, lat: 35.6256, lon: 139.7753, dx: 16, dy: 4, spot: "odaiba", name: { en: "Gundam, Odaiba", ja: "ガンダム（お台場）", es: "Gundam, Odaiba" } },
      { icon: "akihabara", size: 38, lat: 35.6984, lon: 139.7731, dx: 12, dy: 8, spot: "akihabara", name: { en: "Akihabara (GiGO, anime & arcades)", ja: "秋葉原（GiGO・アニメ）", es: "Akihabara (GiGO, anime y arcades)" } },
      { icon: "ueno", size: 34, lat: 35.7116, lon: 139.7712, dx: -6, dy: -12, spot: "ueno-park", name: { en: "Ueno Park & its pandas", ja: "上野公園（パンダ）", es: "Parque Ueno y sus pandas" } },
      { icon: "roppongi", size: 44, lat: 35.6605, lon: 139.7292, dx: -10, dy: 4, spot: "roppongi-hills", name: { en: "Roppongi Hills & Maman the spider", ja: "六本木ヒルズ（ママン）", es: "Roppongi Hills y la araña Maman" } }
    ]
  };

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    return n;
  };

  // One landmark. The caller moves it (translate on the group, translate+scale on .lm-body).
  function sticker(lm, label, open) {
    const g = el("g", { class: `landmark lm-${lm.icon}`, tabindex: "0", role: "link", "aria-label": label });
    const lead = el("line", { class: "lm-lead", x1: 0, y1: 0, x2: 0, y2: 0 });
    const dot = el("circle", { class: "lm-dot", r: 2.2 });
    const body = el("g", { class: "lm-body" });
    const hit = el("rect", { class: "lm-hit", x: 0, y: 0, width: 48, height: 48, "data-name": label });
    const art = el("g", { class: "lm-art" });
    art.innerHTML = ART[lm.icon];
    body.append(hit, art);
    g.append(lead, dot, body);
    if (open) {
      g.addEventListener("click", open);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
    }
    return g;
  }

  window.Landmarks = { LANDMARKS, sticker };
})();
