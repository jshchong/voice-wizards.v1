/*  (Adapted for Voice Wizards: added opts.emit to scale flame emission.)
 *  FireFX — comet-style fireball + explosion for a Canvas 2D game.
 *
 *  Usage:
 *    const fx = new FireFX();
 *    const ball = fx.spawnFireball(x, y, vx, vy);   // px and px/second
 *    // each frame:
 *    fx.update(dt);                                // dt in seconds
 *    ctx.save(); ctx.translate(fx.shakeX, fx.shakeY);
 *    ...draw your world...
 *    fx.draw(ctx);
 *    ctx.restore();
 *    // on hit (your own collision check):
 *    fx.explode(ball.x, ball.y); fx.removeBall(ball);
 */
(function () {
  // ---------- colour ramp: white-hot core -> yellow -> orange -> red -> ember-dark
  const RAMP = [
    [0.00, [255, 252, 235]],
    [0.06, [255, 228, 140]],
    [0.22, [255, 150, 40]],
    [0.55, [235, 75, 25]],
    [0.78, [120, 25, 12]],
    [1.00, [40, 10, 8]],
  ];
  function rampColor(t) {
    for (let i = 1; i < RAMP.length; i++) {
      if (t <= RAMP[i][0]) {
        const [t0, c0] = RAMP[i - 1], [t1, c1] = RAMP[i];
        const k = (t - t0) / (t1 - t0);
        return c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
      }
    }
    return RAMP[RAMP.length - 1][1];
  }

  // ---------- pre-rendered soft sprites (fast: no gradients created per particle)
  function makeSprite([r, g, b], hard = 0.15) {
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const g2 = c.getContext('2d');
    const grd = g2.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grd.addColorStop(hard, `rgba(${r},${g},${b},.85)`);
    grd.addColorStop(0.5, `rgba(${r},${g},${b},.3)`);
    grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    g2.fillStyle = grd;
    g2.fillRect(0, 0, s, s);
    return c;
  }
  const STEPS = 32;
  let FLAME, SMOKE, CORE, GLOW;
  function initSprites() {
    if (FLAME) return;
    FLAME = Array.from({ length: STEPS }, (_, i) => makeSprite(rampColor(i / (STEPS - 1)), 0.2));
    SMOKE = makeSprite([28, 16, 22], 0.3);
    CORE = makeSprite([255, 250, 230], 0.35);
    GLOW = makeSprite([255, 120, 40], 0.05);
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  class FireFX {
    constructor(opts = {}) {
      initSprites();
      this.radius = opts.radius ?? 34;        // fireball head size
      this.emit = opts.emit ?? 1;             // flame emission multiplier (perf budget)
      this.parts = [];
      this.balls = [];
      this.rings = [];
      this.flashes = [];
      this.shake = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.time = 0;
    }

    spawnFireball(x, y, vx, vy) {
      const b = { x, y, vx, vy, age: 0, seed: Math.random() * 1000 };
      this.balls.push(b);
      // muzzle burst at the caster's hand
      for (let i = 0; i < 14; i++) this._flame(x, y, rand(-120, 120), rand(-120, 120), rand(10, 22), rand(0.15, 0.3));
      return b;
    }
    removeBall(b) { this.balls = this.balls.filter(o => o !== b); }

    explode(x, y, power = 1) {
      this.flashes.push({ x, y, life: 0, max: 0.18, size: 260 * power });
      this.rings.push({ x, y, life: 0, max: 0.45, r: 170 * power });
      this.rings.push({ x, y, life: -0.06, max: 0.55, r: 110 * power });
      for (let i = 0; i < 70; i++) {            // fire burst
        const a = Math.random() * Math.PI * 2, s = rand(80, 460) * power;
        this._flame(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(24, 60) * power, rand(0.4, 0.9));
      }
      for (let i = 0; i < 40; i++) {            // sparks with gravity
        const a = Math.random() * Math.PI * 2, s = rand(250, 700) * power;
        this.parts.push({ kind: 'ember', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120,
          life: 0, max: rand(0.5, 1.1), size: rand(1.2, 2.6), grav: 900, drag: 0.08 });
      }
      for (let i = 0; i < 18; i++) {            // lingering smoke
        const a = Math.random() * Math.PI * 2, s = rand(30, 140);
        this.parts.push({ kind: 'smoke', x: x + rand(-20, 20), y: y + rand(-20, 20),
          vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0, max: rand(0.9, 1.6),
          size: rand(30, 60) * power, grow: 70, drag: 0.15 });
      }
      this.shake = Math.max(this.shake, 14 * power);
    }

    _flame(x, y, vx, vy, size, max) {
      this.parts.push({ kind: 'flame', x, y, vx, vy, life: 0, max, size, grow: -size * 0.6,
        drag: 0.04, seed: Math.random() * 100 });
    }

    update(dt) {
      this.time += dt;
      const R = this.radius;
      for (const b of this.balls) {
        b.age += dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        const sp = Math.hypot(b.vx, b.vy) || 1, dx = b.vx / sp, dy = b.vy / sp;
        const nx = -dy, ny = dx;
        // flame tongues: emitted at the head, thrown backwards, wobble sideways
        const want = dt * 420 * this.emit;
        const n = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const side = rand(-1, 1) * R * 1.15;
          const back = rand(0.05, 0.4) * sp;
          const wob = Math.sin(this.time * 14 + i * 1.7 + b.seed) * 140;
          this._flame(b.x + nx * side, b.y + ny * side,
            -dx * back + nx * (side * 3 + wob), -dy * back + ny * (side * 3 + wob) - 30,
            rand(0.9, 1.7) * R, rand(0.3, 0.55));
        }
        // dark smoke peeling off the tail (gives contrast like the reference art)
        if (Math.random() < dt * 40) {
          this.parts.push({ kind: 'smoke', x: b.x - dx * R, y: b.y - dy * R,
            vx: -dx * sp * 0.15 + rand(-20, 20), vy: -dy * sp * 0.15 - 30,
            life: 0, max: rand(0.5, 0.9), size: R * rand(0.8, 1.3), grow: 40, drag: 0.2 });
        }
        // embers: sharp streaks, not soft bokeh dots
        if (Math.random() < dt * 45) {
          this.parts.push({ kind: 'ember', x: b.x + rand(-R, R) * 0.5, y: b.y + rand(-R, R) * 0.5,
            vx: -dx * sp * rand(0.1, 0.35) + nx * rand(-160, 160),
            vy: -dy * sp * rand(0.1, 0.35) + ny * rand(-160, 160) - 40,
            life: 0, max: rand(0.35, 0.8), size: rand(1, 2.2), grav: 200, drag: 0.3 });
        }
      }
      for (const p of this.parts) {
        p.life += dt;
        const d = Math.pow(p.drag ?? 0.1, dt);
        p.vx *= d; p.vy *= d;
        if (p.grav) p.vy += p.grav * dt;
        if (p.kind === 'flame') {
          p.vy -= 260 * dt;                                          // fire rises
          p.vx += Math.sin(this.time * 10 + p.seed) * 420 * dt;      // flicker / curl
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.grow) p.size = Math.max(0.5, p.size + p.grow * dt);
      }
      this.parts = this.parts.filter(p => p.life < p.max);
      for (const r of this.rings) r.life += dt;
      this.rings = this.rings.filter(r => r.life < r.max);
      for (const f of this.flashes) f.life += dt;
      this.flashes = this.flashes.filter(f => f.life < f.max);

      this.shake *= Math.pow(0.002, dt);
      this.shakeX = (Math.random() * 2 - 1) * this.shake;
      this.shakeY = (Math.random() * 2 - 1) * this.shake;
    }

    draw(ctx) {
      const R = this.radius;
      ctx.save();
      // 1) smoke underneath, normal blending
      for (const p of this.parts) {
        if (p.kind !== 'smoke') continue;
        const t = p.life / p.max;
        ctx.globalAlpha = 0.55 * Math.sin(Math.PI * t);
        ctx.drawImage(SMOKE, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      }
      // 2) everything bright is additive
      ctx.globalCompositeOperation = 'lighter';
      for (const b of this.balls) {                 // light cast on the world
        const fl = 1 + Math.sin(this.time * 30 + b.seed) * 0.06;
        ctx.globalAlpha = 0.35;
        const g = R * 9 * fl;
        ctx.drawImage(GLOW, b.x - g, b.y - g, g * 2, g * 2);
      }
      for (const p of this.parts) {
        if (p.kind !== 'flame') continue;
        const t = p.life / p.max;
        ctx.globalAlpha = (t < 0.1 ? t / 0.1 : 1 - t) * 0.5;
        const spr = FLAME[Math.min(STEPS - 1, (t * STEPS) | 0)];
        ctx.drawImage(spr, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      }
      for (const p of this.parts) {
        if (p.kind !== 'ember') continue;
        const t = p.life / p.max;
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = t < 0.4 ? '#fff3b0' : '#ffae4a';
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);   // streak along velocity
        ctx.stroke();
      }
      // 3) the head: a teardrop stretched along travel direction
      for (const b of this.balls) {
        const ang = Math.atan2(b.vy, b.vx);
        const fl = 1 + Math.sin(this.time * 40 + b.seed) * 0.08;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.9;
        ctx.globalAlpha = 0.7; ctx.drawImage(FLAME[9], -R * 3.6, -R * 2.1 * fl, R * 4.6, R * 4.2 * fl);   // hot sheath, trailing
        ctx.globalAlpha = 1;
        ctx.globalAlpha = 0.85; ctx.drawImage(CORE, -R * 1.0, -R * 1.0 * fl, R * 1.9, R * 2.0 * fl);          // white core
        ctx.restore();
      }
      // 4) impact flash + shockwave rings
      for (const f of this.flashes) {
        const t = f.life / f.max;
        ctx.globalAlpha = 1 - t;
        const s = f.size * (0.6 + t * 0.6);
        ctx.drawImage(CORE, f.x - s, f.y - s, s * 2, s * 2);
      }
      for (const r of this.rings) {
        if (r.life < 0) continue;
        const t = r.life / r.max, e = 1 - Math.pow(1 - t, 3);
        ctx.globalAlpha = (1 - t) * 0.6;
        ctx.strokeStyle = '#ff8a3a';
        ctx.lineWidth = 5 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r * e, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (typeof module !== 'undefined') module.exports = FireFX;
  else window.FireFX = FireFX;
})();
