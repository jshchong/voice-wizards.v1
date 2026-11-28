/*  PulseFX — sharp energy-blade bolt (MOBA-style skillshot) for Canvas 2D.
 *
 *  Usage (same pattern as FireFX):
 *    const pulse = new PulseFX({ palette: 'violet' });   // or 'cyan'
 *    const bolt = pulse.spawn(x, y, vx, vy);
 *    pulse.update(dt);  pulse.draw(ctx);
 *    // on hit: pulse.burst(bolt.x, bolt.y); pulse.removeBolt(bolt);
 *    // optional camera shake: ctx.translate(pulse.shakeX, pulse.shakeY)
 */
(function () {
  const PALETTES = {
    violet: { mid: '214,190,255', edge: '135,85,255', glow: [150, 95, 255] },
    cyan:   { mid: '185,245,255', edge: '40,160,255', glow: [60, 170, 255] },
  };
  function glowSprite([r, g, b]) {
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d');
    const grd = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, `rgba(${r},${g},${b},.9)`);
    grd.addColorStop(0.4, `rgba(${r},${g},${b},.25)`);
    grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grd; x.fillRect(0, 0, s, s);
    return c;
  }
  const rand = (a, b) => a + Math.random() * (b - a);

  class PulseFX {
    constructor(opts = {}) {
      this.size = opts.size ?? 32;            // blade length unit
      this.setPalette(opts.palette ?? 'violet');
      this.bolts = []; this.parts = []; this.rays = []; this.rings = [];
      this.time = 0; this.shake = 0; this.shakeX = 0; this.shakeY = 0;
    }
    setPalette(p) { this.pal = typeof p === 'string' ? PALETTES[p] : p; this.glow = glowSprite(this.pal.glow); }

    spawn(x, y, vx, vy) {
      const b = { x, y, vx, vy, hist: [], seed: Math.random() * 100 };
      this.bolts.push(b);
      this._rays(x, y, 6, 50, 0.16, Math.atan2(vy, vx), 0.9);   // small cast flare, pointed forward
      return b;
    }
    removeBolt(b) { this.bolts = this.bolts.filter(o => o !== b); }

    burst(x, y, power = 1) {
      this._rays(x, y, 12, 130 * power, 0.28, 0, Math.PI * 2);
      this.rings.push({ x, y, life: 0, max: 0.3, r: 70 * power });
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, s = rand(180, 620) * power;
        this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: rand(0.25, 0.6),
          size: rand(3, 7), spin: rand(-12, 12), rot: Math.random() * 6 });
      }
      this.shake = Math.max(this.shake, 6 * power);
    }
    _rays(x, y, n, len, max, ang, spread) {
      for (let i = 0; i < n; i++) {
        const a = spread >= Math.PI * 2 ? (i / n) * Math.PI * 2 + rand(-0.2, 0.2) : ang + rand(-spread, spread) / 2;
        this.rays.push({ x, y, a, len: len * rand(0.6, 1.2), w: rand(2, 5), life: 0, max });
      }
    }

    update(dt) {
      this.time += dt;
      const S = this.size;
      for (const b of this.bolts) {
        b.hist.unshift({ x: b.x, y: b.y });
        if (b.hist.length > 5) b.hist.pop();
        b.x += b.vx * dt; b.y += b.vy * dt;
        const sp = Math.hypot(b.vx, b.vy) || 1, dx = b.vx / sp, dy = b.vy / sp, nx = -dy, ny = dx;
        // glints shed off the blade edges
        const n = Math.random() < dt * 70 ? 1 + (Math.random() < 0.4) : 0;
        for (let i = 0; i < n; i++) {
          const side = Math.random() < 0.5 ? -1 : 1, back = rand(0, 2.2) * S;
          this.parts.push({
            x: b.x - dx * back + nx * side * S * 0.35, y: b.y - dy * back + ny * side * S * 0.35,
            vx: -dx * sp * 0.08 + nx * side * rand(40, 140), vy: -dy * sp * 0.08 + ny * side * rand(40, 140),
            life: 0, max: rand(0.25, 0.5), size: rand(2, 4.5), spin: rand(-10, 10), rot: Math.random() * 6,
          });
        }
      }
      for (const p of this.parts) {
        p.life += dt;
        const d = Math.pow(0.05, dt); p.vx *= d; p.vy *= d;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      }
      this.parts = this.parts.filter(p => p.life < p.max);
      for (const r of this.rays) r.life += dt;
      this.rays = this.rays.filter(r => r.life < r.max);
      for (const r of this.rings) r.life += dt;
      this.rings = this.rings.filter(r => r.life < r.max);
      this.shake *= Math.pow(0.001, dt);
      this.shakeX = rand(-1, 1) * this.shake; this.shakeY = rand(-1, 1) * this.shake;
    }

    // leaf / arrowhead blade, travel direction = +x, slight crescent bend
    _blade(ctx, S, W) {
      ctx.beginPath();
      ctx.moveTo(S, 0);
      ctx.bezierCurveTo(S * 0.35, -W, -S * 1.1, -W * 0.9, -S * 2.6, -W * 0.35);
      ctx.bezierCurveTo(-S * 1.1, W * 0.45, S * 0.35, W * 0.95, S, 0);
      ctx.fill();
    }

    draw(ctx) {
      const S = this.size, { mid, edge } = this.pal;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of this.bolts) {
        const ang = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy);
        const fl = 1 + Math.sin(this.time * 45 + b.seed) * 0.07;
        const W = S * 0.55 * fl;
        // light cast on the world
        ctx.globalAlpha = 0.45;
        ctx.drawImage(this.glow, b.x - S * 5, b.y - S * 5, S * 10, S * 10);
        // motion smear: ghost blades at previous positions
        ctx.fillStyle = `rgb(${edge})`;
        b.hist.forEach((h, i) => {
          ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(ang);
          ctx.globalAlpha = 0.22 * (1 - i / b.hist.length);
          this._blade(ctx, S, W * 1.1); ctx.restore();
        });
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang);
        // long tapered streak
        const L = Math.min(260, sp * 0.18);
        let g = ctx.createLinearGradient(0, 0, -L - S * 2, 0);
        g.addColorStop(0, `rgba(${mid},.9)`); g.addColorStop(0.4, `rgba(${edge},.45)`); g.addColorStop(1, `rgba(${edge},0)`);
        ctx.globalAlpha = 1; ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, -W * 0.45); ctx.lineTo(-L - S * 2, 0); ctx.lineTo(0, W * 0.45); ctx.fill();
        g = ctx.createLinearGradient(0, 0, -L * 0.7, 0);
        g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, -W * 0.14); ctx.lineTo(-L * 0.7, 0); ctx.lineTo(0, W * 0.14); ctx.fill();
        // blade: soft outer halo -> coloured body -> white-hot core
        ctx.fillStyle = `rgba(${edge},.55)`; ctx.save(); ctx.scale(1.25, 1.6); this._blade(ctx, S, W); ctx.restore();
        ctx.fillStyle = `rgba(${mid},.95)`; this._blade(ctx, S, W);
        ctx.fillStyle = '#ffffff'; ctx.save(); ctx.translate(S * 0.15, 0); ctx.scale(0.8, 0.45); this._blade(ctx, S, W); ctx.restore();
        ctx.restore();
      }
      // glints: tiny 4-point stars
      for (const p of this.parts) {
        const t = p.life / p.max;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = t < 0.3 ? '#ffffff' : `rgb(${mid})`;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        const s = p.size * (1 - t * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -s * 2); ctx.lineTo(s * 0.35, 0); ctx.lineTo(0, s * 2); ctx.lineTo(-s * 0.35, 0);
        ctx.moveTo(-s * 1.2, 0); ctx.lineTo(0, s * 0.3); ctx.lineTo(s * 1.2, 0); ctx.lineTo(0, -s * 0.3);
        ctx.fill(); ctx.restore();
      }
      // light rays (cast flare + impact starburst)
      for (const r of this.rays) {
        const t = r.life / r.max, e = 1 - Math.pow(1 - t, 2), len = r.len * e;
        ctx.globalAlpha = 1 - t;
        const g = ctx.createLinearGradient(r.x, r.y, r.x + Math.cos(r.a) * len, r.y + Math.sin(r.a) * len);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, `rgba(${edge},0)`);
        ctx.fillStyle = g;
        const px = -Math.sin(r.a) * r.w, py = Math.cos(r.a) * r.w;
        ctx.beginPath();
        ctx.moveTo(r.x + px, r.y + py); ctx.lineTo(r.x + Math.cos(r.a) * len, r.y + Math.sin(r.a) * len);
        ctx.lineTo(r.x - px, r.y - py); ctx.fill();
      }
      for (const r of this.rings) {
        const t = r.life / r.max;
        ctx.globalAlpha = (1 - t) * 0.8;
        ctx.strokeStyle = `rgb(${mid})`; ctx.lineWidth = 3 * (1 - t) + 0.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1 - Math.pow(1 - t, 3)), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.drawImage(this.glow, r.x - 60 * (1 - t), r.y - 60 * (1 - t), 120 * (1 - t), 120 * (1 - t));
      }
      ctx.restore();
    }
  }
  if (typeof module !== 'undefined') module.exports = PulseFX;
  else window.PulseFX = PulseFX;
})();
