// The engine on the audio thread. The model is model.js; this only carries messages in and samples out.
// One node is your car: two outputs, behind it and in its seat. A node made with { other: true } is somebody else's: one stereo output, heard from where you are.
import { createMotor, createHalf } from './model.js';
import { createOther } from './other.js';
/* global AudioWorkletProcessor, registerProcessor, sampleRate */

registerProcessor('redline-motor', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.other = !!o.other; this.dead = false; const seed = 1 + Math.floor(Math.random() * 1e6);
    this.m = o.other ? createOther(sampleRate, { seed }) : (o.light || sampleRate > 64000 ? createHalf : createMotor)(sampleRate, { seed });
    this.port.onmessage = ({ data: d }) => { const m = this.m; if (d.end) this.dead = true; else if (d.quiet) m.quiet(d.quiet); else if (d.shift) m.shift(d.shift); else { if (d.id) m.seat(d.id, d.spec); m.set(d); } };
  }
  process(_, outs) {
    if (this.dead) return false; const [a, b] = this.other ? outs[0] : [outs[0][0], outs[1][0]]; if (!a || !b) return true;
    this.m.render(a, b, a.length); return true;
  }
});
