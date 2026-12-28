import { Body, Box, Vec3, World } from 'cannon-es';
import { Quaternion, Vector3 } from 'three';

export const size = 8;
export const normals = [[0,1,0],[1,0,0],[0,0,1],[0,0,-1],[-1,0,0],[0,-1,0]];
export const up = new Vector3(0,1,0);
export const faceUp = (face: number) => new Quaternion().setFromUnitVectors(
  new Vector3(...normals[face - 1]), up);

// Record a rigid-body throw, then rotate the markings in each cube's local
// coordinates. Cube symmetry preserves every contact and the engine's result.
export function simulate(faces: readonly number[], variant: number) {
  const world = new World({ gravity: new Vec3(0,-180,0) });
  world.defaultContactMaterial.restitution = .34;
  world.defaultContactMaterial.friction = .42;
  function box(x: number, y: number, z: number, w: number, h: number, d: number, mass = 0) {
    const body = new Body({ mass, position: new Vec3(x,y,z), shape: new Box(new Vec3(w,h,d)) });
    world.addBody(body);
    return body;
  }
  box(0,-1,0,20,1,13);
  for (const sign of [-1,1]) {
    box(sign*20,12,0,1,24,14);
    box(0,12,sign*13,20,24,1);
  }
  const dice = faces.map((_, i) => {
    const s = i ? 1 : -1;
    const body = box(s*12,12+i*3,s*3,4,4,4,1);
    body.velocity.set(-s*36,9, -s*6);
    body.angularVelocity.set(9+s*variant,6*s,13*s);
    body.quaternion.setFromEuler(.3*variant,.7*i,.5);
    return body;
  });
  const frames = Array.from({length: 181}, () => {
    world.step(1/120);
    return dice.map(({position:p, quaternion:q}) => ({
      position: new Vector3(p.x,p.y,p.z), rotation: new Quaternion(q.x,q.y,q.z,q.w),
    }));
  });
  const last = frames.at(-1)!;
  // A cocked pair can rest against a wall or on each other. Ease both
  // dice back to the middle of the tray for an unobstructed final reading.
  const targets = last.map(({rotation,position}, i) => {
    const slot = position.x < last[1-i].position.x ? 0 : 1;
    const normal = new Vector3(...normals[faces[slot]-1]);
    const top = new Vector3().copy(up).applyQuaternion(rotation.clone().invert());
    const axis = normals.map(n => new Vector3(...n)).sort((a,b) => b.dot(top)-a.dot(top))[0];
    const correction = new Quaternion().setFromUnitVectors(up, axis).multiply(faceUp(faces[slot]));
    for (const frame of frames) frame[i].rotation.multiply(correction);
    return {
      position: new Vector3(slot ? 5.3 : -5.3,4,0),
      rotation: new Quaternion().setFromUnitVectors(normal.applyQuaternion(rotation), up).multiply(rotation),
    };
  });
  for (let k=1; k<=24; k++) {
    const t = k/24;
    frames.push(last.map((pose,i) => ({
      position: pose.position.clone().lerp(targets[i].position,t),
      rotation: pose.rotation.clone().slerp(targets[i].rotation,t),
    })));
  }
  return frames;
}
