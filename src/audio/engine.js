export class AudioEngine {
  constructor() {
    this.context = null;
    this._compareTimer = null;
  }

  async ensureContext() {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
  }

  createVoice(frequency, preset = "pure", startAt = 0, duration = 0.9) {
    const oscillator = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();

    oscillator.type = preset === "pure" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(preset === "pure" ? 2200 : 1500, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(preset === "pure" ? 0.16 : 0.12, startAt + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration + 0.22);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.25);
  }

  frequencyForPitch(tuning, pitchId, referenceHz = 440) {
    const pitch = tuning.pitchClasses.find((entry) => entry.id === pitchId);
    const aPitch = tuning.pitchClasses.find((entry) => entry.id === "a");
    if (!pitch || !aPitch) {
      return referenceHz;
    }
    const c4 = referenceHz / Math.pow(2, aPitch.cents / 1200);
    return c4 * Math.pow(2, pitch.cents / 1200);
  }

  async playPitch(tuning, pitchId, preset = "pure") {
    await this.ensureContext();
    this.createVoice(this.frequencyForPitch(tuning, pitchId), preset, this.context.currentTime + 0.02, 0.84);
  }

  async playInterval(tuning, interval, preset = "pure") {
    await this.ensureContext();
    const startAt = this.context.currentTime + 0.02;
    const fromPitch = tuning.pitchClasses[interval.fromIndex];
    const baseFrequency = this.frequencyForPitch(tuning, fromPitch.id);
    this.createVoice(baseFrequency, preset, startAt, 0.96);
    this.createVoice(baseFrequency * Math.pow(2, interval.cents / 1200), preset, startAt + 0.01, 0.96);
  }

  async playTriad(tuning, pitchIds, preset = "pure") {
    await this.ensureContext();
    const startAt = this.context.currentTime + 0.02;
    pitchIds.forEach((pitchId, index) => {
      this.createVoice(this.frequencyForPitch(tuning, pitchId), preset, startAt + index * 0.01, 1.05);
    });
  }

  async playCompare(mainTuning, compareTuning, target, preset = "pure") {
    await this.ensureContext();
    clearTimeout(this._compareTimer);

    if (target.kind === "pitch") {
      await this.playPitch(mainTuning, target.id, preset);
      this._compareTimer = setTimeout(() => {
        if (this.context) {
          this.playPitch(compareTuning, target.id, preset);
        }
      }, 1120);
      return;
    }

    const mainInterval = mainTuning.intervals.find((entry) => entry.id === target.id);
    const compareInterval = compareTuning.intervals.find((entry) => entry.id === target.id) ?? mainInterval;
    await this.playInterval(mainTuning, mainInterval, preset);
    this._compareTimer = setTimeout(() => {
      if (this.context) {
        this.playInterval(compareTuning, compareInterval, preset);
      }
    }, 1120);
  }

  dispose() {
    clearTimeout(this._compareTimer);
    this._compareTimer = null;

    if (!this.context) {
      return;
    }

    this.context.close().catch(() => {});
    this.context = null;
  }
}
