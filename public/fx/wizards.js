// wizards.js — canvas-drawn duelists. Tidecaller (player, index 0) and Emberwright (CPU, index 1).
// Footprint matches the hitbox: feet at f.y, body ~84px tall, +x faces the opponent.
// Each wizard is painted into its own offscreen sprite so hit flash / fades apply to the
// whole silhouette; the staff light and particles are drawn additively on the main canvas.

const SPR_W = 220, SPR_H = 240;
const OX = 110, OY = 196;           // feet position inside the sprite canvas
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const state = new WeakMap();

const THEMES = [
  { key: 'tide', light: '120,230,255', eye: '#8ff6ff', spark: ['#dffbff', '#7fe8ff', '#b9f0ff'] },
  { key: 'ember', light: '255,140,50', eye: '#ffb347', spark: ['#fff1b0', '#ffb347', '#ff6a2a'] },
];

function getState(f) {
  let s = state.get(f);
  if (!s) {
    const cv = document.createElement('canvas');
    cv.width = SPR_W; cv.height = SPR_H;
    s = { cv, g: cv.getContext('2d'), parts: [], lastT: null, emitAcc: 0 };
    state.set(f, s);
  }
  return s;
}

function blob(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

function arm(g, x1, y1, x2, y2, w, color) {
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2 + 2, Math.max(y1, y2) + 3, x2, y2); g.stroke();
}

function eyes(g, x, y, color, dim, gap = 4.5) {
  g.save();
  g.shadowColor = color; g.shadowBlur = 8;
  g.fillStyle = color;
  g.globalAlpha = dim;
  g.beginPath(); g.ellipse(x, y, 1.9, 1.1, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(x + gap, y, 1.6, 1.0, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}

// ---------------------------------------------------------------------------
// Tidecaller: tall, slim, flowing; sapphire robe, cream panel, drooping hat, ice staff.
// ---------------------------------------------------------------------------
function paintTide(g, P) {
  const { t, charge, recoil, stun, drift } = P;
  const sway = Math.sin(t * 1.7) * 2.5 + drift;
  // cape
  let gr = g.createLinearGradient(0, -64, 0, 0);
  gr.addColorStop(0, '#13235e'); gr.addColorStop(1, '#060b24');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-4, -64);
  g.quadraticCurveTo(-20 - sway * 0.5, -34, -28 - sway, 0);
  g.quadraticCurveTo(-16, 3, -2, 0);
  g.closePath(); g.fill();
  // back arm
  arm(g, -7, -56, -15 - charge * 3, -32 + charge * 4, 6.5, '#1a3687');
  g.fillStyle = '#f0c9a4';
  g.beginPath(); g.arc(-15 - charge * 3, -31 + charge * 4, 3, 0, Math.PI * 2); g.fill();
  // robe
  gr = g.createLinearGradient(-20, 0, 20, 0);
  gr.addColorStop(0, '#132c78'); gr.addColorStop(0.55, '#2f5fd0'); gr.addColorStop(1, '#1f45a8');
  g.fillStyle = gr;
  const hem = sway * 0.6;
  g.beginPath();
  g.moveTo(-8, -63);
  g.quadraticCurveTo(-14, -30, -19 + hem, -1);
  g.quadraticCurveTo(0, 3, 19 + hem, -1);
  g.quadraticCurveTo(13, -30, 9, -63);
  g.closePath(); g.fill();
  // cream centre panel + gold edging + cyan diamonds
  g.fillStyle = '#ece3cc';
  blob(g, [[-1.5, -40], [5, -40], [8 + hem * 0.5, 0], [-4 + hem * 0.5, 0]]); g.fill();
  g.strokeStyle = '#e2b54a'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(-1.5, -40); g.lineTo(-4 + hem * 0.5, 0); g.moveTo(5, -40); g.lineTo(8 + hem * 0.5, 0); g.stroke();
  g.fillStyle = '#3cc8ff';
  for (const y of [-30, -19, -8]) {
    const x = 1.8 + (y + 40) * 0.03 * hem * 0.1;
    blob(g, [[x, y - 3], [x + 1.8, y], [x, y + 3], [x - 1.8, y]]); g.fill();
  }
  // hem trim
  g.strokeStyle = '#e8bd55'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(-18.5 + hem, -2); g.quadraticCurveTo(0, 2, 18.5 + hem, -2); g.stroke();
  // rim light on the forward edge (crystal colour)
  g.strokeStyle = 'rgba(140,240,255,0.55)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(9, -62); g.quadraticCurveTo(13, -30, 18.5 + hem, -2); g.stroke();
  // belt + gem
  g.fillStyle = '#d9a93c'; g.fillRect(-10, -43, 21, 3.5);
  g.fillStyle = '#7ff3ff'; g.beginPath(); g.arc(2, -41.3, 2.3, 0, Math.PI * 2); g.fill();
  // gold collar
  g.strokeStyle = '#e8bd55'; g.lineWidth = 2;
  g.beginPath(); g.arc(1, -64, 9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  // beard
  g.fillStyle = '#e9e6df';
  g.beginPath(); g.moveTo(-3, -64); g.lineTo(10, -64); g.quadraticCurveTo(7, -48, 3, -40); g.quadraticCurveTo(-1, -50, -3, -64); g.fill();
  g.strokeStyle = 'rgba(150,150,160,0.6)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(3, -61); g.lineTo(3.5, -45); g.moveTo(6, -61); g.lineTo(5, -48); g.stroke();
  // face in hood shadow
  g.fillStyle = '#070b1c';
  g.beginPath(); g.ellipse(2.5, -68, 8.5, 6.5, 0, 0, Math.PI * 2); g.fill();
  eyes(g, 3.5, -68.5, '#8ff6ff', stun ? 0.35 + 0.3 * Math.sin(t * 40) : 1);
  // hat: brim, drooping cone, gold band, gold bauble
  const tip = Math.sin(t * 2.1) * 2.5 + drift * 1.2 - charge * 3 + recoil * 3;
  g.fillStyle = '#0f2464';
  g.beginPath(); g.ellipse(1.5, -75, 21, 4.6, 0, 0, Math.PI * 2); g.fill();
  gr = g.createLinearGradient(-14, -76, 14, -120);
  gr.addColorStop(0, '#1c3d9e'); gr.addColorStop(1, '#2c5bd0');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-12, -76);
  g.quadraticCurveTo(-9, -104, -4 + tip, -122);
  g.quadraticCurveTo(-12 + tip, -126, -20 + tip, -118);
  g.quadraticCurveTo(-8 + tip, -118, -2 + tip * 0.5, -108);
  g.quadraticCurveTo(8, -96, 14, -76);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(140,240,255,0.5)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(14, -76); g.quadraticCurveTo(8, -96, -2 + tip * 0.5, -108); g.stroke();
  g.fillStyle = '#e2b54a';
  blob(g, [[-12, -77], [14, -77], [12.6, -83], [-11, -83]]); g.fill();
  g.beginPath(); g.arc(-20 + tip, -118, 2.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#56d8ff';
  blob(g, [[-3, -95], [-1, -91], [-3, -87], [-5, -91]]); g.fill();
  // front arm + staff
  const hx = 15 + charge * 9 + recoil * 6, hy = -44 - charge * 6;
  const top = [14 + charge * 14 + recoil * 10, -100 + charge * 5];
  const bot = [17 - charge * 3, 2];
  g.strokeStyle = '#6b4424'; g.lineWidth = 3.2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(bot[0], bot[1]); g.lineTo(top[0], top[1]); g.stroke();
  g.strokeStyle = 'rgba(140,240,255,0.5)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(bot[0] + 1.2, bot[1]); g.lineTo(top[0] + 1.2, top[1]); g.stroke();
  arm(g, 6, -57, hx, hy, 7, '#2551bd');
  g.fillStyle = '#f0c9a4'; g.beginPath(); g.arc(hx, hy, 3.3, 0, Math.PI * 2); g.fill();
  // ice crystal head
  const [cx, cy] = top;
  g.fillStyle = '#d9a93c';
  blob(g, [[cx - 4, cy + 2], [cx + 4, cy + 2], [cx + 2, cy + 5], [cx - 2, cy + 5]]); g.fill();
  gr = g.createLinearGradient(cx, cy - 20, cx, cy);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#9ff3ff'); gr.addColorStop(1, '#2fb6ff');
  g.fillStyle = gr;
  blob(g, [[cx, cy - 20], [cx + 6, cy - 8], [cx, cy + 2], [cx - 6, cy - 8]]); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  blob(g, [[cx, cy - 19], [cx + 2.5, cy - 8], [cx, cy - 2]]); g.fill();
  return [cx, cy - 9];
}

// ---------------------------------------------------------------------------
// Emberwright: broad, angular; horns, pauldrons, tattered cape, brazier staff.
// ---------------------------------------------------------------------------
function paintEmber(g, P) {
  const { t, charge, recoil, stun, drift } = P;
  const sway = Math.sin(t * 1.5 + 2) * 2.5 + drift;
  // tattered cape
  let gr = g.createLinearGradient(0, -64, 0, 0);
  gr.addColorStop(0, '#4a0c12'); gr.addColorStop(1, '#1c0406');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-10, -62);
  g.quadraticCurveTo(-26 - sway * 0.4, -34, -32 - sway, -1);
  g.lineTo(-27 - sway * 0.8, -5); g.lineTo(-23 - sway * 0.6, 1); g.lineTo(-18 - sway * 0.4, -4);
  g.lineTo(-13, 1); g.lineTo(-8, -3);
  g.closePath(); g.fill();
  // back arm with smouldering hand
  arm(g, -12, -56, -21 - charge * 4, -34 + charge * 2, 8.5, '#7e1a22');
  g.fillStyle = '#d9a483'; g.beginPath(); g.arc(-21 - charge * 4, -33 + charge * 2, 3.6, 0, Math.PI * 2); g.fill();
  // robe (broad A-line)
  gr = g.createLinearGradient(-24, 0, 24, 0);
  gr.addColorStop(0, '#6c1119'); gr.addColorStop(0.55, '#b8323a'); gr.addColorStop(1, '#86202a');
  g.fillStyle = gr;
  const hem = sway * 0.5;
  blob(g, [[-15, -61], [16, -61], [19, -40], [23 + hem, -1], [-23 + hem, -1], [-18, -40]]); g.fill();
  // hem trim + rim light
  g.strokeStyle = '#e2b54a'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(-22.5 + hem, -2); g.lineTo(22.5 + hem, -2); g.stroke();
  g.strokeStyle = 'rgba(255,170,80,0.55)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(16, -60); g.lineTo(19, -40); g.lineTo(22.5 + hem, -2); g.stroke();
  // leather tabard with flame sigil
  g.fillStyle = '#2a1d1a';
  blob(g, [[-6, -52], [8, -52], [8, -12], [1, -3], [-6, -12]]); g.fill();
  g.strokeStyle = '#d9a93c'; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = '#ff8a3a'; g.lineWidth = 1.4;
  g.beginPath(); g.arc(1, -22, 4.2, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ff9a3a';
  g.beginPath(); g.moveTo(1, -26); g.quadraticCurveTo(3.5, -22, 1, -18.5); g.quadraticCurveTo(-1.5, -22, 1, -26); g.fill();
  // belt + buckle
  g.fillStyle = '#3a2418'; g.fillRect(-17, -45, 35, 4.5);
  g.fillStyle = '#e2b54a'; g.fillRect(-1, -46, 5, 6.5);
  // braided beard
  g.fillStyle = '#3b2a22';
  g.beginPath(); g.moveTo(-5, -63); g.lineTo(11, -63); g.quadraticCurveTo(8, -52, 3, -46); g.quadraticCurveTo(-2, -52, -5, -63); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.9;
  for (let y = -60; y < -48; y += 3.5) { g.beginPath(); g.moveTo(1, y); g.lineTo(5, y + 2); g.stroke(); }
  g.fillStyle = '#e2b54a'; g.fillRect(2, -49, 3, 2);
  // face in shadow
  g.fillStyle = '#120607';
  g.beginPath(); g.ellipse(3, -67, 9.5, 6.5, 0, 0, Math.PI * 2); g.fill();
  eyes(g, 4, -67.5, '#ffb347', stun ? 0.35 + 0.3 * Math.sin(t * 40) : 1, 5);
  // hat: wide brim, crown, band, horns
  const bob = recoil * 1.5 - charge * 1;
  g.fillStyle = '#4e0f16';
  g.beginPath(); g.ellipse(2.5, -73 + bob, 25, 5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#9a2430';
  g.beginPath(); g.moveTo(-11, -74 + bob); g.quadraticCurveTo(-11, -90 + bob, 2, -90 + bob); g.quadraticCurveTo(15, -90 + bob, 15, -74 + bob); g.closePath(); g.fill();
  g.fillStyle = '#e2b54a'; g.fillRect(-11, -79 + bob, 26, 3.5);
  g.fillStyle = '#e8dcc0';
  // back horn (curls up and back) and front horn (curls up and forward)
  g.beginPath(); g.moveTo(-9, -84 + bob); g.quadraticCurveTo(-28, -88 + bob, -25, -112 + bob);
  g.quadraticCurveTo(-21, -94 + bob, -5, -88 + bob); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(12, -84 + bob); g.quadraticCurveTo(29, -88 + bob, 25, -110 + bob);
  g.quadraticCurveTo(22, -93 + bob, 8, -88 + bob); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(120,90,60,0.6)'; g.lineWidth = 0.8;
  for (const k of [0.3, 0.55]) {
    g.beginPath(); g.moveTo(-9 - k * 18, -86 - k * 10 + bob); g.lineTo(-6 - k * 18, -89 - k * 10 + bob); g.stroke();
    g.beginPath(); g.moveTo(12 + k * 16, -86 - k * 10 + bob); g.lineTo(9 + k * 16, -89 - k * 10 + bob); g.stroke();
  }
  // front arm + brazier staff
  const hx = 17 + charge * 8 + recoil * 6, hy = -42 - charge * 5;
  const top = [19 + charge * 12 + recoil * 9, -96 + charge * 4];
  const bot = [20 - charge * 2, 2];
  g.strokeStyle = '#4a2c16'; g.lineWidth = 3.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(bot[0], bot[1]); g.lineTo(top[0], top[1]); g.stroke();
  g.strokeStyle = 'rgba(255,160,70,0.45)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(bot[0] + 1.4, bot[1]); g.lineTo(top[0] + 1.4, top[1]); g.stroke();
  arm(g, 9, -57, hx, hy, 8.5, '#9c2630');
  g.fillStyle = '#d9a483'; g.beginPath(); g.arc(hx, hy, 3.8, 0, Math.PI * 2); g.fill();
  // pauldrons on top of the arms
  for (const [px, s] of [[-13, 1], [14, 1.08]]) {
    g.fillStyle = '#2c2226';
    g.beginPath(); g.ellipse(px, -59, 9 * s, 6.5 * s, 0, Math.PI, Math.PI * 2); g.lineTo(px + 9 * s, -57); g.lineTo(px - 9 * s, -57); g.fill();
    g.strokeStyle = '#d9a93c'; g.lineWidth = 1.3;
    g.beginPath(); g.ellipse(px, -59, 9 * s, 6.5 * s, 0, Math.PI, Math.PI * 2); g.stroke();
  }
  // brazier + flame
  const [cx, cy] = top;
  g.fillStyle = '#c98a2c';
  blob(g, [[cx - 8, cy - 7], [cx + 8, cy - 7], [cx + 4.5, cy + 2], [cx - 4.5, cy + 2]]); g.fill();
  g.fillStyle = '#7a4a18'; g.fillRect(cx - 8, cy - 8, 16, 2);
  const fl = 1 + Math.sin(t * 19) * 0.12 + charge * 0.6;
  gr = g.createLinearGradient(cx, cy - 8 - 18 * fl, cx, cy - 7);
  gr.addColorStop(0, 'rgba(255,240,180,0.95)'); gr.addColorStop(0.5, '#ffb347'); gr.addColorStop(1, '#ff5a1f');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(cx - 6, cy - 7);
  g.quadraticCurveTo(cx - 7, cy - 14 * fl, cx + Math.sin(t * 9) * 2, cy - 8 - 18 * fl);
  g.quadraticCurveTo(cx + 7, cy - 14 * fl, cx + 6, cy - 7);
  g.closePath(); g.fill();
  return [cx, cy - 14];
}

/** Map a point from wizard-local pose space to world coordinates. */
function toWorld(f, P, lx, ly) {
  const x1 = lx * P.sx, y1 = ly * P.sy;
  const c = Math.cos(P.lean), s = Math.sin(P.lean);
  const x2 = x1 * c - y1 * s, y2 = x1 * s + y1 * c;
  return [f.x + x2 * f.facing, f.y + y2];
}

export function paintWizard(ctx, f, t) {
  const st = getState(f);
  const dt = st.lastT === null ? 0 : clamp(t - st.lastT, 0, 0.05);
  st.lastT = t;
  const theme = THEMES[f.index === 1 ? 1 : 0];
  const c = f.cast;
  const casting = !!(c && !c.released);
  const castLen = c ? (c.spell.cast || 0.001) : 1;
  const charge = casting ? clamp(c.t / castLen, 0, 1) : 0;
  const recoil = c && c.released ? clamp(1 - (c.t - castLen) / Math.max(0.05, c.spell.recover || 0.15), 0, 1) : 0;
  const stun = f.hitstun > 0;
  const breathe = 1 + 0.02 * (0.5 + 0.5 * Math.sin(f.anim * 2.4 + f.index * 1.3));
  let lean = -0.1 * charge + 0.1 * recoil;
  if (stun) lean = -0.24;
  else if (!f.onGround) lean += clamp(-f.vy * 0.00015, -0.08, 0.08);
  const P = {
    t: f.anim, charge, recoil, stun, lean,
    sx: 1 + 0.05 * charge, sy: breathe * (1 - 0.07 * charge),
    drift: clamp(-f.vx * f.facing * 0.02, -8, 8),
  };

  const g = st.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, SPR_W, SPR_H);
  g.translate(OX, OY);
  g.scale(f.facing, 1);
  g.rotate(lean);
  g.scale(P.sx, P.sy);
  const tip = theme.key === 'tide' ? paintTide(g, P) : paintEmber(g, P);
  if (f.flash > 0) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = clamp(f.flash / 0.15, 0, 1) * 0.95;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, SPR_W, SPR_H);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  let alpha = 1;
  if (f.invulnT > 0) alpha = Math.floor(t * 16) % 2 ? 0.35 : 1;
  if (f.blinkT > 0) alpha *= 1 - (f.blinkT / 0.18) * 0.85;

  const [wx, wy] = toWorld(f, P, tip[0], tip[1]);
  const spellRGB = f.empowered ? '255,205,80' : theme.light;

  // staff particles (world space)
  const rate = (casting ? 40 : 9) * (f.empowered ? 1.6 : 1);
  st.emitAcc += dt * rate;
  while (st.emitAcc >= 1) {
    st.emitAcc -= 1;
    const col = f.empowered && Math.random() < 0.5 ? '#ffd96a' : theme.spark[(Math.random() * 3) | 0];
    if (theme.key === 'ember') {
      st.parts.push({ x: wx + rand(-5, 5), y: wy - rand(0, 8), vx: rand(-20, 20), vy: rand(-90, -40), life: 0, max: rand(0.5, 1.1), size: rand(1, 2.2), col, ember: true });
    } else {
      st.parts.push({ x: wx + rand(-9, 9), y: wy + rand(-12, 10), vx: rand(-14, 14), vy: rand(-26, 8), life: 0, max: rand(0.5, 1.0), size: rand(1.2, 2.6), col, rot: rand(0, 6) });
    }
  }
  if (casting && Math.random() < dt * 30) {
    // gather motes spiralling in toward the staff during wind-up
    const a = rand(0, Math.PI * 2), r = rand(28, 46);
    st.parts.push({ x: wx + Math.cos(a) * r, y: wy + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vy: -Math.sin(a) * r * 3, life: 0, max: 0.3, size: 1.8, col: theme.spark[0] });
  }
  for (const p of st.parts) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.ember) p.vx += Math.sin((p.life + p.max) * 12) * 30 * dt;
  }
  st.parts = st.parts.filter((p) => p.life < p.max);

  ctx.save();
  // empowered aura (behind the body)
  if (f.empowered) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);
    const a = ctx.createRadialGradient(f.x, f.y - 46, 8, f.x, f.y - 46, 70);
    a.addColorStop(0, 'rgba(255,210,63,0)');
    a.addColorStop(0.6, `rgba(255,205,70,${0.16 + 0.1 * pulse})`);
    a.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(f.x, f.y - 46, 70, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,215,90,${0.35 + 0.3 * pulse})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, 26 + pulse * 4, 6 + pulse, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // teleport shimmer column
  if (f.blinkT > 0) {
    const k = f.blinkT / 0.18;
    const col = ctx.createLinearGradient(f.x - 22, 0, f.x + 22, 0);
    col.addColorStop(0, `rgba(${theme.light},0)`); col.addColorStop(0.5, `rgba(${theme.light},${0.5 * k})`); col.addColorStop(1, `rgba(${theme.light},0)`);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;
    ctx.fillStyle = col;
    ctx.fillRect(f.x - 22, f.y - 130, 44, 130);
    ctx.globalCompositeOperation = 'source-over';
  }
  // ground light pool from the staff
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * (0.35 + charge * 0.3);
  const pool = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, 46);
  pool.addColorStop(0, `rgba(${spellRGB},0.35)`); pool.addColorStop(1, `rgba(${spellRGB},0)`);
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.ellipse(f.x, f.y, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  ctx.globalAlpha = alpha;
  ctx.drawImage(st.cv, f.x - OX, f.y - OY);

  // staff light source (additive)
  ctx.globalCompositeOperation = 'lighter';
  const R = 26 + charge * 26 + recoil * 14 + Math.sin(t * 6 + f.index) * 2;
  const gl = ctx.createRadialGradient(wx, wy, 1, wx, wy, R);
  gl.addColorStop(0, `rgba(255,255,255,${0.55 + charge * 0.4})`);
  gl.addColorStop(0.3, `rgba(${spellRGB},${0.45 + charge * 0.3})`);
  gl.addColorStop(1, `rgba(${spellRGB},0)`);
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(wx, wy, R, 0, Math.PI * 2); ctx.fill();
  if (casting) {
    // charging ring that tightens as the cast completes
    ctx.strokeStyle = `rgba(${spellRGB},${0.4 + charge * 0.5})`;
    ctx.lineWidth = 1.5 + charge * 1.5;
    ctx.beginPath(); ctx.arc(wx, wy, 34 - charge * 22, t * 8, t * 8 + Math.PI * 1.4); ctx.stroke();
  }
  for (const p of st.parts) {
    const k = 1 - p.life / p.max;
    ctx.globalAlpha = alpha * k;
    ctx.fillStyle = p.col;
    if (p.ember) { ctx.fillRect(p.x - p.size / 2, p.y - p.size, p.size, p.size * 2); }
    else {
      const s = p.size * (0.6 + k * 0.6);
      ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 1.8); ctx.lineTo(p.x + s * 0.5, p.y); ctx.lineTo(p.x, p.y + s * 1.8); ctx.lineTo(p.x - s * 0.5, p.y); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

/** Crystal shield bubble; strength from shieldHp / absorb, time left from barrierT / dur. */
export function drawShield(ctx, f, t, BARRIER) {
  if (!(f.barrierT > 0)) return;
  const absorb = (BARRIER && BARRIER.absorb) ?? 30;
  const dur = (BARRIER && BARRIER.dur) || 2;
  const hp = f.shieldHp ?? absorb;
  if (hp <= 0) return;                                // shattered
  const k = clamp(hp / (absorb || 1), 0, 1);          // remaining strength
  const left = clamp(f.barrierT / dur, 0, 1);         // remaining time
  const born = clamp((dur - f.barrierT) / 0.12, 0, 1); // pop-in
  const expiring = f.barrierT < 0.4 ? (Math.floor(t * 18) % 2 ? 0.45 : 1) : 1;
  const cx = f.x, cy = f.y - 44;
  const r = (50 + born * 8) + (1 - k) * -3;
  const a = (0.35 + 0.65 * k) * expiring;
  ctx.save();
  // body
  const bg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  bg.addColorStop(0, `rgba(220,250,255,${0.1 * a})`);
  bg.addColorStop(0.7, `rgba(110,220,255,${0.1 * a})`);
  bg.addColorStop(1, `rgba(120,230,255,${(0.3 + 0.1 * Math.sin(t * 9)) * a})`);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  // rim
  ctx.strokeStyle = `rgba(200,248,255,${0.9 * a})`; ctx.lineWidth = 1.5 + 2 * k;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  // time-left arc (gold) just outside the rim
  ctx.strokeStyle = `rgba(255,215,110,${0.75 * expiring})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
  // rotating hex lattice, fades with strength
  ctx.strokeStyle = `rgba(190,245,255,${0.45 * a})`; ctx.lineWidth = 1.2;
  for (let ring = 0; ring < 2; ring++) {
    const rr = r * (ring ? 0.55 : 0.82);
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const ang = t * (ring ? -1.4 : 1.1) + (i * Math.PI) / 3;
      const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // specular highlight
  ctx.strokeStyle = `rgba(255,255,255,${0.6 * a})`; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.84, -Math.PI * 0.85, -Math.PI * 0.6); ctx.stroke();
  // cracks grow as the shield absorbs damage
  const cracks = Math.round((1 - k) * 7);
  if (cracks > 0) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = `rgba(235,255,255,${0.85 * expiring})`; ctx.lineWidth = 1.3;
    for (let i = 0; i < cracks; i++) {
      const ang = i * 2.39 + 0.7;
      let px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let j = 1; j <= 3; j++) {
        const rr = r * (1 - j * 0.16 * (0.6 + (1 - k)));
        const jitter = Math.sin(i * 7.1 + j * 3.3) * 0.22;
        px = cx + Math.cos(ang + jitter) * rr; py = cy + Math.sin(ang + jitter) * rr;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawNameTag(ctx, f, isPlayer) {
  ctx.save();
  ctx.font = '700 12px "Cinzel", Georgia, serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.textAlign = 'center';
  const ty = f.y - f.h - 54;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,4,18,0.75)';
  ctx.strokeText(f.name, f.x, ty);
  ctx.fillStyle = isPlayer ? '#f3d27a' : '#ffd0c4';
  ctx.fillText(f.name, f.x, ty);
  ctx.restore();
}
