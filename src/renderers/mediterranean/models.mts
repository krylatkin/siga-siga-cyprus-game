import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { normals, size } from './throw.mts';

// Bake the waterfront into one coloured mesh, including reflections and lamps.
export function harbour() {
  const parts: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, color: string, x: number, y: number, z: number) {
    const part = shape.index ? shape.toNonIndexed() : shape;
    const c = new T.Color(color);
    const colors = new Float32Array(part.attributes.position.count * 3);
    for (let i=0; i<colors.length; i+=3) c.toArray(colors, i);
    part.setAttribute('color', new T.BufferAttribute(colors,3));
    parts.push(part.translate(x,y,z));
  }
  const block = (x:number,y:number,z:number,w:number,h:number,d:number,c:string) =>
    add(new T.BoxGeometry(w,h,d),c,x,y,z);
  block(0,-2,0,100,1,100,'#073761');
  for (let i=0;i<380;i++) {
    const x = Math.sin(i*37)*34, z = Math.cos(i*13)*34;
    block(x,-1.47,z,.3+(i%11)*.19,.02,.08,i%4 ? '#10527a':'#2586a4');
  }
  // Curved quay of limestone houses with terracotta roofs.
  for (let i=-7;i<=7;i++) {
    const x = i*4.3, z = -23.8 + i*i*.205;
    const h = 3 + Math.cos(i*7)*1.6;
    block(x,-.9,z-1,4.35,1.8,8,'#957551');
    block(x,h/2,z,3.5,h,3.4,i%2 ? '#f5cb92':'#eee1c5');
    block(x,.04,z+2.94,4.3,.15,.13,'#ffe3a2');
    add(new T.DodecahedronGeometry(3.2).scale(1.1,.9,1.1),'#154854',x,0,z-4.3);
    add(new T.ConeGeometry(3,1.8,4).rotateY(Math.PI/4),'#bd5335',x,h+.85,z);
    for (const dx of [-1,1]) block(x+dx,h*.6,z+1.73,.65,.95,.12,'#ffb942');
    block(x,.75,z+1.8,.72,1.5,.1,'#193b50');
    block(x,1,z+2.7,.12,2,.12,'#182839');
    add(new T.SphereGeometry(.38,8,6),'#ffdf76',x,2,z+2.7);
    for(let n=0;n<6;n++) block(x+.28*Math.sin(n+i),-1.42,z+3.5+n*.58,
      1.2-n*.12,.02,.27,n<3?'#ffc157':'#a4784b');
    add(new T.ConeGeometry(1.25,6,7),'#115248',x+2,3,z-2);
  }
  block(0,-.7,1,41,1.4,27,'#c79854');
  block(0,.01,1,40,.1,26,'#124352');
  block(0,.08,1,38,.1,24,'#11605e');
  for (const s of [-1,1]) {
    block(0,.15,1+s*11,36,.03,.13,'#edc170');
    block(s*18,.15,1,.13,.03,22,'#edc170');
    for (const t of [-1,1]) {
      add(new T.BoxGeometry(1.6,.1,1.6).rotateY(Math.PI/4),'#edc170',s*18,.16,1+t*11);
      add(new T.BoxGeometry(.8,.12,.8).rotateY(Math.PI/4),'#0c504f',s*18,.19,1+t*11);
    }
    const x = 20*s, z = s*3+23;
    add(new T.CylinderGeometry(3,2,1,8).scale(1,.9,.42),'#b5543c',x,-.9,z);
    block(x,2,z,.17,6,.17,'#fadb98');
    block(x+.5,-1.4,z+1,6,.05,.22,'#73cbd4');
    block(x+1,-1.4,z+1.6,4,.05,.18,'#73cbd4');
    add(new T.ConeGeometry(2,5,3).scale(1,1,.15),'#ffefcc',x,2.4,z);
  }
  // Lighthouse and harbour wall at the mouth of the marina.
  for (let i=0;i<17;i++) {
    const x = -12+i*1.5, z=29.3-Math.cos(i*.21)*2;
    block(x,-.95,z,1.6,1.3,1.45,'#ad8b70');
    if(i%3===0) add(new T.SphereGeometry(.29,8,6),'#ffbc47',x,-.15,z);
  }
  for (let i=0;i<4;i++) add(new T.CylinderGeometry(1.5-i*.17,1.67-i*.17,1.95,12),
    i%2?'#b53428':'#fff3da',-12,.6+i*1.9,27.3);
  add(new T.CylinderGeometry(1.6,1.6,.45,16),'#20384c',-12,7.4,27.3);
  add(new T.CylinderGeometry(.95,.95,1.5,12),'#ffcb48',-12,8.35,27.3);
  add(new T.ConeGeometry(1.6,1.25,12),'#b53428',-12,9.7,27.3);
  const geometry = mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
}

export function pawn(color: string, active: boolean) {
  const group = new T.Group();
  const profile = [[0,0],[1.68,0],[1.8,.35],[1.6,.72],[1.2,.9],[.75,2.4],
    [1,2.7],[.75,3],[1.1,3.4],[1.22,4],[1.06,4.6],[.6,5.05],[0,5.2]];
  group.add(new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),24),
    new T.MeshStandardMaterial({color,roughness:.21})));
  const rim = new T.Mesh(new T.TorusGeometry(1.73,active?.27:.12,8,32),
    new T.MeshBasicMaterial({color:active?'#ffcd42':'#fff4d3'}));
  rim.rotation.x=Math.PI/2;
  rim.position.y=.36;
  group.add(rim);
  return group;
}

export function die(material: T.MeshStandardMaterial, dots: T.MeshBasicMaterial) {
  const cube = new T.Mesh(new RoundedBoxGeometry(size,size,size,3,.94), material);
  const pip = new T.CircleGeometry(.65,16);
  normals.forEach((normal,i)=>{
    const face = new T.Group();
    face.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...normal));
    const pattern = ['4','08','048','0268','02468','023568'][i];
    for (const digit of pattern) {
      const dot = new T.Mesh(pip,dots);
      dot.position.set((+digit%3-1)*2.1,(Math.floor(+digit/3)-1)*2.1,size/2+.025);
      face.add(dot);
    }
    cube.add(face);
  });
  return cube;
}
