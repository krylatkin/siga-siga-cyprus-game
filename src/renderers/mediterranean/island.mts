import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Sculpture } from './sculpt.mts';

export function coast(x:number) { return -18.4 + .014*x*x + .85*Math.sin(x*.29); }

export function island() {
  const land=new Sculpture(), lamps=new Sculpture();
  const gold='#ffc35a', stone='#e7bd87', pine='#126253';
  function rock(x:number,y:number,z:number,r:number,h:number,c:string) {
    land.add(new T.DodecahedronGeometry(1).scale(r,h,r*.82).rotateY(x),c,x,y,z);
  }
  function tree(x:number,y:number,z:number,h:number){
    land.drum('#834222',x,y+h*.32,z,.13,h*.65);
    land.drum(pine,x,y+h*.68,z,0,h*.93,h*.22,7);
    land.drum('#26805a',x,y+h*.84,z,0,h*.68,h*.16,7);
  }
  function villa(x:number,z:number,h:number,hotel=false) {
    const w=hotel?6:3.28;
    land.box('#fff2cd',x,h/2,z,w,h,3.3);
    if(hotel) land.box('#dc7c49',x,h,z,w+.35,.36,3.65);
    else land.add(new T.ConeGeometry(2.62,1.58,4).rotateY(Math.PI/4),'#d45931',x,h+.76,z);
    for(let i=0;i<(hotel?3:1);i++) {
      const y=.82+i*1.53;
      land.box('#287180',x,y,z+1.66,.68,1.42,.09);
      for(const sign of [-1,1]){
        for(let j=1;j<=(hotel?2:1);j++){
          land.box('#53404b',x+sign*j*1.1,y,z+1.68,.78,1.1,.08);
          lamps.box(gold,x+sign*j*1.1,y,z+1.74,.52,.79,.06);
        }
      }
      if(hotel) land.box(stone,x,y-.6,z+1.83,w,.18,.61);
    }
    land.drum('#9a5945',x+1,h+.58,z-.5,.24,1.56);
  }
  // The headlands follow the same curve as the road. Keep mountains inside the tile ring.
  for(let i=-16;i<=16;i++) {
    const x=i*1.94,z=coast(x);
    rock(x,-.96,z-1.6,3,1.42,'#ce9462');
    rock(x,-1,z+1,1.18,1.07,stone);
    rock(x,-.5,z-5,4,1.54,'#698451');
    const height=3.5+3*Math.cos(.42*x)**2;
    rock(x,.3,z-6,3.8,height,'#40665b');
    if(i%3===0) rock(x,height*.71,z-6,2.4,height*.5,'#8e9080');
    tree(x,1,z-3.1,3+(i%3)*.65);
    const yaw=-Math.atan((coast(x+1)-coast(x-1))/2);
    land.box('#edc38c',x,.04,z,3.5,.57,3.7,yaw);
    land.box('#495362',x,.36,z,3.6,.1,2.13,yaw);
    land.box('#fff0bc',x,.44,z,.84,.03,.095,yaw);
    if(i%2===0){
      land.drum('#3c3948',x,1.18,z+1.32,.08,1.8);
      lamps.oval('#ffdb80',x,2.15,z+1.32,.29);
    }
  }
  for(const x of [-27,-22,-17,-3,2,9,15,20,25,30]) {
    villa(x,coast(x)-3.36, x===9||x===-17?5:2.6+Math.sin(x)*.53, x===9||x===-17);
  }
  // Sandstone fort with crenellated towers.
  land.box(stone,-10,2.1,-19.35,7,4.2,4.5);
  land.box('#513438',-10,1.15,-17,1.44,2.4,.22);
  for(const x of [-13,-7]) {
    land.drum(stone,x,3,-17.5,1.46,6,1.8);
    land.drum('#ac7046',x,5.55,-17.5,1.68,.33);
    for(let i=0;i<8;i++) land.box(stone,x+1.2*Math.sin(i*Math.PI/4),6.2,-17.5+1.2*Math.cos(i*Math.PI/4),.52,.8,.52);
    lamps.box(gold,x,4,-16,.34,.82,.16);
  }
  // Small marina, a breakwater and the white and red beacon.
  for(let i=0;i<14;i++){
    const x=-29+i*1.36,z=18.5+Math.sin(i*.142)*9;
    rock(x,-.67,z,1.65,1.15,i%2?stone:'#b38669');
    if(i%3===0) lamps.oval(gold,x,.56,z,.24);
  }
  for(let i=0;i<4;i++) land.drum(i%2?'#cf4031':'#fff4d5',-11.4,.65+i*1.9,27.1,1.54-i*.18,1.94,1.72-i*.18);
  land.drum('#16293e',-11.4,7.46,27.1,1.6,.42);
  lamps.drum('#ffe19b',-11.4,8.35,27.1,1,1.5);
  land.drum('#bd4732',-11.4,9.78,27.1,0,1.45,1.63);
  for(let i=0;i<9;i++){
    const x=18+i*1.64,z=29-1.36*i;
    rock(x,-.72,z,3.15,1.84,'#bb8a55');
    rock(x,.31,z,2.73,1.07,'#689550');
    if(i%2===0) tree(x,1,z,4.4);
  }
  villa(26,22,4.9,true);
  villa(22,25,3);
  land.box('#c98552',11,.05,28,16,.68,1.24);
  for(const x of [4,9,14]) {
    land.box('#c98552',x,0,25,.75,.72,6);
    lamps.oval(gold,x,.59,22,.27);
    land.drum('#fff5cc',x+1.7,-.49,24,.94,1.18,.67,8);
    land.box('#d64c32',x+1.7,.1,24,1.5,.5,3.1);
    land.box('#fff4cc',x+1.7,.6,24,1.34,.65,1.6);
  }
  // Brass rail around the felt throwing surface.
  for(const [w,h,d,y,c] of [[41,1.54,27,-.8,'#865233'],[40.6,.31,26.6,-.04,'#e7ab54'],[39.5,.12,25.5,.06,'#0e5555']] as const)
    land.add(new RoundedBoxGeometry(w,h,d,2,.8),c,0,y,1);
  for (const s of [-1,1]){
    land.box(gold,0,.14,1+s*11,36,.03,.12);
    land.box(gold,s*18,.14,1,.12,.03,22);
    for(const t of [-1,1]) land.box(gold,s*18,.17,1+t*11,1.4,.13,1.4,Math.PI/4);
  }
  return {land:land.mesh(),lamps:lamps.mesh(new T.MeshBasicMaterial({vertexColors:true}))};
}
