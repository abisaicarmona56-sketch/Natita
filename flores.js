// Ramo de flores en arte ASCII.
// Se dibuja la escena a baja resolución en un canvas oculto y cada píxel se
// convierte en un carácter de color. Los bordes usan - \ | / según su ángulo.
(() => {
  const params = new URLSearchParams(location.search);
  const NAME = params.get("para") ?? "Nat";
  const TITLE = NAME;
  const PRE = params.get("pre") ?? (NAME ? "para" : "");
  const SUBTITLE = params.get("msg") ?? "con todo mi cariño";

  const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const EDGE = ["-", "\\", "|", "/"];

  const view = document.getElementById("c");
  const vctx = view.getContext("2d");
  const scene = document.createElement("canvas");
  const sctx = scene.getContext("2d", { willReadFrequently: true });
  const hint = document.getElementById("hint");

  let W, H, dpr, cols, rows, charW, charH, fontPx, kx, ky, worldW;
  let start = performance.now();
  let petals = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    view.width = W * dpr; view.height = H * dpr;
    charW = W < 600 ? 5 : 6;
    cols = Math.floor(W / charW);
    charW = W / cols;
    fontPx = charW / 0.6;
    charH = fontPx * 1.1;
    rows = Math.floor(H / charH);
    charH = H / rows;
    scene.width = cols; scene.height = rows;
    // 1 unidad de mundo = 1% del alto de la pantalla
    kx = (H / 100) / charW;
    ky = (H / 100) / charH;
    worldW = 100 * W / H;
  }
  window.addEventListener("resize", resize);
  resize();

  const restart = () => { siguienteRamo(); start = performance.now(); petals = []; hint.style.opacity = 0; };
  window.restartFlores = restart;
  // Las esquinas (abajo izquierda y arriba derecha) son para las cartas.
  const inCorner = (x, y) =>
    (x < W * 0.3 && y > H * 0.75) || (x > W * 0.7 && y < H * 0.25);
  view.addEventListener("pointerdown", e => { if (!inCorner(e.clientX, e.clientY)) restart(); });
  window.addEventListener("keydown", e => { if (e.target === document.body) restart(); });
  setTimeout(() => (hint.style.opacity = 0), 9000);

  // ---------- utilidades ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const prog = (t, s, d) => clamp((t - s) / d, 0, 1);
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const easeBack = p => { const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

  // ---------- el ramo ----------
  const MOUTH = -33; // altura de la boca del florero
  const ROSES = [
    { hx: 0,   hy: -71, r: 9,   hue: 350, sat: 85, delay: 0.9 },
    { hx: -14, hy: -62, r: 8,   hue: 330, sat: 80, delay: 1.7 },
    { hx: 14,  hy: -63, r: 8,   hue: 5,   sat: 85, delay: 2.1 },
    { hx: -6,  hy: -53, r: 7,   hue: 45,  sat: 95, delay: 2.7 },
    { hx: 8,   hy: -51, r: 7,   hue: 305, sat: 70, delay: 3.1 },
    { hx: -23, hy: -50, r: 6,   hue: 18,  sat: 95, delay: 3.5 },
    { hx: 23,  hy: -49, r: 6,   hue: 0,   sat: 10, delay: 3.9 },
  ];
  const SMALL = [
    { hx: -19, hy: -72, r: 3,   hue: 210, delay: 4.3 },
    { hx: 18,  hy: -75, r: 3,   hue: 265, delay: 4.5 },
    { hx: -28, hy: -60, r: 2.6, hue: 195, delay: 4.7 },
    { hx: 29,  hy: -61, r: 2.6, hue: 280, delay: 4.9 },
    { hx: 1,   hy: -79, r: 2.6, hue: 220, delay: 5.1 },
    { hx: -10, hy: -76, r: 2.2, hue: 250, delay: 5.3 },
    { hx: 10,  hy: -77, r: 2.2, hue: 200, delay: 5.4 },
  ];
  ROSES.forEach((f, i) => { f.phase = i * 1.7; f.rot = i * 0.9; f.bx = f.hx * 0.25; });

  // Tipos de ramo: cambian cada vez que vuelven a crecer.
  const RAMOS = [
    { kind: "rosa" },
    { kind: "tulipan", hues: [350, 320, 48, 20, 285, 0, 340], sats: [85, 75, 95, 95, 60, 10, 80] },
    { kind: "girasol", hues: [45, 40, 48, 38, 46, 42, 50], sats: [100, 95, 100, 95, 100, 95, 100] },
    { kind: "margarita", hues: [0, 330, 0, 50, 0, 300, 0], sats: [5, 70, 5, 90, 5, 55, 5] },
    { kind: "gerbera", hues: [355, 25, 320, 50, 10, 290, 335], sats: [90, 100, 85, 100, 95, 70, 90] },
    { kind: "perrito", hues: [340, 45, 15, 300, 0, 320, 30], sats: [80, 95, 95, 65, 10, 75, 90] },
    { kind: "lirio", hues: [0, 340, 25, 320, 45, 0, 350], sats: [10, 75, 95, 70, 95, 10, 85] },
    { kind: "lavanda", hues: [270, 265, 280, 260, 275, 285, 268], sats: [55, 60, 50, 55, 60, 45, 55] },
    { kind: "cerezo", hues: [340, 345, 335, 0, 340, 330, 345], sats: [80, 70, 85, 15, 75, 80, 70] },
    { kind: "mixto", kinds: ["rosa", "lirio", "tulipan", "girasol", "cerezo", "margarita", "gerbera"] },
  ];
  const ORIGINAL = ROSES.map(f => ({ hue: f.hue, sat: f.sat }));
  let ramo = -1;
  try { ramo = +(localStorage.getItem("ramoFlores") ?? -1); } catch {}
  function siguienteRamo() {
    ramo = (ramo + 1) % RAMOS.length;
    try { localStorage.setItem("ramoFlores", ramo); } catch {}
    const R = RAMOS[ramo];
    ROSES.forEach((f, i) => {
      f.kind = R.kinds ? R.kinds[i] : R.kind;
      f.hue = R.hues ? R.hues[i] : ORIGINAL[i].hue;
      f.sat = R.sats ? R.sats[i] : ORIGINAL[i].sat;
      if (R.kinds && f.kind === "girasol") { f.hue = 45; f.sat = 100; }
      if (R.kinds && f.kind === "margarita") { f.sat = 5; }
      if (R.kinds && f.kind === "gerbera") { f.hue = 25; f.sat = 100; }
      if (R.kinds && f.kind === "lirio") { f.hue = 0; f.sat = 10; }
      if (R.kinds && f.kind === "cerezo") { f.hue = 340; f.sat = 80; }
    });
  }
  siguienteRamo();
  SMALL.forEach((f, i) => { f.phase = i * 2.3 + 1; f.rot = i; f.bx = f.hx * 0.2; });

  function stemPoint(f, p, sway) {
    const x0 = f.bx, y0 = MOUTH + 2;
    const x2 = f.hx + sway, y2 = f.hy;
    const x1 = (x0 + x2) / 2 - f.hx * 0.15, y1 = (y0 + y2) / 2;
    const u = 1 - p;
    return [u * u * x0 + 2 * u * p * x1 + p * p * x2, u * u * y0 + 2 * u * p * y1 + p * p * y2];
  }

  function drawStem(ctx, f, t, sway, width) {
    const p = easeOut(prog(t, f.delay, 1.3));
    if (p <= 0) return null;
    ctx.strokeStyle = hsl(110, 55, 32);
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const [x, y] = stemPoint(f, (i / steps) * p, sway);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    return { p, tip: stemPoint(f, p, sway) };
  }

  function drawLeaf(ctx, x, y, len, ang, g) {
    if (g <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(g, g);
    const grad = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
    grad.addColorStop(0, hsl(105, 60, 45));
    grad.addColorStop(1, hsl(130, 60, 22));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.35, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.35, 0, 0);
    ctx.fill();
    ctx.strokeStyle = hsl(110, 50, 18);
    ctx.lineWidth = len * 0.05;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
    ctx.restore();
  }

  function drawRose(ctx, x, y, R, hue, sat, p, rot) {
    const r = R * p;
    if (r < 0.3) return;
    const L = sat < 30 ? 82 : 52;
    // pétalos exteriores
    for (let i = 0; i < 6; i++) {
      const a = rot + (i / 6) * Math.PI * 2;
      const px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.5;
      const g = ctx.createRadialGradient(x, y, r * 0.1, px, py, r * 0.6);
      g.addColorStop(0, hsl(hue, sat, L - 22));
      g.addColorStop(1, hsl(hue, sat, L + 6));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 0.55, r * 0.45, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // cuerpo
    const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.05, x, y, r * 0.75);
    g.addColorStop(0, hsl(hue, sat, L + 10));
    g.addColorStop(1, hsl(hue, sat, L - 12));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); ctx.fill();
    // espiral de pétalos
    ctx.lineCap = "round";
    for (let k = 0; k < 4; k++) {
      const rr = r * (0.62 - k * 0.14);
      const a0 = rot * 2 + k * 1.9;
      ctx.strokeStyle = hsl(hue, sat, L - 38);
      ctx.lineWidth = r * 0.11;
      ctx.beginPath(); ctx.arc(x + k * r * 0.03, y - k * r * 0.02, rr, a0, a0 + 4.2); ctx.stroke();
      ctx.strokeStyle = hsl(hue, sat, L + 18);
      ctx.lineWidth = r * 0.04;
      ctx.beginPath(); ctx.arc(x + k * r * 0.03, y - k * r * 0.02, rr - r * 0.05, a0 + 0.3, a0 + 2.6); ctx.stroke();
    }
    ctx.fillStyle = hsl(hue, sat, L - 35);
    ctx.beginPath(); ctx.arc(x, y, r * 0.08, 0, Math.PI * 2); ctx.fill();
  }

  function drawTulip(ctx, x, y, R, hue, sat, p) {
    const r = R * p;
    if (r < 0.3) return;
    const L = sat < 30 ? 85 : 52;
    const petal = (dx, ang, light) => {
      ctx.save();
      ctx.translate(x + dx * r, y + r * 0.15);
      ctx.rotate(ang);
      const g = ctx.createLinearGradient(0, r * 0.6, 0, -r * 0.9);
      g.addColorStop(0, hsl(hue, sat, L - 22));
      g.addColorStop(1, hsl(hue, sat, L + light));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.6);
      ctx.bezierCurveTo(-r * 0.6, r * 0.4, -r * 0.5, -r * 0.5, 0, -r * 0.95);
      ctx.bezierCurveTo(r * 0.5, -r * 0.5, r * 0.6, r * 0.4, 0, r * 0.6);
      ctx.fill();
      ctx.restore();
    };
    petal(-0.3, -0.35, 4);
    petal(0.3, 0.35, 4);
    petal(0, 0, 16);
    ctx.strokeStyle = hsl(hue, sat, L - 32);
    ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.moveTo(x - r * 0.15, y - r * 0.55); ctx.quadraticCurveTo(x, y + r * 0.2, x + r * 0.15, y - r * 0.55); ctx.stroke();
  }

  function drawRadial(ctx, x, y, R, p, rot, n, petalCol, petalDark, len, wid, center, centerDark, cr) {
    const r = R * p;
    if (r < 0.3) return;
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < n; i++) {
        const a = rot + (i + layer * 0.5) / n * Math.PI * 2;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(r * cr, 0, r * len, 0);
        g.addColorStop(0, layer ? petalDark : petalCol);
        g.addColorStop(1, petalCol);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(r * (cr + len) / 2, 0, r * (len - cr) / 2 + r * 0.05, r * wid * (layer ? 0.9 : 1), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    const g = ctx.createRadialGradient(x - r * 0.1, y - r * 0.1, 0, x, y, r * cr);
    g.addColorStop(0, center);
    g.addColorStop(1, centerDark);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * cr, 0, Math.PI * 2); ctx.fill();
  }

  // Perrito (boca de dragón): espiga de florecitas, más chicas hacia la punta
  function drawPerrito(ctx, x, y, R, hue, sat, p, rot) {
    const L = sat < 30 ? 86 : 58;
    const n = 6;
    for (let i = 0; i < n; i++) {
      const q = clamp(p * 1.4 - i * 0.12, 0, 1);
      if (q <= 0) continue;
      const k = 1 - i / n;
      const r = R * (0.28 + 0.3 * k) * q;
      const fy = y + R * 0.9 - i * R * 0.42;
      const fx = x + Math.sin(i * 1.7 + rot) * R * 0.18;
      for (const side of [-1, 1]) {
        const g = ctx.createRadialGradient(fx + side * r * 0.4, fy - r * 0.2, 0, fx + side * r * 0.4, fy, r);
        g.addColorStop(0, hsl(hue, sat, L + 14));
        g.addColorStop(1, hsl(hue, sat, L - 18));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(fx + side * r * 0.45, fy, r * 0.7, r * 0.6, side * 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = hsl(50, 100, 62);
      ctx.beginPath(); ctx.arc(fx, fy + r * 0.35, r * 0.22, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Lirio: estrella de 6 pétalos en punta, con pintitas y estambres
  function drawLirio(ctx, x, y, R, hue, sat, p, rot) {
    const r = R * 1.1 * p;
    if (r < 0.3) return;
    const L = sat < 30 ? 88 : 60;
    for (let i = 0; i < 6; i++) {
      const a = rot + i / 6 * Math.PI * 2 + (i % 2) * 0.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      const g = ctx.createLinearGradient(0, 0, r, 0);
      g.addColorStop(0, hsl(sat < 30 ? 50 : hue, sat < 30 ? 70 : sat, sat < 30 ? 70 : L - 20));
      g.addColorStop(1, hsl(hue, sat, L + 8));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.45, -r * 0.28, r, 0);
      ctx.quadraticCurveTo(r * 0.45, r * 0.28, 0, 0);
      ctx.fill();
      ctx.fillStyle = hsl(hue, sat < 30 ? 60 : sat, sat < 30 ? 55 : L - 30);
      for (const d of [0.35, 0.5]) { ctx.beginPath(); ctx.arc(r * d, (d - 0.42) * r * 0.3, r * 0.035, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.strokeStyle = hsl(90, 50, 55);
    ctx.lineWidth = r * 0.03;
    ctx.fillStyle = hsl(25, 80, 35);
    for (let i = 0; i < 5; i++) {
      const a = rot * 2 + i * 1.25;
      const ex = x + Math.cos(a) * r * 0.42, ey = y + Math.sin(a) * r * 0.42;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.07, r * 0.035, a, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Lavanda: espiga alta de bolitas moradas
  function drawLavanda(ctx, x, y, R, hue, sat, p, rot) {
    const n = 11;
    for (let i = 0; i < n; i++) {
      const q = clamp(p * 1.5 - i * 0.06, 0, 1);
      if (q <= 0) continue;
      const fy = y + R * 0.9 - i * R * 0.21;
      const w = R * (0.32 - i * 0.017) * q;
      for (const side of [-1, 1]) {
        const fx = x + side * w * 0.55 + Math.sin(i + rot) * R * 0.05;
        const g = ctx.createRadialGradient(fx - w * 0.2, fy - w * 0.2, 0, fx, fy, w * 0.6);
        g.addColorStop(0, hsl(hue, sat, 72));
        g.addColorStop(1, hsl(hue, sat, 38));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fx, fy, w * 0.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Cerezo: racimo de florecitas de 5 pétalos con muesca
  function drawCerezo(ctx, x, y, R, hue, sat, p, rot) {
    const L = sat < 30 ? 92 : 80;
    const flor = (cx, cy, r, a0) => {
      if (r < 0.2) return;
      for (let i = 0; i < 5; i++) {
        const a = a0 + i / 5 * Math.PI * 2;
        const px = cx + Math.cos(a) * r * 0.5, py = cy + Math.sin(a) * r * 0.5;
        const g = ctx.createRadialGradient(cx, cy, 0, px, py, r * 0.55);
        g.addColorStop(0, hsl(hue, sat, L - 22));
        g.addColorStop(1, hsl(hue, sat, L));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#000";
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98, r * 0.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = hsl(hue, sat, 45);
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hsl(50, 100, 60);
      for (let i = 0; i < 5; i++) {
        const a = a0 + 0.6 + i * 1.26;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25, r * 0.05, 0, Math.PI * 2); ctx.fill();
      }
    };
    const pos = [[0, 0, 0.62], [-0.55, 0.35, 0.45], [0.55, 0.3, 0.45], [-0.2, -0.6, 0.42], [0.42, -0.5, 0.36]];
    pos.forEach(([dx, dy, k], i) => {
      const q = easeBack(clamp(p * 1.4 - i * 0.1, 0, 1));
      flor(x + dx * R, y + dy * R, R * k * q, rot + i);
    });
  }

  function drawFlower(ctx, f, x, y, p, rot) {
    switch (f.kind) {
      case "tulipan": return drawTulip(ctx, x, y, f.r, f.hue, f.sat, p);
      case "girasol":
        return drawRadial(ctx, x, y, f.r * 1.05, p, rot, 14, hsl(f.hue, f.sat, 55), hsl(f.hue - 12, f.sat, 40),
          1, 0.17, hsl(28, 60, 30), hsl(20, 70, 12), 0.42);
      case "margarita":
        return drawRadial(ctx, x, y, f.r * 0.95, p, rot, 13, hsl(f.hue, f.sat, 92), hsl(f.hue, f.sat, 70),
          1, 0.13, hsl(50, 100, 62), hsl(35, 95, 40), 0.26);
      case "gerbera":
        drawRadial(ctx, x, y, f.r * 1.05, p, rot, 18, hsl(f.hue, f.sat, 58), hsl(f.hue, f.sat, 42),
          1, 0.11, hsl(50, 100, 55), hsl(40, 90, 40), 0.36);
        ctx.fillStyle = hsl(90, 45, 14);
        ctx.beginPath(); ctx.arc(x, y, f.r * 1.05 * p * 0.2, 0, Math.PI * 2); ctx.fill();
        return;
      case "perrito": return drawPerrito(ctx, x, y, f.r, f.hue, f.sat, p, rot);
      case "lirio": return drawLirio(ctx, x, y, f.r, f.hue, f.sat, p, rot);
      case "lavanda": return drawLavanda(ctx, x, y, f.r, f.hue, f.sat, p, rot);
      case "cerezo": return drawCerezo(ctx, x, y, f.r, f.hue, f.sat, p, rot);
      default: return drawRose(ctx, x, y, f.r, f.hue, f.sat, p, rot);
    }
  }

  function drawSmall(ctx, x, y, R, hue, p, rot) {
    const r = R * easeBack(p);
    if (r < 0.2) return;
    ctx.fillStyle = hsl(hue, 75, 62);
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = hsl(48, 100, 60);
    ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, Math.PI * 2); ctx.fill();
  }

  function drawVase(ctx, t) {
    const p = easeOut(prog(t, 0, 1.2));
    if (p <= 0) return;
    const top = MOUTH, bottom = -3, h = bottom - top;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, bottom - h * p - 2, 80, h * p + 4);
    ctx.clip();
    const g = ctx.createLinearGradient(-12, 0, 12, 0);
    g.addColorStop(0, hsl(255, 55, 30));
    g.addColorStop(0.35, hsl(265, 60, 62));
    g.addColorStop(1, hsl(235, 65, 22));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-9, top);
    ctx.lineTo(9, top);
    ctx.quadraticCurveTo(7, top + 5, 11, top + 11);
    ctx.quadraticCurveTo(15, top + 20, 7, bottom);
    ctx.lineTo(-7, bottom);
    ctx.quadraticCurveTo(-15, top + 20, -11, top + 11);
    ctx.quadraticCurveTo(-7, top + 5, -9, top);
    ctx.fill();
    // borde y franja decorativa
    ctx.fillStyle = hsl(275, 45, 72);
    ctx.fillRect(-10, top - 1, 20, 2.2);
    ctx.fillStyle = hsl(320, 60, 60);
    ctx.fillRect(-12.2, top + 13, 24.4, 1.6);
    ctx.restore();
  }

  function drawPetals(ctx, t, dt, S) {
    if (t > 6 && petals.length < 22 && Math.random() < 0.06) {
      const f = ROSES[(Math.random() * ROSES.length) | 0];
      petals.push({ x: f.hx * S, y: f.hy * S + MOUTH * (1 - S) * 0, vx: (Math.random() - 0.5) * 3,
        vy: 4 + Math.random() * 4, hue: f.hue, sat: f.sat, a: Math.random() * 6, w: 0.9 + Math.random() * 0.8 });
    }
    for (const q of petals) {
      q.y += q.vy * dt;
      q.x += (q.vx + Math.sin(t * 2 + q.a) * 2) * dt;
      q.a += dt * 2;
      ctx.fillStyle = hsl(q.hue, q.sat, q.sat < 30 ? 88 : 60);
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, q.w, q.w * 0.55, q.a, 0, Math.PI * 2);
      ctx.fill();
    }
    petals = petals.filter(q => q.y < 2);
  }

  function drawTitle(ctx, t, base) {
    if (!TITLE) return 0;
    const n = Math.floor(prog(t, 5.8, 1.2) * TITLE.length);
    if (n <= 0) return 0;
    ctx.font = "bold 10px Georgia, 'Times New Roman', serif";
    const w10 = ctx.measureText(TITLE).width;
    const size = Math.min(16, (worldW * 0.8 / w10) * 10);
    ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
    ctx.textBaseline = "alphabetic";
    const full = ctx.measureText(TITLE).width;
    const g = ctx.createLinearGradient(-full / 2, 0, full / 2, 0);
    g.addColorStop(0, hsl(340, 90, 70));
    g.addColorStop(0.5, hsl(20, 95, 72));
    g.addColorStop(1, hsl(300, 80, 75));
    ctx.fillStyle = g;
    ctx.textAlign = "left";
    ctx.fillText(TITLE.slice(0, n), -full / 2, base);
    return size;
  }

  function typeLine(text, row, t0, dur, color, t, cursor) {
    const k = Math.floor(prog(t, t0, dur) * text.length);
    if (k <= 0) return;
    const x0 = Math.floor((cols - text.length) / 2);
    vctx.fillStyle = "#000";
    vctx.fillRect(x0 * charW, row * charH, (text.length + 1) * charW, charH);
    vctx.fillStyle = color;
    const txt = text.slice(0, k) + (cursor && k < text.length && Math.floor(t * 3) % 2 ? "_" : "");
    for (let c = 0; c < txt.length; c++) vctx.fillText(txt[c], (x0 + c) * charW, row * charH);
  }

  // ---------- render ----------
  let last = performance.now();
  let lum = new Float32Array(0);

  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 33) return; // ~30 fps
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const t = (now - start) / 1000;

    // 1) escena a baja resolución
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.fillStyle = "#000";
    sctx.fillRect(0, 0, cols, rows);
    sctx.setTransform(kx, 0, 0, ky, cols / 2, rows);

    const S = Math.min(0.92, worldW / 58);
    const top = -80 * S - 3;
    const titleSize = drawTitle(sctx, t, top - 5) || 16;
    sctx.save();
    sctx.translate(0, -3);
    sctx.scale(S, S);

    const bloomAll = prog(t, 5, 2);
    const all = [...ROSES, ...SMALL].sort((a, b) => a.hy - b.hy);
    const tips = new Map();
    for (const f of all) {
      const sway = Math.sin(t * 0.9 + f.phase) * 1.3 * bloomAll;
      const res = drawStem(sctx, f, t, sway, f.r > 4 ? 1.1 : 0.6);
      if (res) tips.set(f, res);
      if (f.r > 4 && res) {
        const [lx, ly] = stemPoint(f, 0.45, sway);
        const lg = easeOut(prog(t, f.delay + 0.6, 0.8));
        drawLeaf(sctx, lx, ly, 6, f.hx >= 0 ? -0.5 : Math.PI + 0.5, lg);
      }
    }
    drawVase(sctx, t);
    for (const f of all) {
      const res = tips.get(f);
      if (!res || res.p < 1) continue;
      const bp = prog(t, f.delay + 1.2, 1.1);
      const [x, y] = res.tip;
      const rot = f.rot + Math.sin(t * 0.5 + f.phase) * 0.08;
      if (f.r > 4) drawFlower(sctx, f, x, y, easeBack(bp), rot);
      else drawSmall(sctx, x, y, f.r, f.hue, bp, rot);
    }
    sctx.restore();
    drawPetals(sctx, t, dt, S);

    // 2) píxeles -> caracteres
    const img = sctx.getImageData(0, 0, cols, rows).data;
    const N = cols * rows;
    if (lum.length !== N) lum = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++, j += 4)
      lum[i] = (0.299 * img[j] + 0.587 * img[j + 1] + 0.114 * img[j + 2]) / 255;

    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vctx.fillStyle = "#000";
    vctx.fillRect(0, 0, W, H);
    vctx.font = `${fontPx}px ui-monospace, Menlo, Consolas, "Courier New", monospace`;
    vctx.textBaseline = "top";

    const n = RAMP.length;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const l = lum[i];
        if (l < 0.06) continue;
        let ch;
        // Sobel para detectar bordes
        if (x > 0 && y > 0 && x < cols - 1 && y < rows - 1) {
          const a = lum[i - cols - 1], b = lum[i - cols], c = lum[i - cols + 1];
          const d = lum[i - 1], e = lum[i + 1];
          const f = lum[i + cols - 1], g = lum[i + cols], h = lum[i + cols + 1];
          const gx = (c + 2 * e + h) - (a + 2 * d + f);
          const gy = (f + 2 * g + h) - (a + 2 * b + c);
          const mag = Math.hypot(gx, gy) / 4;
          if (mag > 0.42 && l > 0.12) {
            const ang = ((Math.atan2(gy, gx) * 180) / Math.PI + 90 + 360) % 180;
            ch = EDGE[Math.floor(((ang + 22.5) % 180) / 45)];
          }
        }
        if (!ch) {
          let k = Math.round(l * (n - 1));
          if (Math.random() < 0.04) k += Math.random() < 0.5 ? -2 : 2; // brillo vivo
          ch = RAMP[clamp(k, 1, n - 1)];
        }
        const j = i * 4;
        const r = img[j], g = img[j + 1], bb = img[j + 2];
        const m = Math.max(r, g, bb, 1);
        const s = 0.4 + (255 / m) * 0.6;
        vctx.fillStyle = `rgb(${Math.min(255, r * s) | 0},${Math.min(255, g * s) | 0},${Math.min(255, bb * s) | 0})`;
        vctx.fillText(ch, x * charW, y * charH);
      }
    }

    // 3) textos con letras normales, tipo máquina de escribir
    if (PRE) typeLine(PRE, Math.max(1, Math.round(rows + (top - 6 - titleSize * 0.75) * ky)), 5.2, 0.5, "#ffc2dc", t, false);
    if (SUBTITLE) typeLine(SUBTITLE, rows - 2, 7.6, 1.8, "#ffb3d1", t, true);
  }
  requestAnimationFrame(frame);
})();
