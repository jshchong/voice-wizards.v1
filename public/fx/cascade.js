/*  CascadeFX — water-whip spell: twisting translucent water ribbons, a wobbling
 *  water orb, droplet spray, sparkles and a splash on impact. Canvas 2D.
 *
 *  Usage (same pattern as FireFX / PulseFX):
 *    const water = new CascadeFX();
 *    const w = water.spawn(x, y, vx, vy);
 *    water.update(dt);  water.draw(ctx);
 *    // on hit: water.splash(w.x, w.y); water.removeBolt(w);
 */
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);
  function soft(r, g, b, a0 = 0.8) {
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d');
    const grd = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, `rgba(${r},${g},${b},${a0})`);
    grd.addColorStop(0.5, `rgba(${r},${g},${b},${a0 * 0.3})`);
    grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grd; x.fillRect(0, 0, s, s);
    return c;
  }

  class CascadeFX {
    constructor(opts = {}) {
      this.radius = opts.radius ?? 30;
      this.ribbons = opts.ribbons ?? 2;
      this.trailLen = opts.trailLen ?? 34;      // history points kept per bolt
      this.bolts = []; this.drops = []; this.sparks = []; this.mist = []; this.rings = [];
      this.time = 0; this.shake = 0; this.shakeX = 0; this.shakeY = 0;
      this.GLOW = soft(70, 170, 255, 0.7);
      this.MIST = soft(200, 235, 255, 0.5);
    }

    spawn(x, y, vx, vy) {
      const b = { x, y, vx, vy, hist: [{ x, y }], seed: Math.random() * 10 };
      this.bolts.push(b);
      for (let i = 0; i < 12; i++) this._drop(x, y, vx * 0.2 + rand(-150, 150), vy * 0.2 + rand(-220, 60));
      return b;
    }
    removeBolt(b) {
      // let the ribbons keep flowing for a moment instead of vanishing
      b.dead = true; b.fade = 0.25;
    }

    splash(x, y, power = 1) {
      for (let i = 0; i < 55; i++) {
        const a = rand(-Math.PI, 0) + rand(-0.4, 0.4), s = rand(150, 650) * power;
        this._drop(x, y, Math.cos(a) * s, Math.sin(a) * s - 80);
      }
      for (let i = 0; i < 14; i++)
        this.mist.push({ x: x + rand(-30, 30), y: y + rand(-30, 30), vx: rand(-80, 80), vy: rand(-90, 10),
          life: 0, max: rand(0.5, 1.0), size: rand(30, 70) * power });
      for (let i = 0; i < 16; i++) this._spark(x + rand(-50, 50), y + rand(-60, 30));
      this.rings.push({ x, y, life: 0, max: 0.45, r: 120 * power });
      this.rings.push({ x, y, life: -0.08, max: 0.5, r: 80 * power });
      this.shake = Math.max(this.shake, 7 * power);
    }

    _drop(x, y, vx, vy) {
      this.drops.push({ x, y, vx, vy, life: 0, max: rand(0.5, 1.0), size: rand(2, 5) });
    }
    _spark(x, y) {
      this.sparks.push({ x, y, life: 0, max: rand(0.3, 0.7), size: rand(3, 7), rot: Math.random() * 6 });
    }

    update(dt) {
      this.time += dt;
      const R = this.radius;
      for (const b of this.bolts) {
        if (b.dead) { b.fade -= dt; b.hist.pop(); continue; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.hist.unshift({ x: b.x, y: b.y });
        if (b.hist.length > this.trailLen) b.hist.pop();
        // droplets flung off the whip
        if (Math.random() < dt * 30) {
          const h = b.hist[Math.min(b.hist.length - 1, (Math.random() * 10) | 0)];
          this._drop(h.x + rand(-R, R), h.y + rand(-R, R), b.vx * 0.15 + rand(-120, 120), rand(-200, 0));
        }
        if (Math.random() < dt * 22) {
          const h = b.hist[Math.min(b.hist.length - 1, (Math.random() * b.hist.length) | 0)];
          this._spark(h.x + rand(-R * 1.5, R * 1.5), h.y + rand(-R * 1.5, R * 1.5));
        }
      }
      this.bolts = this.bolts.filter(b => !b.dead || (b.fade > 0 && b.hist.length > 1));
      for (const d of this.drops) {
        d.life += dt; d.vy += 1300 * dt; d.vx *= Math.pow(0.5, dt);
        d.x += d.vx * dt; d.y += d.vy * dt;
      }
      this.drops = this.drops.filter(d => d.life < d.max);
      for (const s of this.sparks) s.life += dt;
      this.sparks = this.sparks.filter(s => s.life < s.max);
      for (const m of this.mist) { m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.size += 40 * dt; }
      this.mist = this.mist.filter(m => m.life < m.max);
      for (const r of this.rings) r.life += dt;
      this.rings = this.rings.filter(r => r.life < r.max);
      this.shake *= Math.pow(0.001, dt);
      this.shakeX = rand(-1, 1) * this.shake; this.shakeY = rand(-1, 1) * this.shake;
    }

    // build one ribbon's centreline from the bolt's history, swirling around it
    _ribbon(b, k) {
      const H = b.hist, n = H.length, R = this.radius, pts = [];
      for (let i = 0; i < n; i++) {
        const a = H[Math.max(0, i - 1)], c = H[Math.min(n - 1, i + 1)];
        let dx = a.x - c.x, dy = a.y - c.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        const u = i / (this.trailLen - 1);
        const amp = R * 2.1 * Math.sin(Math.PI * Math.min(1, u * 1.1));
        const off = amp * Math.sin(this.time * 7 + i * 0.22 + k * (Math.PI * 2 / this.ribbons) + b.seed);
        const w = R * 1.15 * Math.pow(1 - u, 0.7) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 2 + 0.25))) + 0.8;
        pts.push({ x: H[i].x - dy * off, y: H[i].y + dx * off, nx: -dy, ny: dx, w });
      }
      return pts;
    }

    draw(ctx) {
      const R = this.radius;
      ctx.save();
      // mist (soft, normal blend)
      for (const m of this.mist) {
        ctx.globalAlpha = 0.6 * (1 - m.life / m.max);
        ctx.drawImage(this.MIST, m.x - m.size, m.y - m.size, m.size * 2, m.size * 2);
      }
      for (const b of this.bolts) {
        const fadeA = b.dead ? Math.max(0, b.fade / 0.25) : 1;
        // underglow
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35 * fadeA;
        if (!b.dead) ctx.drawImage(this.GLOW, b.x - R * 5, b.y - R * 5, R * 10, R * 10);
        for (let k = 0; k < this.ribbons; k++) {
          const P = this._ribbon(b, k);
          if (P.length < 3) continue;
          // translucent water body
          ctx.globalCompositeOperation = 'source-over';
          const g = ctx.createLinearGradient(P[0].x, P[0].y, P[P.length - 1].x, P[P.length - 1].y);
          g.addColorStop(0, 'rgba(150,215,255,.75)');
          g.addColorStop(0.5, 'rgba(70,150,235,.5)');
          g.addColorStop(1, 'rgba(40,110,210,0)');
          ctx.fillStyle = g; ctx.globalAlpha = fadeA;
          ctx.beginPath();
          P.forEach((p, i) => i ? ctx.lineTo(p.x + p.nx * p.w / 2, p.y + p.ny * p.w / 2) : ctx.moveTo(p.x + p.nx * p.w / 2, p.y + p.ny * p.w / 2));
          for (let i = P.length - 1; i >= 0; i--) ctx.lineTo(P[i].x - P[i].nx * P[i].w / 2, P[i].y - P[i].ny * P[i].w / 2);
          ctx.closePath(); ctx.fill();
          // bright specular edge + inner core line
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          for (let i = 1; i < P.length; i++) {
            const u = i / P.length, a = P[i - 1], c = P[i];
            ctx.globalAlpha = (1 - u) * 0.9 * fadeA;
            ctx.strokeStyle = '#eafaff';
            ctx.lineWidth = 2.2 * (1 - u) + 0.4;
            ctx.beginPath();
            ctx.moveTo(a.x + a.nx * a.w * 0.42, a.y + a.ny * a.w * 0.42);
            ctx.lineTo(c.x + c.nx * c.w * 0.42, c.y + c.ny * c.w * 0.42);
            ctx.stroke();
            ctx.globalAlpha = (1 - u) * 0.35 * fadeA;
            ctx.strokeStyle = '#9fdcff';
            ctx.lineWidth = c.w * 0.3;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
          }
        }
        if (b.dead) continue;
        // water orb head: wobbling, stretched along travel, with a rim highlight
        const ang = Math.atan2(b.vy, b.vx), wob = Math.sin(this.time * 22 + b.seed) * 0.1;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); ctx.scale(1.25 + wob, 0.9 - wob);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        const og = ctx.createRadialGradient(-R * 0.25, -R * 0.2, R * 0.1, 0, 0, R);
        og.addColorStop(0, 'rgba(225,248,255,.95)'); og.addColorStop(0.55, 'rgba(110,190,255,.75)'); og.addColorStop(1, 'rgba(40,120,230,.35)');
        ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(235,252,255,.9)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, R * 0.82, -Math.PI * 0.85, -Math.PI * 0.2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-R * 0.3, -R * 0.4, R * 0.22, R * 0.11, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // droplets: small teardrops stretched along velocity
      ctx.globalCompositeOperation = 'source-over';
      for (const d of this.drops) {
        const t = d.life / d.max, sp = Math.hypot(d.vx, d.vy) || 1;
        ctx.globalAlpha = 1 - t;
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.atan2(d.vy, d.vx));
        const L = Math.min(4, 1 + sp / 300);
        ctx.fillStyle = 'rgba(130,205,255,.9)';
        ctx.beginPath(); ctx.ellipse(0, 0, d.size * L, d.size, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f2fbff';
        ctx.beginPath(); ctx.arc(d.size * L * 0.3, -d.size * 0.3, d.size * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // sparkles + splash rings (additive)
      ctx.globalCompositeOperation = 'lighter';
      for (const s of this.sparks) {
        const t = s.life / s.max, k = Math.sin(Math.PI * t), z = s.size * k;
        ctx.globalAlpha = k; ctx.fillStyle = '#ffffff';
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.moveTo(0, -z * 2); ctx.lineTo(z * 0.3, 0); ctx.lineTo(0, z * 2); ctx.lineTo(-z * 0.3, 0);
        ctx.moveTo(-z * 2, 0); ctx.lineTo(0, z * 0.3); ctx.lineTo(z * 2, 0); ctx.lineTo(0, -z * 0.3);
        ctx.fill(); ctx.restore();
      }
      for (const r of this.rings) {
        if (r.life < 0) continue;
        const t = r.life / r.max, e = 1 - Math.pow(1 - t, 3);
        ctx.globalAlpha = (1 - t) * 0.8;
        ctx.strokeStyle = '#bfeaff'; ctx.lineWidth = 4 * (1 - t) + 0.5;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * e, r.r * e * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }
  if (typeof module !== 'undefined') module.exports = CascadeFX;
  else window.CascadeFX = CascadeFX;
})();
