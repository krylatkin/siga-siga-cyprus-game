import assert from 'node:assert/strict';
import { createSoundEffects } from '../src/audio/effects.mts';

for (const unavailable of [() => null, () => { throw new Error('No audio device'); }]) {
  const effects = createSoundEffects(unavailable);
  effects.unlock();
  effects.play('dice');
}

let created = 0, started = 0, resumed = 0;
const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
const node = () => ({ connect() {}, start() { started++; }, stop() {} });
const context = {
  state: 'suspended', currentTime: 0, sampleRate: 44100,
  async resume() { resumed++; this.state = 'running'; },
  createOscillator: () => ({ ...node(), frequency: param }),
  createGain: () => ({ ...node(), gain: param }),
  createBiquadFilter: () => ({ ...node(), frequency: {}, Q: {} }),
  createBufferSource: node,
  createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
};
const effects = createSoundEffects(() => { created++; return context; });
effects.enabled = false;
effects.unlock();
assert.equal(created, 0);
effects.enabled = true;
effects.unlock();
effects.unlock();
assert.equal(created, 1);
assert.equal(resumed, 1);
const random = Math.random;
let samples = 0;
try {
  Math.random = () => { samples++; return .5; };
  effects.play('dice');
} finally {
  Math.random = random;
}
assert.equal(samples, 0);
assert.equal(started, 7);
effects.volume = 0;
effects.play('click');
assert.equal(started, 7);
effects.volume = 60;
effects.enabled = false;
effects.play('click');
assert.equal(started, 7);
effects.enabled = true;
context.createGain = () => { throw new Error('Audio unavailable'); };
effects.play('property');
console.log('PASS: gesture, mute, optional Web Audio and isolated dice noise.');

{
  let loops = 0;
  const audio = createSoundEffects(() => ({
    ...context, state: 'running',
    createGain: () => ({ connect() {}, disconnect() {}, gain: { setTargetAtTime() {} } }),
    createBufferSource: () => ({ connect() {}, disconnect() {}, start() { loops++; }, stop() { loops--; } }),
  }));
  audio.ambience = 'surf';
  assert.equal(loops, 0);
  audio.unlock();
  assert.equal(loops, 1);
  audio.ambience = 'rain';
  audio.unlock();
  assert.equal(loops, 1);
  audio.islandVisible = false;
  assert.equal(loops, 0);
  audio.islandVisible = true;
  audio.ambience = 'crickets';
  assert.equal(loops, 1);
  audio.enabled = false;
  assert.equal(loops, 0);
}
