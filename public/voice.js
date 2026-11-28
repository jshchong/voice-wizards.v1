// Browser speech recognition -> game actions.
// Uses interim results so each command fires as soon as the word is heard,
// instead of waiting for the end of the sentence.
import { tokenize, CommandParser } from './commands.js';

export class VoiceController {
  constructor({ onActions, onTranscript, onStatus }) {
    this.onActions = onActions;
    this.onTranscript = onTranscript;
    this.onStatus = onStatus;
    this.wanted = false;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.supported = !!SR;
    if (!SR) return;

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.maxAlternatives = 1;
    this.rec = rec;
    this.resetTracking();

    rec.onstart = () => this.onStatus('listening');
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0].transcript;
        const tokens = tokenize(text);
        let parser = this.parsers.get(i);
        if (!parser) { parser = new CommandParser(); this.parsers.set(i, parser); }
        const done = this.processed.get(i) || 0;
        const actions = [];
        for (let k = done; k < tokens.length; k++) actions.push(...parser.feed(tokens[k]));
        if (tokens.length > done) this.processed.set(i, tokens.length);
        if (actions.length) this.onActions(actions, text);
        this.onTranscript(text, res.isFinal);
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.wanted = false;
        this.onStatus('mic blocked');
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
        this.onStatus('error: ' + e.error);
      }
    };
    rec.onend = () => {
      // Chrome ends sessions after silence; restart while the user wants it on.
      if (this.wanted) {
        this.resetTracking();
        try { rec.start(); } catch { /* already starting */ }
      } else {
        this.onStatus('off');
      }
    };
  }

  resetTracking() {
    this.processed = new Map();
    this.parsers = new Map();
  }

  start() {
    if (!this.supported) return;
    this.wanted = true;
    this.resetTracking();
    try { this.rec.start(); } catch { /* already running */ }
  }

  stop() {
    if (!this.supported) return;
    this.wanted = false;
    this.rec.stop();
  }
}
