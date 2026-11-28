// Voice calibration: the player says each incantation 3 times, and whatever the
// recognizer actually wrote down is saved as an extra spelling for that command.
// Works with any recognizer: it only needs the final transcripts.
import { INCANTATIONS, setCustomAliases, tokenize, parseText } from './commands.js';

const STORE = 'voiceWizards.aliases.v1';
const TAKES = 3;
const TIMEOUT_MS = 25000;

export function loadAliases() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}

export class Calibrator {
  /**
   * @param {object} o
   * @param {HTMLElement} o.tableEl  <tbody> to render rows into
   * @param {HTMLElement} o.statusEl
   * @param {HTMLElement} o.clearBtn
   * @param {() => object} o.getVoice  returns the active recognizer ({ wanted, start(), stop() })
   */
  constructor({ tableEl, statusEl, clearBtn, getVoice }) {
    this.tableEl = tableEl;
    this.statusEl = statusEl;
    this.getVoice = getVoice;
    this.aliases = loadAliases();
    setCustomAliases(this.aliases);
    this.session = null;
    clearBtn.addEventListener('click', () => {
      this.aliases = {};
      this.save();
      this.status('Calibration cleared.');
    });
    this.render();
  }

  get active() { return !!this.session; }

  save() {
    localStorage.setItem(STORE, JSON.stringify(this.aliases));
    setCustomAliases(this.aliases);
    this.render();
  }

  status(text) { this.statusEl.textContent = text; }

  render() {
    this.tableEl.innerHTML = '';
    for (const inc of INCANTATIONS) {
      const tr = document.createElement('tr');
      const heard = Object.entries(this.aliases).filter(([, v]) => v.key === inc.key).map(([k]) => k);
      tr.innerHTML = `
        <td class="inc">${inc.words}</td>
        <td class="say">${inc.say}<div class="meaning">${inc.meaning}</div></td>
        <td class="heard"></td>
        <td><button type="button" class="cal">Calibrate</button></td>`;
      const heardCell = tr.querySelector('.heard');
      heardCell.textContent = heard.length ? heard.join(' · ') : '—';
      const btn = tr.querySelector('.cal');
      if (this.session?.inc === inc) { btn.textContent = 'Cancel'; tr.classList.add('active'); }
      btn.addEventListener('click', () => (this.session?.inc === inc ? this.cancel() : this.begin(inc)));
      this.tableEl.appendChild(tr);
    }
  }

  begin(inc) {
    if (this.session) this.cancel(true);
    const voice = this.getVoice();
    if (!voice.supported) { this.status('This recognizer is not available here.'); return; }
    const startedVoice = !voice.wanted;
    if (startedVoice) voice.start();
    this.session = {
      inc, heard: [], startedVoice,
      timer: setTimeout(() => { this.status('Calibration timed out — nothing heard.'); this.cancel(true); }, TIMEOUT_MS),
    };
    this.prompt();
    this.render();
  }

  prompt() {
    const s = this.session;
    this.status(`Say “${s.inc.words}” (${s.inc.say}) — take ${s.heard.length + 1} of ${TAKES}. Pause after each one.`);
  }

  /** Feed every final transcript here while calibrating. */
  onFinal(text) {
    const s = this.session;
    if (!s) return;
    const norm = tokenize(text).join(' ');
    if (!norm) return;
    s.heard.push(norm);
    if (s.heard.length < TAKES) this.prompt();
    else this.finish();
  }

  finish() {
    const s = this.session;
    const saved = [], understood = [], conflicts = [];
    const multiWord = s.inc.words.includes(' ');
    for (const text of new Set(s.heard)) {
      const actions = parseText(text);
      const types = new Set(actions.map((a) => (a.type === 'move' ? (a.dir === -1 ? 'move_left' : 'move_right') : a.type)));
      if (types.size === 1 && types.has(s.inc.key)) { understood.push(text); continue; }
      if (types.size > 0 && !types.has(s.inc.key)) { conflicts.push(text); continue; }
      this.aliases[text] = { key: s.inc.key, lead: false };
      saved.push(text);
      // For two-word incantations also learn the first word, so the spell fires before you finish saying it.
      const first = text.split(' ')[0];
      if (multiWord && text.includes(' ') && first.length >= 4 && parseText(first).length === 0) {
        this.aliases[first] = { key: s.inc.key, lead: true };
      }
    }
    const parts = [`Heard: ${s.heard.map((h) => `“${h}”`).join(', ')}.`];
    if (saved.length) parts.push(`Learned ${saved.length} new spelling${saved.length > 1 ? 's' : ''}.`);
    if (understood.length && !saved.length) parts.push('Already understood — nothing new needed.');
    if (conflicts.length) parts.push(`Skipped ${conflicts.map((c) => `“${c}”`).join(', ')} (already means another command).`);
    this.cancel(true);
    this.save();
    this.status(parts.join(' '));
  }

  cancel(silent = false) {
    const s = this.session;
    if (!s) return;
    clearTimeout(s.timer);
    this.session = null;
    if (s.startedVoice) this.getVoice().stop();
    if (!silent) this.status('Calibration cancelled.');
    this.render();
  }
}
