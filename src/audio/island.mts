export type Soundscape = 'off' | 'surf' | 'rain' | 'crickets';

// Render once per scene, independently of the dice and deck random source.
export function islandBuffer(context: AudioContext, scene: Exclude<Soundscape, 'off'>) {
  const rate = 16000, seconds = 16;
  const buffer = context.createBuffer(1, rate * seconds, rate);
  const samples = buffer.getChannelData(0);
  let seed = 193, low = 0, swell = 0;
  const tau = Math.PI * 2;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const time = i / rate;
    low += .105 * (noise - low);
    swell += .023 * (low - swell);
    const wave = .5 + .32 * Math.sin(tau * time * 3 / seconds) + .18 * Math.sin(tau * time / 4);
    let sample = (low * .34 + swell * .45) * (.2 + wave);
    if (scene === 'rain') sample += noise * .085 + (noise > .993 ? .18 : 0);
    if (scene === 'crickets') {
      const phrase = (time * 13 / seconds) % 1;
      const chirp = phrase < .36 ? Math.sin(phrase * tau * 5.5) ** 4 : 0;
      sample = sample * .34 + chirp * .018 * Math.sin(tau * 3380 * time + Math.sin(time * tau * 6));
    }
    samples[i] = sample * Math.min(1, i / 256, (samples.length - i - 1) / 256);
  }
  return buffer;
}
