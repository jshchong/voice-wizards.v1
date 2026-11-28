// AudioWorklet: microphone Float32 at the context's rate -> 16 kHz mono PCM16 chunks.
class Pcm16Processor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const o = options.processorOptions || {};
    this.target = o.targetRate || 16000;
    this.chunk = o.chunkSamples || 800;          // 50 ms at 16 kHz
    this.ratio = sampleRate / this.target;      // `sampleRate` is the worklet global
    this.pos = 0;                                // fractional read position into incoming audio
    this.prev = 0;                               // last sample of the previous block (for interpolation)
    this.out = new Int16Array(this.chunk);
    this.n = 0;
  }

  process(inputs) {
    const input = inputs[0] && inputs[0][0];
    if (!input) return true;
    // Linear-interpolation resampler. Position is relative to `input`, with -1 = this.prev.
    while (this.pos < input.length - 1) {
      const i = Math.floor(this.pos);
      const f = this.pos - i;
      const a = i < 0 ? this.prev : input[i];
      const b = input[i + 1];
      const s = Math.max(-1, Math.min(1, a + (b - a) * f));
      this.out[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      if (this.n === this.chunk) {
        this.port.postMessage(this.out.buffer, [this.out.buffer]);
        this.out = new Int16Array(this.chunk);
        this.n = 0;
      }
      this.pos += this.ratio;
    }
    this.pos -= input.length;
    this.prev = input[input.length - 1];
    return true;
  }
}

registerProcessor('pcm16', Pcm16Processor);
