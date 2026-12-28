import * as T from 'three';
import { Sculpture } from './sculpt.mts';

// Local coordinates: the harbour entrance faces +Z. One mesh for the entire diorama.
export function paphosFort(detailed = false) {
  const model = new Sculpture();
  const stone = ['#d3a26d','#e7bd87','#dbb07b','#c49463','#edc692','#dfb77f'];
  let seed = 15;
  function sample() {
    seed = Math.imul(seed,1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const block = () => stone[Math.floor(sample()*stone.length)];
  const cream = '#ffe0a2', dark = '#45302a';
  model.drum('#176978',0,-.27,0,6.65,.46,6.56,48);
  model.drum('#21acb7',0,-.04,0,6.6,.1,6.6,48);
  model.drum('#e6bc82',0,.12,-.7,4.35,.35,4.6,24);
  for(let i=0;i<(detailed?112:24);i++) {
    const a=i*2.4, r=4.15+sample()*.84;
    const x=r*Math.cos(a), z=r*Math.sin(a)-.7;
    const size=.27+sample()*.53;
    if(Math.abs(x)<.95 && z>0) continue;
    model.add(new T.DodecahedronGeometry(size).scale(1,.82,.92).rotateY(a),
      ['#b5885a','#926944','#e7c090','#916e58'][i%4],x,.06,z);
    if(detailed) model.box('#c3f5e5',x*1.14,.022,z*1.14,.23+sample()*.42,.015,.065,-a+1.57);
  }

  // Battered limestone walls with staggered courses around a recessed roof terrace.
  const rows=detailed?12:4;
  for(let side=0;side<4;side++) {
    const angle=side*Math.PI/2;
    function wall(c:string,x:number,y:number,r:number,w:number,h:number,d:number) {
      model.box(c,x*Math.cos(angle)+r*Math.sin(angle),y,
        r*Math.cos(angle)-x*Math.sin(angle)-.7,w,h,d,angle);
    }
    for(let i=0;i<rows;i++){
      const span=3.46-.49*i/rows, h=3.45/rows;
      const y=.32+(i+.5)*h;
      const gate=side===0 && y<2.35;
      const count=detailed?10+i%2:3;
      for(let j=0;j<count;j++){
        const left=span*(2*j/count-1), right=left+2*span/count;
        const edge=.86;
        function course(lo:number,hi:number) {
          if(hi-lo<.005) return;
          wall(block(),(lo+hi)/2,y,span-.34,(hi-lo),h,.68+sample()*.052);
        }
        if(gate) {
          course(left,Math.min(right,-edge));
          course(Math.max(left,edge),right);
        } else course(left,right);
      }
    }
    wall('#ac764b',0,3.8,2.85,6.34,.17,.64);
    wall(cream,0,3.95,2.85,6.47,.16,.71);
    for(let j=-3;j<=3;j++) {
      wall(block(),j*.94,4.26,2.87,.56,.52,.52);
      if(detailed) wall(cream,j*.94,4.54,2.87,.6,.08,.56);
    }
    for(const x of [-1.96,1.96]){
      wall(dark,x,2.98,3.16,.19,.56,.13);
      wall(cream,x,2.66,3.19,.4,.09,.21);
    }
  }
  model.box('#bb8959',0,3.46,-.7,5.55,.29,5.55);
  model.box('#dcb17a',-.3,4.1,-1.34,2.38,1.15,1.94);
  model.box(cream,-.3,4.74,-1.34,2.56,.19,2.14);
  model.box(dark,-.3,4,-.34,.61,.92,.07);

  if(detailed) {
    for(let i=0;i<80;i++) {
      const a=i*2.4, r=5.1+sample()*1.23;
      model.box(i%3?'#5cccc5':'#bde6d7',Math.cos(a)*r,.018,Math.sin(a)*r,
        .15+.38*sample(),.012,.045,-a+Math.PI/2);
    }
    for(let i=0;i<12;i++){
      for(let j=0;j<3;j++)
        model.box(block(),(j-1)*.477,.758,2.7+i*.316,.468,.025,.303);
    }
  }

  // Timber doors and radial voussoirs.
  model.box(dark,0,1.49,2.06,1.85,2.38,.26);
  for(let j=-4;j<=4;j++){
    const x=j*.156, h=.9+Math.sqrt(.53-x*x);
    model.box(j%2?'#8f4d28':'#71371e',x,.68+h/2,2.24,.146,h,.13);
  }
  for(const s of [-1,1]){
    model.box(cream,s*.86,1.14,2.57,.34,1.14,.53);
    for(const y of [.96,1.44]) model.box('#342b2b',s*.43,y,2.34,.49,.08,.08);
  }
  for(let i=0;i<=12;i++){
    const a=i*Math.PI/12;
    model.add(new T.BoxGeometry(.37,.23,.55).rotateZ(a),i%2?cream:block(),
      .86*Math.cos(a),1.66+.86*Math.sin(a),2.56);
  }
  // Arched stone causeway, open below the deck.
  for(const z of [3.04,4.47,6.17]) model.box('#bd905e',0,.23,z,1.67,.61,.36);
  model.box('#e4b780',0,.64,4.47,1.72,.23,3.85);
  for(const s of [-1,1]){
    model.box(cream,s*.81,.82,4.47,.15,.23,3.83);
    for(let bay=0;bay<2;bay++) {
      for(let i=0;i<=10;i++) {
        const a=i*Math.PI/10;
        model.add(new T.BoxGeometry(.25,.23,.35).rotateX(-a),block(),
          s*.7,.56*Math.sin(a),3.54+bay*1.85+.84*Math.cos(a));
      }
    }
  }
  return model.mesh();
}
