import assert from 'node:assert/strict';
import {Scene, HemisphereLight, DirectionalLight, Box3, Vector3} from 'three';
import {pawn} from '../src/renderers/mediterranean/models.mts';
import {harbour} from '../src/renderers/mediterranean/harbour.mts';
import {paphosFort} from "../src/renderers/mediterranean/fort.mts";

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
