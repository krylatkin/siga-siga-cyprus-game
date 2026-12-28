import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Single draw call per rigid object, even for the little windows and roof tiles.
export class Sculpture {
  parts: T.BufferGeometry[] = [];
  add(shape: T.BufferGeometry, color: string, x: number, y: number, z: number) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const c = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i=0; i<colors.length; i+=3) c.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors,3));
    this.parts.push(g.translate(x,y,z));
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0) {
    this.add(new T.BoxGeometry(w,h,d).rotateY(yaw),c,x,y,z);
  }
  oval(c:string,x:number,y:number,z:number,w:number,h=w,d=w,angle=0) {
    this.add(new T.SphereGeometry(1,12,8).scale(w,h,d).rotateZ(angle),c,x,y,z);
  }
  drum(c:string,x:number,y:number,z:number,r:number,h:number,base=r,n=12) {
    this.add(new T.CylinderGeometry(r,base,h,n),c,x,y,z);
  }
  mesh(material:T.MeshBasicMaterial|T.MeshStandardMaterial = new T.MeshStandardMaterial({vertexColors:true,roughness:.52})) {
    const geometry = mergeGeometries(this.parts);
    this.parts.forEach(p=>p.dispose());
    this.parts.length=0;
    return new T.Mesh(geometry,material);
  }
}
