import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { simulate, normals } from '../src/renderers/mediterranean/throw.mts';

for (let a = 1; a <= 6; a++) {
  for (let b = 1; b <= 6; b++) {
    const frames = simulate([a,b], 1 + (a*6+b)%5);
    const final = frames.at(-1).sort((p,q) => p.position.x-q.position.x);
    assert.ok(frames[0][0].position.y > final[0].position.y);
    assert.ok(final[1].position.x-final[0].position.x > 8);
    for (const [i,face] of [a,b].entries()) {
      assert.equal(final[i].position.y,4);
      const top = new Vector3(...normals[face-1]).applyQuaternion(final[i].rotation);
      assert.ok(top.y > .99999, 'Incorrect face for ' + [a,b]);
    }
  }
}
console.log('PASS: all 36 physical dice outcomes');
