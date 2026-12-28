import { Sculpture } from "./sculpt.mts";
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { normals, size } from './throw.mts';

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


export function pawn(index:number, color:string) {
  const base = new Sculpture();
  base.drum('#202a45',0,.17,0,2.24,.34);
  base.drum(color,0,.47,0,2.06,.32,2.24);
  const piece = base.mesh();
  const figure = new Sculpture();
  const cream='#fff1ce', ink='#21182b', rose='#ff9376';
  if(index<2) {
    const cat = index===0;
    const fur = cat?'#f68c24':'#948190';
    figure.oval(fur,0,0,0,1.96,1.57,1.24);
    for(const s of [-1,1]){
      if(cat) {
        figure.add(new T.ConeGeometry(.92,1.9,4).rotateZ(-s*.34),fur,s*1.27,1.28,0);
        figure.add(new T.ConeGeometry(.48,1.1,4).rotateZ(-s*.34),rose,s*1.33,1.41,.4);
        figure.oval(cream,s*.39,-.55,1.07,.6,.48,.32);
      } else {
        figure.oval(fur,s*1.04,1.55,0,.56,1.34,.42,-s*.39);
        figure.oval(rose,s*1.08,1.62,.35,.27,.87,.13,-s*.39);
      }
      figure.oval(ink,s*.78,.15,1.13,.26,.34,.19);
      figure.oval('#ffffff',s*.78-.06,.24,1.31,.088);
    }
    if(cat) {
      figure.oval('#833530',0,-.38,1.4,.22,.16,.13);
      for(const s of [-1,0,1]) figure.oval('#ae4c15',s*.44,1,.83,.13,.41,.13);
    } else {
      figure.oval(cream,0,-.8,1,1.33,.81,.62);
      for(const s of [-1,1]) figure.oval(ink,s*.49,-.77,1.58,.15);
      figure.oval(ink,0,1.37,0,.45,.69,.59);
    }
  } else if(index===2) {
    figure.add(new RoundedBoxGeometry(3.55,2.95,1.9,2,.4),cream,0,0,0);
    for(const k of [-1,0,1]) figure.box('#bd601c',k*.92,0,.97,.3,2.52,.05);
    figure.oval('#469339',.94,.76,1.14,.42,.88,.18,-.82);
  } else if(index===3) {
    figure.drum('#72351e',0,-.24,0,1.36,2.9,1);
    figure.drum('#e8a05d',0,.89,0,1.42,.84);
    figure.drum(cream,0,1.4,0,1.53,.32);
    figure.drum('#2eb3c9',0,-.63,0,1.27,.93,1.13);
    figure.add(new T.CylinderGeometry(.17,.17,1.85).rotateZ(-.35),'#e53a34',.73,2,0);
  } else if(index===4) {
    const pink='#ff558a';
    figure.oval(pink,0,-.95,0,1.81,.94,.87);
    figure.oval('#ff99a7',-.53,-.94,.66,1.1,.55,.3,-.25);
    const path = new T.CatmullRomCurve3([[.84,-1,0],[.4,.18,0],[.96,1.31,0],[.33,1.7,0]].map(p=>new T.Vector3(...p)));
    figure.add(new T.TubeGeometry(path,15,.3,8),pink,0,0,0);
    figure.oval(pink,.16,1.64,0,.82);
    figure.oval(cream,-.85,1.42,0,.67,.39,.39);
    figure.oval(ink,-1.34,1.1,0,.32,.6,.31,.52);
    figure.oval(ink,-.08,1.81,.76,.19);
  } else {
    figure.oval('#95ba28',0,-.23,0,1.44,1.87,1.32,-.4);
    figure.oval('#bc3021',.46,.57,1.19,.55,.58,.29);
    figure.oval('#2c7435',-.34,1.84,0,1.18,.44,.28,-.38);
    figure.oval('#5e9823',1.19,1.82,0,.89,.41,.25,.56);
  }
  const model=figure.mesh();
  model.rotation.x=-.8;
  model.position.y=2.35;
  model.scale.setScalar(.91);
  piece.add(model);
  const rim=new T.Mesh(new T.TorusGeometry(2.22,.19,6,36),new T.MeshBasicMaterial({color:'#ffdf52'}));
  rim.rotation.x=Math.PI/2;
  rim.position.y=.53;
  piece.add(rim);
  return {piece,rim};
}
