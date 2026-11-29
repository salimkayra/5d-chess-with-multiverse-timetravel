/* ============================================================================
 * 8-Bit 5D Chess — Web Audio API Retro Chiptune Synthesizer
 * ============================================================================ */

export class RetroAudio {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  ensureContext() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return !!this.ctx;
  }

  tone(freq, duration, type = 'square', delay = 0, vol = 0.075, slideTo = null) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  play(sfx) {
    if (!this.enabled) return;
    switch (sfx) {
      case 'select':
        this.tone(620, 0.05, 'square', 0, 0.055);
        break;
      case 'move':
        this.tone(330, 0.055, 'square', 0, 0.065);
        this.tone(494, 0.075, 'square', 0.045, 0.065);
        break;
      case 'capture':
        this.tone(220, 0.06, 'sawtooth', 0, 0.085);
        this.tone(165, 0.085, 'square', 0.05, 0.085);
        this.tone(523, 0.09, 'square', 0.1, 0.07);
        break;
      case 'jump':
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.065, 'square', i * 0.04, 0.065));
        break;
      case 'branch':
        [330, 440, 554, 659, 880, 1108].forEach((f, i) => this.tone(f, 0.08, 'square', i * 0.042, 0.075));
        break;
      case 'check':
        this.tone(880, 0.11, 'sawtooth', 0, 0.09);
        this.tone(622, 0.16, 'sawtooth', 0.11, 0.09);
        break;
      case 'submit':
        this.tone(523, 0.065, 'triangle', 0, 0.09);
        this.tone(784, 0.11, 'square', 0.055, 0.065);
        break;
      case 'undo':
        this.tone(440, 0.06, 'square', 0, 0.06, 250);
        break;
      case 'error':
        this.tone(155, 0.16, 'sawtooth', 0, 0.09);
        break;
      case 'win':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
          this.tone(f, i === 5 ? 0.3 : 0.095, 'square', i * 0.085, 0.08)
        );
        break;
      default:
        break;
    }
  }
}

export const SFX = new RetroAudio();
