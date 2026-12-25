(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  const W = 16;       // world width  (x)
  const D = 16;       // world depth  (y)
  const MAX_Z = 14;   // max build height
  const CW = 780;     // canvas internal width
  const CH = 540;     // canvas internal height
  const TILE_W = 46;
  const TILE_H = 23;
  const BLOCK_H = 30;
  const ORIGIN_Y = 92;

  const BLOCKS = {
    bedrock: { label: "Skała macierzysta", top: "#3d3d46", left: "#2b2b32", right: "#34343d", breakable: false },
    grass:   { label: "Trawa",            top: "#67b83a", left: "#8a5a34", right: "#73502f", drop: "dirt" },
    dirt:    { label: "Ziemia",           top: "#96613a", left: "#7a4e2c", right: "#845431" },
    stone:   { label: "Kamień",           top: "#8d8d94", left: "#6e6e75", right: "#7c7c83" },
    wood:    { label: "Pień",             top: "#a77a45", left: "#6b4725", right: "#79522d" },
    leaves:  { label: "Liście",           top: "#43963b", left: "#2f7432", right: "#38873a" },
    planks:  { label: "Deski",            top: "#c39a5f", left: "#a67c44", right: "#b0884e" },
    sand:    { label: "Piasek",           top: "#e3d59b", left: "#c9b978", right: "#d8ca8a" },
    brick:   { label: "Cegła",            top: "#b35648", left: "#93453b", right: "#a34a3f" },
  };
  const HOTBAR = ["dirt", "grass", "stone", "wood", "planks", "leaves", "sand", "brick"];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash01(x, y, z, salt) {
    let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^
            Math.imul(z + 1, 1274126177) ^ Math.imul(salt + 1, 974634211);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function mount(stage) {
    const blocks = new Map();
    let counts = {};
    let selected = "dirt";
    let cursor = { x: 8, y: 8 };
    let facePolys = [];
    let raf = null;

    const panel = document.createElement("div");
    panel.className = "panel mc-panel";
    panel.innerHTML = `
      <h2 class="game-title">⛏️ Minecraft</h2>
      <p class="status mc-status">Ładowanie świata…</p>
      <canvas class="mc-canvas" width="${CW}" height="${CH}" tabindex="0"
        aria-label="Świat z klocków. Użyj WASD lub strzałek, aby przesuwać kursor."></canvas>
      <div class="mc-hotbar" role="toolbar" aria-label="Pasek wyboru bloków"></div>
      <div class="row">
        <button class="btn ghost mc-mine" type="button">⛏️ Kop</button>
        <button class="btn mc-place" type="button">🧱 Postaw</button>
        <button class="btn ghost mc-new" type="button">🌍 Nowy świat</button>
      </div>
      <div class="mc-pad" aria-label="Sterowanie">
        <button class="btn ghost" type="button" data-dx="-1" data-dy="0" title="A / ←">↖</button>
        <button class="btn ghost" type="button" data-dx="0" data-dy="-1" title="W / ↑">↗</button>
        <button class="btn ghost" type="button" data-dx="0" data-dy="1" title="S / ↓">↙</button>
        <button class="btn ghost" type="button" data-dx="1" data-dy="0" title="D / →">↘</button>
      </div>
      <p class="mc-help">
        Lewy klik = kop blok &middot; Prawy klik = postaw obok &middot;
        WASD / strzałki = ruch &middot; Spacja/F = postaw &middot; X = kop &middot; 1–8 = wybór bloku &middot; R = nowy świat
      </p>
    `;
    stage.appendChild(panel);

    const canvas = panel.querySelector(".mc-canvas");
    const ctx = canvas.getContext("2d");
    const statusEl = panel.querySelector(".mc-status");
    const hotbarEl = panel.querySelector(".mc-hotbar");

    function setStatus(msg) { statusEl.textContent = msg; }
    function key(x, y, z) { return x + "," + y + "," + z; }
    function inBounds(x, y, z) { return x >= 0 && x < W && y >= 0 && y < D && z >= 0 && z <= MAX_Z; }
    function getBlock(x, y, z) { return blocks.get(key(x, y, z)) || null; }
    function setBlock(x, y, z, type) { if (inBounds(x, y, z)) blocks.set(key(x, y, z), type); }

    function findTopZ(x, y) {
      for (let z = MAX_Z; z >= 0; z--) if (getBlock(x, y, z)) return z;
      return -1;
    }

    function resetInventory() {
      counts = { dirt: 12, grass: 6, stone: 6, wood: 5, planks: 8, leaves: 3, sand: 6, brick: 6 };
      selected = "dirt";
    }

    function genWorld(seed) {
      blocks.clear();
      const rng = mulberry32(seed);
      const p1 = rng() * 6.28, p2 = rng() * 6.28, p3 = rng() * 6.28;

      for (let x = 0; x < W; x++) {
        for (let y = 0; y < D; y++) {
          const n = Math.sin(x * 0.45 + p1) * 0.7 + Math.cos(y * 0.5 + p2) * 0.7 +
                    Math.sin((x + y) * 0.22 + p3) * 0.5;
          const h = Math.max(2, Math.min(6, 3 + Math.round(n + (rng() - 0.5) * 0.7)));
          const sandy = Math.sin(x * 0.8 + p2) + Math.cos(y * 0.7 + p1) > 1.55;
          for (let z = 0; z < h; z++) {
            let type;
            if (z === 0) type = "bedrock";
            else if (z === h - 1) type = sandy ? "sand" : "grass";
            else type = z >= h - 3 ? "dirt" : "stone";
            setBlock(x, y, z, type);
          }
        }
      }

      // Trees
      const treeCols = new Set();
      for (let i = 0; i < 16; i++) {
        const x = 1 + Math.floor(rng() * (W - 2));
        const y = 1 + Math.floor(rng() * (D - 2));
        const id = x + "," + y;
        if (treeCols.has(id)) continue;
        if (Math.abs(x - 8) < 2 && Math.abs(y - 8) < 2) continue;
        const top = findTopZ(x, y);
        if (top < 0 || getBlock(x, y, top) !== "grass") continue;
        treeCols.add(id);
        const trunk = 3 + Math.floor(rng() * 2);
        const topZ = top + trunk;
        for (let k = 1; k <= trunk; k++) setBlock(x, y, top + k, "wood");
        for (let dz = -1; dz <= 1; dz++) {
          const z = topZ + dz;
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              if (dx === 0 && dy === 0) continue;
              if (Math.abs(dx) + Math.abs(dy) > 1 && rng() < 0.45) continue;
              if (!getBlock(x + dx, y + dy, z)) setBlock(x + dx, y + dy, z, "leaves");
            }
          }
        }
        setBlock(x, y, topZ + 1, "leaves");
        setBlock(x, y, topZ + 2, "leaves");
      }
      cursor = { x: 8, y: 8 };
    }

    function topCenter(x, y, z) {
      return {
        x: CW / 2 + (x - y) * (TILE_W / 2),
        y: ORIGIN_Y + (x + y) * (TILE_H / 2) - z * BLOCK_H,
      };
    }

    function facePoints(x, y, z) {
      const c = topCenter(x, y, z);
      const top = [
        [c.x, c.y - TILE_H / 2], [c.x + TILE_W / 2, c.y],
        [c.x, c.y + TILE_H / 2], [c.x - TILE_W / 2, c.y],
      ];
      const left = [
        [c.x - TILE_W / 2, c.y], [c.x, c.y + TILE_H / 2],
        [c.x, c.y + TILE_H / 2 + BLOCK_H], [c.x - TILE_W / 2, c.y + BLOCK_H],
      ];
      const right = [
        [c.x, c.y + TILE_H / 2], [c.x + TILE_W / 2, c.y],
        [c.x + TILE_W / 2, c.y + BLOCK_H], [c.x, c.y + TILE_H / 2 + BLOCK_H],
      ];
      return { top, left, right };
    }

    function pathPoly(points) {
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.closePath();
    }

    function bilinear(p, u, v) {
      return [
        (1 - u) * (1 - v) * p[0][0] + u * (1 - v) * p[1][0] + u * v * p[2][0] + (1 - u) * v * p[3][0],
        (1 - u) * (1 - v) * p[0][1] + u * (1 - v) * p[1][1] + u * v * p[2][1] + (1 - u) * v * p[3][1],
      ];
    }

    function speckles(points, x, y, z, salt) {
      for (let i = 0; i < 4; i++) {
        const u = 0.15 + hash01(x, y, z, salt * 10 + i) * 0.7;
        const v = 0.15 + hash01(x, y, z, salt * 20 + i) * 0.7;
        const pt = bilinear(points, u, v);
        ctx.fillStyle = i % 2 ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.10)";
        ctx.fillRect(pt[0] - 2, pt[1] - 1, 4, 2);
      }
    }

    function drawSideStrip(points, color) {
      const d = BLOCK_H * 0.3;
      pathPoly([
        points[0], points[1],
        [points[1][0], points[1][1] + d], [points[0][0], points[0][1] + d],
      ]);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function drawPlayer(x, y, zTop, now) {
      const feet = topCenter(x, y, zTop);
      const bob = Math.sin(now / 300) * 1.2;
      const fx = feet.x, fy = feet.y + bob;
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(feet.x, feet.y + 2, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // legs + shoes
      ctx.fillStyle = "#3b5bdb";
      ctx.fillRect(fx - 7, fy - 10, 5, 10);
      ctx.fillRect(fx + 2, fy - 10, 5, 10);
      ctx.fillStyle = "#5a4632";
      ctx.fillRect(fx - 7, fy - 3, 5, 3);
      ctx.fillRect(fx + 2, fy - 3, 5, 3);
      // body + arms
      ctx.fillStyle = "#1aa6a6";
      ctx.fillRect(fx - 9, fy - 26, 18, 16);
      ctx.fillRect(fx - 13, fy - 25, 4, 14);
      ctx.fillRect(fx + 9, fy - 25, 4, 14);
      // head
      ctx.fillStyle = "#e8b08a";
      ctx.fillRect(fx - 8, fy - 42, 16, 16);
      ctx.fillStyle = "#4a2f1d";
      ctx.fillRect(fx - 8, fy - 42, 16, 5);
      ctx.fillStyle = "#222";
      ctx.fillRect(fx - 4, fy - 33, 3, 3);
      ctx.fillRect(fx + 2, fy - 33, 3, 3);
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(fx - 8, fy - 42, 16, 16);
    }

    function draw(now) {
      const grad = ctx.createLinearGradient(0, 0, 0, CH);
      grad.addColorStop(0, "#6fb7ea");
      grad.addColorStop(0.65, "#a8dcff");
      grad.addColorStop(1, "#d8f4ff");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CW, CH);

      // sun
      ctx.fillStyle = "rgba(255,233,138,0.35)";
      ctx.beginPath(); ctx.arc(692, 52, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe98a";
      ctx.beginPath(); ctx.arc(692, 52, 22, 0, Math.PI * 2); ctx.fill();

      // drifting clouds
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 5; i++) {
        const cx = ((now * 0.008 + i * 170) % (CW + 180)) - 90;
        const cy = 30 + i * 24;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 28, cy + 3, 30, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const entries = Array.from(blocks.entries()).map(([k, type]) => {
        const [x, y, z] = k.split(",").map(Number);
        return { x, y, z, type };
      }).sort((a, b) => (a.x + a.y + a.z) - (b.x + b.y + b.z) || a.z - b.z);

      facePolys = [];
      for (const b of entries) {
        const def = BLOCKS[b.type];
        const fp = facePoints(b.x, b.y, b.z);
        if (!getBlock(b.x, b.y + 1, b.z)) {
          pathPoly(fp.left); ctx.fillStyle = def.left; ctx.fill();
          if (b.type === "grass") drawSideStrip(fp.left, def.top);
          speckles(fp.left, b.x, b.y, b.z, 1);
          facePolys.push({ x: b.x, y: b.y, z: b.z, face: "left", points: fp.left });
        }
        if (!getBlock(b.x + 1, b.y, b.z)) {
          pathPoly(fp.right); ctx.fillStyle = def.right; ctx.fill();
          if (b.type === "grass") drawSideStrip(fp.right, def.top);
          speckles(fp.right, b.x, b.y, b.z, 2);
          facePolys.push({ x: b.x, y: b.y, z: b.z, face: "right", points: fp.right });
        }
        if (!getBlock(b.x, b.y, b.z + 1)) {
          pathPoly(fp.top); ctx.fillStyle = def.top; ctx.fill();
          speckles(fp.top, b.x, b.y, b.z, 3);
          facePolys.push({ x: b.x, y: b.y, z: b.z, face: "top", points: fp.top });
        }
      }

      // cursor highlight + player
      const tz = findTopZ(cursor.x, cursor.y);
      if (tz >= 0) {
        const fp = facePoints(cursor.x, cursor.y, tz);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        pathPoly(fp.left); ctx.stroke();
        pathPoly(fp.right); ctx.stroke();
        ctx.strokeStyle = "#ffd84d";
        pathPoly(fp.top); ctx.stroke();
        drawPlayer(cursor.x, cursor.y, tz, now);
      }
    }

    function frame(now) {
      draw(now);
      raf = requestAnimationFrame(frame);
    }

    function syncHotbar() {
      hotbarEl.querySelectorAll(".mc-slot").forEach((btn) => {
        const type = btn.dataset.type;
        btn.classList.toggle("selected", type === selected);
        btn.setAttribute("aria-pressed", type === selected ? "true" : "false");
        const countEl = btn.querySelector("small");
        if (countEl) countEl.textContent = "× " + counts[type];
      });
    }

    function selectBlock(type, silent) {
      selected = type;
      syncHotbar();
      if (!silent) setStatus("Wybrano: " + BLOCKS[type].label + " (× " + counts[type] + ")");
    }

    function mineBlock(x, y, z) {
      const type = getBlock(x, y, z);
      if (!type) return;
      const def = BLOCKS[type];
      if (def.breakable === false) {
        setStatus("Skały macierzystej nie da się wykopać.");
        return;
      }
      blocks.delete(key(x, y, z));
      const drop = def.drop || type;
      if (drop in counts) counts[drop]++;
      syncHotbar();
      setStatus("Wykopano: " + def.label + " (+1)");
    }

    function placeBlock(x, y, z) {
      if (!inBounds(x, y, z)) { setStatus("Tu nie da się postawić bloku."); return; }
      if (getBlock(x, y, z)) return;
      if (counts[selected] <= 0) {
        setStatus("Brak bloków: " + BLOCKS[selected].label + ". Wykop coś najpierw!");
        return;
      }
      setBlock(x, y, z, selected);
      counts[selected]--;
      syncHotbar();
      setStatus("Postawiono: " + BLOCKS[selected].label + " (zostało × " + counts[selected] + ")");
    }

    function placeAdjacent(hit) {
      if (hit.face === "top") placeBlock(hit.x, hit.y, hit.z + 1);
      else if (hit.face === "left") placeBlock(hit.x, hit.y + 1, hit.z);
      else placeBlock(hit.x + 1, hit.y, hit.z);
    }

    function mineAtCursor() {
      const tz = findTopZ(cursor.x, cursor.y);
      if (tz >= 0) mineBlock(cursor.x, cursor.y, tz);
    }

    function placeAtCursor() {
      const tz = findTopZ(cursor.x, cursor.y);
      placeBlock(cursor.x, cursor.y, tz + 1);
    }

    function moveCursor(dx, dy) {
      cursor.x = Math.max(0, Math.min(W - 1, cursor.x + dx));
      cursor.y = Math.max(0, Math.min(D - 1, cursor.y + dy));
    }

    function newWorld() {
      resetInventory();
      genWorld((Date.now() % 100000000) | 0);
      syncHotbar();
      setStatus("Nowy świat gotowy! Kliknij blok, żeby go wykopać.");
    }

    function canvasPos(e) {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) * CW) / r.width,
        y: ((e.clientY - r.top) * CH) / r.height,
      };
    }

    function pointInPoly(px, py, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        if (((yi > py) !== (yj > py)) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }

    function pick(pos) {
      for (let i = facePolys.length - 1; i >= 0; i--) {
        if (pointInPoly(pos.x, pos.y, facePolys[i].points)) return facePolys[i];
      }
      return null;
    }

    function onPointerDown(e) {
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      const hit = pick(canvasPos(e));
      if (!hit) return;
      cursor = { x: hit.x, y: hit.y };
      if (e.button === 2 || e.ctrlKey || e.metaKey) placeAdjacent(hit);
      else mineBlock(hit.x, hit.y, hit.z);
    }

    function onKey(e) {
      const k = (e.key || "").toLowerCase();
      let handled = true;
      if (k === "w" || k === "arrowup") moveCursor(0, -1);
      else if (k === "s" || k === "arrowdown") moveCursor(0, 1);
      else if (k === "a" || k === "arrowleft") moveCursor(-1, 0);
      else if (k === "d" || k === "arrowright") moveCursor(1, 0);
      else if (k === " " || k === "f") placeAtCursor();
      else if (k === "x" || k === "backspace" || k === "delete") mineAtCursor();
      else if (k === "r") newWorld();
      else if (k >= "1" && k <= String(HOTBAR.length)) selectBlock(HOTBAR[Number(k) - 1]);
      else handled = false;
      if (handled) e.preventDefault();
    }

    // Build hotbar
    HOTBAR.forEach((type, i) => {
      const def = BLOCKS[type];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mc-slot";
      btn.dataset.type = type;
      btn.title = def.label + " (" + (i + 1) + ")";
      btn.innerHTML = `<span class="mc-swatch" style="background:${def.top}"></span><span>${def.label}</span><small>× 0</small>`;
      btn.addEventListener("click", () => selectBlock(type));
      hotbarEl.appendChild(btn);
    });

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("keydown", onKey);
    panel.querySelector(".mc-mine").addEventListener("click", mineAtCursor);
    panel.querySelector(".mc-place").addEventListener("click", placeAtCursor);
    panel.querySelector(".mc-new").addEventListener("click", newWorld);
    panel.querySelectorAll(".mc-pad button").forEach((btn) => {
      btn.addEventListener("click", () => {
        moveCursor(Number(btn.dataset.dx), Number(btn.dataset.dy));
        canvas.focus({ preventScroll: true });
      });
    });

    resetInventory();
    genWorld((Date.now() % 100000000) | 0);
    syncHotbar();
    setStatus("Kliknij blok, żeby go wykopać. Prawy klik stawia wybrany blok.");
    raf = requestAnimationFrame(frame);

    panel._cleanup = () => {
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      raf = null;
    };
  }

  GAMES.push({
    id: "minecraft",
    title: "Minecraft",
    desc: "Buduj i kop w świecie z klocków",
    icon: "⛏️",
    mount,
  });
})();
