import { islandBuffer, type Soundscape } from './island.mts';
export type SoundKind = 'click' | 'dice' | 'step' | 'income' | 'property' | 'expense' | 'build'
  | 'auction' | 'event' | 'win' | 'turn';

function browserAudio() {
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Audio ? new Audio() : null;
}

// Noise is cosmetic. It must not consume samples from the game's random source.
function fillNoise(samples: Float32Array) {
  let seed = 127;
  for (let n = 0; n < samples.length; n++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    samples[n] = (seed / 2147483648 - 1) * (1 - n / samples.length) ** 2;
  }
}

export function createSoundEffects(createContext: () => AudioContext | null = browserAudio) {
  let context: AudioContext | null = null;
  let enabled = true;
  let profile: 'classic' | 'soft' | 'wood' = 'classic';

  let output: GainNode | undefined;
  let volume = 1;
  let scene: Soundscape = 'off';
  let level = .35;
  let visible = true;
  let loop: { scene: Soundscape; source: AudioBufferSourceNode; gain: GainNode } | undefined;

  function syncIsland() {
    try {
      const audible = enabled && visible && level > 0 && scene !== 'off';
      if (loop && (!audible || scene !== loop.scene)) {
        const previous = loop;
        loop = undefined;
        previous.source.stop();
        previous.source.disconnect();
        previous.gain.disconnect();
      }
      if (!context || !audible || scene === 'off') return;
      if (!loop) {
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = islandBuffer(context, scene);
        source.loop = true;
        source.connect(gain);
        gain.gain.value = 0;
        gain.connect(context.destination);
        source.start();
        loop = { scene, source, gain };
      }
      loop.gain.gain.setTargetAtTime(level, context.currentTime, .08);
    } catch { /* Optional audio must never interrupt a match. */ }
  }

  function tone(ctx: AudioContext, freq: number, duration: number, delay = 0,
                volume = .075, type: OscillatorType = 'sine', endFreq = freq) {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + duration);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain);
    gain.connect(output ?? ctx.destination);
    osc.start(t);
    osc.stop(t + duration + .01);
  }

  function noise(ctx: AudioContext, duration: number, volume: number, delay = 0) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    fillNoise(buffer.getChannelData(0));
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = .7;
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(output ?? ctx.destination);
    source.start(ctx.currentTime + delay);
  }

  function playEffect(ctx: AudioContext, kind: SoundKind) {
    switch (kind) {
      case 'dice':
        for (let i = 0; i < 6; i++) noise(ctx, .07, .14, i * .065);
        tone(ctx, 175, .08, .28, .05, 'triangle', 92);
        break;
      case 'step': tone(ctx, 450, .048, 0, .026, 'triangle', 270); break;
      case 'income':
      case 'property':
        tone(ctx, 810, .13, 0, .07, 'triangle', 620);
        tone(ctx, 1220, .18, .07, .045, 'sine', 890);
        break;
      case 'expense': tone(ctx, 270, .18, 0, .06, 'triangle', 110); break;
      case 'build':
        tone(ctx, 260, .06, 0, .05, 'triangle', 170);
        noise(ctx, .065, .08, .08);
        break;
      case 'auction': tone(ctx, 550, .065, 0, .04, 'triangle', 370); break;
      case 'event':
        noise(ctx, .12, .09);
        tone(ctx, 560, .12, .02, .026, 'sine', 820);
        break;
      case 'win':
        tone(ctx, 440, .3, 0, .06, 'triangle', 880);
        tone(ctx, 880, .38, .16, .045, 'triangle', 1150);
        break;
      case 'turn': tone(ctx, 475, .075, 0, .035, 'sine', 635); break;
      case 'click': tone(ctx, 520, .07, 0, .03, 'triangle', 340); break;
    }
  }

  // Browsers require a user gesture before an audio context can start.
  function unlock() {
    if (!enabled) return;
    try {
      context ??= createContext();
      if (context && !output) {
        output = context.createGain();
        output.gain.value = volume;
        output.connect(context.destination);
      }
      if (!loop) syncIsland();
      if (context?.state === 'suspended') void context.resume().catch(() => {});
    } catch {
      // A later gesture may be able to start audio.
    }
  }

  function play(kind: SoundKind) {
    try {
      if (!enabled || !volume || context?.state !== 'running') return;
      if (profile === 'classic') return playEffect(context, kind);
      const pitch = { click: 390, dice: 280, step: 350, income: 770, property: 620, expense: 190,
        build: 310, auction: 490, event: 550, win: 920, turn: 660 }[kind];
      const soft = profile === 'soft';
      const hits = kind === 'dice' ? 3 : 1;
      for (let i = 0; i < hits; i++) {
        const frequency = pitch * (1 + i * .12);
        if (soft) tone(context, frequency, .12, i * .075, .022, 'sine', frequency * .92);
        else tone(context, frequency * 1.4, .055, i * .065, .065, 'triangle', frequency * .48);
      }
    } catch {
      // Unavailable audio must not abort a command or its animation.
    }
  }

  return {
    unlock, play,
    set volume(percent: number) {
      volume = Math.min(100, Math.max(0, percent)) / 100;
      if (output) output.gain.value = volume;
    },
    set profile(value: typeof profile) { profile = value; },
    get enabled() { return enabled; },
    set enabled(value: boolean) { enabled = value; syncIsland(); },
    set islandVisible(value: boolean) { visible = value; syncIsland(); },
    set ambience(value: Soundscape) {
      if (scene !== value) { scene = value; syncIsland(); }
    },
    set ambienceVolume(value: number) { level = Math.min(100, Math.max(0, value)) / 100; syncIsland(); },
  };
}
