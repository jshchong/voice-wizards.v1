// Turns spoken / typed words into game actions.
// This is the single place to swap in a smarter interpreter (e.g. an LLM)
// later: anything that returns the same action objects will work.
//
// Action shapes:
//   { type: 'up' | 'down' | 'pulse' | 'barrier' | 'cascade' | 'fireball' | 'restart' }
//
// Spell incantations get longer as spells get stronger:
//   tier 1 (1 syllable):  Pulse, Shield
//   tier 2 (2 syllables): Cascade
//   big spell:            Pyrokinesis
//
// Three layers of matching, in order:
//   1. exact words (incantations, known mishearings, calibrated spellings)
//   2. calibrated multi-word phrases / words the recognizer split ("pyro kinesis")
//   3. sound-alike matching against the incantations

/** The incantations. `alt` lists other spellings recognizers tend to produce. */
export const INCANTATIONS = [
  { key: 'pulse',    words: 'Pulse',       say: 'PULSS',              meaning: 'tier 1 · 1 syllable',  alt: ['pulses', 'pulsed', 'pulsing', 'pals', 'polls'] },
  { key: 'barrier',  words: 'Shield',      say: 'SHEELD',             meaning: 'tier 1 · 1 syllable',  alt: ['shields', 'shielded', 'sheild', 'sealed'] },
  { key: 'cascade',  words: 'Cascade',     say: 'kas-KAYD',           meaning: 'tier 2 · 2 syllables', alt: ['cascades', 'cascaded', 'kaskade'] },
  { key: 'fireball', words: 'Pyrokinesis', say: 'py-roh-kih-NEE-sis', meaning: 'big spell',            alt: ['pyro kinesis', 'pyrokinetic'] },
  { key: 'up',       words: 'Up',          say: 'UP',                 meaning: 'teleport up a platform',   alt: ['upward', 'upwards', 'rise', 'ascend'] },
  { key: 'down',     words: 'Down',        say: 'DOWN',               meaning: 'teleport down a platform', alt: ['downward', 'downwards', 'descend', 'drop', 'lower'] },
];

const WORDS = {
  restart: ['restart', 'reset', 'rematch'],
};

const AGAIN = new Set(['twice', 'again', 'repeat']);
// Words never treated as sound-alikes (too common to risk a misfire).
const STOP_WORDS = new Set(['this', 'that', 'there', 'then', 'them', 'they', 'with', 'what', 'okay', 'yeah', 'just', 'some', 'have', 'from']);

// --- word tables -----------------------------------------------------
const LOOKUP = new Map();          // word -> { key, lead }
const FUZZY = [];                  // { key, phon, lead }
for (const [key, list] of Object.entries(WORDS)) for (const w of list) LOOKUP.set(w, { key, lead: false });
for (const inc of INCANTATIONS) {
  for (const phrase of [inc.words, ...inc.alt]) {
    const parts = phrase.toLowerCase().split(/\s+/);
    parts.forEach((w, i) => {
      // The first word of a multi-word phrase casts at once; the next word is then swallowed.
      const lead = parts.length > 1 && i === 0;
      if (!LOOKUP.has(w) || lead) LOOKUP.set(w, { key: inc.key, lead });
      if (w.length >= 4) FUZZY.push({ key: inc.key, phon: phonetic(w), lead });
    });
    // Recognizers sometimes glue or split words; match the joined form too.
    if (parts.length > 1) {
      LOOKUP.set(parts.join(''), { key: inc.key, lead: false });
      FUZZY.push({ key: inc.key, phon: phonetic(parts.join('')), lead: false });
    }
  }
}

// Calibrated spellings recorded from the player's own voice.
let customSingle = new Map();      // word -> { key, lead }
let customPhrase = new Map();      // "pie row kinesis" -> { key, lead }
/** aliases: { "heard text": { key, lead } } */
export function setCustomAliases(aliases) {
  customSingle = new Map();
  customPhrase = new Map();
  const valid = new Set(INCANTATIONS.map((i) => i.key).concat(Object.keys(WORDS)));
  for (const [text, v] of Object.entries(aliases || {})) {
    if (!valid.has(v.key)) continue; // drop aliases for commands that no longer exist
    const norm = tokenize(text).join(' ');
    if (!norm) continue;
    (norm.includes(' ') ? customPhrase : customSingle).set(norm, v);
  }
}

// --- sound-alike matching -------------------------------------------
/** Rough phonetic key: consonant skeleton with vowel runs collapsed. */
export function phonetic(word) {
  let s = word.toLowerCase().replace(/[^a-z]/g, '');
  s = s.replace(/ph/g, 'f').replace(/qu/g, 'kw').replace(/ck/g, 'k')
    .replace(/sc(?=[eiy])/g, 's').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
    .replace(/x/g, 'ks').replace(/z/g, 's').replace(/w/g, 'v').replace(/y/g, 'i').replace(/h/g, '');
  s = s.replace(/[aeiou]+/g, 'A');
  s = s.replace(/(.)\1+/g, '$1');
  s = s.replace(/Ar$/, 'A'); // non-rhotic endings
  return s;
}

function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function fuzzyMatch(str) {
  if (str.length < 4 || STOP_WORDS.has(str)) return null;
  const k = phonetic(str);
  let best = null, bestD = Infinity;
  for (const e of FUZZY) {
    // Short keys must match exactly; longer ones may be one or two sounds off.
    const allowed = e.phon.length >= 9 ? 2 : e.phon.length >= 6 ? 1 : 0;
    const d = levenshtein(k, e.phon);
    if (d <= allowed && d < bestD) { best = e; bestD = d; }
  }
  return best;
}

const exact = (tok) => customSingle.get(tok) || LOOKUP.get(tok) || null;

// --- parsing ----------------------------------------------------------
export function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
}

/** Stateful word-by-word parser so speech can be acted on as each word arrives. */
export class CommandParser {
  constructor() {
    this.repeat = 1;
    this.last = null;
    this.buf = [];        // recent unmatched tokens (for split words / phrases)
    this.swallow = null;  // key of a multi-word phrase whose next word is still to come
  }

  /** Feed one token; returns an array of 0..n actions. */
  feed(token) {
    if (this.swallow) {
      const key = this.swallow;
      this.swallow = null;
      const m = exact(token);
      if (!m || m.key === key) return [];
    }
    if (token === 'double') { this.repeat = 2; return []; }
    if (token === 'triple') { this.repeat = 3; return []; }
    if (AGAIN.has(token) && this.last) return [{ ...this.last }];

    let match = exact(token);
    if (!match) {
      this.buf.push(token);
      if (this.buf.length > 4) this.buf.shift();
      for (let n = 2; n <= this.buf.length && !match; n++) {
        const toks = this.buf.slice(-n);
        match = customPhrase.get(toks.join(' ')) || LOOKUP.get(toks.join('')) || fuzzyMatch(toks.join(''));
      }
      if (!match) match = fuzzyMatch(token);
      if (!match) return [];
    }
    this.buf = [];
    if (match.lead) this.swallow = match.key;

    const action = { type: match.key };
    const out = Array.from({ length: this.repeat }, () => ({ ...action }));
    this.repeat = 1;
    this.last = action;
    return out;
  }
}

export function parseText(text) {
  const p = new CommandParser();
  return tokenize(text).flatMap((t) => p.feed(t));
}
