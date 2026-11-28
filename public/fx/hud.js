// hud.js — gold-framed HUD, gem spell slots, countdown and VICTORY / DEFEAT screens.
// Fonts: Cinzel / Cinzel Decorative (titles, names), Crimson Pro Italic (flavour), Rajdhani (numbers).

export const FONT = {
  title: '"Cinzel Decorative", "Cinzel", Georgia, "Times New Roman", serif',
  name: '"Cinzel", Georgia, "Times New Roman", serif',
  flavour: '"Crimson Pro", Georgia, "Times New Roman", serif',
  num: '"Rajdhani", "Inter", system-ui, sans-serif',
};

// Make sure canvas-only fonts get fetched (canvas text alone may not trigger the download).
if (document.fonts && document.fonts.load) {
  for (const f of ['700 20px "Cinzel"', '900 20px "Cinzel Decorative"', 'italic 600 20px "Crimson Pro"', '700 20px "Rajdhani"', '600 20px "Rajdhani"']) {
    document.fonts.load(f).catch(() => {});
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GOLD_HI = '#f6dc8c', GOLD = '#d4a84a', GOLD_LO = '#8a6420';
const lag = new WeakMap(); // fighter -> { hp, hold, last }

function spacing(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Elongated hexagon (angled gold ends) like the concept HUD frame. */
function hexPath(ctx, x, y, w, h, tip) {
  ctx.beginPath();
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + tip, y);
  ctx.lineTo(x + w - tip, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w - tip, y + h);
  ctx.lineTo(x + tip, y + h);
  ctx.closePath();
}

function goldStroke(ctx, y0, y1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, GOLD_HI); g.addColorStop(0.5, GOLD); g.addColorStop(1, GOLD_LO);
  return g;
}

function hpColors(k) {
  if (k > 0.5) return ['#7ff0a8', '#2fb76a', '#1d7f47'];
  if (k > 0.25) return ['#ffe08a', '#e8a92a', '#a8700f'];
  return ['#ff8a7a', '#de3b33', '#8c1c1c'];
}

function drawPanel(ctx, f, x, y, right, K, title, t) {
  const W = 400;
  const { SPELLS, BARRIER, MAX_HP, MAX_MANA } = K;

  // --- name line
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 17px ${FONT.name}`;
  spacing(ctx, 3.5);
  ctx.textAlign = right ? 'right' : 'left';
  const nx = right ? x + W - 18 : x + 18;
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  const ng = ctx.createLinearGradient(0, y - 2, 0, y + 16);
  if (right) { ng.addColorStop(0, '#ffe6b0'); ng.addColorStop(1, '#e8a75a'); }
  else { ng.addColorStop(0, '#e6fbff'); ng.addColorStop(1, '#8fd8f0'); }
  ctx.fillStyle = ng;
  ctx.fillText(title, nx, y + 14);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (f.empowered) {
    const tw = ctx.measureText(title).width;
    ctx.font = `700 12px ${FONT.num}`;
    spacing(ctx, 2);
    ctx.fillStyle = `rgba(255,214,90,${0.75 + 0.25 * Math.sin(t * 6)})`;
    ctx.fillText('✦ EMPOWERED', right ? nx - tw - 14 : nx + tw + 14, y + 13);
  }
  if (f.crystalT > 0) {
    // Mana crystal active: every spell costs 10 less until the timer runs out.
    ctx.font = `700 17px ${FONT.name}`;
    spacing(ctx, 3.5);
    const tw = ctx.measureText(title).width; // same font as the name line, to sit right after it
    ctx.font = `700 12px ${FONT.num}`;
    spacing(ctx, 2);
    const gap = f.empowered ? 120 : 14;
    ctx.fillStyle = `rgba(127,240,255,${0.75 + 0.25 * Math.sin(t * 6)})`;
    ctx.fillText(`◆ CRYSTAL −10 · ${Math.ceil(f.crystalT)}s`, right ? nx - tw - gap : nx + tw + gap, y + 13);
  }
  ctx.restore();

  // --- HP frame
  const fx = x, fy = y + 22, fw = W, fh = 30, tip = 16;
  ctx.save();
  hexPath(ctx, fx, fy, fw, fh, tip);
  ctx.fillStyle = 'rgba(8,8,26,0.82)';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = goldStroke(ctx, fy, fy + fh);
  ctx.stroke();
  // end gems
  for (const ex of [fx + 4, fx + fw - 4]) {
    ctx.fillStyle = right ? '#ff6a4a' : '#5fd8ff';
    ctx.beginPath(); ctx.moveTo(ex, fy + fh / 2 - 4); ctx.lineTo(ex + 3, fy + fh / 2); ctx.lineTo(ex, fy + fh / 2 + 4); ctx.lineTo(ex - 3, fy + fh / 2); ctx.closePath(); ctx.fill();
  }
  // bar well
  const bx = fx + tip + 4, by = fy + 7, bw = fw - (tip + 4) * 2, bh = fh - 14;
  ctx.fillStyle = '#05050f';
  ctx.fillRect(bx, by, bw, bh);
  const k = clamp(f.hp / MAX_HP, 0, 1);
  // lag bar: holds briefly after damage, then drains
  let L = lag.get(f);
  if (!L) { L = { hp: f.hp, hold: 0, last: t }; lag.set(f, L); }
  const dt = clamp(t - L.last, 0, 0.1); L.last = t;
  if (f.hp > L.hp) L.hp = f.hp;                // healed / restarted
  else if (f.hp < L.hp) {
    if (L.prev !== undefined && f.hp < L.prev) L.hold = 0.45;
    L.hold -= dt;
    if (L.hold <= 0) L.hp = Math.max(f.hp, L.hp - MAX_HP * 0.45 * dt);
  }
  L.prev = f.hp;
  const lk = clamp(L.hp / MAX_HP, 0, 1);
  const fillX = (kk) => (right ? bx + bw - bw * kk : bx);
  if (lk > k) {
    ctx.fillStyle = 'rgba(255,250,235,0.92)';
    ctx.fillRect(fillX(lk), by, bw * lk, bh);
  }
  if (k > 0) {
    const [c0, c1, c2] = hpColors(k);
    const g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(fillX(k), by, bw * k, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(fillX(k), by, bw * k, 2);
  }
  // segment ticks
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    const sx = Math.round(bx + (bw * i) / 10) + 0.5;
    ctx.beginPath(); ctx.moveTo(sx, by + 1); ctx.lineTo(sx, by + bh - 1); ctx.stroke();
  }
  // HP number
  ctx.font = `700 15px ${FONT.num}`;
  if ('fontVariantNumeric' in ctx) ctx.fontVariantNumeric = 'tabular-nums';
  spacing(ctx, 1);
  ctx.textAlign = right ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  const hx = right ? bx + bw - 6 : bx + 6;
  const hpText = String(Math.round(f.hp * 10) / 10); // Pulse does 7.5, so HP can end in .5
  ctx.strokeText(hpText, hx, by + bh / 2 + 1);
  ctx.fillStyle = '#ffffff'; ctx.fillText(hpText, hx, by + bh / 2 + 1);
  ctx.restore();

  // --- mana bar
  ctx.save();
  const mx = bx, my = fy + fh + 5, mw = bw, mh = 6;
  ctx.fillStyle = 'rgba(6,8,24,0.85)';
  rr(ctx, mx - 1, my - 1, mw + 2, mh + 2, 4); ctx.fill();
  const mk = clamp(f.mana / MAX_MANA, 0, 1);
  if (mk > 0) {
    const g = ctx.createLinearGradient(right ? mx + mw : mx, 0, right ? mx : mx + mw, 0);
    g.addColorStop(0, '#2c52e0'); g.addColorStop(1, '#6fc2ff');
    ctx.fillStyle = g;
    rr(ctx, right ? mx + mw - mw * mk : mx, my, mw * mk, mh, 3); ctx.fill();
  }
  ctx.font = `600 11px ${FONT.num}`;
  spacing(ctx, 1.5);
  ctx.textAlign = right ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a9c4ff';
  if ('fontVariantNumeric' in ctx) ctx.fontVariantNumeric = 'tabular-nums';
  ctx.fillText(`MANA ${Math.floor(f.mana)}`, right ? mx : mx + mw, my + 17);
  ctx.restore();

  // --- gem spell slots
  const live = (c) => (c == null || typeof f.cost !== 'function' ? c : f.cost(c)); // crystal discount
  const discounted = f.crystalT > 0;
  const slots = [
    { label: 'PULSE', cost: SPELLS.pulse?.cost, color: SPELLS.pulse?.color || '#c9a8ff', cd: f.cds?.pulse / (SPELLS.pulse?.cd || 1) },
    { label: 'SHIELD', cost: BARRIER.cost, color: BARRIER.color || '#7fe8ff', cd: f.barrierT > 0 ? 0 : (f.barrierCD || 0) / (BARRIER.cd || 1), active: f.barrierT > 0 },
    { label: 'CASCADE', cost: SPELLS.cascade?.cost, color: SPELLS.cascade?.color || '#4fc3ff', cd: f.cds?.cascade / (SPELLS.cascade?.cd || 1) },
    { label: 'PYROKINESIS', cost: SPELLS.fireball?.cost, color: SPELLS.fireball?.color || '#ff8a3d', cd: f.cds?.fireball / (SPELLS.fireball?.cd || 1) },
  ];
  const gy = my + 30, step = 80, gr = 14;
  for (const s of slots) s.cost = live(s.cost);
  slots.forEach((s, i) => {
    const idx = right ? i : i;
    const gx = right ? x + W - 34 - idx * step : x + 34 + idx * step;
    const cd = clamp(s.cd || 0, 0, 1);
    const ready = s.active || (f.mana >= (s.cost ?? 0) && cd <= 0);
    ctx.save();
    // frame
    ctx.beginPath(); ctx.moveTo(gx, gy - gr - 4); ctx.lineTo(gx + gr + 4, gy); ctx.lineTo(gx, gy + gr + 4); ctx.lineTo(gx - gr - 4, gy); ctx.closePath();
    ctx.fillStyle = 'rgba(8,8,26,0.9)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = goldStroke(ctx, gy - gr, gy + gr); ctx.stroke();
    // gem
    const gg = ctx.createRadialGradient(gx - 3, gy - 4, 1, gx, gy, gr);
    gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.3, s.color); gg.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.globalAlpha = ready ? 1 : 0.32;
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(gx, gy, gr - 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // cooldown sweep
    if (cd > 0) {
      ctx.fillStyle = 'rgba(4,4,14,0.7)';
      ctx.beginPath(); ctx.moveTo(gx, gy);
      ctx.arc(gx, gy, gr - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cd); ctx.closePath(); ctx.fill();
    }
    if (s.active) {
      ctx.strokeStyle = `rgba(160,240,255,${0.6 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gx, gy, gr + 2, 0, Math.PI * 2); ctx.stroke();
    } else if (ready) {
      ctx.globalCompositeOperation = 'lighter';
      const h = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr + 8);
      h.addColorStop(0, 'rgba(255,255,255,0.0)'); h.addColorStop(0.6, `${s.color}33`); h.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(gx, gy, gr + 8, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // labels
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `700 11px ${FONT.num}`;
    spacing(ctx, 1.2);
    ctx.fillStyle = ready ? '#e9e2ff' : '#7d7a99';
    ctx.fillText(s.active ? 'SHIELD UP' : s.label, gx, gy + gr + 17);
    ctx.font = `600 10px ${FONT.num}`;
    spacing(ctx, 0.5);
    ctx.fillStyle = f.mana < (s.cost ?? 0) ? '#ff8a8a' : discounted ? '#7ff0ff' : '#8fb2ff';
    ctx.fillText(`${s.cost ?? '–'}`, gx, gy + gr + 28);
    ctx.restore();
  });
}

export function drawHud(ctx, g, K, t) {
  drawPanel(ctx, g.p1, 20, 12, false, K, 'YOU · TIDECALLER', t);
  drawPanel(ctx, g.p2, K.W - 20 - 400, 12, true, K, `EMBERWRIGHT · ${g.p2.name}`, t);
}

// ---------------------------------------------------------------------------
// Big text
// ---------------------------------------------------------------------------
function titleText(ctx, text, x, y, size, palette, glow, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = `900 ${size}px ${FONT.title}`;
  spacing(ctx, Math.round(size * 0.12));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // soft glow
  ctx.shadowColor = glow; ctx.shadowBlur = 30;
  ctx.fillStyle = 'rgba(0,0,0,0.01)';
  ctx.fillText(text, 0, 0);
  // drop shadow
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(10,4,20,0.85)';
  ctx.fillText(text, 3, 4);
  const gr = ctx.createLinearGradient(0, -size * 0.8, 0, 0);
  palette.forEach((c, i) => gr.addColorStop(i / (palette.length - 1), c));
  ctx.shadowColor = glow; ctx.shadowBlur = 18;
  ctx.fillStyle = gr;
  ctx.fillText(text, 0, 0);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(60,30,10,0.6)';
  ctx.strokeText(text, 0, 0);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w * scale;
}

const GOLD_TXT = ['#fff4c4', '#f1cd6a', '#c8902c', '#8a5a18'];
const CRIMSON_TXT = ['#ffb0a0', '#f0503e', '#b81f22', '#6e0c12'];

function sideRules(ctx, cx, y, halfW, color) {
  ctx.save();
  for (const s of [-1, 1]) {
    const x0 = cx + s * (halfW + 24), x1 = cx + s * (halfW + 230);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  }
  ctx.restore();
}

export function drawOverlay(ctx, g, K) {
  const { W, H } = K;
  if (g.state === 'countdown') {
    const n = Math.ceil(1.8 - g.stateT);
    const duel = g.stateT > 1.5;
    const frac = duel ? (g.stateT - 1.5) / 0.3 : 1 - ((1.8 - g.stateT) % 0.6) / 0.6;
    const scale = 1.25 - 0.25 * clamp(frac * 3, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp(1.2 - frac * 0.6, 0, 1);
    const w = titleText(ctx, duel ? 'DUEL!' : String(Math.max(1, n)), W / 2, H / 2 - 30, duel ? 96 : 104, GOLD_TXT, 'rgba(255,190,80,0.55)', scale);
    if (duel) sideRules(ctx, W / 2, H / 2 - 62, w / 2, 'rgba(230,185,90,0.8)');
    ctx.restore();
  } else if (g.state === 'over') {
    const won = g.winner === g.p1;
    ctx.save();
    // darken + vignette
    const a = clamp(g.stateT / 0.8, 0, 1);
    const v = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, `rgba(6,4,20,${0.35 * a})`); v.addColorStop(1, `rgba(2,1,8,${0.8 * a})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    if (g.stateT < 0.8) {
      titleText(ctx, 'K.O.', W / 2, H / 2 - 30, 120, won ? GOLD_TXT : CRIMSON_TXT, won ? 'rgba(255,190,80,0.6)' : 'rgba(255,60,40,0.6)', 1.3 - 0.3 * clamp(g.stateT * 3, 0, 1));
    } else {
      const k = clamp((g.stateT - 0.8) / 0.5, 0, 1);
      ctx.globalAlpha = k;
      const w = titleText(ctx, won ? 'VICTORY' : 'DEFEAT', W / 2, H / 2 - 40, 92, won ? GOLD_TXT : CRIMSON_TXT,
        won ? 'rgba(255,190,80,0.55)' : 'rgba(255,50,40,0.55)', 1.08 - 0.08 * k);
      sideRules(ctx, W / 2, H / 2 - 72, w / 2, 'rgba(225,180,90,0.85)');
      ctx.font = `italic 600 28px ${FONT.flavour}`;
      spacing(ctx, 0.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ece4ff';
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
      ctx.fillText(won ? 'The Tidecaller holds the spires' : 'The Emberwright claims the tower', W / 2, H / 2 + 8);
      ctx.shadowBlur = 0;
      ctx.font = `700 17px ${FONT.name}`;
      spacing(ctx, 4);
      ctx.fillStyle = '#f0c766';
      ctx.fillText('Say “restart” or press R', W / 2, H / 2 + 50);
    }
    ctx.restore();
  }
}

/** Damage / info popups. Numbers use Rajdhani, words use Cinzel. */
export function drawPopup(ctx, p) {
  const numeric = /^[-+]?\d/.test(p.text);
  ctx.save();
  ctx.globalAlpha = clamp(p.life * 2, 0, 1);
  ctx.textAlign = 'center';
  if (numeric) { ctx.font = `700 30px ${FONT.num}`; spacing(ctx, 1); }
  else { ctx.font = `700 17px ${FONT.name}`; spacing(ctx, 2.5); }
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,4,20,0.75)';
  ctx.strokeText(p.text, p.x, p.y);
  ctx.shadowColor = p.color; ctx.shadowBlur = 10;
  ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  ctx.restore();
}
