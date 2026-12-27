/*
 * SMB3 — fan remake w przeglądarce (całkowicie nowy, oryginalny kod JS).
 *
 * Uwaga o materiałach źródłowych z Dysku Google (folder "SMB3"):
 * zawierał wyłącznie pliki motywu iGoogle (smb3_r5.xml ... smb3_r12.xml,
 * autor: Justin Knight) oraz pasek graficzny head_tiles.jpg (900x175).
 * Nie było tam kodu źródłowego, ROM-a ani poziomów oryginalnej gry SMB3,
 * więc prawdziwy port kodu Nintendo z tych plików nie jest możliwy.
 * Ta gra powstała od zera jako inspirowana SMB3 platformówka: używa
 * paska head_tiles.jpg jako dalekiego tła oraz palety kolorów z XML-i
 * (#529cc6, #93c6ff, #6bbd73, #e78c52, #d2783f, nagłówek #422108).
 */
(function () {
  "use strict";

  const GAMES = (window.GAMES = window.GAMES || []);

  // ---------- stałe świata ----------
  const W = 960, H = 480, T = 32, ROWS = 15;
  const SOLIDS = new Set(["X", "B", "?", "M", "L", "F", "S", "1", "u", "H", "P"]);
  const ONEWAY = new Set(["=", "C"]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const overlap = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const hash1 = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const pad6 = (n) => String(Math.max(0, n)).padStart(6, "0");

  // ---------- mapy sprite'ów (rysowane piksel po pikselu) ----------
  const SMALL_BODY = [
    "....RRRRRR....",
    "...RRRRRRRRRR.",
    "...HHSSSSSESS.",
    "..HHSSSSSSSSS.",
    "..HSSSSSSSS...",
    "...SSSSSSS....",
    "..RRBBBBRR....",
    ".sRRBBBBRRs...",
    ".SSBBBBBBSS...",
    "...SBBBBBS....",
  ];
  const SMALL_LEGS = {
    idle: [
      "...BBB.BBB....",
      "...BB...BB....",
      "..BBB...BBB...",
      "..BB.....BB...",
      ".OOO.....OOO..",
      ".OOOO....OOOO.",
    ],
    runA: [
      "....BBB.BBB...",
      "...BBB...BBB..",
      "..BB......BB..",
      "..OOO....OOO..",
      ".OOOO....OOOO.",
      ".OOOO....OOOO.",
    ],
    runB: [
      "...BBBBBB.....",
      "....BBBB......",
      "....BBBB......",
      "...BBBB.......",
      "..OOO..OOO....",
      ".OOOO..OOOO...",
    ],
    jump: [
      "..BBBBBBBB....",
      ".BBB....BBB...",
      ".OOO....OOO...",
      "OOO......OOO..",
      "..............",
      "..............",
    ],
  };
  const BIG_BODY = [
    "....RRRRRR....",
    "...RRRRRRRRRR.",
    "...HHSSSSSESS.",
    "..HHSSSSSSSSS.",
    "..HSSSSSSSSS..",
    "...SSSSSSS....",
    "..RRRBBBRRR...",
    ".sRRBBBBBRRs..",
    ".SSBBBBBBBSS..",
    "..SBBBBBBBS...",
    "..BBBBBBBBB...",
    "..BBBBBBBBB...",
  ];
  const BIG_LEGS = {
    idle: [
      "...BBBB.BBBB..",
      "...BBB...BBB..",
      "...BB.....BB..",
      "..BBB.....BBB.",
      "..BB.......BB.",
      ".OOO.......OOO",
      ".OOOO.....OOOO",
      ".OOOO.....OOOO",
    ],
    runA: [
      "....BBB..BBB..",
      "...BBB....BBB.",
      "..BB......BBB.",
      "..OOO......OOO",
      ".OOOO.....OOOO",
      ".OOOO.....OOOO",
      "..............",
      "..............",
    ],
    runB: [
      "....BBBBBB....",
      ".....BBBB.....",
      ".....BBBB.....",
      "....BBBB......",
      "....BBBB......",
      "...OOO.OOO....",
      "..OOOO..OOOO..",
      "..OOOO..OOOO..",
    ],
    jump: [
      "..BBBBBBB.BBB.",
      ".BBB.....BBB..",
      ".OOO.....OOO..",
      "OOO.......OOO.",
      "..............",
      "..............",
      "..............",
      "..............",
    ],
  };
  const PAL_PLAYER = {
    normal: { R: "#e52521", B: "#2747d8", S: "#ffcf9e", s: "#ff9d5c", H: "#8a4b16", E: "#1c1c1c", O: "#8a4b16" },
    fire: { R: "#ffffff", B: "#e83226", S: "#ffcf9e", s: "#ffb36b", H: "#3b2314", E: "#1c1c1c", O: "#e83226" },
  };
  const WALKER_BODY = [
    "....BBBBBB....",
    "..BBWWBBWWBB..",
    "..BBBBBBBBBB..",
    ".BEEBBBBBBEEB.",
    ".WWWWWWWWWWWW.",
    "..BBBBBBBBBB..",
  ];
  const WALKER_LEGS = {
    a: [".KKK....KKK...", ".KKK....KKK...", "KKKK....KKKK.."],
    b: ["....KKKKKK....", "....KKKKKK....", "...KKKKKKKK..."],
  };
  const PAL_WALKER = { B: "#c4662a", W: "#ffe3b8", E: "#201510", K: "#6e3410" };
  const PAL_WALKER_RED = { B: "#e0483e", W: "#ffd9b0", E: "#201510", K: "#8a2a20" };
  const SHELL_MAP = [
    "....GGGGGGGG..",
    "..GGWWWWWWGG..",
    ".GWWGGGGGGWWG.",
    ".GWGGGGGGGGWG.",
    "..GWGGGGGGWG..",
    "...GGGGGGGG...",
  ];
  const PAL_SHELL = { G: "#2fa843", W: "#f4f8e8" };
  const MUSHROOM_MAP = [
    "....RRRRRR....",
    "..RRWWRRWWRR..",
    ".RWWRRRRRRWWR.",
    ".RRRRRRRRRRRR.",
    "..SSSSSSSSSS..",
    "..SSEESSEESS..",
    "..SSSSSSSSSS..",
    "...SSSSSSSS...",
    "....SSSSSS....",
  ];
  const PAL_MUSHROOM = { R: "#e52521", W: "#ffffff", S: "#ffe3b8", E: "#3a2410" };
  const PAL_MUSHROOM_GREEN = { R: "#2fa843", W: "#ffffff", S: "#ffe3b8", E: "#3a2410" };

  // ---------- builder poziomów ----------
  function makeBuilder(width, platforms) {
    const g = Array.from({ length: ROWS }, () => Array(width).fill("."));
    const api = {
      g, width, platforms: platforms || [],
      set(x, y, c) { if (x >= 0 && x < width && y >= 0 && y < ROWS) g[y][x] = c; return api; },
      row(x, y, w, c) { for (let i = 0; i < w; i++) api.set(x + i, y, c); return api; },
      col(x, y, h, c) { for (let i = 0; i < h; i++) api.set(x, y + i, c); return api; },
      rect(x, y, w, h, c) { for (let j = 0; j < h; j++) api.row(x, y + j, w, c); return api; },
      ground(x1, x2, top) {
        const t = top === undefined ? 13 : top;
        for (let x = x1; x <= x2; x++) for (let y = t; y < ROWS; y++) api.set(x, y, "X");
        return api;
      },
      pipe(x, h, withPlant, top) {
        const t = top === undefined ? 13 : top;
        for (let i = 0; i < h; i++) { api.set(x, t - h + i, "P"); api.set(x + 1, t - h + i, "P"); }
        if (withPlant) api.set(x, t - h - 1, "n");
        return api;
      },
      stairsUp(x, h, c) {
        const ch = c || "H";
        for (let i = 0; i < h; i++) for (let y = 13 - (i + 1); y < ROWS; y++) api.set(x + i, y, ch);
        return api;
      },
      stairsDown(x, h, c) {
        const ch = c || "H";
        for (let i = 0; i < h; i++) for (let y = 13 - (h - i); y < ROWS; y++) api.set(x + i, y, ch);
        return api;
      },
      pattern(x, y, str) { for (let i = 0; i < str.length; i++) api.set(x + i, y, str[i]); return api; },
      coinsRow(x, y, n) { for (let i = 0; i < n; i++) api.set(x + i, y, "o"); return api; },
      coinsArc(x, y, n) {
        for (let i = 0; i < n; i++) {
          const lift = Math.round(Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 2);
          api.set(x + i, y - lift, "o");
        }
        return api;
      },
      plat(x, y, x2, c) { api.row(x, y, x2 - x + 1, c || "="); return api; },
    };
    return api;
  }

  function buildLevels() {
    const levels = [];

    // ===== ŚWIAT 1-1: Zielone Wzgórza (dzień) =====
    {
      const b = makeBuilder(178);
      b.ground(0, 45).ground(49, 117).ground(122, 177);
      b.set(2, 12, "p");
      b.set(10, 9, "?");
      b.pattern(16, 9, "B?BMB");
      b.coinsRow(22, 8, 3);
      b.pipe(26, 3, false);
      b.pipe(31, 4, true);
      b.pipe(37, 2, false);
      b.pipe(42, 5, true);
      b.coinsArc(46, 10, 3);
      b.set(53, 9, "L");
      b.pattern(57, 9, "BB?BB");
      b.coinsRow(58, 6, 4);
      b.set(65, 12, "k"); b.set(70, 12, "g");
      b.stairsUp(74, 4).stairsDown(79, 4);
      b.pattern(84, 6, "B?B?B");
      b.set(90, 12, "^");
      b.plat(92, 5, 98, "C");
      b.coinsRow(92, 4, 3).set(95, 4, "S").coinsRow(97, 4, 2);
      b.set(102, 12, "v");
      b.pipe(106, 4, true);
      b.pipe(112, 2, false);
      b.pattern(114, 9, "BL");
      b.coinsArc(118, 10, 4);
      b.set(125, 12, "g"); b.set(129, 12, "k"); b.set(131, 12, "g");
      b.pattern(133, 6, "B?B?B");
      b.coinsRow(133, 5, 5);
      b.set(152, 12, "g"); b.set(154, 12, "g"); b.set(156, 12, "k");
      b.stairsUp(158, 7).stairsDown(166, 7);
      b.set(169, 9, "S");
      b.set(175, 12, "T");
      levels.push({ world: "1-1", name: "Zielone Wzgórza", theme: "day", b });
    }

    // ===== ŚWIAT 1-2: Zachód Słońca =====
    {
      const b = makeBuilder(186, [
        { x: 71, y: 10, w: 3, axis: "x", dist: 12, speed: 0.65, phase: 0, style: "wood" },
      ]);
      b.ground(0, 29).ground(33, 52).ground(54, 69).ground(88, 112).ground(116, 137).ground(141, 160).ground(164, 185);
      b.set(2, 12, "p");
      b.set(9, 9, "F");
      b.pattern(13, 9, "B?B");
      b.pipe(20, 3, true);
      b.pipe(25, 5, true);
      b.coinsArc(30, 10, 3);
      b.set(36, 9, "M");
      b.pattern(40, 9, "B?B?B");
      b.set(44, 12, "k"); b.set(47, 12, "g"); b.set(49, 12, "g");
      b.set(51, 12, "^");
      b.plat(53, 5, 59, "C");
      b.coinsRow(53, 4, 3).set(56, 4, "S").coinsRow(58, 4, 2);
      b.set(63, 12, "v");
      b.set(66, 9, "L");
      b.coinsRow(74, 8, 3).coinsRow(80, 8, 3).coinsRow(84, 8, 3);
      b.pipe(92, 4, true);
      b.pipe(98, 3, true);
      b.set(103, 7, "w");
      b.set(107, 12, "g");
      b.stairsUp(109, 4);
      b.coinsArc(113, 10, 3);
      b.pattern(120, 9, "BFBB");
      b.set(126, 12, "k"); b.set(130, 12, "g"); b.set(133, 12, "g");
      b.set(136, 12, "^");
      b.plat(138, 10, 140, "=");
      b.coinsRow(138, 8, 3);
      b.set(145, 7, "w"); b.set(150, 9, "w");
      b.pipe(154, 5, true);
      b.pattern(162, 6, "B?B");
      b.stairsUp(166, 8).stairsDown(175, 8);
      b.set(183, 12, "T");
      levels.push({ world: "1-2", name: "Zachód Słońca", theme: "sunset", b });
    }

    // ===== ŚWIAT 1-3: Nocna Twierdza =====
    {
      const b = makeBuilder(192, [
        { x: 93, y: 11, w: 3, axis: "x", dist: 5, speed: 0.55, phase: 0, style: "dark" },
        { x: 158, y: 7, w: 3, axis: "y", dist: 5, speed: 0.6, phase: 0.3, style: "wood" },
      ]);
      b.ground(0, 25).ground(31, 58).ground(64, 91).ground(100, 124).ground(130, 156).ground(165, 191);
      // dna lawy w przepaściach
      const lava = (x1, x2) => { for (let x = x1; x <= x2; x++) b.set(x, 14, "Z"); };
      lava(26, 30); lava(59, 63); lava(92, 99); lava(125, 129); lava(157, 164);
      b.set(2, 12, "p");
      b.set(9, 9, "F");
      b.pattern(13, 9, "BMB");
      b.col(18, 9, 4, "H"); // mur do przeskoczenia
      b.coinsRow(20, 8, 4);
      b.pipe(34, 4, true);
      b.pipe(40, 3, true);
      b.plat(44, 8, 52, "=");
      b.set(48, 7, "1");
      b.coinsRow(44, 6, 9);
      b.set(56, 12, "k");
      b.pattern(50, 9, "B?BB");
      b.set(66, 12, "v");
      b.set(72, 6, "w");
      b.set(76, 12, "g"); b.set(78, 12, "g");
      b.stairsUp(80, 6);
      b.set(87, 12, "^");
      b.plat(89, 4, 95, "C");
      b.set(92, 3, "L");
      b.coinsRow(89, 2, 7);
      b.coinsRow(94, 9, 5);
      b.set(104, 12, "g"); b.set(106, 12, "g"); b.set(108, 12, "k");
      b.pipe(113, 5, true);
      b.pipe(119, 3, true);
      b.set(122, 9, "F");
      b.set(124, 12, "^");
      b.plat(126, 9, 129, "=");
      b.coinsRow(126, 7, 4);
      b.set(131, 12, "v");
      b.col(135, 8, 5, "H");
      b.pattern(138, 9, "B?B");
      b.col(142, 9, 4, "H");
      b.set(146, 12, "k"); b.set(149, 12, "g");
      b.set(152, 7, "w");
      b.coinsRow(159, 9, 5);
      b.set(168, 9, "S");
      b.stairsUp(170, 8).stairsDown(180, 8);
      b.set(188, 12, "T");
      levels.push({ world: "1-3", name: "Nocna Twierdza", theme: "night", b });
    }
    return levels;
  }

  const LEVEL_DEFS = buildLevels();
  const THEMES = {
    day: { skyTop: "#4a86e8", skyBot: "#a8d4ff", hill: "#69b84e", hillDark: "#3f8f3a", groundTop: "#58b13e", dirt: "#e09a52", dirtDark: "#c4743a", pipe: "#2fae3f", pipeDark: "#147a27", strip: "rgba(0,0,0,0)" },
    sunset: { skyTop: "#7a4fa3", skyBot: "#ffab62", hill: "#7a9a4e", hillDark: "#55683a", groundTop: "#6da844", dirt: "#d98a4a", dirtDark: "#b4662f", pipe: "#3d9e4a", pipeDark: "#1d6e2b", strip: "rgba(255,122,40,0.34)" },
    night: { skyTop: "#0d1638", skyBot: "#33477e", hill: "#2f4a3a", hillDark: "#1e3327", groundTop: "#3f7d4a", dirt: "#9a7a5c", dirtDark: "#75583f", pipe: "#2a8a3a", pipeDark: "#14501f", strip: "rgba(18,26,84,0.48)" },
  };

  // ---------- gra ----------
  function mount(stage) {
    const params = new URLSearchParams(window.location.search || "");
    const initialLevel = clamp(parseInt(params.get("smb3-level") || "1", 10) - 1 || 0, 0, LEVEL_DEFS.length - 1);
    const autostart = params.get("smb3-autostart") === "1";
    const startXTiles = parseInt(params.get("smb3-x") || "", 10);

    const panel = document.createElement("div");
    panel.className = "panel smb3-panel";
    panel.innerHTML = `
      <h2 class="game-title">🍄 Super SMB3 — Fan Remake</h2>
      <img class="smb3-banner" src="assets/games/smb3/head_tiles.jpg" alt="Pasek head_tiles.jpg z folderu SMB3 na Dysku Google" />
      <p class="status smb3-status">Ładowanie…</p>
      <div class="smb3-screen">
        <canvas class="smb3-canvas" width="${W}" height="${H}" tabindex="0"
          aria-label="Gra SMB3. Strzałki lub WASD: ruch, Spacja: skok, Shift lub X: bieg i ogień."></canvas>
        <div class="smb3-touch" aria-hidden="false">
          <div class="smb3-cluster">
            <button type="button" class="smb3-tbtn" data-k="left" aria-label="W lewo">◀</button>
            <button type="button" class="smb3-tbtn" data-k="down" aria-label="Kucanie">▼</button>
            <button type="button" class="smb3-tbtn" data-k="right" aria-label="W prawo">▶</button>
          </div>
          <div class="smb3-cluster">
            <button type="button" class="smb3-tbtn smb3-tbtn-b" data-k="run" aria-label="Bieg / ogień">B</button>
            <button type="button" class="smb3-tbtn smb3-tbtn-a" data-k="jump" aria-label="Skok">A</button>
          </div>
        </div>
      </div>
      <div class="row smb3-row">
        <button type="button" class="btn smb3-start">▶ Start</button>
        <button type="button" class="btn ghost smb3-sound">🔊 Dźwięk: włączony</button>
        <button type="button" class="btn ghost smb3-fs">⛶ Pełny ekran</button>
      </div>
      <p class="smb3-helpbar">
        ← → / A D — ruch &middot; <b>Spacja / ↑ / W</b> — skok (przytrzymaj = wyżej) &middot;
        <b>Shift / X</b> — bieg, u ognistego: strzał ognia &middot; ↓ — kucanie &middot; <b>P</b> — pauza<br/>
        Biegnij do pełnego paska <b>P</b>, a potem trzymaj skok = lot ogonem (postać Szop).
        Na telefonie graj przyciskami A / B na ekranie.
      </p>
      <p class="smb3-source">
        Materiały z Dysku: folder <b>SMB3</b> zawierał tylko pliki motywu iGoogle
        (<code>smb3_r5.xml … smb3_r12.xml</code>) i grafikę <code>head_tiles.jpg</code> — bez kodu ani ROM-a gry.
        Powyższy pasek i kolory stamtąd pochodzą; sama platformówka została napisana od nowa w JavaScript.
      </p>`;
    stage.appendChild(panel);

    const canvas = panel.querySelector(".smb3-canvas");
    const ctx = canvas.getContext("2d");
    const statusEl = panel.querySelector(".smb3-status");
    const startBtn = panel.querySelector(".smb3-start");
    const soundBtn = panel.querySelector(".smb3-sound");
    const fsBtn = panel.querySelector(".smb3-fs");
    const screenEl = panel.querySelector(".smb3-screen");
    ctx.imageSmoothingEnabled = false;

    // ---------- dźwięk (WebAudio, wszystko proceduralne) ----------
    let actx = null, masterGain = null, noiseBuf = null, audioOn = true;
    function ensureAudio() {
      if (!audioOn) return;
      try {
        if (!actx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          actx = new AC();
          masterGain = actx.createGain();
          masterGain.gain.value = 0.9;
          masterGain.connect(actx.destination);
          noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.3, actx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (actx.state === "suspended") actx.resume();
      } catch (e) { /* cisza jest OK */ }
    }
    function tone(freq, dur, type, vol, slideTo, delay) {
      if (!actx || !audioOn) return;
      try {
        const t = actx.currentTime + (delay || 0);
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || "square";
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
        g.gain.setValueAtTime(vol || 0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g); g.connect(masterGain);
        o.start(t); o.stop(t + dur + 0.02);
      } catch (e) { /* ignore */ }
    }
    function noiseBurst(dur, vol, delay) {
      if (!actx || !audioOn || !noiseBuf) return;
      try {
        const t = actx.currentTime + (delay || 0);
        const src = actx.createBufferSource(); src.buffer = noiseBuf;
        const g = actx.createGain();
        g.gain.setValueAtTime(vol || 0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(g); g.connect(masterGain);
        src.start(t); src.stop(t + dur + 0.02);
      } catch (e) { /* ignore */ }
    }
    const sfx = {
      jump(big) { tone(big ? 220 : 320, 0.16, "square", 0.045, big ? 520 : 760); },
      coin() { tone(988, 0.07, "square", 0.05); tone(1319, 0.32, "square", 0.05, null, 0.07); },
      bump() { tone(140, 0.08, "square", 0.06, 90); },
      breakBrick() { noiseBurst(0.18, 0.1); tone(180, 0.12, "triangle", 0.08, 60); },
      sprout() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.09, "square", 0.045, null, i * 0.06)); },
      power() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.1, "square", 0.045, null, i * 0.07)); },
      oneUp() { [659, 784, 1319, 1047, 1175, 1319].forEach((f, i) => tone(f, 0.12, "square", 0.05, null, i * 0.09)); },
      stomp() { tone(420, 0.14, "square", 0.06, 130); noiseBurst(0.08, 0.05); },
      kick() { tone(240, 0.1, "square", 0.07, 500); },
      fire() { tone(900, 0.18, "sawtooth", 0.035, 180); },
      hurt() { [392, 370, 349, 330].forEach((f, i) => tone(f, 0.11, "square", 0.055, null, i * 0.09)); },
      spring() { tone(180, 0.22, "sine", 0.07, 950); },
      checkpoint() { tone(784, 0.1, "square", 0.05); tone(1175, 0.22, "square", 0.05, null, 0.1); },
      pfull() { tone(1568, 0.08, "square", 0.05); tone(2093, 0.16, "square", 0.05, null, 0.08); },
      tick() { tone(1200, 0.04, "square", 0.03); },
      flag() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.13, "square", 0.05, null, i * 0.11)); },
      death() {
        [988, 988, 988, 784, 659, 523, 440, 392, 330, 262].forEach((f, i) =>
          tone(f, i < 3 ? 0.12 : 0.2, "square", 0.05, null, 0.25 + i * 0.16));
      },
      gameOver() { [523, 440, 392, 330, 262].forEach((f, i) => tone(f, 0.24, "triangle", 0.06, null, i * 0.22)); },
    };
    // prosta, oryginalna pętla muzyczna (tylko podczas gry)
    const MUSIC_LEAD = [523, 659, 784, 659, 880, 784, 659, 587, 523, 659, 784, 1047, 880, 784, 659, 587, 698, 880, 1047, 880, 659, 784, 880, 784, 784, 659, 587, 523, 587, 659, 784, 0];
    const MUSIC_BASS = [131, 196, 165, 196, 110, 165, 131, 196, 87, 131, 110, 131, 98, 147, 123, 147];
    function musicStep(step) {
      if (mode !== "play" || paused) return;
      const lead = MUSIC_LEAD[step % 32];
      if (lead) tone(lead, 0.16, "square", 0.011);
      if (step % 2 === 0) tone(MUSIC_BASS[(step / 2) % 16], 0.18, "triangle", 0.018);
    }

    // ---------- stan gry ----------
    let mode = "title"; // title | intro | play | dying | clear | gameover | win
    let paused = false;
    let frame = 0;
    let levelIndex = initialLevel;
    let def = LEVEL_DEFS[levelIndex];
    let grid = [], levelW = 0;
    let theme = THEMES.day;
    let coinsList = [], enemies = [], plants = [], items = [], fireballs = [], particles = [], popups = [];
    let platforms = [], checkpoints = [], pole = null, activeCheckpoint = null;
    let camX = 0, shakeT = 0;
    let score = 0, coinCount = 0, lives = 3, timeLeft = 300, timerFrame = 0;
    let best = 0;
    try { best = parseInt(localStorage.getItem("smb3-best-score") || "0", 10) || 0; } catch (e) { best = 0; }
    let deathCause = "enemy", deathT = 0, introT = 0, clearPhase = 0, clearT = 0, flagY = 0, winT = 0;
    let titleT = 0, stompChain = 0, musicCounter = 0;
    const bumpAnims = new Map(); // "x,y" -> frame start
    const springAnims = new Map();
    const keys = { left: false, right: false, down: false, jump: false, run: false };
    let jumpBuffer = 0, coyote = 0, prevJump = false, dropTimer = 0, prevPlayerX = 0;

    const FORM_NAMES = ["MAŁY", "DUŻY", "SZOP", "OGNISTY"];
    const player = {
      x: 64, y: 380, w: 22, h: 28, vx: 0, vy: 0, facing: 1, form: 0,
      grounded: false, crouch: false, invuln: 0, star: 0, pMeter: 0, pWasFull: false,
      animDist: 0, tailSpin: 0, fireCooldown: 0, standingPlatform: null, skidding: false,
    };
    function setPlayerForm(f, keepBottom) {
      const oldH = player.h;
      player.form = f;
      player.h = f === 0 ? 28 : 44;
      if (keepBottom !== false) player.y += oldH - player.h;
      if (player.h > 28) player.y -= 0; // pozycja ustalona w grow() przed wywołaniem
    }
    function growTo(f) {
      if (player.form === 0 && f > 0) {
        // czy jest miejsce nad głową?
        const test = { x: player.x, y: player.y - 16, w: player.w, h: 44 };
        const blocked = tilesOverlapSolid(test);
        if (blocked && player.grounded) return false;
        player.y -= 16;
      }
      player.form = f;
      player.h = f === 0 ? 28 : 44;
      return true;
    }
    function tilesOverlapSolid(e) {
      const x1 = Math.floor(e.x / T), x2 = Math.floor((e.x + e.w - 1) / T);
      const y1 = Math.floor(e.y / T), y2 = Math.floor((e.y + e.h - 1) / T);
      for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++)
        if (SOLIDS.has(tileAt(tx, ty))) return true;
      return false;
    }

    function tileAt(tx, ty) {
      if (tx < 0 || tx >= levelW || ty < 0 || ty >= ROWS) return ".";
      return grid[ty][tx];
    }
    function isSolid(tx, ty) { return SOLIDS.has(tileAt(tx, ty)); }

    function makeEnemy(type, tx, ty) {
      const base = { type, state: "walk", dir: -1, timer: 0, active: false, dead: false, vx: 0, vy: 0, grounded: false, phase: tx * 1.7, hasWings: false, homeX: 0, homeY: 0 };
      if (type === "g") return Object.assign(base, { x: tx * T + 3, y: (ty + 1) * T - 24, w: 26, h: 24, kind: "walker" });
      if (type === "w") {
        const cx = tx * T + 16, cy = ty * T + 16;
        return Object.assign(base, { x: cx - 13, y: cy - 12, w: 26, h: 24, kind: "walker", hasWings: true, dir: 1, homeX: cx, homeY: cy });
      }
      // k = żółw
      return Object.assign(base, { x: tx * T + 3, y: (ty + 1) * T - 30, w: 26, h: 30, kind: "turtle", wakeT: 0 });
    }

    function loadLevel(idx) {
      levelIndex = idx;
      def = LEVEL_DEFS[idx];
      theme = THEMES[def.theme];
      levelW = def.b.width;
      grid = def.b.g.map((r) => r.slice());
      coinsList = []; enemies = []; plants = []; checkpoints = [];
      items = []; fireballs = []; particles = []; popups = [];
      bumpAnims.clear(); springAnims.clear();
      pole = null; activeCheckpoint = null;
      let startTx = 2, startTy = 12;
      for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < levelW; tx++) {
        const ch = grid[ty][tx];
        if (ch === "p") { startTx = tx; startTy = ty; grid[ty][tx] = "."; }
        else if (ch === "o") { coinsList.push({ x: tx * T + 16, y: ty * T + 16, taken: false, phase: tx * 0.6 + ty }); grid[ty][tx] = "."; }
        else if (ch === "g" || ch === "k" || ch === "w") { enemies.push(makeEnemy(ch, tx, ty)); grid[ty][tx] = "."; }
        else if (ch === "n") {
          plants.push({ cx: tx * T + 32, pipeTopY: (ty + 1) * T, w: 28, h: 56, state: "hide", t: -Math.floor(hash1(tx * 3 + ty) * 160), ratio: 0, dead: false, phase: tx });
          grid[ty][tx] = ".";
        } else if (ch === "v") { checkpoints.push({ tx, x: tx * T + 16, baseY: (ty + 1) * T, active: false }); grid[ty][tx] = "."; }
        else if (ch === "T") { pole = { tx, x: tx * T + 16, baseY: (ty + 1) * T, topY: (ty - 8) * T }; grid[ty][tx] = "."; }
      }
      platforms = def.b.platforms.map((p) => ({
        x: p.x * T, y: p.y * T, w: p.w * T, h: 14,
        homeX: p.x * T, homeY: p.y * T, axis: p.axis, range: p.dist * T,
        speed: p.speed, s: p.phase || 0, dx: 0, dy: 0, style: p.style || "wood",
      }));
      resetPlayer(startTx * T + 5, (startTy + 1) * T);
      if (startXTiles && Number.isFinite(startXTiles)) {
        player.x = clamp(startXTiles * T, 0, levelW * T - player.w);
        // postaw na ziemi szukając w dół od startu
        for (let ty = 0; ty < ROWS; ty++) {
          if (isSolid(Math.floor(player.x / T), ty)) { player.y = ty * T - player.h; break; }
        }
      }
      camX = clamp(player.x - W * 0.4, 0, Math.max(0, levelW * T - W));
      flagY = pole ? pole.topY + 24 : 0;
      stompChain = 0;
    }

    function resetPlayer(px, bottomY) {
      player.x = px;
      player.y = bottomY - player.h;
      player.vx = 0; player.vy = 0; player.facing = 1;
      player.grounded = false; player.crouch = false;
      player.invuln = 0; player.star = 0; player.pMeter = 0; player.pWasFull = false;
      player.tailSpin = 0; player.fireCooldown = 0; player.standingPlatform = null; player.skidding = false;
      player.flying = false;
      jumpBuffer = 0; coyote = 0; dropTimer = 0;
    }

    // ---------- kolizje z kafelkami ----------
    function moveCollide(e, isPlayer) {
      const blk = { wall: false, bump: null, landed: false };
      // X
      e.x += e.vx;
      let ty1 = Math.floor(e.y / T), ty2 = Math.floor((e.y + e.h - 1) / T);
      if (e.vx > 0) {
        const tx = Math.floor((e.x + e.w) / T);
        for (let ty = ty1; ty <= ty2; ty++) if (isSolid(tx, ty)) { e.x = tx * T - e.w - 0.01; blk.wall = true; break; }
      } else if (e.vx < 0) {
        const tx = Math.floor(e.x / T);
        for (let ty = ty1; ty <= ty2; ty++) if (isSolid(tx, ty)) { e.x = (tx + 1) * T + 0.01; blk.wall = true; break; }
      }
      // Y
      const prevBottom = e._prevBottom !== undefined ? e._prevBottom : e.y + e.h;
      e.y += e.vy;
      blk.landed = false;
      const tx1 = Math.floor(e.x / T), tx2 = Math.floor((e.x + e.w - 1) / T);
      if (e.vy > 0) {
        const ty = Math.floor((e.y + e.h) / T);
        for (let tx = tx1; tx <= tx2; tx++) {
          const ch = tileAt(tx, ty);
          if (SOLIDS.has(ch)) { e.y = ty * T - e.h; e.vy = 0; blk.landed = true; break; }
          if (isPlayer && ONEWAY.has(ch) && prevBottom <= ty * T + 1 && dropTimer <= 0) {
            e.y = ty * T - e.h; e.vy = 0; blk.landed = true; break;
          }
        }
      } else if (e.vy < 0) {
        const ty = Math.floor(e.y / T);
        const centerTx = Math.floor((e.x + e.w / 2) / T);
        let hitTx = -1;
        for (let tx = tx1; tx <= tx2; tx++) if (isSolid(tx, ty)) { hitTx = tx; break; }
        if (hitTx >= 0) {
          if (isSolid(centerTx, ty)) hitTx = centerTx;
          e.y = (ty + 1) * T + 0.01; e.vy = 0;
          blk.bump = { tx: hitTx, ty };
        }
      }
      e.x = clamp(e.x, 0, levelW * T - e.w);
      return blk;
    }

    // ---------- efekty / punkty ----------
    function addScore(n, x, y) {
      score += n;
      if (x !== undefined) popups.push({ x, y, text: String(n), t: 0 });
      if (score > best) { /* zapis na koniec gry / zwycięstwa */ }
    }
    function addCoin(x, y) {
      coinCount++;
      addScore(200);
      sfx.coin();
      spawnParticles(x, y, 6, "#ffd93b", 1.6);
      if (coinCount >= 100) { coinCount -= 100; lives = Math.min(99, lives + 1); sfx.oneUp(); popupAtPlayer("1UP"); }
    }
    function popupAtPlayer(text) { popups.push({ x: player.x + player.w / 2, y: player.y - 6, text, t: 0 }); }
    function spawnParticles(x, y, n, color, speed, grav) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = (0.4 + Math.random() * 0.6) * (speed || 2);
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 22 + Math.random() * 14, maxLife: 36, color, size: 2 + Math.random() * 3, grav: grav === undefined ? 0.12 : grav, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
      }
    }
    function brickParticles(tx, ty) {
      const cols = ["#d8703a", "#b8522a", "#f09a52", "#8f3d1c"];
      for (let i = 0; i < 4; i++) {
        const ox = (i % 2) * 14 + 3, oy = Math.floor(i / 2) * 14 + 3;
        particles.push({
          x: tx * T + ox + 7, y: ty * T + oy + 7,
          vx: (i % 2 ? 1.8 : -1.8) * (0.7 + Math.random() * 0.5), vy: -3.4 - Math.random() * 1.6,
          life: 48, maxLife: 48, color: cols[i], size: 13, grav: 0.28, rot: Math.random(), vr: (Math.random() - 0.5) * 0.3,
        });
      }
    }
    const CHAIN = [100, 200, 400, 500, 800, 1000, 2000, 4000];
    function chainScore(x, y) {
      const v = CHAIN[Math.min(stompChain, CHAIN.length - 1)];
      stompChain++;
      addScore(v, x, y);
      return v;
    }

    // ---------- bloki ----------
    const BLOCK_CONTENT = { "?": "coin", "M": "mushroom", "L": "leaf", "F": "flower", "S": "star", "1": "oneup" };
    function handleBump(tx, ty) {
      const ch = tileAt(tx, ty);
      const cx = tx * T + 16, topY = ty * T;
      if (ch === "B") {
        if (player.form >= 1) {
          grid[ty][tx] = ".";
          brickParticles(tx, ty);
          addScore(50);
          sfx.breakBrick();
          shakeT = 5;
        } else {
          bumpAnims.set(tx + "," + ty, frame);
          sfx.bump();
          bounceEnemiesOnTile(tx, ty);
        }
        return;
      }
      const content = BLOCK_CONTENT[ch];
      if (!content) { sfx.bump(); return; }
      grid[ty][tx] = "u";
      bumpAnims.set(tx + "," + ty, frame);
      bounceEnemiesOnTile(tx, ty);
      if (content === "coin") {
        addCoin(cx, topY - 14);
        items.push({ kind: "coinwork", x: cx - 9, y: topY - 8, w: 18, h: 24, vx: 0, vy: -4.2, t: 0, state: "anim" });
      } else {
        sfx.sprout();
        items.push({
          kind: content, x: tx * T + 3, y: topY - 4, w: 26, h: 26, vx: 0, vy: 0, dir: 1,
          state: "rise", t: 0, fromY: topY - 2, phase: Math.random() * 6, grounded: false,
        });
      }
    }
    function bounceEnemiesOnTile(tx, ty) {
      const tileTop = ty * T, tileL = tx * T, tileR = tileL + T;
      enemies.forEach((e) => {
        if (e.dead || e.state === "flip" || e.state === "squash") return;
        if (Math.abs(e.y + e.h - tileTop) < 3 && e.x + e.w > tileL && e.x < tileR) {
          if (e.kind === "walker" && e.hasWings) { e.hasWings = false; e.vy = -3; }
          else killEnemy(e, "flip", tx * T + 16, tileTop - 10);
        }
      });
    }

    // ---------- power-upy ----------
    function applyPowerup(kind, x, y) {
      if (kind === "mushroom") {
        if (player.form === 0) { if (growTo(1)) { sfx.power(); addScore(1000, x, y); popupAtPlayer("DUŻY!"); return; } }
        addScore(1000, x, y); sfx.power();
      } else if (kind === "leaf") {
        growTo(2); // ustawia formę 2 i wysokość (z korektą y gdy rośnie z małej)
        sfx.power(); addScore(1000, x, y); popupAtPlayer("SZOP!");
      } else if (kind === "flower") {
        if (player.form === 0) growTo(1);
        player.form = 3; player.h = 44;
        sfx.power(); addScore(1000, x, y); popupAtPlayer("OGIEŃ!");
      } else if (kind === "star") {
        player.star = 600;
        sfx.power(); addScore(1000, x, y); popupAtPlayer("GWIAZDA!");
      } else if (kind === "oneup") {
        lives = Math.min(99, lives + 1);
        sfx.oneUp(); addScore(1000, x, y); popupAtPlayer("1UP");
      }
      updateStatus();
    }
    function hurtPlayer(fromX) {
      if (player.invuln > 0 || player.star > 0 || mode !== "play") return;
      sfx.hurt();
      shakeT = 8;
      if (player.form === 0) { die("enemy"); return; }
      // obniżenie formy
      if (player.form === 1) {
        player.form = 0; player.h = 28; player.y += 16;
      } else {
        player.form = 1; player.h = 44;
      }
      player.invuln = 130;
      player.vx = (player.x + player.w / 2 < fromX ? -2.2 : 2.2);
      player.vy = -3;
      player.pMeter = 0; player.pWasFull = false;
      popupAtPlayer("AU!");
      updateStatus();
    }
    function die(cause) {
      if (mode !== "play") return;
      mode = "dying"; deathCause = cause; deathT = 0;
      player.vx = 0;
      if (cause === "pit") { player.vy = 2; tone(600, 0.5, "sine", 0.05, 120); }
      else { player.vy = -8.5; sfx.death(); }
      saveBest();
      updateStatus();
    }
    function saveBest() {
      if (score > best) {
        best = score;
        try { localStorage.setItem("smb3-best-score", String(best)); } catch (e) { /* ignore */ }
      }
    }
    function finishDeath() {
      lives--;
      if (lives <= 0) {
        mode = "gameover";
        sfx.gameOver();
        saveBest();
      } else {
        player.form = 0; player.h = 28;
        loadLevel(levelIndex);
        player.form = 0; player.h = 28;
        if (activeCheckpointKeep) {
          // loadLevel resetuje checkpointy — przywróć ten zapisany
          const cp = checkpoints.find((c) => Math.abs(c.x - activeCheckpointKeep.x) < 2);
          if (cp) {
            cp.active = true; activeCheckpoint = cp;
            player.x = cp.x - player.w / 2;
            player.y = cp.baseY - player.h;
            camX = clamp(player.x - W * 0.4, 0, Math.max(0, levelW * T - W));
          }
        }
        timeLeft = 300; timerFrame = 0;
        mode = "intro"; introT = 0;
      }
      updateStatus();
    }
    let activeCheckpointKeep = null;

    // ---------- wrogowie ----------
    function killEnemy(e, mode2, x, y) {
      if (e.dead) return;
      const cx = e.x + e.w / 2, cy = e.y + 4;
      if (mode2 === "squash" && e.kind === "walker" && !e.hasWings) {
        e.state = "squash"; e.timer = 0; e.vx = 0; e.vy = 0;
        chainScore(cx, cy);
        sfx.stomp();
        spawnParticles(cx, e.y + e.h, 6, "#c4662a", 1.4);
        return;
      }
      e.state = "flip"; e.timer = 0; e.vy = -7; e.vx = (e.dir || -1) * 0.8; e.dead = true;
      chainScore(x !== undefined ? x : cx, y !== undefined ? y : cy);
      sfx.stomp();
      spawnParticles(cx, cy, 8, e.kind === "turtle" ? "#2fa843" : "#c4662a", 1.8);
    }
    function groundAhead(e) {
      const frontX = e.dir > 0 ? e.x + e.w + 3 : e.x - 3;
      const tx = Math.floor(frontX / T);
      const ty = Math.floor((e.y + e.h + 4) / T);
      return isSolid(tx, ty) || ONEWAY.has(tileAt(tx, ty));
    }

    // ---------- gracz ----------
    function updatePlayer() {
      const wasGrounded = player.grounded;
      const fallSpeed = player.vy;
      player._prevBottom = player.y + player.h;
      player.standingPlatform = player.standingPlatform; // niesione w updatePlatforms wcześniej

      const dirIn = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      player.crouch = !!(keys.down && player.grounded && player.form > 0);
      const runHeld = keys.run;
      const maxSpeed = runHeld ? 4.7 : 2.75;
      player.skidding = false;

      if (player.grounded) {
        if (player.crouch) {
          player.vx = 0;
        } else if (dirIn !== 0) {
          const reversing = Math.sign(player.vx) === -dirIn && Math.abs(player.vx) > 1.2;
          if (reversing) {
            player.vx += dirIn * 0.38;
            player.skidding = true;
            if (frame % 7 === 0) spawnParticles(player.x + player.w / 2 - dirIn * 8, player.y + player.h - 2, 1, "#d8cfc0", 0.7, 0.05);
          } else {
            player.vx += dirIn * (runHeld ? 0.17 : 0.13);
          }
          if (Math.sign(player.vx) === dirIn || Math.abs(player.vx) < 0.4) player.facing = dirIn;
        } else {
          // tarcie
          const f = 0.3;
          if (Math.abs(player.vx) <= f) player.vx = 0; else player.vx -= Math.sign(player.vx) * f;
        }
        // miękki limit prędkości na ziemi
        if (dirIn !== 0 && Math.abs(player.vx) > maxSpeed) {
          const excessSteps = 0.06;
          player.vx -= Math.sign(player.vx) * excessSteps;
          if (Math.sign(player.vx) !== dirIn || Math.abs(player.vx) < maxSpeed) player.vx = clamp(player.vx, -maxSpeed, maxSpeed);
          if (Math.abs(player.vx) < maxSpeed) player.vx = clamp(player.vx, -maxSpeed, maxSpeed);
        }
      } else {
        if (dirIn !== 0) {
          player.vx += dirIn * 0.11;
          player.facing = dirIn;
        }
        player.vx = clamp(player.vx, -5.4, 5.4);
      }
      if (player.grounded && dirIn === 0) player.vx = clamp(player.vx, -5.4, 5.4);

      // skok: bufor + czas kojota
      if (jumpBuffer > 0) jumpBuffer--;
      if (player.grounded) coyote = 6; else if (coyote > 0) coyote--;
      if (dropTimer > 0) dropTimer--;

      const onOneWay = player.grounded && (() => {
        const ty = Math.floor((player.y + player.h - 1) / T);
        const tx = Math.floor((player.x + player.w / 2) / T);
        return ONEWAY.has(tileAt(tx, ty));
      })();

      if (jumpBuffer > 0 && (player.grounded || coyote > 0)) {
        jumpBuffer = 0; coyote = 0;
        if (keys.down && onOneWay) {
          dropTimer = 12; player.grounded = false; player.y += 2;
        } else if (!player.crouch) {
          player.vy = -10.9 - Math.min(1.2, Math.abs(player.vx) * 0.18);
          player.grounded = false;
          sfx.jump(player.form > 0);
          spawnParticles(player.x + player.w / 2, player.y + player.h, 4, "#e8e0d0", 1, 0.06);
        }
      }

      // lot ogonem (Szop + pełne P + trzymany skok w powietrzu);
      // raz rozpoczęty lot trwa, aż pasek P się wyczerpie (jak w SMB3)
      const flying = player.form === 2 && !player.grounded && keys.jump && player.pMeter > 0.02 &&
        (player.pMeter >= 0.99 || player.flying);
      player.flying = flying;
      if (flying) {
        player.vy += (-2.1 - player.vy) * 0.2;
        player.pMeter = Math.max(0, player.pMeter - 0.0038);
        if (player.pMeter <= 0.02) { player.pMeter = 0; player.pWasFull = false; player.flying = false; }
        if (jumpBuffer > 0) { player.vy = -4.4; jumpBuffer = 0; }
      } else {
        const grav = (player.vy < 0 && keys.jump) ? 0.32 : 0.55;
        player.vy += grav;
        // puszczenie skoku przycina wznoszenie
        if (!keys.jump && prevJump && player.vy < -4.3) player.vy = -4.3;
      }
      player.vy = Math.min(player.vy, 11.5);

      // strzał ogniem (Szop też ma obrót ogona po naciśnięciu B w powietrzu)
      if (player.fireCooldown > 0) player.fireCooldown--;
      if (player.tailSpin > 0) player.tailSpin--;
      if (runPressedEdge) {
        runPressedEdge = false;
        if (player.form === 3 && player.fireCooldown <= 0 && fireballs.length < 2 && mode === "play") {
          player.fireCooldown = 13;
          fireballs.push({
            x: player.x + player.w / 2 + player.facing * 12 - 7, y: player.y + 12,
            w: 14, h: 14, vx: player.facing * 5.4 + player.vx * 0.25, vy: 1.5, t: 0,
          });
          sfx.fire();
        } else if (player.form === 2 && !player.grounded) {
          player.tailSpin = 18;
          tone(300, 0.12, "sine", 0.05, 700);
        }
      }

      // wskaźnik P
      if (player.grounded && Math.abs(player.vx) >= 4.35) {
        player.pMeter = clamp(player.pMeter + 0.0135, 0, 1);
        if (player.pMeter >= 1 && !player.pWasFull) {
          player.pWasFull = true;
          sfx.pfull();
          popupAtPlayer("P!");
        }
      } else if (!flying) {
        player.pMeter = clamp(player.pMeter - (player.grounded ? 0.007 : 0.0022), 0, 1);
        if (player.pMeter < 0.99) player.pWasFull = false;
      }

      prevPlayerX = player.x;
      const res = moveCollide(player, true);
      if (res.bump && !player.crouch) {
        handleBump(res.bump.tx, res.bump.ty);
      }
      const landedNow = res.landed && !wasGrounded;
      player.grounded = res.landed;
      if (res.landed) player.standingPlatform = null;

      // ruchome platformy (lądowanie od góry)
      if (player.vy >= 0) {
        for (const p of platforms) {
          const prevBottom = player._prevBottom;
          if (player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4 &&
              prevBottom <= p.y + 10 && player.y + player.h >= p.y && player.y + player.h <= p.y + 22) {
            player.y = p.y - player.h; player.vy = 0; player.grounded = true; player.standingPlatform = p;
            if (landedNow) { /* wspólny dźwięk poniżej */ }
            break;
          }
        }
      }
      if (player.grounded) {
        if (landedNow && fallSpeed > 5) spawnParticles(player.x + player.w / 2, player.y + player.h, 5, "#e8e0d0", 1.1, 0.08);
        stompChain = 0;
      }

      // sprężyna: wykrywaj kafelek '^' pod stopami (wiersz zawierający dół postaci)
      if (player.vy >= -1) {
        const tyB = Math.floor((player.y + player.h - 2) / T);
        const tx1 = Math.floor(player.x / T), tx2 = Math.floor((player.x + player.w - 1) / T);
        for (let tx = tx1; tx <= tx2; tx++) {
          if (tileAt(tx, tyB) === "^") {
            player.vy = -17.5; player.grounded = false; player.pMeter = 0; player.pWasFull = false;
            player.standingPlatform = null;
            springAnims.set(tx + "," + tyB, frame);
            sfx.spring();
            spawnParticles(player.x + player.w / 2, player.y + player.h, 6, "#ffffff", 1.4, 0.05);
            break;
          }
        }
      }

      if (player.grounded) player.animDist += Math.abs(player.vx);
      if (player.invuln > 0) player.invuln--;
      if (player.star > 0) player.star--;
      prevJump = keys.jump;

      // monety
      coinsList.forEach((c) => {
        if (c.taken) return;
        const dx = c.x - (player.x + player.w / 2), dy = c.y - (player.y + player.h / 2);
        if (Math.abs(dx) < 26 && Math.abs(dy) < player.h / 2 + 12) {
          c.taken = true;
          addCoin(c.x, c.y - 10);
        }
      });

      // checkpointy
      checkpoints.forEach((cp) => {
        if (!cp.active && Math.abs(player.x + player.w / 2 - cp.x) < 22 && player.y + player.h > cp.baseY - 90 && player.y < cp.baseY) {
          cp.active = true;
          activeCheckpoint = cp;
          activeCheckpointKeep = cp;
          sfx.checkpoint();
          popups.push({ x: cp.x, y: cp.baseY - 70, text: "PUNKT!", t: 0 });
          addScore(200, cp.x, cp.baseY - 70);
        }
      });

      // lawa
      {
        const tyB = Math.floor((player.y + player.h - 2) / T);
        const txC = Math.floor((player.x + player.w / 2) / T);
        if (tileAt(txC, tyB) === "Z") { die("lava"); return; }
      }

      // dojście do mety (słup)
      if (pole && prevPlayerX + player.w < pole.x + 6 && player.x + player.w >= pole.x + 6) {
        startClear();
        return;
      }
      if (player.y > H + 30) { die("pit"); return; }
    }
    let runPressedEdge = false;

    function updatePlatforms() {
      platforms.forEach((p) => {
        const oldX = p.x, oldY = p.y;
        p.s += p.speed / p.range * 2; // pełny cykl tam i z powrotem
        if (p.s >= 2) p.s -= 2;
        const tri = p.s < 1 ? p.s : 2 - p.s;
        if (p.axis === "x") p.x = p.homeX + tri * p.range;
        else p.y = p.homeY + tri * p.range;
        p.dx = p.x - oldX; p.dy = p.y - oldY;
      });
      // niesienie gracza
      if (player.standingPlatform && player.grounded) {
        const p = player.standingPlatform;
        const stillOn = Math.abs(player.y + player.h - p.y) < 3 && player.x + player.w > p.x && player.x < p.x + p.w;
        if (stillOn) { player.x += p.dx; player.y += p.dy; }
        else player.standingPlatform = null;
      }
    }

    function updateItems() {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.state === "rise") {
          it.t++;
          const k = Math.min(1, it.t / 34);
          it.y = it.fromY - 28 * k;
          if (it.t >= 34) {
            it.state = "active"; it.y = it.fromY - 28;
            if (it.kind === "mushroom" || it.kind === "oneup") { it.vx = 1.15; it.vy = 0; }
            if (it.kind === "leaf") { it.vx = 0.8; it.vy = 0.4; }
            if (it.kind === "star") { it.vx = 1.6; it.vy = -3; }
            if (it.kind === "flower") { it.vx = 0; it.vy = 0; }
          }
          continue;
        }
        if (it.state === "anim") { // moneta z bloku
          it.t++; it.vy += 0.3; it.y += it.vy;
          if (it.t > 20) items.splice(i, 1);
          continue;
        }
        // aktywny przedmiot
        it._prevBottom = it.y + it.h;
        if (it.kind === "leaf") {
          it.vy = Math.min(1.15, it.vy + 0.08);
          it.vx = it.dir * 0.75 + Math.sin(frame * 0.06 + it.phase) * 0.35;
        } else if (it.kind === "flower") {
          it.vy = Math.min(9, it.vy + 0.5);
        } else {
          it.vy = Math.min(9, it.vy + 0.45);
        }
        const res = moveCollide(it, false);
        if (res.wall) { it.dir *= -1; it.vx = it.kind === "leaf" ? it.vx : -it.vx; if (it.kind === "mushroom" || it.kind === "oneup" || it.kind === "star") it.vx = it.dir * Math.abs(it.vx || 1.15); }
        if (res.landed && it.kind === "star") it.vy = -6.2;
        if (it.y > H + 80 || it.x < camX - 200 || it.x > camX + W + 200) { items.splice(i, 1); continue; }
        // zebranie
        if (overlap(player, it)) {
          applyPowerup(it.kind, it.x + it.w / 2, it.y - 6);
          spawnParticles(it.x + it.w / 2, it.y + it.h / 2, 10, "#ffffff", 1.6, 0.03);
          items.splice(i, 1);
        }
      }
    }

    function updateFireballs() {
      for (let i = fireballs.length - 1; i >= 0; i--) {
        const f = fireballs[i];
        f.t++;
        f._prevBottom = f.y + f.h;
        f.vy = Math.min(6, f.vy + 0.3);
        const res = moveCollide(f, false);
        if (res.wall) {
          spawnParticles(f.x + 7, f.y + 7, 6, "#ff9d3c", 1.4);
          fireballs.splice(i, 1); continue;
        }
        if (res.landed) f.vy = -4.8;
        if (f.t > 260 || f.x < camX - 80 || f.x > camX + W + 80 || f.y > H + 40) { fireballs.splice(i, 1); continue; }
        // trafienia
        let dead = false;
        for (const e of enemies) {
          if (e.dead || e.state === "flip" || e.state === "squash" || !e.active) continue;
          if (overlap(f, e)) {
            if (e.kind === "turtle" && e.state !== "walk") { e.state = "shell"; e.vx = 0; e.timer = 0; }
            else killEnemy(e, "flip");
            spawnParticles(f.x + 7, f.y + 7, 8, "#ffb03c", 1.8);
            dead = true; break;
          }
        }
        if (!dead) for (const pl of plants) {
          if (pl.dead || pl.ratio < 0.2) continue;
          const head = { x: pl.cx - 14, y: pl.pipeTopY - 56 * pl.ratio, w: 28, h: 56 * pl.ratio };
          if (overlap(f, head)) {
            pl.dead = true; pl.state = "hide"; pl.t = -260; pl.ratio = 0;
            addScore(200, pl.cx, head.y);
            sfx.stomp();
            spawnParticles(pl.cx, head.y + 20, 10, "#3fae4e", 1.8);
            dead = true; break;
          }
        }
        if (dead) fireballs.splice(i, 1);
      }
    }

    function updatePlants() {
      plants.forEach((pl) => {
        pl.t++;
        const nearPlayer = Math.abs(player.x + player.w / 2 - pl.cx) < 52 && mode === "play";
        if (pl.dead) {
          pl.ratio = Math.max(0, pl.ratio - 0.08);
          if (pl.t > 200) { pl.dead = false; pl.state = "hide"; pl.t = 0; }
          return;
        }
        if (pl.state === "hide") {
          pl.ratio = 0;
          if (pl.t >= 110) { pl.state = "emerge"; pl.t = 0; }
        } else if (pl.state === "emerge") {
          if (nearPlayer) { pl.state = "retract"; pl.t = 0; }
          else {
            pl.ratio = Math.min(1, pl.ratio + 0.045);
            if (pl.ratio >= 1) { pl.state = "out"; pl.t = 0; }
          }
        } else if (pl.state === "out") {
          if (nearPlayer || pl.t > 190) { pl.state = "retract"; pl.t = 0; }
        } else if (pl.state === "retract") {
          pl.ratio = Math.max(0, pl.ratio - (nearPlayer ? 0.09 : 0.045));
          if (pl.ratio <= 0) { pl.state = "hide"; pl.t = nearPlayer ? -70 : 0; }
        }
        // dotknięcie wyłonionej rośliny rani gracza (gwiazda ją zabija)
        if (!pl.dead && pl.ratio > 0.3 && mode === "play") {
          const headRect = { x: pl.cx - 15, y: pl.pipeTopY - 56 * pl.ratio + 3, w: 30, h: 56 * pl.ratio - 3 };
          if (overlap(player, headRect)) {
            if (player.star > 0) {
              pl.dead = true; pl.state = "hide"; pl.t = -260; pl.ratio = 0;
              addScore(200, pl.cx, headRect.y);
              sfx.stomp();
              spawnParticles(pl.cx, headRect.y + 16, 10, "#3fae4e", 1.8);
            } else {
              hurtPlayer(pl.cx);
            }
          }
        }
      });
    }

    function updateEnemies() {
      const pcx = player.x + player.w / 2;
      enemies.forEach((e) => {
        if (e.dead && e.state !== "flip" && e.state !== "squash") return;
        if (!e.active) {
          if (e.x < camX + W + 60 && e.x + e.w > camX - 40) e.active = true;
          else return;
        }
        if (e.state === "squash") { e.timer++; if (e.timer > 26) e.dead = true; return; }
        if (e.state === "flip") {
          e.timer++; e.vy += 0.4; e.x += e.vx; e.y += e.vy;
          if (e.y > H + 90) e.dead = true;
          return;
        }
        e.timer++;
        if (e.hasWings) {
          e.x = e.homeX + Math.sin(frame * 0.018 + e.phase) * 46 - 13;
          e.y = e.homeY + Math.sin(frame * 0.05 + e.phase) * 9 - 12;
          e.dir = Math.cos(frame * 0.018 + e.phase) > 0 ? 1 : -1;
        } else if (e.kind === "walker") {
          e._prevBottom = e.y + e.h;
          e.vy = Math.min(10, e.vy + 0.5);
          e.vx = e.dir * 0.55;
          const res = moveCollide(e, false);
          if (res.landed) { e.grounded = true; if (e.vy === 0) { /* ok */ } } else e.grounded = false;
          if (res.wall) e.dir *= -1;
        } else if (e.kind === "turtle") {
          if (e.state === "walk") {
            e._prevBottom = e.y + e.h;
            e.vy = Math.min(10, e.vy + 0.5);
            e.vx = e.dir * 0.45;
            const res = moveCollide(e, false);
            e.grounded = res.landed;
            if (res.wall) e.dir *= -1;
            else if (res.landed && !groundAhead(e)) e.dir *= -1;
          } else if (e.state === "shell") {
            e._prevBottom = e.y + e.h;
            e.vy = Math.min(10, e.vy + 0.5);
            e.vx *= e.grounded ? 0.8 : 1;
            if (Math.abs(e.vx) < 0.05) e.vx = 0;
            const res = moveCollide(e, false);
            e.grounded = res.landed;
            e.wakeT++;
            if (e.wakeT > 540) {
              e.state = "walk"; e.wakeT = 0;
              e.y -= 8; e.h = 30;
              e.dir = e.dir || -1;
              tone(500, 0.1, "square", 0.04, 900);
            }
          } else if (e.state === "shellMove") {
            e._prevBottom = e.y + e.h;
            e.vy = Math.min(10, e.vy + 0.5);
            e.vx = e.dir * 5.4;
            const res = moveCollide(e, false);
            e.grounded = res.landed;
            if (res.wall) {
              e.dir *= -1; // vx ustawiane niżej z dir
              e.vx = e.dir * 5.4;
              sfx.kick(); shakeT = Math.max(shakeT, 2);
              spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 4, "#ffffff", 1.2);
            }
          }
        }
        if (e.y > H + 60) { e.dead = true; return; }

        // skorupa ślizgowa zabija innych
        if (e.kind === "turtle" && e.state === "shellMove") {
          enemies.forEach((o) => {
            if (o === e || o.dead || o.state === "flip" || o.state === "squash" || !o.active) return;
            if (overlap(e, o)) {
              if (o.kind === "turtle" && o.state !== "walk") { o.state = "shell"; o.vx = 0; o.timer = 0; }
              else killEnemy(o, "flip");
            }
          });
        }

        // kontakt z graczem
        if (mode !== "play" || e.dead) return;
        if (!overlap(player, e)) return;
        const stomping = player.vy > 0.7 && (player.y + player.h - e.y) < 18;

        if (e.kind === "turtle" && (e.state === "shell" || e.state === "shellMove")) {
          if (e.state === "shellMove" && !stomping) { hurtPlayer(e.x + e.w / 2); return; }
          // kopnięcie / zatrzymanie
          if (e.state === "shellMove") {
            e.state = "shell"; e.vx = 0; e.wakeT = 0;
            sfx.bump();
          } else {
            const dir = pcx < e.x + e.w / 2 ? 1 : -1;
            e.state = "shellMove"; e.dir = dir; e.vx = dir * 5.4; e.wakeT = 0;
            sfx.kick();
            bouncePlayer(keys.jump);
          }
          if (stomping) bouncePlayer(keys.jump);
          return;
        }
        if (player.star > 0) { killEnemy(e, "flip"); bouncePlayer(keys.jump, 0.5); return; }
        if (player.form === 2 && player.tailSpin > 0) {
          if (e.hasWings) { e.hasWings = false; killEnemy(e, "flip"); }
          else killEnemy(e, "flip");
          return;
        }
        if (stomping) {
          if (e.kind === "walker" && e.hasWings) {
            e.hasWings = false; e.state = "walk"; e.vy = 2;
            chainScore(e.x + e.w / 2, e.y);
            sfx.stomp();
            bouncePlayer(keys.jump, 0.65);
          } else if (e.kind === "turtle" && e.state === "walk") {
            e.state = "shell"; e.h = 22; e.y += 8; e.vx = 0; e.wakeT = 0; e.vy = 0;
            chainScore(e.x + e.w / 2, e.y);
            sfx.stomp();
            bouncePlayer(keys.jump);
          } else {
            killEnemy(e, "squash");
            bouncePlayer(keys.jump);
          }
          return;
        }
        hurtPlayer(e.x + e.w / 2);
      });
    }
    function bouncePlayer(held, scale) {
      const s = scale === undefined ? 1 : scale;
      player.vy = (held ? -9.6 : -5.9) * s;
      player.grounded = false;
    }

    function updateParticlesPopups() {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life--; p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.rot += p.vr;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.t++; p.y -= 0.55;
        if (p.t > 46) popups.splice(i, 1);
      }
      // animacje bloków wygasają po 14 klatkach
      bumpAnims.forEach((f0, k) => { if (frame - f0 > 14) bumpAnims.delete(k); });
      springAnims.forEach((f0, k) => { if (frame - f0 > 16) springAnims.delete(k); });
    }

    function startClear() {
      mode = "clear"; clearPhase = 0; clearT = 0;
      const heightBonus = Math.max(100, Math.round((pole.baseY - player.y) / T) * 100);
      addScore(heightBonus, pole.x, player.y - 8);
      flagY = pole.topY + 24;
      player.vx = 0; player.vy = 0;
      player.x = pole.x - player.w - 2;
      sfx.flag();
      updateStatus();
    }

    function updateClear() {
      clearT++;
      if (clearPhase === 0) {
        const targetY = pole.baseY - 44;
        flagY = Math.min(targetY, flagY + 3.2);
        player.y = Math.min(pole.baseY - player.h, player.y + 3.2);
        if (flagY >= targetY) {
          clearPhase = 1; clearT = 0;
          player.x = pole.x + 8;
          player.y = pole.baseY - player.h;
          player.facing = 1;
        }
      } else if (clearPhase === 1) {
        player.vx = 1.15;
        player._prevBottom = player.y + player.h;
        player.vy = Math.min(9, player.vy + 0.5);
        const res = moveCollide(player, false);
        player.grounded = res.landed;
        if (clearT > 70) { clearPhase = 2; clearT = 0; }
      } else {
        if (timeLeft > 0) {
          timeLeft -= 2;
          score += 100;
          if (clearT % 8 === 0) sfx.tick();
          if (timeLeft <= 0) timeLeft = 0;
        } else {
          saveBest();
          if (levelIndex >= LEVEL_DEFS.length - 1) {
            mode = "win"; winT = 0;
          } else {
            loadLevel(levelIndex + 1);
            timeLeft = 300; timerFrame = 0;
            mode = "intro"; introT = 0;
          }
          updateStatus();
        }
      }
      updateParticlesPopups();
    }

    function updateWin() {
      winT++;
      if (winT % 36 === 0) {
        const fx = camX + 120 + Math.random() * (W - 240), fy = 80 + Math.random() * 180;
        spawnParticles(fx, fy, 22, ["#ffd93b", "#ff6b6b", "#6bbd73", "#93c6ff"][Math.floor(Math.random() * 4)], 2.6, 0.05);
        tone(800 + Math.random() * 600, 0.25, "sine", 0.03);
      }
      updateParticlesPopups();
    }

    function stepGame() {
      frame++;
      if (mode === "title") {
        titleT++;
        const maxCam = Math.max(0, levelW * T - W);
        const ping = (Math.sin(titleT * 0.0016) + 1) / 2;
        camX = ping * maxCam * 0.55; // powolny najazd w tle tytułu
        updateParticlesPopups();
        return;
      }
      if (paused) return;
      if (mode === "intro") {
        introT++;
        if (introT > 110) { mode = "play"; updateStatus(); }
        return;
      }
      if (mode === "dying") {
        deathT++;
        if (deathCause !== "pit") {
          player.vy += 0.42;
          player.y += player.vy;
        }
        if (deathT > 55 && (player.y > H + 60 || deathT > 170)) finishDeath();
        updateParticlesPopups();
        return;
      }
      if (mode === "clear") { updateClear(); updateCamera(); return; }
      if (mode === "win") { updateWin(); updateCamera(); return; }
      if (mode === "gameover") { updateParticlesPopups(); return; }
      if (mode !== "play") return;

      // zegar
      timerFrame++;
      if (timerFrame >= 60) {
        timerFrame = 0;
        timeLeft--;
        if (timeLeft <= 10 && timeLeft > 0) tone(1100, 0.05, "square", 0.035);
        if (timeLeft <= 0) { timeLeft = 0; die("time"); return; }
      }

      musicCounter++;
      if (musicCounter >= 12) { musicCounter = 0; musicStep(Math.floor(frame / 12)); }

      updatePlatforms();
      updatePlayer();
      if (mode !== "play") { updateParticlesPopups(); return; }
      updateItems();
      updateFireballs();
      updatePlants();
      updateEnemies();
      updateParticlesPopups();
      updateCamera();
      if (shakeT > 0) shakeT--;
    }

    function updateCamera() {
      const target = clamp(player.x + player.w / 2 - W * 0.42 + player.facing * 26, 0, Math.max(0, levelW * T - W));
      camX += (target - camX) * 0.22;
      if (Math.abs(target - camX) < 1) camX = target;
      if (player.x < camX + 4) camX = Math.max(0, player.x - 4);
    }

    // ---------- rysowanie ----------
    const stripCache = {};
    const bgImage = typeof Image !== "undefined" ? new Image() : null;
    let stripReady = false;
    function buildStrips() {
      if (!bgImage || !bgImage.naturalWidth) return;
      const srcY = 72, srcH = 76; // dolny pas: linia drzew i bloki — bez nieba obrazka i bez paska ziemi
      Object.keys(THEMES).forEach((name) => {
        const th = THEMES[name];
        const c = document.createElement("canvas");
        c.width = bgImage.naturalWidth; c.height = srcH;
        const g = c.getContext("2d");
        if (!g) return;
        g.drawImage(bgImage, 0, srcY, bgImage.naturalWidth, srcH, 0, 0, c.width, srcH);
        // maska: góra przezroczysta, dół kryjący
        const mask = g.createLinearGradient(0, 0, 0, srcH);
        mask.addColorStop(0, "rgba(0,0,0,0)");
        mask.addColorStop(0.45, "rgba(0,0,0,0.82)");
        mask.addColorStop(1, "rgba(0,0,0,0.95)");
        g.globalCompositeOperation = "destination-in";
        g.fillStyle = mask; g.fillRect(0, 0, c.width, srcH);
        if (name !== "day") {
          g.globalCompositeOperation = "source-atop";
          g.fillStyle = th.strip; g.fillRect(0, 0, c.width, srcH);
        }
        stripCache[name] = c;
      });
      stripReady = true;
    }
    if (bgImage) {
      bgImage.onload = buildStrips;
      bgImage.onerror = () => { stripReady = false; };
      bgImage.src = "assets/games/smb3/head_tiles.jpg";
    }

    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawBackground() {
      const th = theme;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, th.skyTop);
      grad.addColorStop(1, th.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const horizonY = 13 * T; // 416
      // gwiazdy (noc)
      if (def.theme === "night") {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 70; i++) {
          const sx = ((hash1(i * 3.7) * 4000 - camX * 0.08) % (W + 40) + W + 40) % (W + 40) - 20;
          const sy = hash1(i * 9.1) * 230 + 6;
          const tw = (Math.floor(frame / 24) + i) % 3 === 0;
          ctx.globalAlpha = tw ? 0.95 : 0.45;
          ctx.fillRect(sx, sy, tw ? 3 : 2, tw ? 3 : 2);
        }
        ctx.globalAlpha = 1;
      }
      // słońce / księżyc
      const sunX = W - 120 - (camX * 0.03 % 60), sunY = def.theme === "sunset" ? 300 : 74;
      if (def.theme === "night") {
        ctx.fillStyle = "#f4f1d8";
        ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = th.skyTop;
        ctx.beginPath(); ctx.arc(sunX + 12, sunY - 7, 22, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = def.theme === "sunset" ? "#ffb03c" : "#ffd93b";
        ctx.beginPath(); ctx.arc(sunX, sunY, def.theme === "sunset" ? 42 : 28, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = def.theme === "sunset" ? "#ffe08a" : "#fff3a6";
        ctx.beginPath(); ctx.arc(sunX, sunY, def.theme === "sunset" ? 32 : 20, 0, Math.PI * 2); ctx.fill();
      }
      // chmury (paralaksa 0.3)
      const cloudOff = camX * 0.3;
      const cStart = Math.floor(cloudOff / 270) - 1;
      for (let i = cStart; i < cStart + 7; i++) {
        const wx = i * 270 + hash1(i * 7.3) * 110;
        const sx = wx - cloudOff;
        const sy = 34 + hash1(i * 3.1) * 90;
        const sc = 0.8 + hash1(i * 5.7) * 0.5;
        drawCloud(sx, sy, sc, def.theme === "night" ? "#8fa3cc" : def.theme === "sunset" ? "#ffe3c2" : "#ffffff");
      }
      // dalekie wzgórza proceduralne (paralaksa 0.55)
      ctx.fillStyle = th.hillDark;
      const hOff = camX * 0.55;
      const hStart = Math.floor(hOff / 340) - 1;
      for (let i = hStart; i < hStart + 6; i++) {
        const wx = i * 340 + hash1(i * 4.9) * 90;
        const sx = wx - hOff;
        const hw = 150 + hash1(i * 8.2) * 110;
        ctx.beginPath();
        ctx.ellipse(sx, horizonY + 6, hw / 2, 34 + hash1(i * 6.4) * 26, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      // pasek z Dysku jako warstwa tła
      if (stripReady && stripCache[def.theme]) {
        const img = stripCache[def.theme];
        const dw = img.width * 1.08, dh = img.height * 1.08;
        const off = -(camX * 0.45 % dw);
        ctx.globalAlpha = def.theme === "day" ? 0.62 : 0.55;
        for (let x = off - dw; x < W; x += dw) {
          ctx.drawImage(img, x, horizonY - dh + 20, dw, dh);
        }
        ctx.globalAlpha = 1;
      }
      // krzaki przy ziemi (paralaksa 0.8)
      ctx.fillStyle = th.hill;
      const bOff = camX * 0.85;
      const bStart = Math.floor(bOff / 170) - 1;
      for (let i = bStart; i < bStart + 10; i++) {
        const wx = i * 170 + hash1(i * 2.9) * 70;
        const sx = wx - bOff;
        if (hash1(i * 11.7) < 0.35) continue;
        drawBush(sx, horizonY, 0.8 + hash1(i * 4.4) * 0.5, th.hill);
      }
    }
    function drawCloud(x, y, s, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, 34 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x, y - 9 * s, 21 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 22 * s, y + 4 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 24 * s, y + 4 * s, 24 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    function drawBush(x, groundY, s, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, groundY - 2, 30 * s, 15 * s, 0, Math.PI, Math.PI * 2);
      ctx.ellipse(x - 18 * s, groundY - 1, 18 * s, 10 * s, 0, Math.PI, Math.PI * 2);
      ctx.ellipse(x + 19 * s, groundY - 1, 19 * s, 11 * s, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    function drawMap(map, x, y, w, h, palette, flip) {
      const rows = map.length;
      const cols = Math.max.apply(null, map.map((r) => r.length));
      const pw = w / cols, ph = h / rows;
      for (let j = 0; j < rows; j++) {
        const row = map[j];
        for (let i = 0; i < row.length; i++) {
          const ch = row[i];
          if (ch === "." || !palette[ch]) continue;
          const px = flip ? x + w - (i + 1) * pw : x + i * pw;
          ctx.fillStyle = palette[ch];
          ctx.fillRect(Math.round(px), Math.round(y + j * ph), Math.ceil(pw), Math.ceil(ph));
        }
      }
    }

    function bumpOffset(tx, ty) {
      const f0 = bumpAnims.get(tx + "," + ty);
      if (f0 === undefined) return 0;
      const k = (frame - f0) / 14;
      if (k < 0 || k > 1) return 0;
      return -Math.sin(k * Math.PI) * 9;
    }

    function drawTile(ch, tx, ty, sx, sy) {
      const th = theme;
      const off = bumpOffset(tx, ty);
      const y = sy + off;
      ctx.lineWidth = 1;
      if (ch === "X") {
        const above = tileAt(tx, ty - 1);
        const isTop = !SOLIDS.has(above) && above !== "X";
        ctx.fillStyle = hash1(tx * 3.7 + ty * 9.1) > 0.82 ? th.dirtDark : th.dirt;
        ctx.fillRect(sx, y, T, T);
        // wzór ziemi: ciemne romby/kropki wg hasha
        ctx.fillStyle = "rgba(90,45,15,0.35)";
        const h1 = hash1(tx * 12.3 + ty * 7.7);
        ctx.fillRect(sx + 5 + h1 * 12, y + 12 + h1 * 10, 6, 4);
        ctx.fillRect(sx + 18 - h1 * 8, y + 22 - h1 * 8, 5, 4);
        ctx.fillStyle = "rgba(255,220,170,0.5)";
        ctx.fillRect(sx + 3, y + 9, 7, 3);
        if (isTop) {
          ctx.fillStyle = th.groundTop;
          ctx.fillRect(sx, y, T, 13);
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect(sx, y, T, 3);
          ctx.fillStyle = "rgba(0,60,0,0.35)";
          ctx.fillRect(sx, y + 10, T, 3);
          // źdźbła
          ctx.fillRect(sx + 4 + h1 * 18, y - 3, 2, 4);
          ctx.fillRect(sx + 20 - h1 * 10, y - 2, 2, 3);
        }
        ctx.strokeStyle = "rgba(60,30,10,0.55)";
        ctx.strokeRect(sx + 0.5, y + 0.5, T - 1, T - 1);
      } else if (ch === "B") {
        ctx.fillStyle = "#c95f2a";
        ctx.fillRect(sx, y, T, T);
        ctx.fillStyle = "#e8874a";
        ctx.fillRect(sx, y, T, 4);
        ctx.fillStyle = "#7a3410";
        ctx.fillRect(sx, y, T, 2); ctx.fillRect(sx, y + 14, T, 2); ctx.fillRect(sx, y + 30, T, 2);
        ctx.fillRect(sx, y, 2, T);
        ctx.fillRect(sx + 16, y, 2, 15); ctx.fillRect(sx + 8, y + 15, 2, 15); ctx.fillRect(sx + 24, y + 15, 2, 15);
        ctx.fillStyle = "#f4a868";
        ctx.fillRect(sx + 2, y + 2, 12, 3);
      } else if (ch === "?" || ch === "M" || ch === "L" || ch === "F" || ch === "S" || ch === "1") {
        const phase = Math.floor(frame / 28) % 4;
        const bases = ["#f8a83c", "#e8862a", "#f8b84e", "#e8862a"];
        ctx.fillStyle = bases[phase];
        ctx.fillRect(sx, y, T, T);
        ctx.fillStyle = "#8a4b16";
        ctx.fillRect(sx, y, T, 3); ctx.fillRect(sx, y + T - 3, T, 3); ctx.fillRect(sx, y, 3, T); ctx.fillRect(sx + T - 3, y, 3, T);
        ctx.fillStyle = "#ffe0a8";
        ctx.fillRect(sx + 3, y + 3, 5, 5); ctx.fillRect(sx + T - 8, y + 3, 5, 5);
        ctx.fillRect(sx + 3, y + T - 8, 5, 5); ctx.fillRect(sx + T - 8, y + T - 8, 5, 5);
        ctx.font = "bold 20px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#7a3410";
        ctx.fillText("?", sx + 17, y + 24);
        ctx.fillStyle = "#ffffff";
        ctx.fillText("?", sx + 16, y + 23);
      } else if (ch === "u") {
        ctx.fillStyle = "#b85a24";
        ctx.fillRect(sx, y, T, T);
        ctx.fillStyle = "#8a3f16";
        ctx.fillRect(sx, y, T, 3); ctx.fillRect(sx, y + T - 3, T, 3); ctx.fillRect(sx, y, 3, T); ctx.fillRect(sx + T - 3, y, 3, T);
        ctx.fillStyle = "#d88a48";
        ctx.fillRect(sx + 4, y + 4, 4, 4); ctx.fillRect(sx + T - 8, y + 4, 4, 4);
        ctx.fillRect(sx + 4, y + T - 8, 4, 4); ctx.fillRect(sx + T - 8, y + T - 8, 4, 4);
      } else if (ch === "H") {
        ctx.fillStyle = "#e8a33d";
        ctx.fillRect(sx, y, T, T);
        ctx.strokeStyle = "#6e3410";
        ctx.lineWidth = 3;
        ctx.strokeRect(sx + 2, y + 2, T - 4, T - 4);
        ctx.strokeStyle = "#f7c873";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 8, y + 8, T - 16, T - 16);
        ctx.fillStyle = "#6e3410";
        [[4, 4], [T - 8, 4], [4, T - 8], [T - 8, T - 8]].forEach((p) => ctx.fillRect(sx + p[0], y + p[1], 4, 4));
        ctx.lineWidth = 1;
      } else if (ch === "P") {
        const top = tileAt(tx, ty - 1) !== "P";
        const left = tileAt(tx - 1, ty) !== "P";
        const rightPair = tileAt(tx + 1, ty) === "P";
        if (top) {
          if (left) {
            const rimW = rightPair ? T * 2 + 6 : T + 6;
            ctx.fillStyle = th.pipe;
            ctx.fillRect(sx - 3, y, rimW, T);
            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ctx.fillRect(sx - 3, y + 2, rimW, 5);
            ctx.fillStyle = th.pipeDark;
            ctx.fillRect(sx - 3, y + T - 6, rimW, 6);
            ctx.fillStyle = "rgba(255,255,255,0.45)";
            ctx.fillRect(sx + 4, y + 4, 7, T - 8);
            ctx.strokeStyle = "#0c3312";
            ctx.lineWidth = 2;
            ctx.strokeRect(sx - 3, y + 1, rimW, T - 2);
            ctx.lineWidth = 1;
          }
          // prawy kafelek pary: rant rysuje lewy kafelek
        } else if (left) {
          const inset = 4;
          const bodyW = rightPair ? T * 2 - inset * 2 : T - inset * 2;
          ctx.fillStyle = th.pipe;
          ctx.fillRect(sx + inset, y, bodyW, T);
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.fillRect(sx + inset + 3, y, 6, T);
          ctx.fillStyle = th.pipeDark;
          ctx.fillRect(sx + inset + bodyW - 7, y, 7, T);
          ctx.strokeStyle = "#0c3312";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(sx + inset, y); ctx.lineTo(sx + inset, y + T); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx + inset + bodyW, y); ctx.lineTo(sx + inset + bodyW, y + T); ctx.stroke();
          ctx.lineWidth = 1;
        }
        // prawy kafelek pary: korpus rysuje lewy kafelek
      } else if (ch === "=") {
        ctx.fillStyle = "#a86a34";
        ctx.fillRect(sx, y + 8, T, 13);
        ctx.fillStyle = "#c98a4a";
        ctx.fillRect(sx, y + 8, T, 4);
        ctx.fillStyle = "#6e421c";
        ctx.fillRect(sx, y + 19, T, 2);
        ctx.fillRect(sx + 3, y + 12, 3, 3); ctx.fillRect(sx + T - 6, y + 12, 3, 3);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(sx + 1, y + 21, T - 2, 3);
      } else if (ch === "C") {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(sx + 16, y + 16, 17, 10, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(sx, y + 14, T, 9);
        ctx.fillStyle = "#cfe0f2";
        ctx.fillRect(sx, y + 20, T, 3);
      } else if (ch === "^") {
        const k = tx + "," + ty;
        const f0 = springAnims.get(k);
        const squash = f0 !== undefined ? Math.max(0, 1 - (frame - f0) / 8) : 0;
        const topH = 10 - squash * 6;
        ctx.fillStyle = "#5a5a66";
        ctx.fillRect(sx + 4, y + T - 5, T - 8, 5);
        ctx.strokeStyle = "#3a3a44";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 8, y + T - 5);
        ctx.lineTo(sx + T - 8, y + T - 5 - topH / 2);
        ctx.lineTo(sx + 8, y + T - 5 - topH);
        ctx.stroke();
        ctx.fillStyle = "#e52521";
        ctx.fillRect(sx + 2, y + T - 5 - topH - 6, T - 4, 7);
        ctx.fillStyle = "#ff8a7a";
        ctx.fillRect(sx + 2, y + T - 5 - topH - 6, T - 4, 2);
        ctx.lineWidth = 1;
      } else if (ch === "Z") {
        const grad = ctx.createLinearGradient(0, y, 0, y + T);
        grad.addColorStop(0, "#ffd23c");
        grad.addColorStop(0.35, "#ff7a1e");
        grad.addColorStop(1, "#d63c08");
        ctx.fillStyle = grad;
        ctx.fillRect(sx, y + 8, T, T - 8);
        ctx.fillStyle = "#ffe89a";
        const b1 = (hash1(tx * 3.3 + Math.floor(frame / 18)) * 20) | 0;
        ctx.beginPath(); ctx.arc(sx + 6 + b1, y + 15 + (hash1(tx + frame * 0.01) * 8), 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(sx, y + 8, T, 2);
      }
    }

    function drawTiles() {
      const tx1 = Math.max(0, Math.floor(camX / T) - 1);
      const tx2 = Math.min(levelW - 1, tx1 + Math.ceil(W / T) + 2);
      for (let ty = 0; ty < ROWS; ty++) {
        for (let tx = tx1; tx <= tx2; tx++) {
          const ch = grid[ty][tx];
          if (ch === ".") continue;
          drawTile(ch, tx, ty, Math.round(tx * T - camX), ty * T);
        }
      }
    }

    function drawPoleAndCheckpoints() {
      checkpoints.forEach((cp) => {
        const sx = cp.x - camX;
        if (sx < -60 || sx > W + 60) return;
        ctx.fillStyle = "#8a8a96";
        ctx.fillRect(sx - 2, cp.baseY - 64, 4, 64);
        ctx.fillStyle = cp.active ? "#2fa843" : "#9aa4ae";
        ctx.beginPath();
        ctx.moveTo(sx + 2, cp.baseY - 64);
        ctx.lineTo(sx + 2 + (cp.active ? 22 : 18), cp.baseY - 56);
        ctx.lineTo(sx + 2, cp.baseY - 48);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#5a5a66";
        ctx.fillRect(sx - 7, cp.baseY - 6, 14, 6);
      });
      if (pole) {
        const sx = pole.x - camX;
        if (sx > -80 && sx < W + 80) {
          // podstawa-blok
          ctx.fillStyle = "#e8a33d";
          ctx.fillRect(sx - 16, pole.baseY - 32, 32, 32);
          ctx.strokeStyle = "#6e3410"; ctx.lineWidth = 3;
          ctx.strokeRect(sx - 14, pole.baseY - 30, 28, 28);
          ctx.lineWidth = 1;
          ctx.fillStyle = "#f7c873";
          ctx.fillRect(sx - 8, pole.baseY - 24, 16, 16);
          // słup
          ctx.fillStyle = "#3e7a3e";
          ctx.fillRect(sx - 3, pole.topY, 5, pole.baseY - 32 - pole.topY);
          ctx.fillStyle = "#9fd48a";
          ctx.fillRect(sx - 3, pole.topY, 2, pole.baseY - 32 - pole.topY);
          // gałka
          ctx.fillStyle = "#2fa843";
          ctx.beginPath(); ctx.arc(sx, pole.topY - 2, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#bff0a8";
          ctx.beginPath(); ctx.arc(sx - 2, pole.topY - 4, 3, 0, Math.PI * 2); ctx.fill();
          // flaga
          const fy = mode === "clear" ? flagY : pole.topY + 24;
          ctx.fillStyle = "#e52521";
          ctx.beginPath();
          ctx.moveTo(sx - 2, fy);
          ctx.lineTo(sx - 30, fy + 11);
          ctx.lineTo(sx - 2, fy + 22);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
          ctx.fillText("★", sx - 12, fy + 16);
        }
      }
    }

    function drawPlatforms() {
      platforms.forEach((p) => {
        const sx = Math.round(p.x - camX), sy = Math.round(p.y);
        if (sx + p.w < -20 || sx > W + 20) return;
        const dark = p.style === "dark";
        ctx.fillStyle = dark ? "#5a4a3a" : "#a86a34";
        ctx.fillRect(sx, sy, p.w, 13);
        ctx.fillStyle = dark ? "#7a6650" : "#d09a58";
        ctx.fillRect(sx, sy, p.w, 4);
        ctx.fillStyle = dark ? "#33281d" : "#6e421c";
        ctx.fillRect(sx, sy + 11, p.w, 2);
        ctx.fillRect(sx + 5, sy + 5, 4, 4); ctx.fillRect(sx + p.w - 9, sy + 5, 4, 4);
        ctx.fillRect(sx + p.w / 2 - 2, sy + 5, 4, 4);
      });
    }

    function drawCoinAt(x, y, phase) {
      const spin = Math.abs(Math.sin(frame * 0.09 + phase));
      const rx = 2 + spin * 8;
      ctx.fillStyle = "#b8860b";
      ctx.beginPath(); ctx.ellipse(x, y, rx + 1.5, 12.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd93b";
      ctx.beginPath(); ctx.ellipse(x, y, rx, 11, 0, 0, Math.PI * 2); ctx.fill();
      if (spin > 0.35) {
        ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y, rx * 0.55, 7, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1;
      }
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(x - rx * 0.4, y - 7, 3, 5);
    }

    function drawItemSprite(it, sx, sy) {
      const cx = sx + it.w / 2, cy = sy + it.h / 2;
      if (it.kind === "coinwork") { drawCoinAt(cx, cy, 0); return; }
      if (it.kind === "mushroom") { drawMap(MUSHROOM_MAP, sx, sy, it.w, it.h, PAL_MUSHROOM, false); return; }
      if (it.kind === "oneup") { drawMap(MUSHROOM_MAP, sx, sy, it.w, it.h, PAL_MUSHROOM_GREEN, false); return; }
      if (it.kind === "star") {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(frame * 0.08) * 0.25);
        ctx.fillStyle = "#ffd93b";
        ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 14 : 6.5;
          const a = -Math.PI / 2 + i * Math.PI / 5;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#7a5410";
        ctx.fillRect(-4, -2, 3, 4); ctx.fillRect(2, -2, 3, 4);
        ctx.restore();
        return;
      }
      if (it.kind === "leaf") {
        const flip = Math.sin(frame * 0.12 + (it.phase || 0));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(Math.max(0.25, Math.abs(flip)), 1);
        ctx.fillStyle = "#7ac74f";
        ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#3f7a24"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-11, 5); ctx.lineTo(11, -5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-12, 6); ctx.quadraticCurveTo(-16, 12, -13, 15); ctx.stroke();
        ctx.lineWidth = 1;
        ctx.restore();
        return;
      }
      if (it.kind === "flower") {
        ctx.strokeStyle = "#2fa843"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx, sy + it.h); ctx.lineTo(cx, cy + 2); ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = "#2fa843";
        ctx.beginPath(); ctx.ellipse(cx - 8, sy + it.h - 4, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 8, sy + it.h - 7, 8, 4, 0.5, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + frame * 0.01;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 10, cy - 4 + Math.sin(a) * 10, 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#e52521";
        ctx.beginPath(); ctx.arc(cx, cy - 4, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd93b";
        ctx.fillRect(cx - 2, cy - 6, 4, 4);
        return;
      }
    }

    function drawEnemy(e) {
      const sx = e.x - camX, sy = e.y;
      if (sx < -70 || sx > W + 70) return;
      if (e.state === "squash") {
        drawMap(WALKER_BODY, sx - 2, sy + e.h - 11, e.w + 4, 11, e.hasWings ? PAL_WALKER_RED : PAL_WALKER, false);
        return;
      }
      ctx.save();
      if (e.state === "flip") {
        ctx.translate(sx + e.w / 2, sy + e.h / 2);
        ctx.rotate(e.timer * 0.16);
        ctx.scale(1, -1);
        sx_drawEnemyBody(e, -e.w / 2, -e.h / 2);
      } else {
        sx_drawEnemyBody(e, sx, sy);
      }
      ctx.restore();
    }
    function sx_drawEnemyBody(e, sx, sy) {
      if (e.kind === "walker") {
        const pal = e.hasWings ? PAL_WALKER_RED : PAL_WALKER;
        if (e.hasWings) {
          const flap = Math.sin(frame * 0.55) > 0 ? 0 : 5;
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.beginPath(); ctx.ellipse(sx - 4, sy - 2 - flap, 11, 6, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(sx + e.w + 4, sy - 2 - flap, 11, 6, 0.5, 0, Math.PI * 2); ctx.fill();
        }
        const legs = Math.floor(frame / 9) % 2 === 0 ? WALKER_LEGS.a : WALKER_LEGS.b;
        const map = WALKER_BODY.concat(legs);
        drawMap(map, sx, sy, e.w + 4, e.h + 3, pal, e.dir < 0);
        return;
      }
      // żółw / skorupa
      const blinkWake = e.state === "shell" && e.wakeT > 450 && Math.floor(frame / 6) % 2 === 0;
      const shellPal = blinkWake ? { G: "#f4f8e8", W: "#2fa843" } : PAL_SHELL;
      // nogi
      if (e.state === "walk") {
        ctx.fillStyle = "#c9a227";
        const step = Math.floor(frame / 10) % 2 === 0;
        ctx.fillRect(sx + 3, sy + e.h - 6, 7, 6);
        ctx.fillRect(sx + e.w - 10 + (step ? 2 : -1), sy + e.h - 6, 7, 6);
        // ogon
        ctx.beginPath();
        ctx.moveTo(sx + (e.dir > 0 ? 1 : e.w - 6), sy + e.h - 14);
        ctx.lineTo(sx + (e.dir > 0 ? -4 : e.w + 5), sy + e.h - 8);
        ctx.lineTo(sx + (e.dir > 0 ? 1 : e.w - 6), sy + e.h - 7);
        ctx.closePath(); ctx.fill();
        // głowa
        const headX = e.dir > 0 ? sx + e.w - 4 : sx - 9;
        ctx.fillStyle = "#7ac74f";
        ctx.beginPath(); ctx.ellipse(headX + 6, sy + 9, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1c1c1c";
        ctx.fillRect(headX + (e.dir > 0 ? 10 : 3), sy + 6, 3, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(headX + (e.dir > 0 ? 8 : 4), sy + 12, 6, 3);
      }
      drawMap(SHELL_MAP, sx - 2, sy + e.h - 22, e.w + 6, 22, shellPal, e.dir < 0);
    }

    function drawPlant(pl) {
      if (pl.ratio <= 0.01) return;
      const sx = pl.cx - camX;
      if (sx < -60 || sx > W + 60) return;
      const topY = pl.pipeTopY - 56 * pl.ratio;
      const headH = 30 * Math.min(1, pl.ratio * 1.6);
      const stemTop = topY + headH;
      ctx.strokeStyle = "#1d7a2b"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(sx, pl.pipeTopY); ctx.lineTo(sx, stemTop + 6); ctx.stroke();
      ctx.lineWidth = 1;
      if (pl.ratio > 0.3) {
        const stemLen = Math.max(0, pl.pipeTopY - stemTop);
        ctx.fillStyle = "#2fa843";
        ctx.beginPath(); ctx.ellipse(sx - 10, pl.pipeTopY - stemLen * 0.3, 9, 4.5, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(sx + 10, pl.pipeTopY - stemLen * 0.65, 9, 4.5, 0.6, 0, Math.PI * 2); ctx.fill();
      }
      // głowa
      const hw = 34, hx = sx - hw / 2;
      ctx.fillStyle = "#e52521";
      rr(hx, topY, hw, headH, 9); ctx.fill();
      ctx.fillStyle = "#ffffff";
      [[-9, 5], [6, 3], [0, 13], [11, 15], [-13, 16]].forEach((p) => {
        if (p[1] > headH - 5) return;
        ctx.beginPath(); ctx.arc(sx + p[0], topY + p[1], 3.4, 0, Math.PI * 2); ctx.fill();
      });
      // paszcza
      const mouthOpen = 2 + Math.abs(Math.sin(frame * 0.07 + pl.phase)) * 5;
      ctx.fillStyle = "#fff6d8";
      ctx.fillRect(hx + 3, topY + headH / 2 - mouthOpen / 2, hw - 6, mouthOpen);
      ctx.fillStyle = "#7a1010";
      ctx.fillRect(hx + 3, topY + headH / 2 - 1, hw - 6, 2);
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) ctx.fillRect(hx + 6 + i * 8, topY + headH / 2 - mouthOpen / 2, 3, 4);
      // oczy (tylko gdy głowa jest już wystarczająco duża)
      if (headH > 17) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx - 10, topY + 4, 7, 9); ctx.fillRect(sx + 4, topY + 4, 7, 9);
        ctx.fillStyle = "#1c1c1c";
        const look = player.x + player.w / 2 < pl.cx ? -1 : 1;
        ctx.fillRect(sx - 9 + look * 2, topY + 7, 4, 5); ctx.fillRect(sx + 5 + look * 2, topY + 7, 4, 5);
      }
    }

    function drawPlayer() {
      if (mode === "title") return;
      if (player.invuln > 0 && Math.floor(frame / 4) % 2 === 0 && mode === "play") return;
      const isSmall = player.form === 0;
      const body = isSmall ? SMALL_BODY : BIG_BODY;
      const legsSet = isSmall ? SMALL_LEGS : BIG_LEGS;
      let legs = legsSet.idle;
      if (!player.grounded) legs = legsSet.jump;
      else if (Math.abs(player.vx) > 0.3) {
        const idx = Math.floor(player.animDist / 11) % 2;
        legs = idx === 0 ? legsSet.runA : legsSet.runB;
      }
      if (player.skidding) legs = legsSet.runB;
      const map = body.concat(legs);
      const drawW = isSmall ? 42 : 46;
      const drawH = player.h + 14;
      const sx = player.x + player.w / 2 - drawW / 2 - camX;
      let sy = player.y + player.h - drawH;
      if (player.crouch) { sy = player.y + player.h - drawH * 0.66; }
      const pal = player.form === 3 ? PAL_PLAYER.fire : PAL_PLAYER.normal;

      // ogon szopa (za postacią)
      if (player.form === 2) {
        const flyingNow = !player.grounded && player.pMeter >= 0.99 && keys.jump;
        const wag = Math.sin(frame * (flyingNow ? 0.7 : 0.18)) * 4;
        const backX = player.x + player.w / 2 - player.facing * (drawW / 2 - 2) - camX;
        const tailY = player.y + player.h - 14 + wag * 0.4;
        ctx.save();
        ctx.translate(backX, tailY);
        ctx.rotate(-player.facing * (0.5 + (flyingNow ? 0.35 : 0)) + wag * 0.03);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? "#f2c98a" : "#b0713a";
          ctx.beginPath();
          ctx.ellipse(-player.facing * (6 + i * 8), i * 2.5, 9, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        // uszy
        const headTopY = sy + (player.crouch ? drawH * 0.34 : 0);
        ctx.fillStyle = "#b0713a";
        ctx.fillRect(sx + 8, headTopY - 3, 6, 8);
        ctx.fillRect(sx + drawW - 14, headTopY - 3, 6, 8);
        ctx.fillStyle = "#f2c98a";
        ctx.fillRect(sx + 10, headTopY - 1, 3, 4);
        ctx.fillRect(sx + drawW - 12, headTopY - 1, 3, 4);
        // wirujący ogon (atak)
        if (player.tailSpin > 0) {
          ctx.strokeStyle = "rgba(255,240,200,0.9)";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(player.x + player.w / 2 - camX, player.y + player.h / 2, 24, frame * 0.9, frame * 0.9 + 2.4);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      }

      // cień na ziemi
      if (player.grounded) {
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.beginPath();
        ctx.ellipse(player.x + player.w / 2 - camX, player.y + player.h + 5, 14, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const starFlash = player.star > 0 && Math.floor(frame / 5) % 2 === 0;
      const usePal = starFlash ? { R: "#ffd93b", B: "#ffffff", S: "#fff3a6", s: "#ffd93b", H: "#ffd93b", E: "#1c1c1c", O: "#ffd93b" } : pal;
      if (player.crouch) {
        ctx.save();
        ctx.translate(sx, player.y + player.h);
        ctx.scale(1, 0.66);
        drawMap(map, 0, -drawH, drawW, drawH * (isSmall ? 1 : 1), usePal, player.facing < 0);
        ctx.restore();
      } else {
        drawMap(map, sx, sy, drawW, drawH, usePal, player.facing < 0);
      }
      // znacznik gwiazdy
      if (player.star > 0) {
        ctx.fillStyle = "#ffd93b";
        ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
        ctx.fillText("★", player.x + player.w / 2 - camX, sy - 6);
      }
    }

    function drawParticlesPopups() {
      particles.forEach((p) => {
        const sx = p.x - camX;
        if (sx < -30 || sx > W + 30) return;
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.translate(sx, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      popups.forEach((p) => {
        const sx = p.x - camX;
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#000000";
        ctx.fillText(p.text, sx + 1, p.y + 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(p.text, sx, p.y);
      });
    }

    function drawHUD() {
      ctx.fillStyle = "rgba(10,10,30,0.32)";
      ctx.fillRect(0, 0, W, 38);
      ctx.font = "12px \"Press Start 2P\", monospace";
      ctx.textAlign = "left";
      const setText = (txt, x, y, color) => {
        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillText(txt, x + 2, y + 2);
        ctx.fillStyle = color || "#ffffff";
        ctx.fillText(txt, x, y);
      };
      setText("ŚWIAT " + def.world, 16, 25);
      setText("PUNKTY " + pad6(score), 190, 25);
      // ikona monety
      drawCoinAt(430, 15, 1.2);
      setText("×" + String(coinCount).padStart(2, "0"), 446, 25);
      const timeColor = timeLeft <= 100 && Math.floor(frame / 30) % 2 ? "#ff5a4e" : "#ffffff";
      setText("CZAS " + String(Math.max(0, timeLeft)).padStart(3, "0"), 560, 25, timeColor);
      setText("ŻYCIA ×" + Math.max(0, lives), 720, 25);

      // pasek P (ze wskaźnikiem prędkości jak w SMB3)
      const bx = 14, by = H - 30;
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      rr(bx - 6, by - 8, 150, 30, 7); ctx.fill();
      ctx.font = "bold 13px monospace";
      setText("P", bx + 2, by + 13, player.pMeter >= 0.99 && Math.floor(frame / 12) % 2 ? "#ffd93b" : "#ffffff");
      for (let i = 0; i < 7; i++) {
        const segX = bx + 24 + i * 16;
        const on = player.pMeter * 7 > i;
        ctx.fillStyle = on ? (i > 4 ? "#ff5a3c" : i > 2 ? "#ffd93b" : "#63d94f") : "rgba(255,255,255,0.22)";
        ctx.fillRect(segX, by - 2, 12, 13);
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.strokeRect(segX + 0.5, by - 1.5, 11, 12);
      }
      ctx.strokeStyle = "#000"; ctx.lineWidth = 1;
      // forma + pasek gwiazdy
      ctx.font = "10px \"Press Start 2P\", monospace";
      const formTxt = FORM_NAMES[player.form];
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      rr(W - 168, by - 8, 154, 30, 7); ctx.fill();
      setText(formTxt, W - 154, by + 13, player.form === 3 ? "#ff9d3c" : "#ffffff");
      if (player.star > 0) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        rr(W - 168, by - 42, 154, 26, 7); ctx.fill();
        ctx.fillStyle = "#ffd93b";
        ctx.fillRect(W - 156, by - 32, 130 * (player.star / 600), 8);
        ctx.strokeStyle = "#000"; ctx.strokeRect(W - 156, by - 32, 130, 8);
      }
    }

    function centerBox(w, h) {
      const x = (W - w) / 2, y = (H - h) / 2;
      ctx.fillStyle = "rgba(5,5,20,0.95)";
      rr(x, y, w, h, 14); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 3; rr(x, y, w, h, 14); ctx.stroke();
      ctx.lineWidth = 1;
      return { x, y, w, h };
    }
    function drawTitleOverlay() {
      const b = centerBox(640, 264);
      ctx.textAlign = "center";
      ctx.font = "34px \"Press Start 2P\", monospace";
      ctx.fillStyle = "#7a1010";
      ctx.fillText("SUPER SMB3", W / 2 + 4, b.y + 62);
      ctx.fillStyle = "#ffd93b";
      ctx.fillText("SUPER SMB3", W / 2, b.y + 58);
      ctx.font = "12px \"Press Start 2P\", monospace";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("FAN REMAKE • 3 ŚWIATY", W / 2, b.y + 92);
      ctx.font = "11px monospace";
      ctx.fillStyle = "#cfe4ff";
      ctx.fillText("Biegnij, skacz po głowach wrogów, łap grzyby, liście i ogień.", W / 2, b.y + 124);
      ctx.fillText("Na końcu każdego świata wskocz na słup z flagą.", W / 2, b.y + 144);
      const blink = Math.floor(frame / 32) % 2 === 0;
      if (blink || titleT < 20) {
        ctx.font = "13px \"Press Start 2P\", monospace";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("ENTER / KLIK — START", W / 2, b.y + 190);
      }
      ctx.font = "11px monospace";
      ctx.fillStyle = "#ffd93b";
      ctx.fillText("Rekord: " + pad6(best), W / 2, b.y + 224);
      ctx.textAlign = "left";
    }
    function drawIntroOverlay() {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.font = "18px \"Press Start 2P\", monospace";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("WORLD " + def.world, W / 2, H / 2 - 34);
      ctx.font = "11px monospace";
      ctx.fillStyle = "#cfe4ff";
      ctx.fillText(def.name, W / 2, H / 2 - 6);
      // mały bohater + życia
      const map = SMALL_BODY.concat(SMALL_LEGS.idle);
      drawMap(map, W / 2 - 44, H / 2 + 22, 30, 30, PAL_PLAYER.normal, false);
      ctx.font = "14px \"Press Start 2P\", monospace";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("× " + Math.max(0, lives), W / 2 + 8, H / 2 + 46);
      ctx.textAlign = "left";
    }
    function drawEndOverlay(title, lines, accent) {
      const b = centerBox(620, 250);
      ctx.textAlign = "center";
      ctx.font = "26px \"Press Start 2P\", monospace";
      ctx.fillStyle = "#000";
      ctx.fillText(title, W / 2 + 3, b.y + 66);
      ctx.fillStyle = accent || "#ffd93b";
      ctx.fillText(title, W / 2, b.y + 63);
      ctx.font = "13px monospace";
      ctx.fillStyle = "#ffffff";
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, b.y + 108 + i * 24));
      if (Math.floor(frame / 32) % 2 === 0) {
        ctx.font = "12px \"Press Start 2P\", monospace";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("ENTER — JESZCZE RAZ", W / 2, b.y + 212);
      }
      ctx.textAlign = "left";
    }

    function render() {
      ctx.save();
      if (shakeT > 0) {
        const s = shakeT * 0.7;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      drawBackground();

      if (mode === "intro") {
        ctx.restore();
        drawIntroOverlay();
        return;
      }

      drawPoleAndCheckpoints();
      drawTiles();
      drawPlatforms();
      // sprężyny są rysowane jako kafelki; monety:
      coinsList.forEach((c) => {
        if (c.taken) return;
        const sx = c.x - camX;
        if (sx < -30 || sx > W + 30) return;
        drawCoinAt(sx, c.y, c.phase);
      });
      plants.forEach(drawPlant);
      items.forEach((it) => {
        const sx = it.x - camX;
        if (sx < -50 || sx > W + 50) return;
        drawItemSprite(it, sx, it.y);
      });
      enemies.forEach(drawEnemy);
      // kule ognia
      fireballs.forEach((f) => {
        const sx = f.x - camX;
        const flick = Math.sin(frame * 0.9 + f.t) * 2;
        ctx.fillStyle = "#ff7a1e";
        ctx.beginPath(); ctx.arc(sx + 7, f.y + 7, 8 + flick * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd23c";
        ctx.beginPath(); ctx.arc(sx + 7, f.y + 7, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(sx + 5, f.y + 5, 2, 0, Math.PI * 2); ctx.fill();
      });
      drawPlayer();
      drawParticlesPopups();
      ctx.restore();

      if (mode === "title") drawTitleOverlay();
      else if (mode === "gameover") {
        drawEndOverlay("KONIEC GRY", [
          "Zdobyłeś " + pad6(score) + " punktów (rekord " + pad6(best) + ").",
          "Wskazówka: żółwia po depnięciu kopnij w ścianę i tłum wrogów!",
        ], "#ff6b6b");
      } else if (mode === "win") {
        drawEndOverlay("BRAWO!", [
          "Ukończone wszystkie 3 światy!",
          "Wynik końcowy: " + pad6(score) + "   (rekord " + pad6(best) + ")",
          "Monety: " + coinCount + " • Pozostałe życia: " + Math.max(0, lives),
        ], "#ffd93b");
      }

      if (mode !== "title") drawHUD();

      if (paused && (mode === "play" || mode === "intro")) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(0, 0, W, H);
        ctx.textAlign = "center";
        ctx.font = "24px \"Press Start 2P\", monospace";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("PAUZA", W / 2, H / 2 - 8);
        ctx.font = "12px monospace";
        ctx.fillText("Naciśnij P, aby wrócić do gry", W / 2, H / 2 + 24);
        ctx.textAlign = "left";
      }
    }

    // ---------- sterowanie / przepływy ----------
    function updateStatus() {
      if (!statusEl) return;
      let txt = "";
      if (mode === "title") txt = "Ekran tytułowy — naciśnij Enter, Spację albo przycisk Start.";
      else if (mode === "intro") txt = "Świat " + def.world + " — " + def.name + ". Zaraz się zaczyna!";
      else if (mode === "play") txt = "Świat " + def.world + " • " + FORM_NAMES[player.form] + " • P: " + Math.round(player.pMeter * 100) + "%" + (paused ? " • PAUZA" : "");
      else if (mode === "clear") txt = "Poziom ukończony! Bonus za czas dolicza się automatycznie…";
      else if (mode === "dying") txt = "Au! Żyćka zostały: " + Math.max(0, lives - 1) + "…";
      else if (mode === "gameover") txt = "Koniec gry. Wynik: " + pad6(score) + " (rekord " + pad6(best) + "). Enter = nowa gra.";
      else if (mode === "win") txt = "Wszystkie światy ukończone! Enter = graj jeszcze raz.";
      statusEl.textContent = txt;
      startBtn.textContent = mode === "play" || mode === "intro" ? (paused ? "▶ Wznów" : "⏸ Pauza") : "▶ Start";
    }

    function startGame() {
      ensureAudio();
      score = 0; coinCount = 0; lives = 3;
      player.form = 0; player.h = 28;
      activeCheckpointKeep = null;
      loadLevel(initialLevel);
      timeLeft = 300; timerFrame = 0;
      mode = "intro"; introT = 0; paused = false;
      updateStatus();
      canvas.focus({ preventScroll: true });
    }
    function togglePause() {
      if (mode !== "play" && mode !== "intro") return null;
      paused = !paused;
      updateStatus();
      return paused;
    }

    const KEYMAP = {
      ArrowLeft: "left", KeyA: "left",
      ArrowRight: "right", KeyD: "right",
      ArrowDown: "down", KeyS: "down",
      Space: "jump", ArrowUp: "jump", KeyW: "jump", KeyK: "jump", KeyZ: "jump",
      ShiftLeft: "run", ShiftRight: "run", KeyX: "run", KeyJ: "run", KeyL: "run",
    };
    function onKeyDown(e) {
      const k = KEYMAP[e.code];
      if (e.code === "Enter") {
        if (mode === "title" || mode === "gameover" || mode === "win") { ensureAudio(); startGame(); }
        else if (paused) togglePause();
        return;
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        if (!e.repeat) { ensureAudio(); togglePause(); }
        return;
      }
      if (!k) return;
      e.preventDefault();
      ensureAudio();
      if (mode === "title" && (k === "jump" || k === "run")) { startGame(); return; }
      if ((mode === "gameover" || mode === "win") && k === "jump") { startGame(); return; }
      if (!keys[k] && k === "jump") jumpBuffer = 7;
      if (!keys[k] && k === "run") runPressedEdge = true;
      keys[k] = true;
    }
    function onKeyUp(e) {
      const k = KEYMAP[e.code];
      if (k) keys[k] = false;
    }
    function clearKeys() {
      keys.left = keys.right = keys.down = keys.jump = keys.run = false;
      jumpBuffer = 0;
    }
    function onVisibility() {
      if (document.hidden) {
        if (mode === "play" && !paused) togglePause();
        clearKeys();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointerdown", () => {
      ensureAudio();
      if (mode === "title" || mode === "gameover" || mode === "win") startGame();
      else canvas.focus({ preventScroll: true });
    });

    // przyciski dotykowe
    const touchBtns = Array.prototype.slice.call(panel.querySelectorAll(".smb3-tbtn"));
    function bindTouch(btn) {
      const k = btn.getAttribute("data-k");
      const down = (ev) => {
        ev.preventDefault();
        ensureAudio();
        if (mode === "title" || mode === "gameover" || mode === "win") { startGame(); return; }
        if (!keys[k] && k === "jump") jumpBuffer = 7;
        if (!keys[k] && k === "run") runPressedEdge = true;
        keys[k] = true;
        btn.classList.add("on");
      };
      const up = (ev) => { ev.preventDefault(); keys[k] = false; btn.classList.remove("on"); };
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("pointerleave", up);
      btn.addEventListener("contextmenu", (ev) => ev.preventDefault());
    }
    touchBtns.forEach(bindTouch);

    startBtn.addEventListener("click", () => {
      ensureAudio();
      if (mode === "title" || mode === "gameover" || mode === "win") startGame();
      else togglePause();
    });
    soundBtn.addEventListener("click", () => {
      audioOn = !audioOn;
      soundBtn.textContent = audioOn ? "🔊 Dźwięk: włączony" : "🔇 Dźwięk: wyłączony";
      if (audioOn) ensureAudio();
      else if (actx && actx.suspend) actx.suspend();
      if (audioOn && actx && actx.resume) actx.resume();
    });
    fsBtn.addEventListener("click", () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (screenEl.requestFullscreen) screenEl.requestFullscreen();
      } catch (e) { /* ignore */ }
    });

    // ---------- pętla ----------
    let rafId = 0, lastTs = 0, acc = 0;
    function loop(ts) {
      rafId = window.requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      let delta = ts - lastTs;
      lastTs = ts;
      if (delta > 250) delta = 250;
      acc += delta;
      let steps = 0;
      while (acc >= 1000 / 60 && steps < 5) {
        stepGame();
        acc -= 1000 / 60;
        steps++;
      }
      if (steps >= 5) acc = 0;
      render();
    }

    // start: tytuł z żywym tłem pierwszego poziomu
    loadLevel(initialLevel);
    player.form = 0; player.h = 28;
    // loadLevel ustawił gracza wg bieżącego h — popraw pozycję dla małej formy:
    player.y = 13 * T - player.h;
    if (startXTiles && Number.isFinite(startXTiles)) {
      // pozycja testowa: postaw na ziemi pod startem
      const tx = clamp(Math.floor(player.x / T), 0, levelW - 1);
      for (let ty = 0; ty < ROWS; ty++) {
        if (SOLIDS.has(tileAt(tx, ty))) { player.y = ty * T - player.h; break; }
      }
    }
    mode = autostart ? "intro" : "title";
    introT = autostart ? 200 : 0; // autostart: intro minie od razu w pierwszym kroku
    if (autostart) { introT = 0; mode = "intro"; }
    updateStatus();
    rafId = window.requestAnimationFrame(loop);

    panel._cleanup = () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibility);
      clearKeys();
      if (actx) { try { actx.close(); } catch (e) { /* ignore */ } actx = null; masterGain = null; }
    };
    // pomocniczo dla testów / diagnozowania w konsoli
    panel._smb3 = {
      player,
      get enemies() { return enemies; },
      get plants() { return plants; },
      get items() { return items; },
      get checkpoints() { return checkpoints; },
      get platforms() { return platforms; },
      state: () => ({ mode, levelIndex, score, coinCount, lives, timeLeft, camX, x: player.x, y: player.y }),
    };
  }

  GAMES.push({
    id: "smb3",
    title: "Super SMB3 (Fan Remake)",
    desc: "Platformówka jak z NES: bieg z paskiem P, bloki ?, grzyby, szop i ogień!",
    icon: "🍄",
    mount,
  });
})();
