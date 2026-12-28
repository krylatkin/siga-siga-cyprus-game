import assert from 'node:assert/strict';
import {Scene, HemisphereLight, DirectionalLight, Box3, Vector3} from 'three';
import {pawn} from '../src/renderers/mediterranean/models.mts';
import {harbour} from '../src/renderers/mediterranean/harbour.mts';
import {paphosFort} from "../src/renderers/mediterranean/fort.mts";
import {landmark} from "../src/renderers/mediterranean/landmarks.mts";

const shapes = new Set();
for (let index=0;index<6;index++) {
  const {piece,rim}=pawn(index,'#2c8461');
  const figure=piece.children[0];
  const size=new Box3().setFromObject(piece).getSize(new Vector3());
  assert.ok(size.x<6 && size.z<7 && size.y<7);
  assert.equal(rim.parent,piece);
  shapes.add(figure.geometry.attributes.position.count);
}
assert.equal(shapes.size,6);
const scene=new Scene(), sun=new DirectionalLight(), sky=new HemisphereLight();
const port=harbour(scene,sun,sky);
port.light('daytime');
const noon=sun.intensity;
port.light('nightfall');
assert.ok(sun.intensity<noon);
const before=scene.children.map(obj=>obj.position.clone());
port.update(4);
assert.equal(scene.children.filter((obj,i)=>!obj.position.equals(before[i])).length,5);
console.log('PASS: six distinct pieces, harbour lighting and five moving models');

const compact=paphosFort(), detailed=paphosFort(true);
assert.ok(compact.geometry.attributes.position.count < detailed.geometry.attributes.position.count);
for (const model of [compact,detailed]) {
  const size=new Box3().setFromObject(model).getSize(new Vector3());
  assert.ok(size.x<14 && size.z<14 && size.y>4 && size.y<6);
  assert.equal(model.geometry.attributes.color.count,model.geometry.attributes.position.count);
  assert.ok(model.geometry.attributes.position.array.every(Number.isFinite));
}
console.log('PASS: compact and detailed Paphos geometry');

for (let index=30; index<40; index++) {
  for (const close of [false,true]) {
    const model=landmark(index,close);
    const parts=model.root.children;
    const positions=()=>parts.map(m=>m.matrix.toArray());
    model.update(0);
    model.root.updateMatrixWorld();
    const initial=positions();
    model.light('nightfall');
    model.update(1.13);
    model.root.updateMatrixWorld();
    assert.notDeepEqual(positions(),initial,'motion for cell '+index);
    const colors=parts.map(m=>m.geometry.attributes.color.array.slice());
    model.mortgage(true);
    for (const part of parts) {
      const {position,color}=part.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite));
      assert.equal(position.count,color.count);
      assert.ok(color.array.every((v,i)=>v===color.array[i-i%3]));
    }
    model.mortgage(false);
    parts.forEach((m,i)=>assert.deepEqual(m.geometry.attributes.color.array,colors[i]));
    scene.add(model.root);
    model.dispose();
    assert.equal(model.root.parent,null);
  }
}
console.log('PASS: ten animated landmarks at both detail levels, mortgage and release');
