// stage.js - "The Sundered Spires": two ruined rune-stone outcrops facing each
// other across a bottomless arcane chasm. Pure canvas-2D, no assets, no DOM.
// Layout is authored for a 1280x720 canvas; painters scale if W/H differ.

const BASE_W = 1280;
const BASE_H = 720;

// ---------------------------------------------------------------------------
// Layout (physics depends on these numbers)
// ---------------------------------------------------------------------------
const LOW_Y = 540;            // lower lane walkable top (solid)
const HIGH_Y = LOW_Y - 140;   // upper lane walkable top (one-way) = 400

const TOP_Y = HIGH_Y - 140;    // top lane walkable top (one-way) = 260
const L_LOW = { x: 40, w: 380 };   // 40 .. 420
const L_HIGH = { x: 190, w: 260 }; // 190 .. 450 (overlap with low: 230 px)
const L_TOP = { x: 130, w: 220 };  // 130 .. 350, clear of the tower (x 30..104)

const mirror = (p) => ({ x: BASE_W - (p.x + p.w), w: p.w });
const R_LOW = mirror(L_LOW);   // 860 .. 1240
const R_HIGH = mirror(L_HIGH); // 830 .. 1090
const R_TOP = mirror(L_TOP);   // 930 .. 1150

export const PLATFORMS = [
  { id: 'L-low',  x: L_LOW.x,  y: LOW_Y,  w: L_LOW.w,  solid: true,  side: 'left',  lane: 0 },
  { id: 'L-high', x: L_HIGH.x, y: HIGH_Y, w: L_HIGH.w, solid: false, side: 'left',  lane: 1 },
  { id: 'R-low',  x: R_LOW.x,  y: LOW_Y,  w: R_LOW.w,  solid: true,  side: 'right', lane: 0 },
  { id: 'R-high', x: R_HIGH.x, y: HIGH_Y, w: R_HIGH.w, solid: false, side: 'right', lane: 1 },
  { id: 'L-top',  x: L_TOP.x,  y: TOP_Y,  w: L_TOP.w,  solid: false, side: 'left',  lane: 2 },
  { id: 'R-top',  x: R_TOP.x,  y: TOP_Y,  w: R_TOP.w,  solid: false, side: 'right', lane: 2 },
];

export const LANES = [{ y: LOW_Y }, { y: HIGH_Y }, { y: TOP_Y }];

// Ground-free span between the inner edges of the two lower (solid) platforms.
export const VOID = { x: L_LOW.x + L_LOW.w, w: R_LOW.x - (L_LOW.x + L_LOW.w) }; // 420, 440

// x = character centre, y = feet (lower platform top).
export const SPAWN = [
  { x: L_LOW.x + L_LOW.w / 2, y: LOW_Y, facing: 1 },   // 230
  { x: R_LOW.x + R_LOW.w / 2, y: LOW_Y, facing: -1 },  // 1050
];

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
const COOL = { glow: '#6fd8ff', core: '#d8f6ff', deep: '#1d5f8a', rgb: '111,216,255' };
const WARM = { glow: '#ff6fae', core: '#ffe0ee', deep: '#8a1d55', rgb: '255,111,174' };
const VIOLET_RGB = '168,120,255';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fitScale(g, W, H) {
  if (W !== BASE_W || H !== BASE_H) g.scale(W / BASE_W, H / BASE_H);
}

function glowDot(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// Precomputed deterministic particle sets for the per-frame layers.
const MOTES = (() => {
  const r = rng(77);
  const out = [];
  for (let i = 0; i < 46; i++) {
    out.push({
      x: VOID.x + 20 + r() * (VOID.w - 40),
      off: r() * 1000,
      spd: 18 + r() * 34,
      sway: 6 + r() * 16,
      ph: r() * Math.PI * 2,
      size: 1 + r() * 2.2,
      hue: r(),
    });
  }
  return out;
})();

const WISPS = (() => {
  const r = rng(913);
  const out = [];
  for (let i = 0; i < 12; i++) {
    out.push({
      y: 230 + r() * 440,
      off: r() * BASE_W,
      spd: 8 + r() * 14,
      dir: r() < 0.5 ? 1 : -1,
      len: 40 + r() * 70,
      ph: r() * Math.PI * 2,
      hue: r(),
    });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Static background
// ---------------------------------------------------------------------------
export function paintBackground(g, W, H) {
  g.save();
  fitScale(g, W, H);
  const r = rng(1337);

  // Twilight sky -> abyss
  const sky = g.createLinearGradient(0, 0, 0, BASE_H);
  sky.addColorStop(0.0, '#05040f');
  sky.addColorStop(0.28, '#0d0b26');
  sky.addColorStop(0.55, '#1b1240');
  sky.addColorStop(0.72, '#120a2a');
  sky.addColorStop(1.0, '#020106');
  g.fillStyle = sky;
  g.fillRect(0, 0, BASE_W, BASE_H);

  // Side tints: cool left, warm right (very subtle)
  const side = g.createLinearGradient(0, 0, BASE_W, 0);
  side.addColorStop(0, `rgba(${COOL.rgb},0.07)`);
  side.addColorStop(0.45, 'rgba(0,0,0,0)');
  side.addColorStop(0.55, 'rgba(0,0,0,0)');
  side.addColorStop(1, `rgba(${WARM.rgb},0.07)`);
  g.fillStyle = side;
  g.fillRect(0, 0, BASE_W, BASE_H);

  // Stars (dimmer in the HUD band)
  for (let i = 0; i < 260; i++) {
    const x = r() * BASE_W;
    const y = Math.pow(r(), 1.4) * 470;
    const b = r();
    const a = (y < 90 ? 0.35 : 0.75) * (0.25 + b * 0.75);
    g.fillStyle = `rgba(230,225,255,${a.toFixed(3)})`;
    const s = b > 0.93 ? 2 : 1;
    g.fillRect(x, y, s, s);
    if (b > 0.975 && y > 90) glowDot(g, x + 0.5, y + 0.5, 6, '200,200,255', 0.35);
  }

  // Aurora ribbons (kept below the HUD band)
  g.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 3; band++) {
    const baseY = 150 + band * 46;
    const amp = 22 + band * 8;
    const freq = 0.004 + band * 0.0013;
    const ph = r() * 6.28;
    for (let x = 0; x < BASE_W; x += 6) {
      const t = x / BASE_W;
      const y = baseY + Math.sin(x * freq + ph) * amp + Math.sin(x * 0.011 + ph * 2) * 8;
      const hgt = 50 + Math.sin(x * 0.007 + ph) * 22;
      const rr = Math.round(111 + (255 - 111) * t);
      const gg = Math.round(216 + (111 - 216) * t);
      const bb = Math.round(255 + (174 - 255) * t);
      const col = g.createLinearGradient(0, y - hgt, 0, y);
      const a = 0.045 - band * 0.01;
      col.addColorStop(0, `rgba(${rr},${gg},${bb},0)`);
      col.addColorStop(0.7, `rgba(${rr},${gg},${bb},${a})`);
      col.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
      g.fillStyle = col;
      g.fillRect(x, y - hgt, 7, hgt);
    }
  }
  g.globalCompositeOperation = 'source-over';

  // Crescent moon with a wide soft glow, above the chasm (clear of the HUD panels)
  {
    const mx = 760, my = 128, mr = 30;
    const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, 210);
    halo.addColorStop(0, 'rgba(235,225,255,0.22)');
    halo.addColorStop(0.35, 'rgba(180,160,255,0.08)');
    halo.addColorStop(1, 'rgba(120,100,220,0)');
    g.fillStyle = halo;
    g.fillRect(mx - 220, my - 220, 440, 440);
    g.save();
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.clip();
    const disc = g.createRadialGradient(mx + 8, my + 6, 2, mx, my, mr);
    disc.addColorStop(0, '#f6f0e4'); disc.addColorStop(1, '#cfc4d8');
    g.fillStyle = disc;
    g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    // shadow bite -> crescent
    g.fillStyle = 'rgba(22,16,52,0.94)';
    g.beginPath(); g.arc(mx - 13, my - 9, mr * 0.92, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Layered violet mountain ranges (far -> near) behind the spires
  const range = (seed, color, base, amp, step) => {
    const rr = rng(seed);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, BASE_H);
    let y = base;
    for (let x = 0; x <= BASE_W + step; x += step) {
      const inChasm = x > 470 && x < 810 ? 0.55 : 1;
      y = base - (rr() * amp + amp * 0.25) * inChasm;
      g.lineTo(x, y);
      g.lineTo(x + step * 0.5, base - (rr() * amp * 0.4) * inChasm);
    }
    g.lineTo(BASE_W, BASE_H);
    g.closePath();
    g.fill();
  };
  range(41, 'rgba(46,32,96,0.55)', 450, 120, 120);
  range(42, 'rgba(34,24,74,0.75)', 470, 80, 90);

  // Distant ruined spires on the far horizon (silhouettes)
  const spireRow = (seed, color, yBase, hMin, hMax) => {
    const rr = rng(seed);
    g.fillStyle = color;
    let x = -20;
    while (x < BASE_W + 20) {
      const w = 14 + rr() * 30;
      const h = hMin + rr() * (hMax - hMin);
      const cx = x + w / 2;
      // keep the chasm column more open
      const inChasm = cx > 470 && cx < 810;
      const hh = inChasm ? h * 0.45 : h;
      g.beginPath();
      g.moveTo(x, yBase);
      g.lineTo(x + w * 0.15, yBase - hh * 0.8);
      g.lineTo(x + w * 0.35, yBase - hh);
      g.lineTo(x + w * 0.55, yBase - hh * (0.85 + rr() * 0.1));
      g.lineTo(x + w * 0.62, yBase - hh * 0.92);
      g.lineTo(x + w * 0.85, yBase - hh * 0.7);
      g.lineTo(x + w, yBase);
      g.closePath();
      g.fill();
      x += w + rr() * 40;
    }
    g.fillRect(0, yBase - 1, BASE_W, BASE_H - yBase + 1);
  };
  spireRow(21, 'rgba(32,22,70,0.55)', 470, 40, 150);
  spireRow(22, 'rgba(20,13,46,0.8)', 520, 30, 110);

  // Haze where the horizon dissolves into the abyss
  const haze = g.createLinearGradient(0, 380, 0, 560);
  haze.addColorStop(0, `rgba(${VIOLET_RGB},0)`);
  haze.addColorStop(0.6, `rgba(${VIOLET_RGB},0.10)`);
  haze.addColorStop(1, `rgba(${VIOLET_RGB},0)`);
  g.fillStyle = haze;
  g.fillRect(0, 380, BASE_W, 180);

  // The abyss: darkening downward
  const abyss = g.createLinearGradient(0, 500, 0, BASE_H);
  abyss.addColorStop(0, 'rgba(4,2,12,0)');
  abyss.addColorStop(0.5, 'rgba(4,2,12,0.65)');
  abyss.addColorStop(1, 'rgba(2,1,6,0.97)');
  g.fillStyle = abyss;
  g.fillRect(0, 500, BASE_W, BASE_H - 500);

  // Distant vortex glow deep in the chasm
  g.save();
  g.translate(640, 735);
  g.scale(1, 0.28);
  const vort = g.createRadialGradient(0, 0, 0, 0, 0, 330);
  vort.addColorStop(0, 'rgba(240,200,255,0.55)');
  vort.addColorStop(0.15, `rgba(${VIOLET_RGB},0.42)`);
  vort.addColorStop(0.5, 'rgba(90,40,170,0.16)');
  vort.addColorStop(1, 'rgba(40,10,80,0)');
  g.fillStyle = vort;
  g.beginPath();
  g.arc(0, 0, 330, 0, Math.PI * 2);
  g.fill();
  // static spiral arms
  g.globalCompositeOperation = 'lighter';
  g.lineWidth = 3;
  for (let arm = 0; arm < 5; arm++) {
    g.beginPath();
    for (let s = 0; s <= 60; s++) {
      const k = s / 60;
      const ang = arm * (Math.PI * 2 / 5) + k * 4.2;
      const rad = 30 + k * 280;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.strokeStyle = `rgba(${VIOLET_RGB},0.07)`;
    g.stroke();
  }
  g.restore();

  // Faint far-away floating rubble in the void (tiny, clearly distant)
  for (let i = 0; i < 9; i++) {
    const x = 480 + r() * 320;
    const y = 300 + r() * 260;
    const s = 3 + r() * 6;
    g.fillStyle = 'rgba(40,28,80,0.8)';
    g.beginPath();
    g.moveTo(x - s, y);
    g.lineTo(x - s * 0.3, y - s * 0.6);
    g.lineTo(x + s, y - s * 0.2);
    g.lineTo(x + s * 0.2, y + s * 0.9);
    g.closePath();
    g.fill();
    g.fillStyle = `rgba(${VIOLET_RGB},0.25)`;
    g.fillRect(x - s * 0.5, y - s * 0.5, s, 1);
  }

  g.restore();
}

// ---------------------------------------------------------------------------
// Static stage (platforms + structures). Drawn for the left side, then mirrored.
// ---------------------------------------------------------------------------
function drawRuneGlyph(g, x, y, s, r) {
  // a small procedural sigil made of 2-3 strokes
  g.beginPath();
  const kind = Math.floor(r() * 4);
  if (kind === 0) {
    g.moveTo(x, y - s); g.lineTo(x, y + s);
    g.moveTo(x - s * 0.7, y - s * 0.3); g.lineTo(x + s * 0.7, y + s * 0.3);
  } else if (kind === 1) {
    g.moveTo(x - s * 0.7, y + s); g.lineTo(x, y - s); g.lineTo(x + s * 0.7, y + s);
    g.moveTo(x - s * 0.35, y + s * 0.1); g.lineTo(x + s * 0.35, y + s * 0.1);
  } else if (kind === 2) {
    g.moveTo(x, y - s); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.7, y); g.closePath();
    g.moveTo(x, y - s * 0.3); g.lineTo(x, y + s * 0.3);
  } else {
    g.moveTo(x - s * 0.6, y - s); g.lineTo(x + s * 0.6, y - s * 0.2);
    g.lineTo(x - s * 0.6, y + s * 0.4); g.lineTo(x + s * 0.6, y + s);
  }
  g.stroke();
}

function drawChain(g, x0, y0, len, sway, pal) {
  g.save();
  g.lineWidth = 2;
  const links = Math.floor(len / 9);
  for (let i = 0; i < links; i++) {
    const k = i / links;
    const x = x0 + Math.sin(k * Math.PI) * sway;
    const y = y0 + i * 9;
    g.strokeStyle = i % 2 ? '#3c3552' : '#4d4566';
    g.beginPath();
    if (i % 2) { g.moveTo(x, y); g.lineTo(x, y + 9); }
    else { g.ellipse(x, y + 4.5, 2.6, 5, 0, 0, Math.PI * 2); }
    g.stroke();
  }
  // broken end with a faint rune charm
  const ex = x0 + Math.sin(Math.PI) * sway;
  const ey = y0 + links * 9;
  g.fillStyle = '#2a2440';
  g.beginPath();
  g.moveTo(ex, ey); g.lineTo(ex + 5, ey + 7); g.lineTo(ex, ey + 14); g.lineTo(ex - 5, ey + 7);
  g.closePath();
  g.fill();
  g.fillStyle = pal.glow;
  g.globalAlpha = 0.8;
  g.fillRect(ex - 1, ey + 5, 2, 4);
  g.restore();
}

function drawLowerOutcrop(g, p, pal, seed) {
  const r = rng(seed);
  const { x, y, w } = p;
  const x2 = x + w;

  // --- Rock body: floating outcrop tapering toward the abyss -------------
  g.beginPath();
  g.moveTo(x - 6, y + 6);
  g.lineTo(x2 + 6, y + 6);
  const pts = [];
  // inner (void-facing) face drops steeply and jaggedly
  pts.push([x2 + 2, y + 40], [x2 - 14, y + 70], [x2 - 6, y + 96], [x2 - 34, y + 128]);
  pts.push([x2 - 60, y + 150], [x2 - 110, y + 168], [x2 - 150, y + 200]);
  // underside tip (just off screen bottom)
  pts.push([x + w * 0.48, y + 210]);
  pts.push([x + w * 0.3, y + 176], [x + 60, y + 150], [x + 20, y + 112], [x - 4, y + 70], [x - 12, y + 36]);
  for (const [px, py] of pts) g.lineTo(px + (r() - 0.5) * 6, py + (r() - 0.5) * 6);
  g.closePath();
  const body = g.createLinearGradient(0, y, 0, y + 200);
  body.addColorStop(0, '#2d2743');
  body.addColorStop(0.35, '#1c1830');
  body.addColorStop(1, '#09070f');
  g.fillStyle = body;
  g.fill();

  // rim light on the void-facing face (colored by side)
  g.save();
  g.clip();
  const rim = g.createLinearGradient(x2 - 50, 0, x2 + 6, 0);
  rim.addColorStop(0, `rgba(${pal.rgb},0)`);
  rim.addColorStop(1, `rgba(${pal.rgb},0.22)`);
  g.fillStyle = rim;
  g.fillRect(x2 - 50, y, 60, 220);
  // strata cracks
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const cx = x + r() * w;
    const cy = y + 30 + r() * 120;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 10 + r() * 20, cy + 6 + r() * 10);
    g.lineTo(cx + 18 + r() * 30, cy + 4 + r() * 20);
    g.stroke();
  }
  // glowing vein from the rune magic seeping through the rock
  g.strokeStyle = `rgba(${pal.rgb},0.35)`;
  g.lineWidth = 1.2;
  g.beginPath();
  let vx = x + w * 0.55, vy = y + 22;
  g.moveTo(vx, vy);
  for (let i = 0; i < 7; i++) { vx += (r() - 0.4) * 26; vy += 12 + r() * 10; g.lineTo(vx, vy); }
  g.stroke();
  g.restore();

  // --- Masonry cap (the walkable slab) -----------------------------------
  const capH = 22;
  const cap = g.createLinearGradient(0, y, 0, y + capH);
  cap.addColorStop(0, '#6c6488');
  cap.addColorStop(0.25, '#4a4364');
  cap.addColorStop(1, '#2a253d');
  g.fillStyle = cap;
  g.fillRect(x - 6, y, w + 12, capH);
  // block seams
  g.strokeStyle = 'rgba(10,8,20,0.7)';
  g.lineWidth = 1;
  let bx = x - 6;
  while (bx < x2 + 6) {
    const bw = 34 + r() * 26;
    bx += bw;
    if (bx < x2 + 4) { g.beginPath(); g.moveTo(bx, y + 3); g.lineTo(bx, y + capH); g.stroke(); }
  }
  g.beginPath(); g.moveTo(x - 6, y + capH - 0.5); g.lineTo(x2 + 6, y + capH - 0.5); g.stroke();

  // rune band on the slab's front face
  g.save();
  g.strokeStyle = pal.glow;
  g.lineWidth = 1.3;
  g.globalAlpha = 0.75;
  for (let gx = x + 18; gx < x2 - 10; gx += 28) drawRuneGlyph(g, gx, y + 13, 4.5, r);
  g.restore();

  // bright readable top edge
  g.fillStyle = pal.core;
  g.fillRect(x - 6, y, w + 12, 2);
  g.fillStyle = `rgba(${pal.rgb},0.55)`;
  g.fillRect(x - 6, y + 2, w + 12, 2);
  // glow bloom above the edge
  const bloom = g.createLinearGradient(0, y - 10, 0, y + 2);
  bloom.addColorStop(0, `rgba(${pal.rgb},0)`);
  bloom.addColorStop(1, `rgba(${pal.rgb},0.28)`);
  g.fillStyle = bloom;
  g.fillRect(x - 6, y - 10, w + 12, 12);

  // corner rune-stones at the edges of the slab
  for (const ex of [x - 8, x2 - 6]) {
    g.fillStyle = '#3a3454';
    g.fillRect(ex, y - 2, 14, capH + 4);
    g.fillStyle = pal.glow;
    g.globalAlpha = 0.9;
    g.fillRect(ex + 5, y + 6, 4, 10);
    g.globalAlpha = 1;
  }

  // decorative broken chains hanging from the underside into the void
  drawChain(g, x2 - 30, y + 110, 70, 6, pal);
  drawChain(g, x2 - 90, y + 160, 44, -4, pal);
}

function drawTower(g, pal, seed) {
  // ruined wizard tower at the outer edge of the lower outcrop
  const r = rng(seed);
  const tx = 30, tw = 74, base = LOW_Y, top = 205;
  // shadowed body
  g.beginPath();
  g.moveTo(tx, base);
  g.lineTo(tx, top + 30);
  g.lineTo(tx + 10, top + 14);
  g.lineTo(tx + 22, top + 22);
  g.lineTo(tx + 34, top);
  g.lineTo(tx + 46, top + 18);
  g.lineTo(tx + 58, top + 40);
  g.lineTo(tx + tw, top + 70);
  g.lineTo(tx + tw, base);
  g.closePath();
  const body = g.createLinearGradient(tx, 0, tx + tw, 0);
  body.addColorStop(0, '#15111f');
  body.addColorStop(0.6, '#2a2440');
  body.addColorStop(1, '#1d1930');
  g.fillStyle = body;
  g.fill();
  // brick courses
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 1;
  for (let yy = top; yy < base; yy += 16) {
    g.beginPath(); g.moveTo(tx, yy); g.lineTo(tx + tw, yy); g.stroke();
    const o = ((yy / 16) % 2) * 12;
    for (let xx = tx + o; xx < tx + tw; xx += 24) {
      g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 16); g.stroke();
    }
  }
  // rim light on the side facing the arena
  const rl = g.createLinearGradient(tx + tw - 10, 0, tx + tw, 0);
  rl.addColorStop(0, `rgba(${pal.rgb},0)`);
  rl.addColorStop(1, `rgba(${pal.rgb},0.25)`);
  g.fillStyle = rl;
  g.fillRect(tx + tw - 10, top, 10, base - top);
  g.restore();

  // arched window with inner light
  const wx = tx + 26, wy = 300, ww = 22, wh = 40;
  g.fillStyle = '#07060c';
  g.beginPath();
  g.moveTo(wx, wy + wh);
  g.lineTo(wx, wy + ww / 2);
  g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0);
  g.lineTo(wx + ww, wy + wh);
  g.closePath();
  g.fill();
  const wl = g.createLinearGradient(0, wy, 0, wy + wh);
  wl.addColorStop(0, `rgba(${pal.rgb},0.15)`);
  wl.addColorStop(1, `rgba(${pal.rgb},0.6)`);
  g.fillStyle = wl;
  g.fill();
  glowDot(g, wx + ww / 2, wy + wh * 0.7, 30, pal.rgb, 0.18);

  // vertical rune column below the window
  g.save();
  g.strokeStyle = pal.glow;
  g.globalAlpha = 0.55;
  g.lineWidth = 1.2;
  for (let yy = 372; yy < 520; yy += 22) drawRuneGlyph(g, tx + 37, yy, 4, r);
  g.restore();

  // loose stones tumbling off the broken crown (floating, arcane)
  g.fillStyle = '#2a2440';
  for (let i = 0; i < 3; i++) {
    const sx = tx + 40 + i * 16 + r() * 6;
    const sy = top - 18 - i * 12 - r() * 6;
    g.fillRect(sx, sy, 8 - i, 6 - i);
    g.fillStyle = `rgba(${pal.rgb},0.5)`;
    g.fillRect(sx, sy + 5 - i, 8 - i, 1);
    g.fillStyle = '#2a2440';
  }
}

function drawUpperLedge(g, p, pal, seed) {
  // thinner, floating rune-slab: one-way / pass-through
  const r = rng(seed);
  const { x, y, w } = p;
  const x2 = x + w;
  const th = 12;

  // floating keel of shards underneath (clearly not solid ground)
  g.beginPath();
  g.moveTo(x + 6, y + th);
  g.lineTo(x + w * 0.25, y + th + 16);
  g.lineTo(x + w * 0.45, y + th + 10);
  g.lineTo(x + w * 0.6, y + th + 26);
  g.lineTo(x + w * 0.8, y + th + 12);
  g.lineTo(x2 - 6, y + th);
  g.closePath();
  const keel = g.createLinearGradient(0, y + th, 0, y + th + 26);
  keel.addColorStop(0, '#2a2440');
  keel.addColorStop(1, '#100d1a');
  g.fillStyle = keel;
  g.fill();

  // slab
  const slab = g.createLinearGradient(0, y, 0, y + th);
  slab.addColorStop(0, '#5f5880');
  slab.addColorStop(1, '#2d2843');
  g.fillStyle = slab;
  g.fillRect(x, y, w, th);
  // end caps with pointed tips
  g.fillStyle = '#3a3454';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + th / 2); g.lineTo(x, y + th); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x2, y); g.lineTo(x2 + 10, y + th / 2); g.lineTo(x2, y + th); g.closePath(); g.fill();

  // underside glow strip (the "pass-through" ward)
  g.save();
  g.globalCompositeOperation = 'lighter';
  const ug = g.createLinearGradient(0, y + th - 2, 0, y + th + 14);
  ug.addColorStop(0, `rgba(${pal.rgb},0.35)`);
  ug.addColorStop(1, `rgba(${pal.rgb},0)`);
  g.fillStyle = ug;
  g.fillRect(x + 4, y + th - 2, w - 8, 16);
  g.restore();

  // dashed rune trim along the slab's face: segmented = pass-through look
  g.fillStyle = `rgba(${pal.rgb},0.8)`;
  for (let dx = x + 8; dx < x2 - 8; dx += 18) g.fillRect(dx, y + 6, 9, 2);

  // top edge: bright but thinner than the solid platforms, with gaps
  g.fillStyle = pal.core;
  g.fillRect(x - 2, y, w + 4, 1.5);
  g.fillStyle = `rgba(${pal.rgb},0.6)`;
  for (let dx = x; dx < x2; dx += 24) g.fillRect(dx, y + 1.5, 16, 1.5);
  const bloom = g.createLinearGradient(0, y - 8, 0, y + 1);
  bloom.addColorStop(0, `rgba(${pal.rgb},0)`);
  bloom.addColorStop(1, `rgba(${pal.rgb},0.22)`);
  g.fillStyle = bloom;
  g.fillRect(x, y - 8, w, 9);

  // small floating crystals orbiting beneath
  for (let i = 0; i < 3; i++) {
    const cx = x + w * (0.2 + i * 0.3) + (r() - 0.5) * 20;
    const cy = y + th + 34 + r() * 12;
    const s = 4 + r() * 3;
    g.fillStyle = pal.deep;
    g.beginPath();
    g.moveTo(cx, cy - s * 1.6); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s * 1.6); g.lineTo(cx - s, cy);
    g.closePath();
    g.fill();
    g.fillStyle = pal.glow;
    g.globalAlpha = 0.85;
    g.beginPath();
    g.moveTo(cx, cy - s * 1.6); g.lineTo(cx + s * 0.4, cy); g.lineTo(cx, cy + s * 0.6);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
    glowDot(g, cx, cy, 12, pal.rgb, 0.15);
  }
}

function drawSide(g, pal, seedBase) {
  const low = PLATFORMS[0];
  const high = PLATFORMS[1];
  drawTower(g, pal, seedBase + 1);
  drawLowerOutcrop(g, low, pal, seedBase + 2);
  drawUpperLedge(g, high, pal, seedBase + 3);
  drawUpperLedge(g, PLATFORMS[4], pal, seedBase + 4); // top ledge (mirrored for the right side)
}

export function paintStage(g, W, H) {
  g.save();
  fitScale(g, W, H);
  // left side
  drawSide(g, COOL, 100);
  // right side: exact mirror around x = 640
  g.save();
  g.translate(BASE_W, 0);
  g.scale(-1, 1);
  drawSide(g, WARM, 200);
  g.restore();
  g.restore();
}

// ---------------------------------------------------------------------------
// Per-frame layers
// ---------------------------------------------------------------------------
// Cached soft sprites for mist and the vignette (built lazily, once).
let MIST_SPR = null, VIGNETTE = null;
function mistSprite() {
  if (MIST_SPR) return MIST_SPR;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.translate(128, 48); x.scale(1, 0.36);
  const gr = x.createRadialGradient(0, 0, 0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(190,175,255,0.5)');
  gr.addColorStop(0.5, 'rgba(150,130,230,0.18)');
  gr.addColorStop(1, 'rgba(120,100,210,0)');
  x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 128, 0, Math.PI * 2); x.fill();
  return (MIST_SPR = c);
}
function vignette() {
  if (VIGNETTE) return VIGNETTE;
  const c = document.createElement('canvas');
  c.width = BASE_W + 60; c.height = BASE_H + 60;
  const x = c.getContext('2d');
  x.translate(c.width / 2, c.height / 2);
  x.scale(1, BASE_H / BASE_W);
  const gr = x.createRadialGradient(0, 0, BASE_W * 0.32, 0, 0, BASE_W * 0.72);
  gr.addColorStop(0, 'rgba(4,2,14,0)');
  gr.addColorStop(0.7, 'rgba(4,2,14,0.32)');
  gr.addColorStop(1, 'rgba(2,1,8,0.7)');
  x.fillStyle = gr;
  x.fillRect(-c.width, -c.width, c.width * 2, c.width * 2);
  return (VIGNETTE = c);
}
const MIST = (() => {
  const r = rng(4242);
  const out = [];
  for (let i = 0; i < 14; i++) {
    const far = i < 8;
    out.push({ off: r() * 1600, y: far ? 440 + r() * 70 : 560 + r() * 120, spd: far ? 4 + r() * 4 : 10 + r() * 8,
      w: far ? 260 + r() * 200 : 320 + r() * 260, a: far ? 0.16 + r() * 0.1 : 0.12 + r() * 0.1, far });
  }
  return out;
})();
function drawMist(g, t, far) {
  const spr = mistSprite();
  for (const m of MIST) {
    if (m.far !== far) continue;
    const span = BASE_W + m.w * 2;
    const x = ((m.off + t * m.spd) % span) - m.w;
    g.globalAlpha = m.a * (0.8 + 0.2 * Math.sin(t * 0.3 + m.off));
    g.drawImage(spr, x - m.w / 2, m.y - m.w * 0.19, m.w, m.w * 0.38);
  }
  g.globalAlpha = 1;
}

export function drawAnimatedBack(g, t, W, H) {
  g.save();
  fitScale(g, W, H);
  // far mist drifting slowly along the horizon (parallax: slower than the near layer)
  drawMist(g, t, true);
  g.globalCompositeOperation = 'lighter';

  // slowly turning vortex rings deep in the chasm
  g.save();
  g.translate(640, 735);
  g.scale(1, 0.28);
  g.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const rad = 70 + i * 62;
    const a0 = t * (0.5 - i * 0.08) + i * 1.7;
    const pulse = 0.08 + 0.05 * Math.sin(t * 1.3 + i);
    g.strokeStyle = `rgba(${VIOLET_RGB},${pulse.toFixed(3)})`;
    g.beginPath();
    g.arc(0, 0, rad, a0, a0 + 2.2);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, rad, a0 + Math.PI, a0 + Math.PI + 1.6);
    g.stroke();
  }
  g.restore();

  // motes rising out of the abyss
  const span = 520;
  for (let i = 0; i < MOTES.length; i++) {
    const m = MOTES[i];
    const k = ((t * m.spd + m.off) % span) / span; // 0 bottom -> 1 top
    const y = BASE_H + 10 - k * span;
    const x = m.x + Math.sin(t * 0.8 + m.ph) * m.sway;
    const a = Math.sin(k * Math.PI) * 0.55;
    const rgb = m.hue < 0.33 ? COOL.rgb : m.hue < 0.66 ? VIOLET_RGB : WARM.rgb;
    g.fillStyle = `rgba(${rgb},${(a * 0.3).toFixed(3)})`;
    g.beginPath();
    g.arc(x, y, m.size * 2.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = `rgba(240,230,255,${a.toFixed(3)})`;
    g.fillRect(x - m.size / 2, y - m.size / 2, m.size, m.size);
  }

  g.restore();
}

export function drawAnimatedFront(g, t, W, H) {
  g.save();
  fitScale(g, W, H);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';

  // drifting low-alpha wisps
  g.lineWidth = 2;
  for (let i = 0; i < WISPS.length; i++) {
    const w = WISPS[i];
    const span = BASE_W + 200;
    let x = (w.off + t * w.spd * w.dir) % span;
    if (x < 0) x += span;
    x -= 100;
    const y = w.y + Math.sin(t * 0.6 + w.ph) * 10;
    const a = 0.06 + 0.04 * Math.sin(t * 0.9 + w.ph);
    const rgb = x < 640 ? COOL.rgb : WARM.rgb;
    g.strokeStyle = `rgba(${rgb},${a.toFixed(3)})`;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + w.len * 0.5 * w.dir, y - 8, x + w.len * w.dir, y + Math.sin(t + w.ph) * 4);
    g.stroke();
  }

  // a rune-spark travelling along each platform's top edge (lane readability)
  for (let i = 0; i < PLATFORMS.length; i++) {
    const p = PLATFORMS[i];
    const rgb = p.side === 'left' ? COOL.rgb : WARM.rgb;
    const k = ((t * 0.18 + i * 0.37) % 1);
    const sx = p.side === 'left' ? p.x + k * p.w : p.x + p.w - k * p.w;
    const fade = Math.sin(k * Math.PI);
    g.fillStyle = `rgba(${rgb},${(0.12 * fade).toFixed(3)})`;
    g.fillRect(sx - 22, p.y - 1, 44, 3);
    g.fillStyle = `rgba(255,255,255,${(0.35 * fade).toFixed(3)})`;
    g.fillRect(sx - 3, p.y - 0.5, 6, 2);
  }

  // near mist rolling over the abyss (faster layer), then a soft vignette
  g.globalCompositeOperation = 'source-over';
  drawMist(g, t, false);
  g.drawImage(vignette(), -30, -30);

  g.restore();
}
