import * as T from 'three';
import { coast,island } from './island.mts';
import { Sculpture } from './sculpt.mts';

const times = {
  morning:['#246d92','#4ce0d4','#ffcd9d',1.8,1.42,.26],
  daytime:['#096da3','#52f5df','#fff3d4',2.3,1.62,.12],
  sunset:['#34336a','#c98172','#ff9858',1.8,1.05,.86],
  nightfall:['#061631','#186798','#ffc274',1.08,1.03,1],
} as const;

// Vertex swell, rippled specular streaks and a broken reflection below each light.
function water() {
  const material = new T.ShaderMaterial({
    uniforms:{clock:{value:0},deep:{value:new T.Color()},shoal:{value:new T.Color()},glow:{value:0}},
    vertexShader:`
      uniform float clock;
      varying vec2 p;
      void main(){
        p = position.xz;
        float y = .17*sin(p.x*1.3+clock)*cos(p.y*1.7+clock);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(0.,y,0.),1.);
      }`,
    fragmentShader:`
      uniform float clock,glow;
      uniform vec3 deep,shoal;
      varying vec2 p;
      void main(){
        float x=p.x, z=p.y;
        float w=sin(z*4.+sin(x*.8+clock)+clock*1.4)+.42*cos(x*2.7+z*6.-clock);
        float shore=z+18.4-.014*x*x-.85*sin(.29*x);
        float d=min(abs(shore-1.),min(abs(length((p-vec2(-29.,29.))*vec2(.55,1.))-10.),length(p-vec2(23.,23.))*.45));
        vec3 c=mix(deep,shoal,.15+.68*exp(-.19*d)+.09*w);
        c+=vec3(.21,.35,.4)*smoothstep(1.19,1.42,w)*(.2+exp(-.4*d));
        float dx=abs(mod(x+1.94+.34*w,3.88)-1.94);
        float light=exp(-dx*2.7-abs(shore-2.)*.33);
        light+=exp(-abs(x+11.4+w*.55)*1.32-abs(z-27.)*.22);
        light+=exp(-abs(mod(x-1.5+w*.25,5.)-2.5)*2.-abs(z-22.)*.28)*step(1.,x)*step(x,17.);
        c+=vec3(1.,.47,.1)*light*glow*(.35+smoothstep(.2,1.25,w)*2.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const sea = new T.Mesh(new T.PlaneGeometry(100,100,60,60).rotateX(-Math.PI/2),material);
  sea.position.y=-1.24;
  return sea;
}

function car(color:string){
  const m=new Sculpture();
  m.box(color,0,.49,0,2.1,.54,.91);
  m.box('#223858',0,.86,0,1.1,.38,.84);
  m.box(color,0,1.08,0,.97,.13,.86);
  for(const s of [-1,1]){
    for(const a of [-1,1]) m.drum('#1a1e30',s*.66,.28,a*.43,.24,.46);
    m.box('#fffac1',1,.54,s*.28,.21,.23,.23);
  }
  return m.mesh();
}
function yacht(color:string){
  const m=new Sculpture();
  m.add(new T.CylinderGeometry(1,.74,.98,12).scale(3,1,1),color,0,0,0);
  m.box('#fff3cb',0,.42,0,4,.34,1.32);
  m.box('#ab633f',0,2.48,0,.11,4.7,.11);
  m.add(new T.ConeGeometry(1,3.87,3).scale(1.32,1,.25).rotateZ(-.29),'#fff9e2',-.73,2.89,0);
  m.add(new T.ConeGeometry(1,3.2,3).scale(1.17,1,.23).rotateZ(.33),'#ffb24c',.85,2.4,0);
  return m.mesh();
}
function plane(){
  const m=new Sculpture();
  m.oval('#fffcdf',0,0,0,3.7,.55,.55);
  m.box('#f5eede',0,0,0,1.13,.22,7.45);
  m.box('#ef5733',-2.6,.24,0,.84,.21,2.89);
  m.box('#ef5733',-2.8,.65,0,.7,1.12,.15);
  for(const s of [-1,1]) m.oval('#2e578a',.54,-.27,s*1.64,.85,.39,.39);
  return m.mesh();
}

export function harbour(scene:T.Scene,sun:T.DirectionalLight,sky:T.HemisphereLight){
  const {land,lamps}=island();
  const sea=water(), cars=[car('#ee3220'),car('#48adff')], boats=[yacht('#ff6846'),yacht('#1ab3e2')], jet=plane();
  scene.add(land,lamps,sea,...cars,...boats,jet);
  function light(time:string){
    const [deep,shoal,tint,power,fill,glow]=times[time as keyof typeof times]??times.sunset;
    const uniforms=sea.material.uniforms;
    uniforms.deep.value.set(deep);
    uniforms.shoal.value.set(shoal);
    uniforms.glow.value=glow;
    sun.color.set(tint);
    sun.intensity=power;
    sky.intensity=fill;
    sky.color.set(time==='nightfall'?'#aecfff':'#f0f6ff');
    lamps.material.color.setScalar(.43+glow*1.25);
  }
  function update(t:number){
    sea.material.uniforms.clock.value=t;
    cars.forEach((car,i)=>{
      const phase=t*.17+i*2.3;
      const x=29*Math.sin(phase), direction=Math.sign(Math.cos(phase));
      car.position.set(x,.47,coast(x)+direction*.5);
      car.rotation.y=-Math.atan2(direction*(coast(x+.5)-coast(x-.5)),direction);
    });
    boats.forEach((boat,i)=>{
      const a=t*.22+i*Math.PI;
      boat.position.set(13*Math.sin(a)-3,-.74+.13*Math.cos(t*2+i),18.32+1.72*Math.cos(a));
      boat.rotation.y=Math.atan2(1.72*Math.sin(a),13*Math.cos(a));
      boat.rotation.x=.1*Math.sin(t*2+i);
    });
    const f=(t%36)/11;
    jet.visible=f<1;
    jet.position.set(57*f-29,9+4*Math.sin(f*3.14),18-34*f);
    jet.rotation.y=.54;
    jet.rotation.x=.21*Math.sin(f*6.28);
  }
  update(15);
  return {light,update};
}
