// spellfx.js — drives the visual-upgrade-pack effects (FireFX / PulseFX / CascadeFX)
// from the game's projectiles. Purely visual: the game owns every projectile's
// position, speed and hitbox. Each frame the FX bolts are snapped onto their
// projectile, so the libraries only animate flames / trails / particles.
import './fireball.js';
import './pulse.js';
import './cascade.js';
import { LANES } from '../stage.js';

const { FireFX, PulseFX, CascadeFX } = window;

const GOLD_PULSE = { mid: '255,238,175', edge: '255,170,40', glow: [255, 190, 70] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function soft(rgb, a0 = 0.9) {
  const s = 64, c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, `rgba(${rgb},${a0})`);
  g.addColorStop(0.4, `rgba(${rgb},${a0 * 0.3})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  return c;
}
const GOLD = soft('255,200,70');
const WHITE = soft('255,250,235');

/** Vertical centre of each fireball comet head = middle of the lane's reach band. */
const headY = (lane) => LANES[lane].y - 50;
/** Pulses fly at chest height of their lane. */
const pulseY = (p) => p.bottom - 6 - 46;

export class SpellFX {
  constructor() {
    this.fire = new FireFX({ radius: 24, emit: 0.6 });
    this.fireBig = new FireFX({ radius: 31, emit: 0.6 });
    this.pulse = new PulseFX({ palette: 'violet', size: 30 });
    this.pulseGold = new PulseFX({ palette: GOLD_PULSE, size: 38 });
    this.water = new CascadeFX({ radius: 20 });
    this.waterBig = new CascadeFX({ radius: 27, ribbons: 3 });
    this.libs = [this.fire, this.fireBig, this.pulse, this.pulseGold, this.water, this.waterBig];
    this.live = new Map();          // projectile -> { heads: [{ lib, b, lane }] }
    this.flashSeen = new WeakMap(); // fighter -> last flash value (hit detection)
    this.shieldHits = [];           // shield ripple rings
    this.sparks = [];               // gold sparkle trail for empowered spells
    this.lastRune = null;
    this.time = 0;
  }

  reset() {
    for (const [, h] of this.live) this._despawn(h);
    this.live.clear();
    this.shieldHits.length = 0;
  }

  get shakeX() { return this.libs.reduce((s, l) => s + l.shakeX, 0) * 0.6; }
  get shakeY() { return this.libs.reduce((s, l) => s + l.shakeY, 0) * 0.6; }

  _spawn(p) {
    const emp = p.mult > 1;
    const heads = [];
    if (p.kind === 'pulse') {
      const lib = emp ? this.pulseGold : this.pulse;
      heads.push({ lib, b: lib.spawn(p.x, pulseY(p), p.vx, 0) });
    } else if (p.kind === 'fireball') {
      const lib = emp ? this.fireBig : this.fire;
      const lanes = p.lanes && p.lanes.length ? p.lanes : [0];
      for (const lane of lanes) heads.push({ lib, lane, b: lib.spawnFireball(p.x, headY(lane), p.vx, 0) });
    } else if (p.kind === 'cascade') {
      const lib = emp ? this.waterBig : this.water;
      heads.push({ lib, b: lib.spawn(p.x, p.y, p.vx, p.vy) });
    }
    return { heads, kind: p.kind };
  }

  _despawn(h) {
    for (const { lib, b } of h.heads) {
      if (lib.removeBall) lib.removeBall(b);
      else lib.removeBolt(b);
    }
  }

  _headPos(p, hd) {
    if (p.kind === 'cascade') return [p.x, p.y];
    if (p.kind === 'fireball') return [p.x, headY(hd.lane)];
    return [p.x, pulseY(p)];
  }

  /** What a dead projectile hit, and where: { x, y, target, blocked }. */
  _impactPoint(game, p) {
    const fy = p.kind === 'cascade' ? [p.y, p.y] : [p.top, p.bottom];
    let target = null;
    for (const t of game.fighters) {
      if (t === p.owner) continue;
      const hb = t.hurtbox();
      if (Math.abs(t.x - p.x) < 80 && fy[1] + 30 > hb.y && fy[0] - 30 < hb.y + hb.h) { target = t; break; }
    }
    if (target) return { x: target.x - Math.sign(p.vx || 1) * 14, y: target.y - 44, target };
    const r = game.rune || this.lastRune;
    if (r && Math.abs(r.x - p.x) < 90 && (p.kind === 'cascade' ? Math.abs(r.y - p.y) < 80 : r.y > p.top - 30 && r.y < p.bottom + 30)) {
      return { x: r.x, y: r.y, rune: true };
    }
    return null;
  }

  _impact(game, p, h) {
    const power = p.mult > 1 ? 1.35 : 1;
    const hit = this._impactPoint(game, p);
    const blocked = hit && hit.target && hit.target.barrierT > 0 && !(hit.target.flash > 0.12);
    if (blocked) this.shieldHits.push({ f: hit.target, life: 0, max: 0.45, x: p.x, y: hit.y });
    const pw = blocked ? power * 0.7 : power;
    if (p.kind === 'pulse') {
      const [x, y] = this._headPos(p, h.heads[0]);
      h.heads[0].lib.burst(hit ? hit.x : x, hit ? hit.y : y, pw);
    } else if (p.kind === 'cascade') {
      h.heads[0].lib.splash(hit ? hit.x : p.x, hit ? hit.y : p.y, pw);
    } else if (p.kind === 'fireball') {
      const lib = h.heads[0].lib;
      // Put out by a cascade? -> steam instead of an explosion.
      const doused = !hit && game.projectiles.some((q) => q.kind === 'cascade' && q.owner !== p.owner && Math.abs(q.x - p.x) < 90);
      if (doused) {
        for (const hd of h.heads) this.water.splash(p.x, headY(hd.lane), 0.8);
        lib.explode(p.x, (p.top + p.bottom) / 2, 0.35);
      } else if (hit) {
        lib.explode(hit.x, hit.y, pw);
        for (const hd of h.heads) if (Math.abs(headY(hd.lane) - hit.y) > 60) lib.explode(p.x, headY(hd.lane), 0.45 * pw);
      } else {
        for (const hd of h.heads) lib.explode(p.x, headY(hd.lane), 0.75 * pw);
      }
    }
  }

  /** Call once per rendered frame with the simulated time that passed (0 while frozen). */
  update(game, dt) {
    this.time += dt;
    if (game.rune) this.lastRune = { x: game.rune.x, y: game.rune.y };

    const alive = new Set(game.projectiles);
    for (const [p, h] of this.live) {
      if (alive.has(p)) continue;
      if (p.dead) this._impact(game, p, h);
      else if (p.kind === 'cascade' && p.life !== undefined && p.life <= 0) h.heads[0].lib.splash(p.x, p.y, 0.45);
      this._despawn(h);
      this.live.delete(p);
    }
    for (const p of game.projectiles) if (!this.live.has(p)) this.live.set(p, this._spawn(p));

    // Flame budget: many fireballs at once (e.g. a barrage) emit fewer flames each.
    let heads = 0;
    for (const [, h] of this.live) if (h.kind === 'fireball') heads += h.heads.length;
    const emit = clamp(2.4 / Math.max(1, heads), 0.2, 0.6);
    this.fire.emit = this.fireBig.emit = emit;

    // Rewind each bolt by one step of its projectile's velocity so the library's own
    // integration lands it exactly on the projectile; then snap to be sure.
    for (const [p, h] of this.live) {
      for (const hd of h.heads) {
        const [x, y] = this._headPos(p, hd);
        hd.b.vx = p.vx; hd.b.vy = p.kind === 'cascade' ? p.vy : 0;
        hd.b.x = x - hd.b.vx * dt; hd.b.y = y - hd.b.vy * dt;
      }
    }
    for (const lib of this.libs) lib.update(dt);
    for (const [p, h] of this.live) {
      for (const hd of h.heads) { const [x, y] = this._headPos(p, hd); hd.b.x = x; hd.b.y = y; }
      if (p.mult > 1 && Math.random() < dt * 40) {
        const [x, y] = this._headPos(p, h.heads[(Math.random() * h.heads.length) | 0]);
        this.sparks.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 40, vx: -p.vx * 0.1, vy: -40 - Math.random() * 60, life: 0, max: 0.5 });
      }
    }
    for (const s of this.sparks) { s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter((s) => s.life < s.max);
    for (const r of this.shieldHits) r.life += dt;
    this.shieldHits = this.shieldHits.filter((r) => r.life < r.max);

    // Hit detection for juice: a fighter's flash timer jumping up = it just took a hit.
    let freeze = 0;
    for (const f of game.fighters) {
      const prev = this.flashSeen.get(f) ?? 0;
      if (f.flash > prev + 1e-4) freeze = Math.max(freeze, f.hp <= 0 ? 0.09 : 0.05);
      this.flashSeen.set(f, f.flash);
    }
    return freeze;
  }

  /** Back layer: the wide flame curtain that shows a fireball covers two lanes. */
  drawUnder(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [p] of this.live) {
      if (p.kind === 'pulse') {
        // faint crescent showing the full lane the pulse sweeps
        const emp = p.mult > 1, d = Math.sign(p.vx) || 1;
        const mid = (p.top + p.bottom) / 2, half = (p.bottom - p.top) / 2 - 4;
        ctx.strokeStyle = emp ? 'rgba(255,200,80,0.35)' : 'rgba(170,130,255,0.32)';
        ctx.lineWidth = emp ? 5 : 3.5;
        ctx.beginPath();
        ctx.ellipse(p.x - d * 8, mid, 12, half, 0, d > 0 ? -1.25 : Math.PI - 1.25, d > 0 ? 1.25 : Math.PI + 1.25);
        ctx.stroke();
        continue;
      }
      if (p.kind !== 'fireball') continue;
      const emp = p.mult > 1;
      const top = p.top + 6, bot = p.bottom - 4, h = bot - top;
      const fl = 1 + Math.sin(t * 22 + p.x * 0.05) * 0.08;
      const wx = (emp ? 46 : 36) * fl;
      const g = ctx.createLinearGradient(0, top, 0, bot);
      const c = emp ? '255,190,60' : '255,110,30';
      g.addColorStop(0, `rgba(${c},0)`);
      g.addColorStop(0.18, `rgba(${c},0.32)`);
      g.addColorStop(0.5, `rgba(${c},0.22)`);
      g.addColorStop(0.82, `rgba(${c},0.32)`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(p.x, top + h / 2, wx, h / 2, 0, 0, Math.PI * 2); ctx.fill();
      // licking flame edge on the leading side
      const d = Math.sign(p.vx) || 1;
      ctx.strokeStyle = `rgba(${emp ? '255,230,140' : '255,170,70'},0.35)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const y = top + (h * i) / 16;
        const x = p.x + d * (wx * 0.55 + Math.sin(t * 18 + i * 1.3) * 6) * Math.sin((Math.PI * i) / 16);
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  draw(ctx, t) {
    // gold halo under empowered spells
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [p, h] of this.live) {
      if (!(p.mult > 1)) continue;
      for (const hd of h.heads) {
        const [x, y] = this._headPos(p, hd);
        const s = (p.kind === 'fireball' ? 110 : 70) * (1 + Math.sin(t * 12) * 0.08);
        ctx.globalAlpha = 0.55;
        ctx.drawImage(GOLD, x - s, y - s, s * 2, s * 2);
      }
    }
    ctx.restore();
    for (const lib of this.libs) lib.draw(ctx);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.sparks) {
      const k = 1 - s.life / s.max;
      ctx.globalAlpha = k;
      ctx.fillStyle = '#ffe58a';
      ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      ctx.globalAlpha = k * 0.6;
      ctx.drawImage(GOLD, s.x - 8, s.y - 8, 16, 16);
    }
    // shield impact ripples
    for (const r of this.shieldHits) {
      const k = r.life / r.max, f = r.f;
      const cx = f.x, cy = f.y - 44;
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = '#d8fbff';
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(cx, cy, 58 + k * 26, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = (1 - k);
      const s = 60 * (1 - k * 0.5);
      ctx.drawImage(WHITE, r.x - s / 2, r.y - s / 2, s, s);
    }
    ctx.restore();
  }
}
