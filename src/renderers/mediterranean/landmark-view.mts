import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { landmark } from './landmarks.mts';

export function viewLandmark(canvas: HTMLCanvasElement, fallback:()=>void,index:number,period:string,animate:boolean) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  const scene=new T.Scene();
  const model=landmark(index,true);
  model.light(period);
  const night=period==='nightfall' && index!==15;
  canvas.dataset.period=period;
  const camera=new T.PerspectiveCamera(36,1,.1,80);
  const sun=new T.DirectionalLight(period==='sunset'?'#ffbf81':'#ffedbf',night?1.12:2.45);
  sun.position.set(-6,10,7);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,far:30});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.025;
  sun.shadow.autoUpdate=animate && index!==15;
  sun.shadow.needsUpdate=true;
  scene.add(model.root,sun,new T.HemisphereLight(night?'#98cfff':'#fff8eb','#9ac6dc',night?1.02:1.64));
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.target.set(0,index===15?1.6:2.3,0);
  controls.minDistance=10;
  controls.maxDistance=30;
  controls.minPolarAngle=.22;
  controls.maxPolarAngle=Math.PI*.48;
  function draw(){renderer.render(scene,camera);}
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h) return;
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    draw();
  }
  function change(action:string) {
    if(action==='reset') camera.position.set(index===15?9:7,10,index===15?16:18);
    if(action==='left'||action==='right') camera.position.applyAxisAngle(new T.Vector3(0,1,0),action==='left'?-.35:.35);
    if(action==='in'||action==='out') camera.position.sub(controls.target).multiplyScalar(action==='in'?.8:1.25).add(controls.target);
    controls.update();
  }
  change('reset');
  resize();
  controls.addEventListener('change',draw);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0, last=0;
  function tick(now:number){
    if(motion.matches || document.hidden) return;
    if(now-last>40){
      last=now;
      model.update(now/1000);
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function resume(){
    cancelAnimationFrame(frame);
    if(animate && index!==15) tick(performance.now());
  }
  motion.addEventListener('change',resume);
  document.addEventListener('visibilitychange',resume);
  resume();
  canvas.addEventListener('webglcontextlost',fallback);
  return {change,dispose(){
    canvas.removeEventListener('webglcontextlost',fallback);
    observer.disconnect();
    controls.removeEventListener('change',draw);
    controls.dispose();
    sun.shadow.dispose();
    cancelAnimationFrame(frame);
    motion.removeEventListener('change',resume);
    document.removeEventListener('visibilitychange',resume);
    model.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }};
}
