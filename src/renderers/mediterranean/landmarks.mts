import * as T from 'three';
import { Sculpture } from './sculpt.mts';
import { paphosFort } from './fort.mts';

const ivory='#fff3d4', white='#f9ffff', honey='#f8b438', navy='#153355', jade='#13765e';
const sea='#168cba', teal='#25c7c0', red='#d75832', sand='#deb17b', charcoal='#323446';
const {sin,cos,PI}=Math;

// Local units: the largest diorama is about 13 units across. Only independently
// animated parts and warm light sources need a draw call of their own.
export function landmark(index:number, detailed:boolean) {
  const root=new T.Group();
  const body=new Sculpture(), lights=new Sculpture();
  const movements: ((time:number)=>void)[]=[];
  const box=body.box.bind(body), drum=body.drum.bind(body), oval=body.oval.bind(body);
  const segments=detailed?36:14;
  function actor(part:Sculpture, animate:(mesh:T.Mesh,t:number)=>void) {
    const mesh=part.mesh();
    root.add(mesh);
    movements.push(t=>animate(mesh,t));
  }
  function base(c:string){
    drum('#996341',0,-.32,0,6.34,.4,6.12,segments);
    drum(ivory,0,-.11,0,6.4,.15,6.34,segments);
    drum(c,0,0,0,6.32,.12,6.32,segments);
  }
  function tree(x:number,z:number,h=3,y=0){
    drum('#875536',x,y+h*.32,z,.13,h*.65);
    drum(jade,x,y+h*.66,z,.04,h*.88,h*.24,7);
    if(detailed) drum('#469343',x,y+h*.86,z,0,h*.56,h*.17,7);
  }
  function palm(x:number,z:number,y=0){
    drum('#9f673b',x,y+1.54,z,.1,3,.18);
    for(let i=0;i<6;i++) {
      const a=i*PI/3;
      body.add(new T.SphereGeometry(1,8,4).scale(.98,.15,.28).rotateZ(-.32).rotateY(a),
        i%2?'#2a8646':'#78ab34',x+.72*cos(a),y+3,z-.72*sin(a));
    }
  }
  function beam(m:Sculpture,c:string,from:number[],to:number[],width:number){
    const a=new T.Vector3(...from), b=new T.Vector3(...to), mid=a.clone().lerp(b,.5);
    const g=new T.CylinderGeometry(width,width,a.distanceTo(b),6);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize()));
    m.add(g,c,mid.x,mid.y,mid.z);
  }
  function curve(m:Sculpture,c:string,coords:number[][],width:number){
    const path=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
    m.add(new T.TubeGeometry(path,segments,width,7),c,0,0,0);
  }
  function pool(x:number,z:number,y:number,width:number){
    box(white,x,y,z,width+.44,.32,2.38);
    box(teal,x,y+.16,z,width,.09,2.02);
    const ripple=new Sculpture();
    for(let i=0;i<6;i++) ripple.box('#ccffff',i*.66-1.6,0,sin(i*12)*.59,.48,.02,.07);
    actor(ripple,(mesh,t)=>{ mesh.position.set(x+.38*sin(t*2),y+.23,z+.18*cos(t)); });
  }
  function passport(){
    base('#aeccb6');
    box(navy,-1,.37,0,5.6,.68,8,-.25);
    box(ivory,-1,.49,0,5.51,.34,7.88,-.25);
    box(navy,-1,.75,0,5.6,.18,8,-.25);
    drum(honey,-1,.86,0,1.58,.08,1.58,segments);
    for(const z of [-1,0,1]) box(navy,-1,.91,z*.64,2.66,.08,.14);
    for(const x of [-1,1]) box(navy,-1+x*.61,.91,0,.12,.08,2.6);
    box(honey,-1.69,.87,-2.62,3.8,.06,.36,-.25);
    box('#fffcdf',2.57,.96,.8,4.6,.18,5.2,.27);
    for(let i=0;i<3;i++) box('#8297a2',2.2+i*.11,1.06,-.93+.43*i,2.44,.05,.12,.27);
    body.add(new T.TorusGeometry(1.13,.14,6,segments).rotateX(PI/2),red,2.73,1.08,1.42);
    const stamp=new Sculpture();
    stamp.drum(charcoal,0,.19,0,1.35,.37);
    stamp.drum(red,0,.71,0,.5,.75,1.29);
    stamp.oval(red,0,1.55,0,.76,1,.76);
    actor(stamp,(m,t)=>m.position.set(2.73,1.1+2.42*Math.min(1,3*(1-cos(t*2))),1.42));
  }
  function reservoir(){
    base('#226d8c');
    for(let i=0;i<12;i++){
      const a=PI*i/11, x=4.75*cos(a), z=-4.5*sin(a);
      body.add(new T.DodecahedronGeometry(1).scale(1.85,2.5+sin(a*5),1.83),i%2?'#7b9b45':'#407c51',x,.45,z);
      if(detailed) tree(x,z,2.3,1.65);
    }
    drum('#35b9d1',0,1,-1.35,4.15,1.94,4.15,segments);
    for(let i=-6;i<=6;i++){
      const x=i*.73,z=3.18-.078*x*x;
      box('#c1a68b',x,1.14,z,.84,2.28,.86,Math.atan(.156*x));
      box(ivory,x,2.36,z,.9,.18,1,Math.atan(.156*x));
    }
    drum('#dccab2',2.23,1.88,.27,.54,3.74);
    drum(navy,2.23,3.73,.27,.75,.41);
    drum(ivory,2.23,4,.27,.9,.17);
    box('#55d6df',0,1.27,3.78,2.28,2.53,.39);
    for(let i=0;i<3;i++){
      const foam=new Sculpture();
      for(let j=0;j<3;j++) foam.box(white,(j-1)*.71,.12*sin(i+j),0,.19,.3,.08);
      actor(foam,(m,t)=>m.position.set(0,2.22-((t*3+i*.66)%1.98),4));
    }
    for(let i=0;i<9;i++) oval('#c4ffff',sin(i*5)*1.25,.18,4.1+.36*cos(i),.38,.22,.42);
  }
  function amathus(){
    base('#dbb778');
    for(let i=0;i<3;i++) box(i===1?sand:ivory,0,.18+i*.36,-.36,9.42-i*.7,.36,6.6-i*.65);
    for(const x of [-3,0,3]){
      box(sand,x,1.24,-1,1.57,.33,1.57);
      drum('#e9bb86',x,3.51,-1,.49,4.36,.63,segments);
      if(detailed) for(let j=0;j<12;j++){
        const a=PI*j/6;
        beam(body,ivory,[x+.58*cos(a),1.48,-1+.58*sin(a)],[x+.46*cos(a),5.58,-1+.46*sin(a)],.073);
      }
      drum(ivory,x,5.71,-1,.83,.48,.47);
      box(sand,x,6.03,-1,1.75,.28,1.75);
    }
    box('#ecce9f',-1.52,6.41,-1,4.99,.53,1.52);
    for(let i=0;i<7;i++) box(i%2?sand:ivory,i-3,1.39,1.42,.84,.61,.8,i*.32);
    const gulls=new Sculpture();
    for(const s of [-1,1]) for(const k of [-1,1])
      beam(gulls,white,s===1?[2,0,0]:[-1,1,1],s===1?[2+k, .45,.2]:[-1+k,1.45,1.2],.1);
    actor(gulls,(m,t)=>m.position.set(2.2*sin(t),6.32+.41*cos(2*t),2*cos(t)));
  }
  function coffee(){
    base('#cc9e68');
    drum(white,-1.5,.28,.7,3.77,.45,3.19,segments);
    drum(sea,-1.5,.54,.7,3.43,.09,3.43,segments);
    drum(white,-1.5,.6,.7,3.16,.07,3.16,segments);
    drum(ivory,-1.5,1.89,.7,2.17,2.58,1.46,segments);
    drum('#622d17',-1.5,3.2,.7,1.98,.07,1.98,segments);
    body.add(new T.TorusGeometry(.92,.22,6,segments),white,-3.59,2,.7);
    curve(body,'#079a9d',[[1.31,4.46,0],[1.87,5.81,0],[3.93,5.9,0],[4.51,4.28,0],[3,2.65,0],[3,2,0]],.52);
    oval(teal,3,.85,0,.59);
    const steam=new Sculpture();
    for(const x of [-2.26,-1]) curve(steam,white,[[x,0,0],[x-.2,.59,0],[x+.23,1.3,0],[x,2.2,0]],.098);
    actor(steam,(m,t)=>{m.position.set(.13*sin(t),3.37,.7);m.scale.y=.93+.32*sin(t*2);});
  }
  function villa(){
    base('#78a858');
    box(sand,0,.45,0,9,.81,7.6);
    for(let floor=0;floor<2;floor++){
      const y=floor*2.08;
      box('#226080',0,y+1.9,-1.31,7-floor*2,2,3.71);
      box(white,0,y+2.91,-1.31,8.48-floor*2,.41,4.72);
      for(const s of [-1,1]) box(ivory,s*(3.52-floor),y+1.91,-1.31,.45,2,4.3);
      if(detailed) for(let i=-2;i<=2;i++) box(white,i,y+1.91,.56,.11,1.81,.12);
    }
    tree(-4.54,-1,4.7);
    tree(-4.74,1.48,3.92);
    palm(4,-1);
    pool(0,2.52,1,6.95);
  }
  function port(){
    base(sea);
    box('#bb9c78',0,.35,-2,9.7,.64,3.82);
    box(navy,-.5,.68,2.44,8.7,1.19,2.37);
    box(white,-3.56,2,2.44,1.63,1.6,2.21);
    box(navy,-3.56,2.35,2.44,1.71,.38,2.29);
    for(let i=0;i<3;i++) for(const j of [0,1]) box([red,honey,teal][(i+j)%3],-1.62+1.47*i,1.71+j*.9,2.41,1.4,.83,2);
    for(const s of [-1,1]) beam(body,honey,[3+s*1.14,.55,-1.24],[3,7,-1.24],.28);
    box(honey,.26,6,-1.24,9.57,.48,.76);
    beam(body,charcoal,[3,7,-1.24],[-4,6,-1.24],.085);
    const lift=new Sculpture();
    lift.box(red,0,0,0,2.7,1.17,1.38);
    const cables=new Sculpture();
    for(const s of [-1,1]) cables.drum(charcoal,s,.5,0,.07,1);
    const height=(t:number)=>3.1+.75*sin(t*1.6);
    actor(lift,(m,t)=>m.position.set(-1.6,height(t),-1.24));
    actor(cables,(m,t)=>{
      m.position.set(-1.6,height(t),-1.24);
      m.scale.y=6-height(t);
    });
  }
  function marina(){
    base('#088eac');
    box('#e7c495',0,.32,-1.7,10.26,.62,4.2);
    for(let i=-1;i<=1;i++){
      const x=i*3.1,h=i===0?4.18:3.26;
      box(['#ffa87e','#f2ca86','#fcae72'][i+1],x,.64+h/2,-1.9,3,h,3.33);
      body.add(new T.ConeGeometry(2.56,1.26,4).rotateY(PI/4),red,x,1.25+h,-1.9);
      for(const s of [-1,1]){
        const u=x+s*.69;
        box(navy,u,1.24,-.2,1.08,1.32,.19);
        body.add(new T.CylinderGeometry(.54,.54,.19,12).rotateX(PI/2),navy,u,1.88,-.2);
        lights.box('#ffce72',u,1.38,-.09,.77,1.36,.1);
        box('#185e63',u,h-.11,-.21,.69,1,.24);
        if(detailed) {
          box(ivory,u,h-.65,-.06,.92,.16,.51);
          box(white,u,h-.12,-.06,.09,.91,.09);
          oval('#cf3365',u,h-.53,.16,.37,.14,.24);
        }
      }
    }
    for(const s of [-1,1]){
      palm(s*4.8,.22,.52);
      const hull=new Sculpture();
      hull.add(new T.CylinderGeometry(1,.71,.78,12).scale(1.09,1,2.1),white,0,0,0);
      hull.box(navy,0,.62,-.3,1.42,.51,2.14);
      hull.box(white,0,.97,-.3,1.53,.2,2.29);
      if(detailed){
        hull.box(navy,0,1.18,-.46,1,.39,1.17);
        hull.box(white,0,1.45,-.46,1.12,.16,1.32);
        hull.drum(white,0,1.78,-.59,.05,.79);
      }
      actor(hull,(m,t)=>{
        m.position.set(s*2,.48+.11*sin(t*2+s),3.12);
        m.rotation.set(.055*cos(t+s),.43,.09*sin(t*2+s));
      });
      for(let j=0;j<7;j++) lights.box('#ffb34e',s*.72+.14*sin(j),.085,.76+j*.52,.69-j*.07,.02,.16);
    }
    box(sand,0,.32,1.86,.64,.41,3.35);
  }
  function delMar(){
    base(sea);
    box(ivory,0,.58,-.26,10.58,.99,6.53);
    const floors=detailed?11:6;
    for(let k=0;k<floors;k++){
      const y=1.12+k*6.28/floors, height=6.28/floors;
      for(const s of [-1,1]){
        if(s===1 && k===floors-1) continue;
        // Stepped, asymmetric wings with continuous pale balcony ribbons.
        const width=k<3?5.18:4.7-1.6*(k-3)/floors;
        const x=s*(4.97-width/2+.24*cos(k*.73));
        const shape=new T.Shape();
        shape.absellipse(0,0,width*.56,1.91,0,2*PI,false,0);
        const deck=new T.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:false,curveSegments:detailed?14:7});
        body.add(deck.rotateX(-PI/2),white,x,y+height-.08,-1.09);
        body.add(new T.CylinderGeometry(1,1,height,segments).scale(width*.5,1,1.6),'#195075',x,y+height/2,-1.09);
        for(let j=0;j<(detailed?9:4);j++){
          const a=j*2*PI/(detailed?9:4);
          if((j+k)%3!==0) lights.box('#ffc259',x+sin(a)*width*.5,y+height*.48,-1.09+1.6*cos(a),.58,height*.62,.12,a);
        }
      }
    }
    pool(0,1.97,1.22,6.62);
    palm(-4.4,1.66,1);
    palm(4.4,1.66,1);
  }
  function letters(){
    base('#257890');
    box('#c88546',0,1.94,.09,9.21,3.82,1.24);
    const cards=new Sculpture();
    for(const s of [-1,1]){
      cards.box(white,s*1.93,0,0,4.73,3.7,.16);
      cards.box(s===1?'#70cce1':'#ffb96a',s*1.93,0,.11,4.3,3.26,.1);
      cards.box(sea,s*1.93,-.9,.18,4.28,.97,.08);
      cards.oval('#fff19e',s*2.7,.87,.23,.49,.5,.1);
      cards.box(ivory,s*1.6,.01,.27,1.41,1.17,.09);
      cards.add(new T.ConeGeometry(1.14,.91,4).scale(1,1,.13),red,s*1.6,.89,.26);
    }
    actor(cards,(m,t)=>{m.position.y=3.78+1.26*sin(t*1.55);m.rotation.z=.12*cos(t);});
    box(ivory,0,1.91,.78,9.27,3.8,.23);
    for(const s of [-1,1]) beam(body,sand,[0,1.68,.97],[s*4.55,3.78,.97],.1);
    body.add(new T.CylinderGeometry(.84,.84,.29,14).rotateX(PI/2),red,0,1.66,1.12);
  }
  function luxury(){
    base('#243e60');
    const gem=new Sculpture();
    gem.drum('#5cb8e4',0,-.96,0,2.57,2.23,.04,8);
    gem.drum('#bcf7ff',0,.73,0,1.54,1.16,2.57,8);
    const jewel=gem.mesh(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.14,metalness:.18}));
    root.add(jewel);
    movements.push(t=>{jewel.position.set(-1.48,2.72+.29*sin(t*2),0);jewel.rotation.y=t*.66;});
    for(let i=0;i<3;i++){
      const stack=new Sculpture();
      for(let j=0;j<=i+1;j++){
        stack.drum(honey,0,j*.57+.29,0,1.12,.49);
        stack.drum('#fff18b',0,j*.57+.55,0,1.06,.09);
      }
      actor(stack,(m,t)=>{
        m.position.set(1.81+i*.94,0,3.06-i*2.18);
        m.scale.y=.035+.965*(.5+.5*cos(t*2+i*.64));
      });
    }
  }

  const builders=[passport,reservoir,amathus,coffee,villa,port,marina,delMar,letters,luxury];
  if(index===15) root.add(paphosFort(detailed));
  else {
    const build=builders[index-30];
    if(!build) throw new RangeError('Unsupported landmark');
    build();
    root.add(body.mesh());
  }
  const lamp=lights.parts.length?lights.mesh(new T.MeshBasicMaterial({vertexColors:true})):null;
  if(lamp) root.add(lamp);
  const meshes:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial | T.MeshStandardMaterial>[]=[];
  root.traverse(obj=>{
    if(obj instanceof T.Mesh){
      meshes.push(obj);
      obj.castShadow=obj.receiveShadow=detailed;
    }
  });
  let pledged=false, brightness=.12;
  function update(time:number) {
    for(const move of movements) move(time);
    if(lamp) lamp.material.color.setScalar(brightness*(.94+.06*sin(time*2)));
  }
  function light(period:string) {
    brightness=period==='nightfall'?1.65:period==='sunset'?1.06:.18;
    lamp?.material.color.setScalar(brightness);
  }
  function mortgage(value:boolean) {
    if(pledged===value) return;
    pledged=value;
    for(const mesh of meshes){
      const tint=mesh.geometry.attributes.color;
      if(value) {
        mesh.userData.colors=tint.array.slice();
        for(let i=0;i<tint.count;i++){
          const g=(tint.getX(i)+tint.getY(i)+tint.getZ(i))/3;
          tint.setXYZ(i,g,g,g);
        }
      } else {
        tint.array.set(mesh.userData.colors);
        delete mesh.userData.colors;
      }
      tint.needsUpdate=true;
    }
  }
  function dispose() {
    for(const mesh of meshes){mesh.geometry.dispose();mesh.material.dispose();}
    root.removeFromParent();
  }
  update(0);
  return {root,update,light,mortgage,dispose};
}
