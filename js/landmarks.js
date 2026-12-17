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
,

    kinkaku: `
      <rect x="0" y="41" width="48" height="7" fill="#4a86b8"/>
      <path d="M0 44q4-2 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#bfe3ff" stroke-width="1" fill="none"/>
      <rect x="6" y="32" width="36" height="9" fill="#d9c4a0" ${OUT}/>
      <path d="M2 32l7-5h30l7 5z" fill="#3d3a36" ${OUT}/>
      <g class="lm-glow"><rect x="10" y="21" width="28" height="6" fill="#f2c230" ${OUT}/>
      <rect x="15" y="12" width="18" height="6" fill="#f2c230" ${OUT}/></g>
      <path d="M7 21l6-4h22l6 4z" fill="#3d3a36" ${OUT}/>
      <path d="M11 12l6-5h14l6 5z" fill="#3d3a36" ${OUT}/>
      <path d="M24 7V3M21 5q3-5 6 0" stroke="#f2c230" stroke-width="1.600" fill="none" stroke-linecap="round"/>
      <g fill="#3d3a36"><rect x="13" y="22.500" width="3" height="3.500"/><rect x="22.500" y="22.500" width="3" height="3.500"/><rect x="32" y="22.500" width="3" height="3.500"/>
      <rect x="10" y="34" width="4" height="5"/><rect x="22" y="34" width="4" height="5"/><rect x="34" y="34" width="4" height="5"/></g>`,

    togetsu: `
      <path d="M0 32Q12 12 24 22T48 16V36H0z" fill="#6fa57a"/>
      <rect x="0" y="43" width="48" height="5" fill="#4a86b8"/>
      <path d="M0 45q4-2 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#bfe3ff" stroke-width="1" fill="none"/>
      <rect x="2" y="33" width="44" height="3.500" fill="#a07e55" ${OUT}/>
      <rect x="2" y="28" width="44" height="1.800" fill="#a07e55" ${OUT}/>
      <path d="M6 29.800v3.200M14 29.800v3.200M22 29.800v3.200M30 29.800v3.200M38 29.800v3.200M44 29.800v3.200" stroke="#7a5b3a" stroke-width="1.400"/>
      <rect x="10" y="36.500" width="4" height="9" fill="#7a5b3a" ${OUT}/><rect x="22" y="36.500" width="4" height="9" fill="#7a5b3a" ${OUT}/><rect x="34" y="36.500" width="4" height="9" fill="#7a5b3a" ${OUT}/>
      <g class="lm-sway"><rect x="3" y="4" width="3.200" height="40" fill="#6cc06a" ${OUT}/><rect x="9" y="0" width="3.200" height="44" fill="#58b05a" ${OUT}/><rect x="15" y="8" width="3" height="36" fill="#7dce78" ${OUT}/>
      <path d="M3 14h3.200M9 10h3.200M15 18h3M3 26h3.200M9 22h3.200M15 30h3M9 34h3.200" stroke="#2f7a3a" stroke-width=".9"/>
      <path d="M6 6l6-3M12 3l5-1M18 12l5-2" stroke="#58b05a" stroke-width="1.600" stroke-linecap="round"/></g>`,

    kyototower: `
      <rect x="6" y="38" width="36" height="10" fill="#ebeef4" ${OUT}/>
      <g fill="#8fb4d8"><rect x="9" y="41" width="4" height="4"/><rect x="16" y="41" width="4" height="4"/><rect x="23" y="41" width="4" height="4"/><rect x="30" y="41" width="4" height="4"/></g>
      <path d="M19 38L22 14h4l3 24z" fill="#fff" ${OUT}/>
      <path d="M22.500 22h3M21.500 30h5" stroke="#9fb3c8" stroke-width=".9"/>
      <ellipse cx="24" cy="11.500" rx="7" ry="3.800" fill="#fff" ${OUT}/>
      <rect x="17" y="9.500" width="14" height="3.500" fill="#8fd0ee" ${OUT}/>
      <rect x="23.400" y="0" width="1.200" height="8" fill="#9fb3c8" ${OUT}/>
      <g class="lm-blink"><circle cx="24" cy="1" r="1.500" fill="#ff3b30"/></g>`,

    fushimi: `
      <path d="M12 48l12-24 12 24z" fill="#e6b27a" opacity=".6"/>
      <path d="M16 22h16l-.8 3H16.800z" fill="#2b2b2b" ${OUT}/><rect x="17.500" y="25" width="2.600" height="23" fill="#b63420" ${OUT}/><rect x="27.900" y="25" width="2.600" height="23" fill="#b63420" ${OUT}/>
      <path d="M10 14h28l-1.500 4H11.500z" fill="#2b2b2b" ${OUT}/><rect x="12" y="18" width="3.600" height="30" fill="#d23a22" ${OUT}/><rect x="32.400" y="18" width="3.600" height="30" fill="#d23a22" ${OUT}/>
      <rect x="12" y="22" width="24" height="2.200" fill="#d23a22" ${OUT}/>
      <path d="M1 3h46l-2.500 5H3.500z" fill="#2b2b2b" ${OUT}/><rect x="5" y="8" width="5" height="40" fill="#e8472f" ${OUT}/><rect x="38" y="8" width="5" height="40" fill="#e8472f" ${OUT}/>
      <rect x="5" y="12" width="38" height="3.200" fill="#e8472f" ${OUT}/>`,

    kiyomizu: `
      <circle cx="5" cy="36" r="6" fill="#e2552e"/><circle cx="43" cy="37" r="6" fill="#f08a2a"/><circle cx="9" cy="30" r="4.500" fill="#d9482b"/>
      <path d="M3 18Q24 4 45 18l-5 6H8z" fill="#6b5b4a" ${OUT}/>
      <rect x="9" y="24" width="30" height="8" fill="#c8402c" ${OUT}/>
      <path d="M15 24v8M21 24v8M27 24v8M33 24v8" stroke="#fff" stroke-width="1"/>
      <rect x="4" y="32" width="40" height="2.400" fill="#a67c52" ${OUT}/>
      <g fill="#8a6a45" ${OUT}><rect x="7" y="34.400" width="2.400" height="13.600"/><rect x="15" y="34.400" width="2.400" height="13.600"/><rect x="23" y="34.400" width="2.400" height="13.600"/><rect x="31" y="34.400" width="2.400" height="13.600"/><rect x="39" y="34.400" width="2.400" height="13.600"/></g>
      <path d="M9 38h30M9 43h30" stroke="#8a6a45" stroke-width="1.300"/>
      <g class="lm-fin"><circle cx="44" cy="30" r="1.500" fill="#e2552e"/><circle cx="3" cy="25" r="1.300" fill="#f08a2a"/></g>`,

    maiko: `
      <path d="M7 48Q7 34 24 32q17 2 17 16z" fill="#e8527f" ${OUT}/>
      <rect x="8" y="43" width="32" height="5" fill="#3b6fd8" ${OUT}/>
      <path d="M17 32.500L24 43l7-10.500" fill="#fff" ${OUT}/>
      <path d="M17.500 33L24 41.500 30.500 33" fill="none" stroke="#d8222a" stroke-width="2"/>
      <ellipse cx="24" cy="12" rx="12" ry="9" fill="#1c1c1c" ${OUT}/>
      <circle cx="24" cy="4.500" r="4" fill="#1c1c1c" ${OUT}/>
      <ellipse cx="24" cy="21.500" rx="8" ry="9.500" fill="#fff4ea" ${OUT}/>
      <path d="M13 14q11-9 22 0-2-9-11-9t-11 9z" fill="#1c1c1c"/>
      <path d="M17.500 21.500q2-1.500 4 0M26.500 21.500q2-1.500 4 0" stroke="#1c1c1c" stroke-width="1.100" fill="none" stroke-linecap="round"/>
      <path d="M17 20.500q2-2 4.500-.6M26.500 19.900q2.500-1.400 4.500.6" stroke="#e8527f" stroke-width=".9" fill="none"/>
      <ellipse cx="16.500" cy="25.500" rx="2" ry="1.200" fill="#ffb0b8" opacity=".8"/><ellipse cx="31.500" cy="25.500" rx="2" ry="1.200" fill="#ffb0b8" opacity=".8"/>
      <ellipse cx="24" cy="27.200" rx="1.400" ry=".9" fill="#d8222a"/>
      <g class="lm-swing"><circle cx="13" cy="9.500" r="2.300" fill="#ff7fb6" ${OUT}/><circle cx="10" cy="14" r="2" fill="#ffd23a" ${OUT}/><path d="M9.500 16v5M13 12v6" stroke="#ff7fb6" stroke-width="1"/><circle cx="9.500" cy="22" r="1.200" fill="#ff7fb6"/></g>`
,

    osakacastle: `
      <path d="M2 48l4-10h36l4 10z" fill="#9a9a93" ${OUT}/>
      <path d="M8 43h32M12 40.500h24" stroke="#7d7d76" stroke-width=".8"/>
      <rect x="9" y="29" width="30" height="9" fill="#f6f1e6" ${OUT}/>
      <path d="M5 29l6-5h26l6 5z" fill="#3f8f6b" ${OUT}/>
      <rect x="13" y="19" width="22" height="5" fill="#f6f1e6" ${OUT}/>
      <path d="M9 19l6-4.500h18l6 4.500z" fill="#3f8f6b" ${OUT}/>
      <rect x="17" y="10.500" width="14" height="4" fill="#f6f1e6" ${OUT}/>
      <path d="M13 10.500l7-5h8l7 5z" fill="#3f8f6b" ${OUT}/>
      <g class="lm-glow"><path d="M24 5.500V2M20.500 3l3.500-3 3.500 3" stroke="#f2c230" stroke-width="1.800" fill="#f2c230" stroke-linecap="round"/>
      <rect x="9" y="32" width="30" height="1.500" fill="#f2c230"/></g>
      <g fill="#3a2d22"><rect x="14" y="31" width="3" height="3.500"/><rect x="22.500" y="31" width="3" height="3.500"/><rect x="31" y="31" width="3" height="3.500"/><rect x="21" y="20.500" width="6" height="2.500"/></g>`,

    glico: `
      <rect x="21" y="36" width="6" height="12" fill="#8a8f98" ${OUT}/>
      <rect x="3" y="3" width="42" height="34" rx="2" fill="#2e7fe0" ${OUT}/>
      <path d="M3 30h42v7H3z" fill="#d8222a"/>
      <path d="M3 3h42" stroke="#fff" stroke-width="2"/>
      <g class="lm-glow"><circle cx="24" cy="10" r="3.600" fill="#ffd23a" ${OUT}/>
      <path d="M24 13.600L24 22M24 15.500L15 9M24 15.500L33 9M24 22L16.500 29M24 22L31.500 27.500L35 24" stroke="#ffd23a" stroke-width="3.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
      <path d="M8 33.500h8M20 33.500h8M32 33.500h8" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>`,

    crab: `
      <g class="lm-claw"><ellipse cx="9" cy="15" rx="6" ry="6.500" fill="#e8472f" ${OUT}/><path d="M6 10.500l3 5 3-5z" fill="#fff4ea"/></g>
      <g class="lm-claw"><ellipse cx="39" cy="15" rx="6" ry="6.500" fill="#e8472f" ${OUT}/><path d="M36 10.500l3 5 3-5z" fill="#fff4ea"/></g>
      <path d="M13 20l-3 8 7 2M35 20l3 8-7 2" stroke="#d63a22" stroke-width="3.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12 34l-8 5M14 38l-7 8M36 34l8 5M34 38l7 8M18 41l-4 7M30 41l4 7" stroke="#d63a22" stroke-width="2.600" stroke-linecap="round"/>
      <ellipse cx="24" cy="31" rx="13" ry="10" fill="#f2573b" ${OUT}/>
      <path d="M15 28q9-6 18 0" stroke="#fbb09f" stroke-width="1.600" fill="none" stroke-linecap="round"/>
      <path d="M19 21v-5M29 21v-5" stroke="#d63a22" stroke-width="2"/>
      <circle cx="19" cy="14.500" r="3.200" fill="#fff" ${OUT}/><circle cx="29" cy="14.500" r="3.200" fill="#fff" ${OUT}/>
      <circle cx="19.500" cy="15" r="1.400" fill="#1b1b1b"/><circle cx="29.500" cy="15" r="1.400" fill="#1b1b1b"/>
      <path d="M21 34q3 2.500 6 0" stroke="#7a1d10" stroke-width="1.200" fill="none" stroke-linecap="round"/>`,

    tsutenkaku: `
      <path d="M10 48L19 22h10l9 26z" fill="#9fb2c6" ${OUT}/>
      <path d="M14 38h20M17 30h14M12.500 43h23M19 22l-5 26M29 22l5 26M24 22v26M19 22l10 26M29 22L19 48" stroke="#6b7f94" stroke-width=".8"/>
      <rect x="14" y="18.500" width="20" height="4" fill="#d8222a" ${OUT}/>
      <rect x="17" y="13" width="14" height="5.500" fill="#e9eef4" ${OUT}/>
      <path d="M15 13l9-5 9 5z" fill="#d8222a" ${OUT}/>
      <path d="M21 8l3-5 3 5z" fill="#e9eef4" ${OUT}/>
      <path d="M24 3V0" stroke="#6b7f94" stroke-width="1.200"/>
      <g class="lm-glow"><circle cx="19" cy="15.800" r="1.100" fill="#ffd23a"/><circle cx="24" cy="15.800" r="1.100" fill="#7ee0ff"/><circle cx="29" cy="15.800" r="1.100" fill="#ff7fb6"/></g>
      <rect x="21.500" y="40" width="5" height="8" fill="#3a2d22"/>`,

    lion: `
      <path d="M24 1l4 4 5-2 1 5 5 1-2 5 4 3-4 3 3 4-5 2 1 5-5 0-2 5-4-3-4 3-2-5-5 0 1-5-5-2 3-4-4-3 4-3-2-5 5-1 1-5 5 2z" fill="#8a2b24" ${OUT}/>
      <ellipse cx="24" cy="25" rx="14" ry="15" fill="#f0a93a" ${OUT}/>
      <path d="M12 15q5-4 9 0M27 15q5-4 9 0" stroke="#8a2b24" stroke-width="2.200" fill="none" stroke-linecap="round"/>
      <g class="lm-blinkeye"><ellipse cx="17" cy="19.500" rx="4" ry="4.500" fill="#fff" ${OUT}/><ellipse cx="31" cy="19.500" rx="4" ry="4.500" fill="#fff" ${OUT}/>
      <circle cx="17.500" cy="20.500" r="2" fill="#1b1b1b"/><circle cx="30.500" cy="20.500" r="2" fill="#1b1b1b"/></g>
      <path d="M21 25q3-2 6 0l-1 3h-4z" fill="#8a2b24"/>
      <path d="M13 30q11 4 22 0 0 12-11 12T13 30z" fill="#3a1414" ${OUT}/>
      <path d="M16 30.500l2 3 2-3M21 31.500l2 3 2-3M26 31.500l2 3 2-3M30 30.500l2 3 2-3" fill="#fff" stroke="#3a2d22" stroke-width=".6"/>
      <ellipse cx="24" cy="38.500" rx="5" ry="2.500" fill="#e8472f"/>`,

    umeda: `
      <rect x="11" y="14" width="10.500" height="34" fill="#86aed0" ${OUT}/>
      <rect x="26.500" y="14" width="10.500" height="34" fill="#86aed0" ${OUT}/>
      <path d="M14 14v34M18 14v34M30 14v34M34 14v34M11 22h26M11 30h26M11 38h26" stroke="#d6e8f6" stroke-width=".6"/>
      <rect x="8" y="4" width="32" height="10" rx="2" fill="#b7cde0" ${OUT}/>
      <ellipse cx="24" cy="9" rx="5" ry="3.600" fill="#e8f2fa" ${OUT}/>
      <path d="M8 9h8M32 9h8" stroke="#6f93b4" stroke-width="1"/>
      <rect x="21.500" y="34" width="5" height="14" fill="#9fc0dc" ${OUT}/>
      <g class="lm-blink"><circle cx="9" cy="4" r="1.300" fill="#ff3b30"/><circle cx="39" cy="4" r="1.300" fill="#ff3b30"/></g>`
,

    tiananmen: `
      <rect x="0" y="40" width="48" height="8" fill="#f2efe8" ${OUT}/>
      <rect x="2" y="30" width="44" height="10" fill="#b8312a" ${OUT}/>
      <g fill="#3a1414"><path d="M7 40v-4q2-3 4 0v4zM15 40v-5q3-4 6 0v5zM27 40v-5q3-4 6 0v5zM37 40v-4q2-3 4 0v4z"/><path d="M20.500 40v-6q3.500-4.500 7 0v6z"/></g>
      <path d="M2 30Q24 22 46 30l-3 2H5z" fill="#e9b923" ${OUT}/>
      <rect x="9" y="22" width="30" height="8" fill="#c8372b" ${OUT}/>
      <path d="M12 22v8M17 22v8M22 22v8M27 22v8M32 22v8M37 22v8" stroke="#8c2018" stroke-width=".8"/>
      <path d="M4 22Q24 12 44 22l-3 3H7z" fill="#e9b923" ${OUT}/>
      <rect x="14" y="13" width="20" height="5" fill="#c8372b" ${OUT}/>
      <path d="M10 13Q24 4 38 13l-2.500 3h-23z" fill="#f2c230" ${OUT}/>
      <g class="lm-glow"><circle cx="10" cy="33" r="1.500" fill="#ff5a3c"/><circle cx="38" cy="33" r="1.500" fill="#ff5a3c"/></g>`,

    templeheaven: `
      <ellipse cx="24" cy="44" rx="22" ry="4" fill="#f2efe8" ${OUT}/>
      <ellipse cx="24" cy="40.500" rx="18" ry="3.500" fill="#fbf9f4" ${OUT}/>
      <ellipse cx="24" cy="37" rx="14" ry="3" fill="#f2efe8" ${OUT}/>
      <rect x="16" y="28" width="16" height="9" fill="#c8372b" ${OUT}/>
      <path d="M19 28v9M24 28v9M29 28v9" stroke="#e9b923" stroke-width="1"/>
      <path d="M11 29h26l-3.500-6h-19z" fill="#2f78d4" ${OUT}/>
      <path d="M13.500 23h21L31 17H17z" fill="#3a86e0" ${OUT}/>
      <path d="M16.500 17h15L28 11H20z" fill="#2f78d4" ${OUT}/>
      <g class="lm-glow"><path d="M24 11V5" stroke="#f2c230" stroke-width="1.600"/><circle cx="24" cy="4.500" r="2.600" fill="#f2c230" ${OUT}/></g>`,

    drumtower: `
      <rect x="4" y="27" width="40" height="21" fill="#8c8580" ${OUT}/>
      <g fill="#3a2d22"><path d="M9 48v-8q3-4 6 0v8zM33 48v-8q3-4 6 0v8z"/><path d="M20 48v-10q4-5 8 0v10z"/></g>
      <rect x="2" y="25" width="44" height="3" fill="#6f6a65" ${OUT}/>
      <rect x="9" y="15" width="30" height="10" fill="#b8312a" ${OUT}/>
      <path d="M13 15v10M18 15v10M23 15v10M28 15v10M33 15v10" stroke="#e9b923" stroke-width="1"/>
      <path d="M3 16Q24 5 45 16l-4 3H7z" fill="#555c63" ${OUT}/>
      <path d="M12 12Q24 4 36 12" stroke="#3a2d22" stroke-width="1" fill="none"/>
      <path d="M24 5V1" stroke="#3a2d22" stroke-width="1.600"/>`,

    summerpalace: `
      <rect x="0" y="43" width="48" height="5" fill="#4a86b8"/>
      <path d="M0 45q4-2 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#bfe3ff" stroke-width="1" fill="none"/>
      <path d="M0 44Q24 20 48 44z" fill="#6fa57a" ${OUT}/>
      <rect x="14" y="34" width="20" height="9" fill="#c8372b" ${OUT}/>
      <rect x="17" y="27" width="14" height="7" fill="#b8312a" ${OUT}/>
      <path d="M12 34h24l-4-6H16z" fill="#2f9a78" ${OUT}/>
      <path d="M14 27h20l-4-6H18z" fill="#e9b923" ${OUT}/>
      <rect x="19.500" y="15" width="9" height="6" fill="#b8312a" ${OUT}/>
      <path d="M17 15h14l-3-5h-8z" fill="#2f9a78" ${OUT}/>
      <path d="M24 10V3" stroke="#e9b923" stroke-width="1.600"/><circle cx="24" cy="3" r="1.600" fill="#e9b923"/>`,

    birdsnest: `
      <ellipse cx="24" cy="44" rx="23" ry="3" fill="#000" opacity=".12"/>
      <ellipse cx="24" cy="30" rx="23" ry="15" fill="#8d97a2" ${OUT}/>
      <ellipse cx="24" cy="26" rx="17" ry="9" fill="#d9dde2" ${OUT}/>
      <ellipse class="lm-glow" cx="24" cy="26" rx="12" ry="5.500" fill="#d8402f"/>
      <path d="M3 24Q14 44 24 45M45 24Q34 44 24 45M7 20Q20 46 36 40M41 20Q28 46 12 40M12 16Q28 40 44 30M36 16Q20 40 4 30M16 15Q26 35 47 27M32 15Q22 35 1 27" stroke="#4e5963" stroke-width="1" fill="none"/>
      <ellipse cx="24" cy="30" rx="23" ry="15" fill="none" stroke="#c4cbd3" stroke-width="2"/>`,

    greatwall: `
      <path d="M0 48V30L12 18l10 10 12-17 14 14v23z" fill="#6a9a6c" ${OUT}/>
      <path d="M0 40L12 26l10 8 12-14 14 12" stroke="#3a2d22" stroke-width="6.400" fill="none" stroke-linejoin="round"/>
      <path d="M0 40L12 26l10 8 12-14 14 12" stroke="#cdbb9b" stroke-width="4.600" fill="none" stroke-linejoin="round"/>
      <path d="M0 40L12 26l10 8 12-14 14 12" stroke="#a99677" stroke-width="1" fill="none" stroke-dasharray="2 2" stroke-linejoin="round"/>
      <rect x="8" y="19" width="8" height="8" fill="#cdbb9b" ${OUT}/><path d="M6 19l6-5 6 5z" fill="#8a4a3a" ${OUT}/>
      <rect x="30" y="12" width="8" height="8" fill="#cdbb9b" ${OUT}/><path d="M28 12l6-5 6 5z" fill="#8a4a3a" ${OUT}/>
      <rect x="9.500" y="22" width="2" height="3" fill="#3a2d22"/><rect x="31.500" y="15" width="2" height="3" fill="#3a2d22"/>`,

    pearl: `
      <path d="M10 48L21 24M38 48L27 24M24 48V12" stroke="#3a2d22" stroke-width="4.600" stroke-linecap="round"/>
      <path d="M10 48L21 24M38 48L27 24M24 48V12" stroke="#9aa3ad" stroke-width="3" stroke-linecap="round"/>
      <circle cx="24" cy="36" r="6.500" fill="#e0457f" ${OUT}/>
      <ellipse cx="22" cy="33.500" rx="2" ry="1.300" fill="#fff" opacity=".6"/>
      <g class="lm-glow"><circle cx="24" cy="17" r="9" fill="#e0457f" ${OUT}/>
      <ellipse cx="21" cy="13.500" rx="2.800" ry="1.800" fill="#fff" opacity=".6"/>
      <path d="M15.500 18q8.500 3 17 0" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/></g>
      <circle cx="24" cy="6" r="3.600" fill="#ff7fb6" ${OUT}/>
      <path d="M24 2.500V0" stroke="#9aa3ad" stroke-width="1.200"/>`,

    shanghaitower: `
      <path d="M16 48C18 32 19 16 25 2c5 12 7 28 8 46z" fill="#8fc4e0" ${OUT}/>
      <path d="M16.500 42Q26 38 32.500 36M17.500 34Q27 30 31.500 26M18.500 26Q27 22 30 18M20 18Q27 14 28.500 10M22 10Q26 8 27 6" stroke="#e6f4fb" stroke-width="1.200" fill="none"/>
      <path d="M25 2C23 18 22 34 21 48" stroke="#5f9ec2" stroke-width=".8" fill="none"/>
      <g class="lm-blink"><circle cx="25" cy="1.500" r="1.300" fill="#ff3b30"/></g>`,

    yugarden: `
      <rect x="0" y="42" width="48" height="6" fill="#4a86b8"/>
      <path d="M0 45q4-2 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#bfe3ff" stroke-width="1" fill="none"/>
      <rect x="8" y="26" width="32" height="13" fill="#f6f1e6" ${OUT}/>
      <rect x="21" y="29" width="6" height="10" fill="#b8312a" ${OUT}/>
      <rect x="11" y="29" width="6" height="6" fill="#b8312a" ${OUT}/><rect x="31" y="29" width="6" height="6" fill="#b8312a" ${OUT}/>
      <path d="M1 25Q8 25 11 18H37Q40 25 47 25L41 29H7z" fill="#5a6470" ${OUT}/>
      <path d="M13 18Q24 6 35 18z" fill="#5a6470" ${OUT}/>
      <path d="M24 8V3" stroke="#3a2d22" stroke-width="1.400"/>
      <path d="M0 40h14l3 3h8l3-3h20" stroke="#b8312a" stroke-width="2.200" fill="none" stroke-linejoin="round"/>
      <path d="M2 36q4-5 8 0v4H2z" fill="#9a9a93" ${OUT}/>`,

    jingan: `
      <path d="M2 48h44v-4H2z" fill="#f2efe8" ${OUT}/>
      <rect x="8" y="34" width="32" height="10" fill="#c8372b" ${OUT}/>
      <path d="M0 34Q6 34 9 29H39Q42 34 48 34l-3 3H3z" fill="#f2c230" ${OUT}/>
      <rect x="12" y="21" width="24" height="8" fill="#c8372b" ${OUT}/>
      <path d="M5 22Q11 22 14 17H34Q37 22 43 22l-3 2.500H8z" fill="#f2c230" ${OUT}/>
      <rect x="17" y="10" width="14" height="7" fill="#c8372b" ${OUT}/>
      <path d="M11 11Q17 11 19 6H29Q31 11 37 11l-3 2.500H14z" fill="#f2c230" ${OUT}/>
      <path d="M24 6V1" stroke="#f2c230" stroke-width="1.600"/>
      <g class="lm-swing"><path d="M24 3q-3-2 0-3 3 2 0 3z" fill="#fff" opacity=".7"/></g>
      <path d="M16 36v8M24 36v8M32 36v8" stroke="#e9b923" stroke-width="1"/>`,

    xiaolongbao: `
      <ellipse cx="24" cy="45" rx="20" ry="3" fill="#000" opacity=".13"/>
      <path d="M4 36h40v8c0 3-9 4-20 4S4 47 4 44z" fill="#d9b36c" ${OUT}/>
      <path d="M8 38v9M14 39v9M20 40v8M26 40v8M32 39v9M38 38v9" stroke="#a9823f" stroke-width=".9"/>
      <path d="M4 26h40v10c0 3-9 4-20 4S4 39 4 36z" fill="#e6c382" ${OUT}/>
      <path d="M8 28v10M14 29v11M20 30v10M26 30v10M32 29v11M38 28v10" stroke="#b98f4a" stroke-width=".9"/>
      <ellipse cx="24" cy="26" rx="20" ry="4" fill="#f0d9a4" ${OUT}/>
      <circle cx="24" cy="19" r="9" fill="#fffaf0" ${OUT}/>
      <path d="M24 10.500v4M24 19L17.500 14.500M24 19l6.500-4.500M24 19l-8.500 3M24 19l8.500 3M24 19l-5 6.500M24 19l5 6.500" stroke="#d9c9a8" stroke-width="1" stroke-linecap="round"/>
      <circle cx="24" cy="19" r="1.600" fill="#f0e2c0"/>
      <g class="lm-breath"><path d="M12 12q-2-3 0-5t0-4M36 12q2-3 0-5t0-4" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".8"/></g>`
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
    ],
    kyoto: [
      { icon: "kinkaku", size: 40, lat: 35.0394, lon: 135.7292, spot: "kinkakuji", name: { en: "Kinkaku-ji, the Golden Pavilion", ja: "金閣寺", es: "Kinkaku-ji, el Pabellón Dorado" } },
      { icon: "togetsu", size: 40, lat: 35.0094, lon: 135.6778, spot: "arashiyama", name: { en: "Togetsukyō Bridge & bamboo, Arashiyama", ja: "渡月橋と竹林（嵐山）", es: "Puente Togetsukyō y bambú, Arashiyama" } },
      { icon: "maiko", size: 34, lat: 35.0037, lon: 135.7757, dx: -8, dy: -12, name: { en: "Maiko in Gion", ja: "祇園の舞妓さん", es: "Maiko en Gion" } },
      { icon: "kiyomizu", size: 40, lat: 34.9949, lon: 135.785, dx: 16, dy: 2, name: { en: "Kiyomizu-dera", ja: "清水寺", es: "Kiyomizu-dera" } },
      { icon: "kyototower", size: 44, lat: 34.9875, lon: 135.7592, dx: -14, dy: 4, spot: "kyoto-station", name: { en: "Kyoto Tower & Station", ja: "京都タワー・京都駅", es: "Torre y Estación de Kioto" } },
      { icon: "fushimi", size: 40, lat: 34.9671, lon: 135.7727, dx: 8, dy: 6, name: { en: "Fushimi Inari, the red torii gates", ja: "伏見稲荷大社の千本鳥居", es: "Fushimi Inari, las puertas torii rojas" } }
    ],
    osaka: [
      { icon: "osakacastle", size: 44, lat: 34.6873, lon: 135.5262, spot: "osaka-castle", name: { en: "Osaka Castle", ja: "大阪城", es: "Castillo de Osaka" } },
      { icon: "glico", size: 40, lat: 34.6687, lon: 135.5013, dx: 6, dy: -6, spot: "dotonbori", name: { en: "Glico Running Man, Dōtonbori", ja: "グリコサイン（道頓堀）", es: "El corredor de Glico, Dōtonbori" } },
      { icon: "crab", size: 34, lat: 34.6684, lon: 135.5015, dx: 26, dy: 10, name: { en: "The giant crab, Dōtonbori", ja: "かに道楽の巨大かに", es: "El cangrejo gigante, Dōtonbori" } },
      { icon: "lion", size: 40, lat: 34.6618, lon: 135.4972, dx: -10, dy: 2, spot: "namba-yasaka", name: { en: "Lion-head stage, Namba Yasaka Shrine", ja: "難波八阪神社の獅子殿", es: "Escenario de la cabeza de león, Namba Yasaka" } },
      { icon: "tsutenkaku", size: 46, lat: 34.6525, lon: 135.5063, spot: "shinsekai", name: { en: "Tsūtenkaku, Shinsekai", ja: "通天閣（新世界）", es: "Tsūtenkaku, Shinsekai" } },
      { icon: "umeda", size: 46, lat: 34.7052, lon: 135.4903, name: { en: "Umeda Sky Building", ja: "梅田スカイビル", es: "Umeda Sky Building" } }
    ],
    beijing: [
      { icon: "tiananmen", size: 40, lat: 39.9125, lon: 116.3975, spot: "forbidden-city", name: { en: "Tiananmen & the Forbidden City", ja: "天安門と紫禁城", es: "Tiananmen y la Ciudad Prohibida" } },
      { icon: "templeheaven", size: 40, lat: 39.8822, lon: 116.4066, spot: "temple-of-heaven", name: { en: "Temple of Heaven", ja: "天壇", es: "Templo del Cielo" } },
      { icon: "drumtower", size: 38, lat: 39.9418, lon: 116.3946, dy: -4, spot: "drum-tower", name: { en: "Drum Tower", ja: "鼓楼", es: "Torre del Tambor" } },
      { icon: "summerpalace", size: 40, lat: 39.9999, lon: 116.2755, spot: "summer-palace", name: { en: "Summer Palace", ja: "頤和園", es: "Palacio de Verano" } },
      { icon: "birdsnest", size: 44, lat: 39.9929, lon: 116.3965, dx: 10, spot: "olympic-park", name: { en: "Bird's Nest, Olympic Park", ja: "鳥の巣（五輪公園）", es: "El Nido de Pájaro, Parque Olímpico" } },
      { icon: "greatwall", size: 42, lat: 40.3594, lon: 116.0204, wide: true, spot: "great-wall", name: { en: "Great Wall at Badaling", ja: "八達嶺長城", es: "Gran Muralla en Badaling" } }
    ],
    shanghai: [
      { icon: "pearl", size: 50, lat: 31.2397, lon: 121.4998, dx: 4, spot: "the-bund", name: { en: "Oriental Pearl Tower", ja: "東方明珠塔", es: "Torre Perla Oriental" } },
      { icon: "shanghaitower", size: 52, lat: 31.2336, lon: 121.5055, dx: 22, dy: 4, name: { en: "Shanghai Tower", ja: "上海中心大厦", es: "Torre de Shanghái" } },
      { icon: "yugarden", size: 38, lat: 31.2272, lon: 121.4921, dx: 14, dy: 2, spot: "yu-garden", name: { en: "Yu Garden", ja: "豫園", es: "Jardín Yu" } },
      { icon: "xiaolongbao", size: 30, lat: 31.2272, lon: 121.4921, dx: -14, dy: 20, name: { en: "Xiaolongbao, soup dumplings", ja: "小籠包", es: "Xiaolongbao" } },
      { icon: "jingan", size: 38, lat: 31.2235, lon: 121.4456, spot: "jingan-temple", name: { en: "Jing'an Temple", ja: "静安寺", es: "Templo Jing'an" } }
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
