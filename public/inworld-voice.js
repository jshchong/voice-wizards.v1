// Inworld streaming speech-to-text, via the game server's /stt relay.
// Same interface as VoiceController (voice.js): start(), stop(), wanted, supported,
// and the onActions / onTranscript / onStatus callbacks.
import { tokenize, CommandParser } from './commands.js';

export class InworldVoice {
  constructor({ onActions, onTranscript, onStatus }) {
    this.onActions = onActions;
    this.onTranscript = onTranscript;
    this.onStatus = onStatus;
    this.wanted = false;
    this.supported = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.WebSocket);
    this.resetTurn();
  }

  resetTurn() {
    this.parser = new CommandParser();
    this.processed = 0;
  }

  async start() {
    if (!this.supported || this.wanted) return;
    this.wanted = true;
    this.lastError = null;
    this.onStatus('connecting');
    try {
      await this.openAudio();
    } catch (err) {
      this.wanted = false;
      this.onStatus(err.name === 'NotAllowedError' ? 'mic blocked' : `mic error: ${err.message}`);
      return;
    }
    this.connect();
  }

  async openAudio() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    this.ctx = new AudioContext();
    await this.ctx.audioWorklet.addModule('pcm-worklet.js');
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.node = new AudioWorkletNode(this.ctx, 'pcm16', {
      processorOptions: { targetRate: 16000, chunkSamples: 800 },
    });
    this.node.port.onmessage = (e) => {
      if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(e.data);
    };
    // Keep the graph pulling audio without playing it back.
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    src.connect(this.node).connect(mute).connect(this.ctx.destination);
  }

  connect() {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/stt`);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.resetTurn();
    ws.onmessage = (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.status === 'ready') { this.onStatus('listening'); return; }
      if (msg.error) { this.lastError = msg.error.message || 'Inworld error'; this.onStatus(this.lastError); return; }
      const tr = msg.result?.transcription;
      if (tr) this.handle(tr.transcript || '', !!tr.isFinal);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      // Fatal setup errors (bad key, missing key) shouldn't loop; transient drops reconnect.
      if (this.wanted && !this.lastError) setTimeout(() => this.wanted && this.connect(), 800);
      else if (this.wanted) { const err = this.lastError; this.stop(); this.onStatus(err); }
    };
  }

  // Interim transcripts replace each other within a turn; act on each new word as it appears.
  handle(text, isFinal) {
    const tokens = tokenize(text);
    const actions = [];
    for (let k = this.processed; k < tokens.length; k++) actions.push(...this.parser.feed(tokens[k]));
    this.processed = Math.max(this.processed, tokens.length);
    if (actions.length) this.onActions(actions, text);
    this.onTranscript(text, isFinal);
    if (isFinal) this.resetTurn();
  }

  stop() {
    this.wanted = false;
    this.lastError = null;
    const ws = this.ws;
    this.ws = null;
    if (ws && ws.readyState <= WebSocket.OPEN) ws.close();
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.node = this.stream = this.ctx = null;
    this.onStatus('off');
  }
}
