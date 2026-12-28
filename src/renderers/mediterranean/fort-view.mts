import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { paphosFort } from './fort.mts';

export function viewFort(canvas: HTMLCanvasElement, fallback:()=>void) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  const scene=new T.Scene();
  const fort=paphosFort(true);
  const camera=new T.PerspectiveCamera(36,1,.1,80);
  const sun=new T.DirectionalLight('#ffedbf',2.45);
  sun.position.set(-6,10,7);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,far:30});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.025;
  fort.castShadow=fort.receiveShadow=true;
  // Only the camera moves. Keep a single shadow map for this viewing session.
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;
  scene.add(fort,sun,new T.HemisphereLight('#fff8eb','#9ac6dc',1.64));
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.target.set(0,1.6,0);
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
    if(action==='reset') camera.position.set(9,10,16);
    if(action==='left'||action==='right') camera.position.applyAxisAngle(new T.Vector3(0,1,0),action==='left'?-.35:.35);
    if(action==='in'||action==='out') camera.position.sub(controls.target).multiplyScalar(action==='in'?.8:1.25).add(controls.target);
    controls.update();
  }
  change('reset');
  resize();
  controls.addEventListener('change',draw);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost',fallback);
  return {change,dispose(){
    canvas.removeEventListener('webglcontextlost',fallback);
    observer.disconnect();
    controls.removeEventListener('change',draw);
    controls.dispose();
    sun.shadow.dispose();
    fort.geometry.dispose();
    fort.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }};
}
