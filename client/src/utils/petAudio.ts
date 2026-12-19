class PetAudioController {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];

  private async ensureContext(): Promise<AudioContext | null> {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public async unlock() {
    await this.ensureContext();
  }

  public async playPurrTap(step = 0, enabled = true) {
    if (!enabled) return;
    const ctx = await this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [293.66, 349.23, 440.0]; // D4 -> F4 -> A4 gentle warm taps
    const freq = freqs[Math.min(freqs.length - 1, Math.max(0, step))];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
    this.trackNode(osc);
  }

  public async playCuddleCelebration(enabled = true) {
    if (!enabled) return;
    const ctx = await this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    notes.forEach((freq, i) => {
      const startAt = now + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.85);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.9);
      this.trackNode(osc);
    });
  }

  public async playWakeChime(enabled = true) {
    if (!enabled) return;
    const ctx = await this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25]; // A4 -> C#5 -> E5 warm morning stretch
    notes.forEach((freq, i) => {
      const startAt = now + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.11, startAt + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.95);
      this.trackNode(osc);
    });
  }

  private trackNode(osc: OscillatorNode) {
    this.activeNodes.push(osc);
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== osc);
    };
  }

  public cleanup() {
    for (const node of this.activeNodes) {
      try {
        (node as OscillatorNode).stop?.();
        node.disconnect();
      } catch {
        // Ignore already stopped
      }
    }
    this.activeNodes = [];
    if (this.ctx && this.ctx.state !== "closed") {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const petAudio = new PetAudioController();
