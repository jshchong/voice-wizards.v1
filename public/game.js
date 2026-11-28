import { parseText } from './commands.js';
import { VoiceController } from './voice.js';
import { InworldVoice } from './inworld-voice.js';
import { Calibrator } from './calibrate.js';
import { SpellFX } from './fx/spellfx.js';
import { paintWizard, drawShield, drawNameTag } from './fx/wizards.js';
import * as HUD from './fx/hud.js';
import {
  PLATFORMS, LANES, SPAWN, VOID,
  paintBackground, paintStage, drawAnimatedBack, drawAnimatedFront,
} from './stage.js';

// =====================================================================
// Config
// =====================================================================
const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const PHYS = { gravity: 2300, maxFall: 1150 };
const FIGHTER_W = 40, STAND_H = 84;
const SOLID_DEPTH = 40;          // thickness of solid platforms for side collision
const MAX_HP = 100;
const MAX_MANA = 100;
const MANA_REGEN = 8;            // mana per second
const QUEUE_TTL = 1500;          // ms a buffered command stays valid
const LANE_REACH = 112;          // how far above a lane's floor a one-lane spell reaches
const TELEPORT_CD = 0.3;

const byId = (id) => PLATFORMS.find((p) => p.id === id);
// Each side has three ledges: low (lane 0), high (lane 1), top (lane 2).
const SPOTS = {
  left: { 0: byId('L-low'), 1: byId('L-high'), 2: byId('L-top') },
  right: { 0: byId('R-low'), 1: byId('R-high'), 2: byId('R-top') },
};
/** Where a wizard appears after teleporting onto a ledge. */
function spotFor(side, lane) {
  const p = SPOTS[side][lane];
  return { p, x: p.x + p.w / 2 };
}

// Spell book. Incantations get longer as spells get stronger.
const SPELLS = {
  pulse: {
    name: 'Pulse', incant: 'Pulse', cost: 15, dmg: 7.5, speed: 980, cast: 0.1, recover: 0.12, cd: 0.25,
    kb: 140, hitstun: 0.15, halfW: 13, color: '#c9a8ff',
  },
  fireball: {
    name: 'Fireball', incant: 'Pyrokinesis', cost: 40, dmg: 30, speed: 430, cast: 0.35, recover: 0.2, cd: 0.9,
    kb: 420, hitstun: 0.45, halfW: 46, color: '#ff8a3d',
  },
  cascade: {
    name: 'Cascade', incant: 'Cascade', cost: 35, dmg: 15, speed: 540, cast: 0.28, recover: 0.18, cd: 0.8,
    kb: 240, hitstun: 0.3, homing: 3.4, r: 17, life: 3.2, color: '#4fc3ff',
  },
};
// Shield: absorbs the next `absorb` damage taken within `dur` seconds; cooldown starts when it ends.
const BARRIER = { incant: 'Shield', color: '#7fe8ff', cost: 20, dur: 2.0, absorb: 30, cd: 2.0 };
// Which projectile wins when two enemy spells collide (same kind = both vanish).
const BEATS = { cascade: ['fireball', 'pulse'], fireball: ['pulse'], pulse: [] };
const EMPOWER = 1.5;
const FAMILIAR = { dur: 6, rate: 4, wave: 0.9 };
// Mana crystal (from the mana rune): every spell costs `discount` less for `dur` seconds.
const CRYSTAL = { discount: 10, dur: 10 };
/** Damage / HP numbers can be fractional (Pulse does 7.5): show at most 2 decimals. */
const fmtNum = (n) => String(Math.round(n * 100) / 100);

// Objective: a rune floats in the middle of the void in one lane. Spells that hit it are
// spent on it; whoever lands the last hit gets its power-up.
const RUNE = { first: 6, every: 12, life: 18, arm: 0.8, hp: 35, r: 26 };
const RUNE_TYPES = {
  mana:  { label: 'MANA CRYSTAL', color: '#5aa9ff', text: `Spells cost ${CRYSTAL.discount} less for ${CRYSTAL.dur}s` },
  heal:  { label: 'HEALING RUNE', color: '#5ef09a', text: '+15 HP' },
  power: { label: 'POWER RUNE',   color: '#ffd23f', text: 'Next spell +50% damage' },
};

// CPU difficulty tiers.
const DIFFICULTY = {
  novice: {
    name: 'NOVICE', spells: ['pulse'], react: [0.9, 1.5],
    dodge: 0, barrier: 0, counter: 0, objective: 0, reserve: 0, hoard: 0, laneChase: 0.2, maxLane: 1, recover: 0.6,
  },
  warlock: {
    name: 'WARLOCK', spells: ['pulse', 'fireball'], react: [0.5, 0.9],
    dodge: 0.3, barrier: 0.35, counter: 0, objective: 0.45, reserve: 0, hoard: 0.45, laneChase: 0.35, maxLane: 2, recover: 0.9,
  },
  grandmaster: {
    name: 'GRANDMASTER', spells: ['pulse', 'fireball', 'cascade'], react: [0.2, 0.4],
    dodge: 0.85, barrier: 0.9, counter: 0.9, objective: 0.9, reserve: 20, hoard: 0.35, laneChase: 0.5, maxLane: 2, recover: 1,
  },
};

// =====================================================================
// Helpers
// =====================================================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const rand = (a, b) => a + Math.random() * (b - a);

function laneOf(y) {
  let best = 0;
  for (let i = 1; i < LANES.length; i++) if (Math.abs(LANES[i].y - y) < Math.abs(LANES[best].y - y)) best = i;
  return best;
}
const laneTop = (i) => LANES[i].y - LANE_REACH;
const laneBottom = (i) => LANES[i].y + 6;
const LANE_ORDER = LANES.map((_, i) => i).sort((a, b) => LANES[a].y - LANES[b].y); // top → bottom
/** Two adjacent lanes a fireball covers: the caster's lane and the one below it (or above, from the bottom). */
function fireLanes(lane) {
  const i = LANE_ORDER.indexOf(lane);
  return i < LANE_ORDER.length - 1 ? [LANE_ORDER[i], LANE_ORDER[i + 1]] : [LANE_ORDER[i - 1], LANE_ORDER[i]];
}

// =====================================================================
// Fighter (wizard)
// =====================================================================
class Fighter {
  constructor(name, palette, index) {
    this.name = name;
    this.pal = palette;
    this.index = index;
    this.reset();
  }

  get spawn() { return SPAWN[this.index]; }
  get side() { return this.spawn.facing > 0 ? 'left' : 'right'; }

  reset() {
    this.x = this.spawn.x; this.y = this.spawn.y;
    this.prevY = this.y;
    this.vx = 0; this.vy = 0;
    this.facing = this.spawn.facing;
    this.hp = MAX_HP;
    this.crystalT = 0;
    this.mana = MAX_MANA;
    this.onGround = true; this.ground = SPOTS[this.side][0];
    this.cast = null;
    this.cds = { pulse: 0, fireball: 0, cascade: 0 };
    this.barrierT = 0; this.barrierCD = 0; this.shieldHp = 0;
    this.teleCD = 0; this.blinkT = 0;
    this.invulnT = 0; this.hitstun = 0; this.flash = 0;
    this.empowered = false;
    this.queue = [];
    this.anim = 0;
    this.lastSpell = null;
  }

  get h() { return STAND_H; }
  /** Mana cost of a spell for this wizard right now (the mana crystal knocks 10 off). */
  cost(base) { return Math.max(0, base - (this.crystalT > 0 ? CRYSTAL.discount : 0)); }
  /** Platform level: 0 low, 1 high, 2 centre; -1 when falling below the stage. */
  get level() {
    if (this.onGround && this.ground) return this.ground.lane;
    if (this.y > LANES[0].y + 20) return -1;
    return laneOf(this.y);
  }
  get lane() { return laneOf(this.y); }
  hurtbox() { return { x: this.x - FIGHTER_W / 2, y: this.y - this.h, w: FIGHTER_W, h: this.h }; }

  enqueue(actions) {
    const t = performance.now();
    for (const a of actions) this.queue.push({ ...a, t });
  }

  teleport(dir, game) {
    const from = this.level;
    const to = clamp(from + dir, 0, 2);
    if (to === from) return dir > 0 ? 'already at the top' : 'already at the bottom';
    const { p, x } = spotFor(this.side, to);
    game.dust(this.x, this.y, this.pal.glow);
    this.x = x; this.y = p.y; this.prevY = p.y;
    this.vx = 0; this.vy = 0;
    this.onGround = true; this.ground = p;
    this.teleCD = TELEPORT_CD;
    this.blinkT = 0.18;
    game.dust(this.x, this.y, this.pal.glow);
    return 'done';
  }

  // Returns 'done', 'wait' (keep buffered), or a string explaining why it was dropped.
  exec(a, game) {
    const locked = this.hitstun > 0 || !!this.cast;
    switch (a.type) {
      case 'up':
      case 'down':
        // Falling into the void? "up" always works, even while reeling from a hit.
        if (this.teleCD > 0 || (locked && !(a.type === 'up' && this.level === -1))) return 'wait';
        if (this.cast && !this.cast.released) this.cast = null;
        return this.teleport(a.type === 'up' ? 1 : -1, game);
      case 'barrier':
        if (this.barrierT > 0) return 'shield already up';
        if (this.barrierCD > 0) return `shield cooldown ${this.barrierCD.toFixed(1)}s`;
        if (this.mana < this.cost(BARRIER.cost)) return `not enough mana for shield (${Math.floor(this.mana)})`;
        if (this.hitstun > 0) return 'wait';
        if (this.cast && !this.cast.released) this.cast = null; // shield cancels an unreleased spell
        this.mana -= this.cost(BARRIER.cost);
        this.barrierT = BARRIER.dur;
        this.shieldHp = BARRIER.absorb;
        game.chant(this, BARRIER.incant, BARRIER.color);
        return 'done';
      case 'pulse':
      case 'fireball':
      case 'cascade': {
        const s = SPELLS[a.type];
        if (this.mana < this.cost(s.cost)) return `not enough mana for ${s.incant.toLowerCase()} (${Math.floor(this.mana)}/${this.cost(s.cost)})`;
        if (locked || this.cds[a.type] > 0) return 'wait';
        this.cast = { key: a.type, spell: s, t: 0, released: false };
        this.lastSpell = a.type;
        game.chant(this, s.incant, s.color);
        return 'done';
      }
      default:
        return 'done';
    }
  }

  processQueue(game) {
    const now = performance.now();
    while (this.queue.length) {
      const a = this.queue[0];
      if (now - a.t > QUEUE_TTL) { this.queue.shift(); game.note(this, `${a.type} expired`); continue; }
      const r = this.exec(a, game);
      if (r === 'wait') break;
      this.queue.shift();
      if (r !== 'done') game.note(this, r);
    }
  }

  update(dt, game, frozen) {
    this.prevY = this.y;
    this.anim += dt;
    this.mana = Math.min(MAX_MANA, this.mana + MANA_REGEN * dt);
    this.crystalT = Math.max(0, this.crystalT - dt);
    for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - dt);
    this.barrierCD = Math.max(0, this.barrierCD - dt);
    this.teleCD = Math.max(0, this.teleCD - dt);
    this.blinkT = Math.max(0, this.blinkT - dt);
    this.invulnT = Math.max(0, this.invulnT - dt);
    this.flash = Math.max(0, this.flash - dt);
    if (this.hitstun > 0) this.hitstun -= dt;
    if (this.barrierT > 0) {
      this.barrierT -= dt;
      if (this.barrierT <= 0) { this.barrierT = 0; this.shieldHp = 0; this.barrierCD = BARRIER.cd; }
    }

    if (this.cast) {
      const c = this.cast, s = c.spell;
      c.t += dt;
      if (!c.released && c.t >= s.cast) {
        c.released = true;
        if (this.mana >= this.cost(s.cost)) {
          this.mana -= this.cost(s.cost);
          this.cds[c.key] = s.cd;
          game.spawnSpell(this, c.key);
        } else {
          game.note(this, `${s.incant.toLowerCase()} fizzled (no mana)`);
        }
      }
      if (c.t >= s.cast + s.recover) this.cast = null;
    }

    const foe = game.opponentOf(this);
    if (foe) this.facing = Math.sign(foe.x - this.x) || this.facing;
    if (!frozen) this.processQueue(game);

    // No walking: wizards only slide from knockback.
    this.vx = approach(this.vx, 0, (this.onGround ? 1400 : 300) * dt);
    this.vy = Math.min(this.vy + PHYS.gravity * dt, PHYS.maxFall);
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Each wizard keeps to their own half of the arena.
    const hw = FIGHTER_W / 2;
    const [minX, maxX] = this.side === 'left' ? [hw, W / 2 - hw] : [W / 2 + hw, W - hw];
    if (this.x < minX || this.x > maxX) { this.x = clamp(this.x, minX, maxX); this.vx = 0; }

    game.collide(this);
  }
}

// =====================================================================
// CPU opponent
// =====================================================================
class CpuBrain {
  constructor(me, foe) { this.me = me; this.foe = foe; this.t = 1; this.level = 'warlock'; this.plans = new WeakMap(); }
  get p() { return DIFFICULTY[this.level]; }

  climbTo(target) {
    const me = this.me;
    const n = target - me.level;
    if (n !== 0) me.enqueue(Array.from({ length: Math.abs(n) }, () => ({ type: n > 0 ? 'up' : 'down' })));
  }

  update(dt, game) {
    const me = this.me, foe = this.foe, p = this.p;
    this.t -= dt;
    if (this.t > 0 || me.queue.length || me.cast) return;
    this.t = rand(...p.react);

    // Knocked off a ledge with nothing underneath? Teleport back up.
    const floorBelow = PLATFORMS.some((pl) => me.x > pl.x - 4 && me.x < pl.x + pl.w + 4 && pl.y >= me.y - 1);
    if (me.level === -1 || (!me.onGround && me.vy > 0 && !floorBelow)) {
      if (Math.random() < p.recover) me.enqueue([{ type: 'up' }]);
      this.t = 0.15;
      return;
    }
    if (!me.onGround) return;

    const spare = me.mana - p.reserve;
    const canShield = p.barrier > 0 && me.barrierCD <= 0 && me.barrierT <= 0 && me.mana >= me.cost(BARRIER.cost);
    // What an already-raised shield can still soak.
    const guard = me.barrierT > 0 ? me.shieldHp : 0;

    // Defence against incoming spells. A shield now soaks 30 damage over 2 s, so it answers
    // anything (a full Pyrokinesis included) as long as it goes up shortly before impact.
    const threats = [];
    for (const s of game.projectiles) {
      if (s.owner === me) continue;
      const coming = Math.sign(me.x - s.x) === Math.sign(s.vx) || s.kind === 'cascade';
      if (!coming) continue;
      const dist = Math.abs(s.x - me.x);
      const hits = s.kind === 'fireball' ? dist < 700 && s.lanes.includes(me.lane)
        : s.kind === 'cascade' ? dist < 320
        : dist < 460 && s.lane === me.lane;
      if (hits) threats.push({ s, dist, eta: dist / SPELLS[s.kind].speed, dmg: SPELLS[s.kind].dmg * s.mult });
    }
    const incoming = threats.reduce((n, t) => n + t.dmg, 0);
    if (threats.length && incoming > guard) {
      const fire = threats.find((t) => t.s.kind === 'fireball');
      // Raise the shield late enough that it is still up when the spell lands.
      const shieldSoon = canShield && Math.min(...threats.map((t) => t.eta)) < BARRIER.dur * 0.6;
      if (fire) {
        // Decide once per fireball: extinguish it with Cascade (Grandmaster's first choice when
        // it can afford 35), otherwise shield it, otherwise step out of its lanes.
        const canCounter = p.spells.includes('cascade') && me.mana >= me.cost(SPELLS.cascade.cost) && me.cds.cascade <= 0;
        let plan = this.plans.get(fire.s);
        if (!plan) {
          plan = canCounter && Math.random() < p.counter ? 'counter'
            : canShield && Math.random() < p.barrier ? 'shield'
            : Math.random() < p.dodge ? 'dodge' : 'none';
          this.plans.set(fire.s, plan);
        }
        if (plan === 'counter' && !canCounter) plan = canShield ? 'shield' : 'dodge';
        if (plan === 'shield' && !canShield) plan = 'dodge';
        if (plan === 'counter') { me.enqueue([{ type: 'cascade' }]); return; }
        if (plan === 'shield') {
          if (shieldSoon) me.enqueue([{ type: 'barrier' }]);
          else this.t = 0.08; // hold the shield until the fireball is close
          return;
        }
        if (plan === 'dodge') {
          const safe = [0, 1, 2].filter((l) => l <= p.maxLane && !fire.s.lanes.includes(l));
          if (safe.length) { this.climbTo(safe[0]); return; }
        }
      } else if (threats.some((t) => t.s.kind === 'cascade')) {
        if (shieldSoon && Math.random() < p.barrier) { me.enqueue([{ type: 'barrier' }]); return; }
      } else {
        // Pulses only: 20 mana to stop 5 damage is poor value unless a volley is coming.
        if (shieldSoon && incoming >= 10 && Math.random() < p.barrier * 0.5) { me.enqueue([{ type: 'barrier' }]); return; }
        if (Math.random() < p.dodge) { me.enqueue([{ type: me.level >= 1 ? 'down' : 'up' }]); return; }
      }
    }

    const has = (k) => p.spells.includes(k) && me.cds[k] <= 0 && spare >= me.cost(SPELLS[k].cost);

    // Objective: chip the rune and try to land the last hit.
    const rune = game.rune;
    if (rune && rune.age > RUNE.arm && rune.lane <= p.maxLane && Math.random() < p.objective) {
      const mult = me.empowered ? EMPOWER : 1;
      // Pyrokinesis (30 dmg for 40 mana) is the efficient finisher; Pulse (5 for 15) only chips
      // the rune down into fireball range or takes the last sliver.
      const finisher = rune.hp > SPELLS.pulse.dmg * mult && rune.hp <= SPELLS.fireball.dmg * mult;
      if (finisher && has('fireball') && fireLanes(me.lane).includes(rune.lane)) { me.enqueue([{ type: 'fireball' }]); return; }
      // Mana-managing tiers wait for fireball mana instead of pouring pulses into a finisher-range rune.
      const waitForFire = finisher && p.reserve > 0 && p.spells.includes('fireball') && rune.age < RUNE.life - 3;
      if (me.lane === rune.lane && has('pulse') && !waitForFire) { me.enqueue([{ type: 'pulse' }]); return; }
      if (waitForFire && fireLanes(me.lane).includes(rune.lane)) return; // bank mana for the finisher
      if (me.lane !== rune.lane && !(finisher && fireLanes(me.lane).includes(rune.lane))) { this.climbTo(rune.lane); return; }
    }

    // Offence.
    const sameLane = me.lane === foe.lane;
    const foeInFire = fireLanes(me.lane).includes(foe.lane);
    // Mana-managing tiers don't throw big spells into a fresh shield.
    const foeShielded = p.reserve > 0 && foe.barrierT > 0.4 && foe.shieldHp > 0;
    if (me.empowered && has('fireball') && foeInFire && !foeShielded) { me.enqueue([{ type: 'fireball' }]); return; }
    // has() already keeps the Grandmaster's reserve (enough for a Shield) after paying 40.
    if (has('fireball') && foeInFire && !foeShielded && Math.random() < 0.35) { me.enqueue([{ type: 'fireball' }]); return; }
    if (has('cascade') && !foeShielded && Math.random() < 0.25) { me.enqueue([{ type: 'cascade' }]); return; }
    // Fireball users sometimes hold their pulses to bank the 40 mana a Pyrokinesis needs.
    const hoard = p.spells.includes('fireball') && spare < me.cost(SPELLS.fireball.cost) && Math.random() < p.hoard;
    if (sameLane && has('pulse') && !hoard) { me.enqueue([{ type: 'pulse' }]); return; }
    if (!sameLane && foe.level >= 0 && Math.random() < p.laneChase) {
      this.climbTo(Math.min(foe.level, p.maxLane)); return;
    }
    if (has('pulse') && !hoard && Math.random() < 0.3) me.enqueue([{ type: 'pulse' }]); // speculative shot
  }
}

// =====================================================================
// Game
// =====================================================================
class Game {
  constructor() {
    this.p1 = new Fighter('YOU', { robe: '#2f5fd0', dark: '#1a3478', trim: '#ffd23f', skin: '#ffd9b0', hat: '#24479e', staff: '#8a5a2b', glow: 'rgba(130,200,255,0.7)' }, 0);
    this.p2 = new Fighter('WARLOCK', { robe: '#b8323a', dark: '#6a1820', trim: '#f2f2f2', skin: '#f1c9a0', hat: '#8e2230', staff: '#5e3b1f', glow: 'rgba(255,140,190,0.7)' }, 1);
    this.fighters = [this.p1, this.p2];
    this.brain = new CpuBrain(this.p2, this.p1);
    this.mode = 'warlock';
    this.cpuVoice = false;
    this.onNote = () => {};
    this.restart();
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'dummy') this.brain.level = mode;
    this.p2.name = mode === 'dummy' ? 'DUMMY' : DIFFICULTY[mode].name;
    this.p2.queue.length = 0;
  }

  opponentOf(f) { return f === this.p1 ? this.p2 : this.p1; }

  restart() {
    for (const f of this.fighters) f.reset();
    this.projectiles = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.chants = [];
    this.rune = null;
    this.runeTimer = RUNE.first;
    this.familiar = null;
    this.secretUsed = false;
    this.shake = 0;
    this.timeScale = 1;
    this.state = 'countdown';
    this.stateT = 0;
    this.winner = null;
  }

  /** Show an incantation in glowing letters above a wizard (and let the CPU say it aloud). */
  chant(f, text, color) {
    this.chants = this.chants.filter((c) => c.f !== f);
    this.chants.push({ f, text, color, life: 1.1, max: 1.1 });
    if (f === this.p2 && this.cpuVoice) speak(text);
  }

  /** Live chant bubble for typed text (updates as the player types). */
  typedChant(f, text, life = 1.2) {
    this.chants = this.chants.filter((c) => c.f !== f);
    this.chants.push({ f, text, color: '#ffb36b', life, max: life, typed: true });
  }

  note(f, msg) { if (f === this.p1) this.onNote(msg); }

  handleActions(actions) {
    const rest = [];
    for (const a of actions) {
      if (a.type === 'restart') { if (this.state === 'over') this.restart(); }
      else rest.push(a);
    }
    if (rest.length) this.p1.enqueue(rest);
  }

  // ----- physics -----
  collide(f) {
    f.onGround = false;
    const hw = FIGHTER_W / 2;
    const left = f.x - hw, right = f.x + hw;
    for (const p of PLATFORMS) {
      if (right <= p.x || left >= p.x + p.w) continue;
      if (p.solid) {
        if (f.y > p.y && f.y - f.h < p.y + SOLID_DEPTH) {
          if (f.prevY <= p.y + 1 && f.vy >= 0) { this.land(f, p); break; }
          if (f.prevY - f.h >= p.y + SOLID_DEPTH - 2 && f.vy < 0) { f.y = p.y + SOLID_DEPTH + f.h; f.vy = 0; }
          else { f.x = f.x < p.x + p.w / 2 ? p.x - hw : p.x + p.w + hw; f.vx = 0; }
        }
      } else if (f.vy >= 0 && f.prevY <= p.y + 1 && f.y >= p.y) {
        this.land(f, p);
        break;
      }
    }
    if (!f.onGround) f.ground = null;
  }

  land(f, p) {
    if (f.vy > 500) this.dust(f.x, p.y, null, 6);
    f.y = p.y; f.vy = 0;
    f.onGround = true; f.ground = p;
  }

  // ----- spells -----
  spawnSpell(f, kind, opts = {}) {
    const s = SPELLS[kind];
    const dir = f.facing;
    const mult = !opts.summoned && f.empowered ? EMPOWER : 1;
    if (!opts.summoned) f.empowered = false;
    const base = { kind, owner: f, x: opts.x ?? f.x + dir * 34, vx: dir * s.speed, vy: 0, age: 0, mult };
    if (kind === 'pulse') {
      const lane = f.lane;
      this.projectiles.push({ ...base, lane, lanes: [lane], top: laneTop(lane), bottom: laneBottom(lane) });
    } else if (kind === 'fireball') {
      const lanes = opts.lanes || fireLanes(f.lane);
      const top = Math.min(...lanes.map(laneTop));
      const bottom = Math.max(...lanes.map(laneBottom));
      this.projectiles.push({ ...base, lanes, top, bottom });
    } else if (kind === 'cascade') {
      this.projectiles.push({ ...base, y: f.y - 58, life: s.life });
    }
    if (!opts.summoned) this.shake = Math.max(this.shake, kind === 'fireball' ? 5 : 1);
  }

  spellBox(p) {
    const s = SPELLS[p.kind];
    if (p.kind === 'cascade') return { x: p.x - s.r, y: p.y - s.r, w: s.r * 2, h: s.r * 2 };
    return { x: p.x - s.halfW, y: p.top, w: s.halfW * 2, h: p.bottom - p.top };
  }

  hit(target, dir, s, mult, x, y) {
    const raw = s.dmg * mult;
    let dmg = raw;
    // An active shield soaks damage first; it breaks once its pool is spent.
    if (target.barrierT > 0 && target.shieldHp > 0) {
      const soaked = Math.min(target.shieldHp, dmg);
      target.shieldHp -= soaked;
      dmg -= soaked;
      if (target.shieldHp <= 0) { target.shieldHp = 0; target.barrierT = 0; target.barrierCD = BARRIER.cd; }
      if (dmg <= 0) {
        this.popups.push({ x: target.x, y: target.y - 120, text: 'ABSORBED', life: 0.7, color: BARRIER.color });
        this.sparks(x, y, BARRIER.color, 14, dir);
        return;
      }
      this.popups.push({ x: target.x, y: target.y - 140, text: 'SHIELD BROKEN', life: 0.8, color: BARRIER.color });
    }
    // Overflow through a shield reacts in proportion to the damage that got through.
    const react = Math.max(0.35, dmg / raw);
    target.hp = Math.max(0, target.hp - dmg);
    target.vx = dir * s.kb * mult * react;
    target.vy = -s.kb * 0.6 * react;
    target.onGround = false; target.ground = null;
    target.hitstun = s.hitstun * react;
    target.cast = null;
    target.flash = 0.15;
    const big = dmg >= 20;
    this.shake = big ? 14 : 5;
    this.popups.push({ x: target.x, y: target.y - 110, text: `-${fmtNum(dmg)}`, life: 0.9, color: mult > 1 ? '#ffd23f' : big ? '#ff6a3d' : '#fff' });
    this.sparks(x, y, s.color, big ? 24 : 10, dir);
    if (target.hp <= 0) this.ko(target);
  }

  ko(loser) {
    if (this.state === 'over') return;
    this.state = 'over';
    this.stateT = 0;
    this.winner = this.opponentOf(loser);
    this.timeScale = 0.3;
    this.shake = 20;
    loser.vy = -600;
  }

  /** Teleport / landing dust: a quick puff of grit plus a few arcane sparkles. */
  dust(x, y, glow, n = 16) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + rand(-18, 18), y: y - rand(0, 10), vx: rand(-140, 140), vy: rand(-110, -10),
        life: rand(0.3, 0.55), max: 0.55, size: rand(4, 8), grow: rand(14, 30), g: 120, drag: 3,
        color: Math.random() < 0.5 ? 'rgba(196,180,160,0.75)' : 'rgba(150,138,128,0.7)',
      });
    }
    if (glow) {
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: x + rand(-14, 14), y: y - rand(10, 70), vx: rand(-40, 40), vy: rand(-90, -30),
          life: rand(0.25, 0.45), max: 0.45, size: rand(1.5, 3), g: 0, color: glow,
        });
      }
      this.rings.push({ x, y, life: 0.25, max: 0.25 });
    }
  }

  sparks(x, y, color, n, dir = 0) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y, vx: rand(-240, 240) + dir * 140, vy: rand(-300, 120),
        life: rand(0.25, 0.5), max: 0.5, size: rand(2, 5), color,
      });
    }
  }

  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      const s = SPELLS[p.kind];
      p.age += dt;
      if (p.kind === 'cascade') {
        const foe = this.opponentOf(p.owner);
        const want = Math.atan2(foe.y - 44 - p.y, foe.x - p.x);
        let ang = Math.atan2(p.vy, p.vx);
        let diff = want - ang;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ang += clamp(diff, -s.homing * dt, s.homing * dt);
        p.vx = Math.cos(ang) * s.speed; p.vy = Math.sin(ang) * s.speed;
        p.y += p.vy * dt;
        p.life -= dt;
      }
      p.x += p.vx * dt;
      // Trails / flames are drawn by the SpellFX layer (fx/spellfx.js).
    }

    const ps = this.projectiles;
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        if (a.dead || b.dead || a.owner === b.owner) continue;
        if (!overlap(this.spellBox(a), this.spellBox(b))) continue;
        const cx = (a.x + b.x) / 2, cy = a.kind === 'cascade' ? a.y : b.kind === 'cascade' ? b.y : (a.top + a.bottom) / 2;
        if (a.kind === b.kind) { a.dead = b.dead = true; this.sparks(cx, cy, SPELLS[a.kind].color, 14); }
        else if (BEATS[a.kind].includes(b.kind)) this.counter(a, b, cx, cy);
        else if (BEATS[b.kind].includes(a.kind)) this.counter(b, a, cx, cy);
      }
    }

    // Spell vs rune: the spell is spent on it.
    const rune = this.rune;
    if (rune && rune.age > RUNE.arm) {
      const rb = { x: rune.x - RUNE.r, y: rune.y - RUNE.r, w: RUNE.r * 2, h: RUNE.r * 2 };
      for (const p of ps) {
        if (p.dead || !this.rune || !overlap(this.spellBox(p), rb)) continue;
        p.dead = true;
        const dmg = SPELLS[p.kind].dmg * p.mult;
        rune.hp = Math.max(0, rune.hp - dmg);
        rune.flash = 0.12;
        this.sparks(rune.x, rune.y, SPELLS[p.kind].color, 10, Math.sign(p.vx));
        this.popups.push({ x: rune.x, y: rune.y - 40, text: `-${fmtNum(dmg)}`, life: 0.6, color: '#fff' });
        if (rune.hp <= 0) this.claimRune(p.owner);
      }
    }

    for (const p of ps) {
      if (p.dead) continue;
      const s = SPELLS[p.kind];
      const box = this.spellBox(p);
      for (const t of this.fighters) {
        if (t === p.owner || t.invulnT > 0 || t.hp <= 0) continue;
        if (!overlap(box, t.hurtbox())) continue;
        p.dead = true; // the spell is spent either way; Game.hit drains any shield first
        this.hit(t, Math.sign(p.vx) || 1, s, p.mult, t.x, t.y - 44);
        break;
      }
    }

    this.projectiles = ps.filter((p) => !p.dead && p.x > -200 && p.x < W + 200 && (p.life === undefined || p.life > 0));
  }

  counter(winner, loser, x, y) {
    loser.dead = true;
    if (winner.kind === 'cascade' && loser.kind === 'fireball') {
      this.popups.push({ x, y: y - 40, text: 'EXTINGUISHED!', life: 1, color: '#bdeeff' });
      for (let i = 0; i < 26; i++) {
        this.particles.push({
          x: x + rand(-30, 30), y: rand(loser.top, loser.bottom), vx: rand(-60, 60), vy: rand(-160, -40),
          life: rand(0.5, 0.9), max: 0.9, size: rand(6, 14), color: 'rgba(230,240,250,0.6)',
        });
      }
      this.shake = 6;
    } else {
      this.sparks(x, y, SPELLS[loser.kind].color, 10);
    }
  }

  // ----- objective rune -----
  updateRune(dt) {
    if (this.state !== 'play') return;
    if (!this.rune) {
      this.runeTimer -= dt;
      if (this.runeTimer <= 0) {
        const types = Object.keys(RUNE_TYPES);
        const lane = Math.floor(Math.random() * LANES.length);
        this.rune = {
          type: types[Math.floor(Math.random() * types.length)], lane, age: 0, flash: 0,
          x: W / 2, y: LANES[lane].y - 50, hp: RUNE.hp,
        };
        this.runeTimer = RUNE.every;
        const t = RUNE_TYPES[this.rune.type];
        this.popups.push({ x: W / 2, y: this.rune.y - 52, text: `${t.label} APPEARS`, life: 1.3, color: t.color });
      }
      return;
    }
    const r = this.rune;
    r.age += dt;
    r.flash = Math.max(0, r.flash - dt);
    if (r.age > RUNE.life) { this.sparks(r.x, r.y, '#ffffff', 10); this.rune = null; }
  }

  claimRune(f) {
    const r = this.rune;
    const t = RUNE_TYPES[r.type];
    if (r.type === 'mana') f.crystalT = CRYSTAL.dur;
    else if (r.type === 'heal') f.hp = Math.min(MAX_HP, f.hp + 15);
    else if (r.type === 'power') f.empowered = true;
    this.popups.push({ x: f.x, y: f.y - 130, text: t.text, life: 1.3, color: t.color });
    this.popups.push({ x: r.x, y: r.y - 30, text: f === this.p1 ? 'YOU TAKE THE RUNE' : `${f.name} TAKES THE RUNE`, life: 1.2, color: t.color });
    this.sparks(r.x, r.y, t.color, 30);
    this.rings.push({ x: r.x, y: r.y + 20, life: 0.4, max: 0.4, color: t.color });
    this.note(f, `last hit: ${t.label.toLowerCase()}`);
    this.rune = null;
  }

  // ----- secret -----
  castSecret(f, text) {
    if (this.secretUsed || this.state !== 'play') return false;
    this.secretUsed = true;
    this.typedChant(f, text, 1.4);
    const x = clamp(f.x - f.facing * 78, 60, W - 60), y = f.y - 150;
    this.familiar = { owner: f, t: 0, fireT: 0.35, shots: 0, glow: 0, x, y };
    this.sparks(x, y, '#ffb36b', 24);
    this.sparks(x, y, '#ffd23f', 12);
    this.rings.push({ x, y: y + 30, life: 0.4, max: 0.4, color: '#ffb36b' });
    return true;
  }

  updateFamiliar(dt) {
    const m = this.familiar;
    if (!m) return;
    const f = m.owner;
    m.t += dt;
    m.glow = Math.max(0, m.glow - dt);
    const tx = clamp(f.x - f.facing * 78, 60, W - 60);
    const ty = Math.max(150, f.y - 150) + Math.sin(m.t * 3) * 6;
    m.x += (tx - m.x) * Math.min(1, dt * 6);
    m.y += (ty - m.y) * Math.min(1, dt * 6);
    if (m.t < FAMILIAR.dur) {
      m.fireT -= dt;
      if (m.fireT <= 0 && this.state === 'play') {
        m.fireT += 1 / FAMILIAR.rate;
        // Alternate between the upper pair and the lower pair of lanes.
        const lanes = m.shots++ % 2 ? fireLanes(LANE_ORDER[0]) : fireLanes(LANE_ORDER[LANE_ORDER.length - 1]);
        this.spawnSpell(f, 'fireball', { lanes, x: m.x + f.facing * 40, summoned: true });
        m.glow = 0.14;
      }
    } else if (m.t > FAMILIAR.dur + FAMILIAR.wave) {
      for (let i = 0; i < 30; i++) {
        this.particles.push({
          x: m.x + rand(-30, 30), y: m.y + rand(-50, 40), vx: rand(-60, 60), vy: rand(-120, -20),
          life: rand(0.4, 0.9), max: 0.9, size: rand(1.5, 3.5), g: 40,
          color: ['#ffd23f', '#ffffff', '#ffb36b', '#c9a8ff'][i % 4],
        });
      }
      this.familiar = null;
    }
  }

  // ----- update -----
  update(dt) {
    this.stateT += dt;
    if (this.state === 'countdown' && this.stateT >= 1.8) { this.state = 'play'; this.stateT = 0; }
    const frozen = this.state !== 'play';

    if (!frozen && this.mode !== 'dummy') this.brain.update(dt, this);
    this.p1.update(dt, this, frozen);
    this.p2.update(dt, this, frozen || this.mode === 'dummy');
    this.updateProjectiles(dt);
    this.updateRune(dt);
    this.updateFamiliar(dt);

    // Fell into the void: no damage, just recalled to the low ledge.
    for (const f of this.fighters) {
      if (f.y < H + 120) continue;
      if (this.state === 'over') { f.vy = 0; f.vx = 0; f.y = H + 120; continue; }
      const { p, x } = spotFor(f.side, 0);
      f.x = x; f.y = p.y; f.vx = 0; f.vy = 0; f.prevY = f.y;
      f.onGround = true; f.ground = p;
      f.cast = null; f.hitstun = 0;
      f.invulnT = 1.2;
      this.dust(f.x, f.y, f.pal.glow);
    }

    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.g ?? 500) * dt;
      if (p.drag) { p.vx *= 1 - Math.min(1, p.drag * dt); p.vy *= 1 - Math.min(1, p.drag * dt); }
      if (p.grow) p.size += p.grow * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const c of this.chants) c.life -= dt;
    this.chants = this.chants.filter((c) => c.life > 0);
    for (const p of this.popups) { p.y -= 50 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
    this.shake = Math.max(0, this.shake - 60 * dt);
    if (this.state === 'over' && this.stateT > 0.5) this.timeScale = approach(this.timeScale, 1, dt * 2);
  }

  // ----- render -----
  render(t) {
    ctx.save();
    const shk = this.shake > 0 ? this.shake * 0.6 : 0;
    ctx.translate(rand(-1, 1) * shk + spellFx.shakeX, rand(-1, 1) * shk + spellFx.shakeY);
    ctx.drawImage(bgLayer, -12, -12, W + 24, H + 24); // slight overscan so shake never shows an edge
    drawAnimatedBack(ctx, t, W, H);
    ctx.drawImage(stageLayer, 0, 0);

    if (this.rune) drawRune(this.rune, t);
    for (const f of this.fighters) drawShadow(f);
    spellFx.drawUnder(ctx, t);
    for (const f of this.fighters) drawWizard(f, t);
    if (this.familiar) drawFamiliar(this.familiar, t);
    spellFx.draw(ctx, t);
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.strokeStyle = r.color || 'rgba(220,200,255,0.8)';
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 14 + k * 46, 4 + k * 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawAnimatedFront(ctx, t, W, H);
    for (const c of this.chants) drawChant(c, t);
    for (const p of this.popups) HUD.drawPopup(ctx, p);
    ctx.globalAlpha = 1;
    ctx.restore();

    drawHud(this, t);
    drawOverlay(this);
  }
}

// =====================================================================
// Rendering
// =====================================================================
const bgLayer = document.createElement('canvas');
const stageLayer = document.createElement('canvas');
bgLayer.width = stageLayer.width = W;
bgLayer.height = stageLayer.height = H;
paintBackground(bgLayer.getContext('2d'), W, H);
paintStage(stageLayer.getContext('2d'), W, H);

function drawShadow(f) {
  let best = null;
  for (const p of PLATFORMS) {
    if (f.x > p.x && f.x < p.x + p.w && p.y >= f.y - 1 && (best === null || p.y < best)) best = p.y;
  }
  if (best === null) return;
  const s = clamp(1 - (best - f.y) / 400, 0.2, 1);
  ctx.fillStyle = `rgba(0,0,0,${0.3 * s})`;
  ctx.beginPath(); ctx.ellipse(f.x, best + 1, 24 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
}

function drawRune(r, t) {
  const type = RUNE_TYPES[r.type];
  const appear = Math.min(1, r.age / RUNE.arm);
  const expiring = r.age > RUNE.life - 3 && Math.floor(t * 8) % 2;
  ctx.save();
  // Faint guide line across the void so its lane is easy to read.
  ctx.globalAlpha = 0.18 * appear;
  ctx.strokeStyle = type.color; ctx.lineWidth = 2; ctx.setLineDash([10, 10]);
  ctx.beginPath(); ctx.moveTo(VOID.x, LANES[r.lane].y - 50); ctx.lineTo(VOID.x + VOID.w, LANES[r.lane].y - 50); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = appear * (expiring ? 0.5 : 1);
  const y = r.y + Math.sin(t * 2.5) * 4;
  // Halo
  const g = ctx.createRadialGradient(r.x, y, 4, r.x, y, 46);
  g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.4, type.color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha *= 0.55;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(r.x, y, 46, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = appear * (expiring ? 0.5 : 1);
  // Rotating rune ring
  ctx.strokeStyle = type.color; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = t * 1.5 + (i * Math.PI) / 3;
    ctx.beginPath(); ctx.arc(r.x, y, 34, a, a + 0.6); ctx.stroke();
  }
  // Crystal
  ctx.fillStyle = r.flash > 0 ? '#ffffff' : type.color;
  ctx.beginPath();
  ctx.moveTo(r.x, y - 26); ctx.lineTo(r.x + 17, y); ctx.lineTo(r.x, y + 26); ctx.lineTo(r.x - 17, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.moveTo(r.x, y - 26); ctx.lineTo(r.x + 6, y); ctx.lineTo(r.x, y + 10); ctx.closePath(); ctx.fill();
  // Icon
  ctx.fillStyle = 'rgba(10,10,30,0.85)';
  if (r.type === 'heal') {
    ctx.fillRect(r.x - 2, y - 7, 4, 14); ctx.fillRect(r.x - 7, y - 2, 14, 4);
  } else if (r.type === 'mana') {
    ctx.beginPath(); ctx.moveTo(r.x, y - 8); ctx.quadraticCurveTo(r.x + 7, y + 2, r.x, y + 7); ctx.quadraticCurveTo(r.x - 7, y + 2, r.x, y - 8); ctx.fill();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 3.5 : 8;
      ctx.lineTo(r.x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }
  // HP bar
  const bw = 64, bx = r.x - bw / 2, by = y + 36;
  ctx.fillStyle = 'rgba(8,8,24,0.8)';
  roundRect(bx - 2, by - 2, bw + 4, 10, 4); ctx.fill();
  ctx.fillStyle = type.color;
  roundRect(bx, by, bw * (r.hp / RUNE.hp), 6, 3); ctx.fill();
  ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.fillText(fmtNum(r.hp), r.x, by + 18);
  ctx.restore();
}

// Wizard Claude: pixel-art familiar. One character = one pixel.
const FAM_PX = 5;
const FAM_PAL = {
  O: '#d97757', o: '#b5603f', K: '#1a1410', N: '#22306e', n: '#151d48', G: '#ffd23f',
};
const FAM_SPRITE = [
  '......nN..........',
  '.......NN.........',
  '........NN........',
  '........NNN.......',
  '.......NNGNN......',
  '.......NNNNN......',
  '......NNNNNGN.....',
  '......NGNNNNN.....',
  '.....NNNNNNNNN....',
  '...nnnnnnnnnnnnn..',
  '...OOOOOOOOOOOO...',
  '...OOOOOOOOOOOO...',
  '...OOKKOOOOKKOO...',
  '...OOKKOOOOKKOO...',
  '.OOOOOOOOOOOOOOOO.',
  '.OOOOOOOOOOOOOOOO.',
  '...OOOOOOOOOOOO...',
  '...oooooooooooo...',
  '....O..O..O..O....',
  '....O..O..O..O....',
];
const FAM_W = FAM_SPRITE[0].length, FAM_H = FAM_SPRITE.length;

function drawFamiliar(m, t) {
  const f = m.owner;
  const waving = m.t >= FAMILIAR.dur;
  const armUp = waving && Math.floor(m.t * 7) % 2 === 0;
  ctx.save();
  ctx.translate(Math.round(m.x), Math.round(m.y));
  ctx.globalAlpha = Math.min(1, m.t / 0.3);
  ctx.scale(f.facing, 1);
  const ox = -(FAM_W * FAM_PX) / 2, oy = -(FAM_H * FAM_PX) / 2;
  const px = (cx, cy, color) => { ctx.fillStyle = color; ctx.fillRect(ox + cx * FAM_PX, oy + cy * FAM_PX, FAM_PX, FAM_PX); };
  for (let row = 0; row < FAM_H; row++) {
    const line = FAM_SPRITE[row];
    for (let col = 0; col < FAM_W; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      // Back arm (left side, cols 1-2) is redrawn raised while waving.
      if (waving && col <= 2 && (row === 14 || row === 15)) continue;
      px(col, row, FAM_PAL[ch]);
    }
  }
  if (waving) {
    const r0 = armUp ? 11 : 13;
    px(1, r0, FAM_PAL.O); px(2, r0, FAM_PAL.O); px(1, r0 + 1, FAM_PAL.O); px(2, r0 + 1, FAM_PAL.O);
    px(0, r0 - 1, FAM_PAL.O);
  }
  // Wand held in the front arm, pointing up and forward; red tip glows when he fires.
  const wand = [[17, 14], [18, 13], [19, 12], [20, 11]];
  for (const [cx, cy] of wand) px(cx, cy, '#7a4a24');
  px(21, 10, '#e0402a');
  const tipX = ox + 21.5 * FAM_PX, tipY = oy + 10.5 * FAM_PX;
  const glowR = m.glow > 0 ? 22 : 9 + Math.sin(t * 8) * 2;
  const g = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, glowR);
  g.addColorStop(0, m.glow > 0 ? 'rgba(255,240,200,1)' : 'rgba(255,120,80,0.8)');
  g.addColorStop(0.4, 'rgba(255,90,40,0.6)');
  g.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(tipX, tipY, glowR, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Wizards are painted by fx/wizards.js (Tidecaller = index 0, Emberwright = index 1).
function drawWizard(f, t) {
  paintWizard(ctx, f, t);
  drawShield(ctx, f, t, BARRIER);
  drawNameTag(ctx, f, f === game.p1);
}

// Spells: rendered by the visual-upgrade-pack effects, driven from game projectiles.
// SpellFX only reads projectile positions; it never moves projectiles or changes speeds.
const spellFx = new SpellFX();

function drawChant(c, t) {
  const k = c.life / c.max;               // 1 -> 0
  const f = c.f;
  ctx.save();
  ctx.textAlign = 'center';
  if (c.typed) {
    ctx.font = `italic 600 18px ${HUD.FONT.flavour}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  } else {
    ctx.font = `italic 700 28px ${HUD.FONT.flavour}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  }
  const text = c.typed ? c.text : c.text.toUpperCase();
  const tw = ctx.measureText(text).width;
  const x = clamp(f.x, tw / 2 + 24, W - tw / 2 - 24);
  // Above the head, unless that would run into the HUD (top ledge): then below the feet.
  let y = f.y - f.h - 78 - (1 - k) * 18;
  if (y < 130) y = f.y + 44 + (1 - k) * 10;
  ctx.globalAlpha = clamp(k * 2.5, 0, 1) * (k > 0.92 && !c.typed ? (1 - k) / 0.08 : 1);
  ctx.fillStyle = 'rgba(8,4,24,0.55)';
  roundRect(x - tw / 2 - 14, y - 24, tw + 28, 38, 12); ctx.fill();
  ctx.shadowColor = c.color;
  ctx.shadowBlur = 14 + Math.sin(t * 20) * 3;
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,5,30,0.7)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  const w = tw + 24;
  const grow = clamp((1 - k) * 4, 0, 1);
  ctx.strokeStyle = c.color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - (w / 2) * grow, y + 9); ctx.lineTo(x + (w / 2) * grow, y + 9); ctx.stroke();
  ctx.fillStyle = c.color;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(x + s * (w / 2) * grow, y + 9, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// CPU voice: speaks incantations with the browser's speech synthesis. While it talks,
// the player's mic is ignored so the CPU's words can't cast spells for the player.
let muteUntil = 0;
let chantVoice = null;
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  chantVoice = voices.find((v) => v.lang === 'en-GB') || voices.find((v) => v.lang.startsWith('en')) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  if (chantVoice) { u.voice = chantVoice; u.lang = chantVoice.lang; }
  u.rate = 0.95; u.pitch = 0.6;
  muteUntil = Infinity;
  u.onend = u.onerror = () => { muteUntil = performance.now() + 400; };
  speechSynthesis.speak(u);
}
const micMuted = () => performance.now() < muteUntil;

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ----- HUD -----
// HUD + overlay live in fx/hud.js. Spell costs / cooldowns are read from SPELLS / BARRIER every frame.
const HUD_K = { SPELLS, BARRIER, MAX_HP, MAX_MANA, W, H };
function drawHud(g, t) {
  HUD.drawHud(ctx, g, HUD_K, t);
}

function drawOverlay(g) {
  HUD.drawOverlay(ctx, g, HUD_K);
}

// =====================================================================
// Boot + input wiring
// =====================================================================
const game = new Game();
window.game = game; // handy for debugging in the console

const logEl = document.getElementById('log');
const LABELS = {
  up: 'up', down: 'down', pulse: 'pulse', barrier: 'shield',
  cascade: 'cascade', fireball: 'pyrokinesis', restart: 'restart',
};
function logLine(text, warn = false) {
  const li = document.createElement('li');
  li.textContent = text;
  if (warn) li.className = 'warn';
  logEl.prepend(li);
  while (logEl.children.length > 14) logEl.lastChild.remove();
}
game.onNote = (msg) => logLine(msg, true);

function runActions(actions) {
  for (const a of actions) logLine(LABELS[a.type] || a.type);
  game.handleActions(actions);
}

// Keyboard (testing / fallback). Goes through the same queue as voice.
const KEY_ACTION = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyJ: 'pulse', KeyK: 'cascade', KeyL: 'fireball',
  ShiftLeft: 'barrier', ShiftRight: 'barrier', Space: 'barrier',
};
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyR') { if (game.state === 'over') game.restart(); return; }
  const type = KEY_ACTION[e.code];
  if (type) game.handleActions([{ type }]);
});

// Typed commands
const typeForm = document.getElementById('typeForm');
const typeInput = document.getElementById('typeInput');
typeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!typeInput.value.trim()) return;
  const actions = parseText(typeInput.value);
  if (actions.length) runActions(actions);
  else logLine(`didn't understand “${typeInput.value}”`, true);
  typeInput.value = '';
});

// ...
const PHRASE = 'claude build me a million dollar website make no mistakes';
const normPhrase = (s) => s.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
typeInput.addEventListener('input', () => {
  const raw = typeInput.value.trim();
  const n = normPhrase(raw);
  if (game.state !== 'play' || game.secretUsed || n.length < 6 || !PHRASE.startsWith(n)) return;
  if (n === PHRASE) {
    typeInput.value = '';
    if (game.castSecret(game.p1, raw)) unlockSecret();
  } else {
    game.typedChant(game.p1, raw);
  }
});

const toastWrap = document.getElementById('toasts');
function toast(title, sub = '') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<b></b>${sub ? '<span></span>' : ''}`;
  el.querySelector('b').textContent = title;
  if (sub) el.querySelector('span').textContent = sub;
  toastWrap.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2800);
  setTimeout(() => el.remove(), 3300);
}
const ACH_KEY = 'voiceWizards.ach.mnm';
function renderAchievements() {
  const box = document.getElementById('achievements');
  box.hidden = !localStorage.getItem(ACH_KEY);
}
function unlockSecret() {
  if (localStorage.getItem(ACH_KEY)) return;
  localStorage.setItem(ACH_KEY, String(Date.now()));
  toast('Secret spell discovered!');
  setTimeout(() => toast('🏆 Achievement unlocked', 'Make No Mistakes'), 1400);
  renderAchievements();
}
renderAchievements();

// Opponent / difficulty
const modeSel = document.getElementById('mode');
const savedMode = localStorage.getItem('voiceWizards.mode');
if (savedMode && [...modeSel.options].some((o) => o.value === savedMode)) modeSel.value = savedMode;
game.setMode(modeSel.value);
modeSel.addEventListener('change', () => {
  game.setMode(modeSel.value);
  localStorage.setItem('voiceWizards.mode', modeSel.value);
  modeSel.blur();
});

// Voice: two interchangeable recognizers (browser built-in, or Inworld via the server relay).
const micBtn = document.getElementById('micBtn');
const micStatus = document.getElementById('micStatus');
const transcriptEl = document.getElementById('transcript');
const recSel = document.getElementById('recognizer');
const recHint = document.getElementById('recHint');
const cpuVoiceBox = document.getElementById('cpuVoice');

const handlers = {
  onActions: (actions) => {
    if (calibrator.active) return;          // calibration takes are not commands
    if (micMuted()) { logLine('ignored (CPU speaking)', true); return; }
    runActions(actions);
  },
  onTranscript: (text, final) => {
    transcriptEl.textContent = text.trim() || '—';
    transcriptEl.classList.toggle('interim', !final);
    if (final && calibrator.active) calibrator.onFinal(text);
  },
  onStatus: (s) => {
    micStatus.textContent = s;
    micStatus.className = 'status ' + (s === 'listening' ? 'listening' : 'off');
    const on = s === 'listening' || s === 'connecting';
    micBtn.classList.toggle('on', on);
    micBtn.textContent = on ? 'Stop voice' : 'Start voice';
  },
};
const recognizers = {
  browser: new VoiceController(handlers),
  inworld: new InworldVoice(handlers),
};
let voice = recognizers.browser;

const calibrator = new Calibrator({
  tableEl: document.getElementById('calRows'),
  statusEl: document.getElementById('calStatus'),
  clearBtn: document.getElementById('calClear'),
  getVoice: () => voice,
});

function refreshMicAvailability() {
  micBtn.disabled = !voice.supported;
  if (!voice.supported) {
    micStatus.textContent = voice === recognizers.browser
      ? 'Speech recognition not supported here — use Chrome or Edge, or Inworld'
      : 'This browser cannot capture audio for Inworld';
  } else if (!voice.wanted) {
    handlers.onStatus('off');
  }
}

recSel.addEventListener('change', () => {
  const wasOn = voice.wanted;
  calibrator.cancel(true);
  if (wasOn) voice.stop();
  voice = recognizers[recSel.value];
  localStorage.setItem('voiceWizards.recognizer', recSel.value);
  refreshMicAvailability();
  if (wasOn && voice.supported) voice.start();
  recSel.blur();
});

// Relative URL so it also works when the game is hosted under a sub-path.
fetch('api/config').then((r) => {
  if (!r.ok) throw new Error('no server');
  return r.json();
}).then((cfg) => {
  const opt = recSel.querySelector('option[value="inworld"]');
  if (!cfg.inworld) {
    opt.disabled = true;
    opt.textContent = 'Inworld (needs API key)';
    recHint.textContent = 'Inworld is off: put INWORLD_API_KEY in a .env file next to server.js, then restart the server.';
  } else {
    recHint.textContent = 'Inworld streams your mic through the game server and is tuned toward the incantations.';
    if (localStorage.getItem('voiceWizards.recognizer') === 'inworld') {
      recSel.value = 'inworld';
      voice = recognizers.inworld;
    }
  }
  refreshMicAvailability();
}).catch(() => {
  // Static hosting (e.g. GitHub Pages): there is no game server, so no Inworld relay.
  const opt = recSel.querySelector('option[value="inworld"]');
  opt.disabled = true;
  opt.textContent = 'Inworld (run the game locally)';
  recHint.textContent = 'Using your browser’s speech recognition. Inworld needs the Node server: clone the repo and run npm start.';
  recSel.value = 'browser';
  voice = recognizers.browser;
  refreshMicAvailability();
});
refreshMicAvailability();

micBtn.addEventListener('click', () => {
  if (voice.wanted) { calibrator.cancel(true); voice.stop(); }
  else { micStatus.textContent = 'starting…'; voice.start(); }
});

cpuVoiceBox.addEventListener('change', () => {
  game.cpuVoice = cpuVoiceBox.checked;
  if (!game.cpuVoice && 'speechSynthesis' in window) { speechSynthesis.cancel(); muteUntil = 0; }
  cpuVoiceBox.blur();
});

// Main loop: fixed 120 Hz simulation, render every frame.
const STEP = 1 / 120;
let last = performance.now(), acc = 0, freezeT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  let sim = 0;
  if (freezeT > 0) freezeT -= dt; // hit-freeze: hold the simulation (~50 ms) right after an impact
  else {
    acc += dt * game.timeScale;
    while (acc >= STEP) { game.update(STEP); acc -= STEP; sim += STEP; }
  }
  freezeT = Math.max(freezeT, spellFx.update(game, sim)); // spell FX follow the simulated time
  game.render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
