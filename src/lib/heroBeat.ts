// Two bars of synth-funk at 108 BPM; the wave pair follows the opening kicks.
const BEAT_SECONDS = 60 / 108;
export const HERO_LOOP_SECONDS = BEAT_SECONDS * 8;
export const HERO_WAVE_GAP_SECONDS = BEAT_SECONDS / 2;
export const HERO_WAVE_LEAD_SECONDS = 0;

type BeatEvent = { offset: number; strength: number } & (
  | { instrument: "kick" | "hat" | "open-hat" | "clap" }
  | { instrument: "bass" | "chord"; frequency: number; detune?: number }
);

const pattern: BeatEvent[] = [
  ...[0, 0.5, 2, 3.5, 4, 6].map((beat): BeatEvent => ({
    offset: beat * BEAT_SECONDS,
    instrument: "kick",
    strength: beat === 0.5 ? 0.32 : 0.48,
  })),
  ...[1, 3, 5, 7].map((beat): BeatEvent => ({
    offset: beat * BEAT_SECONDS,
    instrument: "clap",
    strength: 0.2,
  })),
  ...Array.from({ length: 16 }, (_, index): BeatEvent => ({
    // A touch of swing on the offbeats gives the drums a looser pocket.
    offset: index * BEAT_SECONDS / 2 + (index % 2 ? 0.018 : 0),
    instrument: index % 8 === 7 ? "open-hat" : "hat",
    strength: index % 2 ? 0.05 : 0.028,
  })),
  // Octave jumps and rests under Fmaj9 / Dm9, in a warm, lower register.
  ...[
    [0, 87.31], [0.75, 174.61], [1.5, 130.81], [2.25, 87.31], [3, 110], [3.5, 130.81],
    [4, 73.42], [4.75, 146.83], [5.5, 110], [6.25, 73.42], [7, 130.81], [7.5, 164.81],
  ].map(([beat, frequency]): BeatEvent => ({
    offset: beat * BEAT_SECONDS,
    instrument: "bass",
    frequency,
    strength: beat % 4 === 0 ? 0.36 : 0.28,
  })),
  ...[0.75, 2.5, 4.75, 6.5].flatMap((beat): BeatEvent[] =>
    (beat < 4 ? [220, 261.63, 329.63, 392] : [174.61, 220, 261.63, 329.63])
      .map((frequency, index) => ({
        offset: beat * BEAT_SECONDS,
        instrument: "chord",
        frequency,
        detune: index % 2 ? 5 : -5,
        strength: 0.075,
      }))),
];
pattern.sort((a, b) => a.offset - b.offset);

/** A quiet, locally synthesized loop. No audio loads or plays until requested. */
export class HeroBeat {
  private master: GainNode;
  private noise: AudioBuffer;
  private sources = new Set<AudioScheduledSourceNode>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private disposed = false;

  constructor(private context: AudioContext) {
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.22), context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
  }

  start(phaseSeconds: number) {
    if (this.disposed) return;
    this.stop();
    const now = this.context.currentTime;
    const phase = ((phaseSeconds % HERO_LOOP_SECONDS) + HERO_LOOP_SECONDS) % HERO_LOOP_SECONDS;
    let loopStart = now + 0.03 - phase;
    let eventIndex = 0;

    const advance = () => {
      eventIndex++;
      if (eventIndex === pattern.length) {
        eventIndex = 0;
        loopStart += HERO_LOOP_SECONDS;
      }
    };

    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(0.14, now + 0.025);

    const schedule = () => {
      const currentTime = this.context.currentTime;
      // Skip missed notes after a delayed frame instead of playing a burst.
      while (loopStart + pattern[eventIndex].offset < currentTime) advance();
      while (loopStart + pattern[eventIndex].offset < currentTime + 0.12) {
        const event = pattern[eventIndex];
        this.play(event, loopStart + event.offset);
        advance();
      }
    };

    schedule();
    this.timer = setInterval(schedule, 25);
  }

  stop() {
    if (this.disposed) return;
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, 0.008);
    this.sources.forEach((source) => source.stop(now + 0.03));
  }

  dispose() {
    if (this.disposed) return;
    this.stop();
    this.disposed = true;
    this.master.disconnect();
  }

  private play(event: BeatEvent, time: number) {
    const envelope = this.context.createGain();
    const duration = { kick: 0.19, hat: 0.04, "open-hat": 0.18, clap: 0.13, bass: 0.22, chord: 0.38 }[event.instrument];
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(event.strength, time + 0.006);
    if (event.instrument === "clap") {
      // Three short noise transients, then a gated tail: a softer drum-machine clap.
      envelope.gain.linearRampToValueAtTime(event.strength * 0.2, time + 0.012);
      envelope.gain.linearRampToValueAtTime(event.strength * 0.85, time + 0.019);
      envelope.gain.linearRampToValueAtTime(event.strength * 0.15, time + 0.027);
      envelope.gain.linearRampToValueAtTime(event.strength * 0.6, time + 0.035);
    }
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    envelope.connect(this.master);

    let source: AudioScheduledSourceNode;
    let filter: BiquadFilterNode | undefined;
    if (event.instrument === "kick") {
      const oscillator = this.context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(165, time);
      oscillator.frequency.exponentialRampToValueAtTime(70, time + 0.09);
      oscillator.connect(envelope);
      source = oscillator;
    } else if (event.instrument === "bass" || event.instrument === "chord") {
      const oscillator = this.context.createOscillator();
      oscillator.type = "sawtooth";
      oscillator.frequency.setValueAtTime(event.frequency, time);
      oscillator.detune.value = event.detune ?? 0;
      filter = this.context.createBiquadFilter();
      filter.type = "lowpass";
      const bass = event.instrument === "bass";
      filter.frequency.setValueAtTime(bass ? 900 : 2600, time);
      filter.frequency.exponentialRampToValueAtTime(bass ? 180 : 900, time + duration);
      filter.Q.value = bass ? 1.1 : 0.5;
      oscillator.connect(filter);
      filter.connect(envelope);
      source = oscillator;
    } else {
      const noise = this.context.createBufferSource();
      noise.buffer = this.noise;
      filter = this.context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = event.instrument === "clap" ? 1800 : 6800;
      filter.Q.value = event.instrument === "clap" ? 0.8 : 0.6;
      noise.connect(filter);
      filter.connect(envelope);
      source = noise;
    }

    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      source.disconnect();
      filter?.disconnect();
      envelope.disconnect();
    };
    source.start(time);
    source.stop(time + duration + 0.01);
  }
}
