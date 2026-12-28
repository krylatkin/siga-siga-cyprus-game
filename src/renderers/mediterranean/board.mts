import { landmark } from './landmarks.mts';
import { viewLandmark } from './landmark-view.mts';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tileRect, tileCenter } from '../classic/geometry.mts';
import type { ClassicBoardSnapshot } from '../classic/board.mts';
import { movementRoute } from '../../animations/movement.mts';
import type { AnimationRun } from '../../animations/timing.mts';
import { harbour } from './harbour.mts';
import { pawn, die } from './models.mts';
import { faceUp, simulate } from './throw.mts';

type Snapshot = ClassicBoardSnapshot & { activeToken: number | null; dice: number[] };
function release(root: T.Object3D) {
  root.traverse(obj => {
    if (obj instanceof T.Mesh) {
      if(obj instanceof T.InstancedMesh) obj.dispose();
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  root.clear();
}

export function mountSea(board: HTMLElement, failed: () => void) {
  const renderer = new T.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  canvas.className = 'sea-board';
  const scene = new T.Scene();
  scene.background = new T.Color('#08263a');
  // Project the board plane onto the existing percentage-based hit targets.
  const elevation = Math.PI*.36;
  const edge = 50*Math.sin(elevation);
  const camera = new T.OrthographicCamera(-50,50,edge,-edge,.1,300);
  function tilt(strength:number) {
    // Keep y=0 aligned to the HTML targets at every elevation.
    const pitch=elevation-.29*strength;
    camera.top=50*Math.sin(pitch);
    camera.bottom=-camera.top;
    camera.position.set(0,150*Math.sin(pitch),150*Math.cos(pitch));
    camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
  }
  tilt(0);
  const sun = new T.DirectionalLight('#ffdfaa',2.2);
  sun.position.set(-40,65,35);
  const sky=new T.HemisphereLight('#f0f6ff','#82acff',1.65);
  scene.add(sun,sky);
  const port=harbour(scene,sun,sky);
  // Corner, vertical and horizontal slabs share geometry and material.
  const batches=new Map<number,T.InstancedMesh>();
  const tiles=Array.from({length:40},(_,i)=>{
    const [x,z,w,d]=tileRect(i);
    const kind=i%10===0?0:w>d?1:2;
    let batch=batches.get(kind);
    if(!batch) {
      batch=new T.InstancedMesh(new RoundedBoxGeometry(w-.35,1.7,d-.4,1,.48),
        new T.MeshStandardMaterial({emissive:'#735f47'}),kind?18:4);
      batch.count=0;
      batches.set(kind,batch);
      scene.add(batch);
    }
    const slot=batch.count++;
    batch.setMatrixAt(slot,new T.Matrix4().makeTranslation(x+w/2-50,-.85,z+d/2-50));
    return {batch,slot};
  });
  const enamel = new T.MeshStandardMaterial({roughness:.27,emissiveIntensity:.23});
  const dots = new T.MeshBasicMaterial();
  const dice = [die(enamel,dots),die(enamel,dots)];
  const shadows = dice.map(()=>{
    const shadow = new T.Mesh(new T.PlaneGeometry(8.5,8.5),
      new T.MeshBasicMaterial({color:0x001d26,transparent:true,opacity:.36}));
    shadow.rotation.x = -Math.PI/2;
    scene.add(shadow);
    return shadow;
  });
  const pieces = new Map<number,ReturnType<typeof pawn>>();
  scene.add(...dice);
  let disposed = false;
  function draw() {
    if (disposed) return;
    shadows.forEach((shadow,i)=>{
      const {x,y,z} = dice[i].position;
      shadow.position.set(x+.8,.22,z+.8);
      shadow.material.opacity = 1.4/y;
    });
    renderer.render(scene,camera);
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const doc=board.ownerDocument;
  let visible=false, running=false, time=15, last=0, timer=0, frame=0, inMotion=false;
  const levels={
    eco:[840,1.25,12], medium:[1200,1.6,20], high:[1800,2,30], ultra:[2400,3,45]
  };
  let quality=levels.medium;
  const models=new Map<number,ReturnType<typeof landmark>>();
  let detailed=false;
  let latest:Snapshot|undefined;
  function tick() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if(disposed || !visible || !running || motion.matches || doc.hidden) {
      timer=0;
      last=0;
      return;
    }
    const now=performance.now();
    if(last) time+=Math.min(.2,(now-last)/1000);
    last=now;
    port.update(time);
    for(const model of models.values()) if(model.root.visible) model.update(time);
    if(!inMotion && !doc.querySelector('dialog[open]')) draw();
    timer=window.setTimeout(()=>{ frame=requestAnimationFrame(tick); },1000/quality[2]);
  }
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    tick();
  });
  visibility.observe(board);
  motion.addEventListener('change',tick);
  doc.addEventListener('visibilitychange',tick);
  let cinematic=false;
  function configure(settings:{quality:string;ambient:boolean;animation:string;cinematic:boolean}) {
    cinematic=settings.cinematic;
    running=settings.ambient && settings.animation!=='off';
    quality=levels[settings.quality as keyof typeof levels] ??
      (matchMedia('(pointer:coarse)').matches ? levels.medium : levels.high);
    port.light(board.dataset.time || 'sunset');
    for(const model of models.values()) model.light(board.dataset.time || 'sunset');
    resize();
    if(!timer || !running) tick();
  }
  function resize() {
    const side = Math.min(quality[0],Math.ceil(board.clientWidth*Math.min(devicePixelRatio,quality[1])));
    if (!side || disposed) return;
    const close=Number(doc.getElementById('boardViewport')?.dataset.zoom)>=1.5;
    if(close!==detailed){
      detailed=close;
      for(const model of models.values()) model.dispose();
      models.clear();
      if(latest) paint(latest);
    }
    if(canvas.width===side) return;
    renderer.setSize(side,side,false);
    draw();
  }
  const observer = new ResizeObserver(resize);
  function dispose() {
    disposed = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    visibility.disconnect();
    motion.removeEventListener('change',tick);
    doc.removeEventListener('visibilitychange',tick);
    observer.disconnect();
    canvas.removeEventListener('webglcontextlost',failed);
    canvas.remove();
    release(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  }
  canvas.addEventListener('webglcontextlost',failed);
  board.prepend(canvas);
  observer.observe(board);
  let variant = 0;
  let rolling = false;
  function paint(snapshot: Snapshot) {
    latest=snapshot;
    const color = board.ownerDocument.body.dataset.diceColor;
    enamel.color.set(color==='coral'?'#d34835':color==='onyx'?'#202337':color==='lagoon'?'#097880':'#fff4d7');
    enamel.emissive.copy(enamel.color);
    dots.color.set(color && color!=='ivory'?'#fff5ce':'#192639');
    if (!rolling) dice.forEach((cube,i)=>{
      cube.position.set(i?5.3:-5.3,4.15,1);
      cube.quaternion.copy(faceUp(snapshot.dice[i] || (i?5:3)));
    });
    for(const model of models.values()) model.root.visible=false;
    for(const {piece} of pieces.values()) piece.visible=false;
    snapshot.cells.forEach((cell,i)=>{
      const {batch,slot}=tiles[i];
      batch.setColorAt(slot,new T.Color(cell.active?'#ffcd61':i%10===0?'#ffc980':'#ffedd2'));
      batch.instanceColor!.needsUpdate=true;
      const [x,z] = tileCenter(i);
      const n = cell.tokens?.length ?? 0;
      if (cell.landmark && !n) {
        let model=models.get(i);
        if(!model){
          model=landmark(i,detailed);
          models.set(i,model);
          scene.add(model.root);
          model.root.matrixAutoUpdate=false;
          model.light(board.dataset.time || 'sunset');
        }
        model.root.visible=true;
        const corner=i===30;
        const scale=corner ? .61 : .432;
        // Project tall facades towards the viewer without lifting their footprint.
        const yaw=i===15 ? .46 : i===38 ? -.15 : -.25;
        model.root.matrix.makeShear(0,0,0,i===15?0:-.46,0,0)
          .multiply(new T.Matrix4().makeRotationY(yaw))
          .scale(new T.Vector3(scale,scale,scale))
          .setPosition(x-50-(corner?0:3.3),.24,z-50+(corner?-1:cell.owner?-.08:.42));
        model.root.matrixWorldNeedsUpdate=true;
        model.mortgage(!!cell.owner?.mortgaged);
      }
      cell.tokens?.forEach((token,j)=>{
        let model=pieces.get(token.index);
        if(!model) {
          model=pawn(token.index,token.borderColor ?? '#247594');
          pieces.set(token.index,model);
          scene.add(model.piece);
        }
        const {piece,rim}=model;
        rim.visible=snapshot.activeToken===token.index;
        piece.visible=true;
        const cols = Math.min(n,3);
        const scale = n>2 ? .46 : n===2 ? .69 : 1.09;
        piece.scale.setScalar(scale);
        const side = i%10!==0 && Math.floor(i/10)%2===1;
        piece.position.set(x-50-(side?3.5:0)+(j%cols-(cols-1)/2)*4.86*scale,.1,z-50+(side?1:-.8)+(n>3? (j<3?-1:1)*1.25:0));

      });
    });
    draw();
  }
  async function animate(run: AnimationRun, duration: number, update:(t:number)=>void) {
    const start = performance.now();
    inMotion=true;
    try {
      while (!disposed && !run.skipped()) {
        const t = Math.min(1,(performance.now()-start)/(duration*run.scale));
        update(t);
        draw();
        if (t===1) break;
        await run.wait(16/run.scale);
      }
    } finally { inMotion=false; }
  }
  async function roll(run: AnimationRun, faces: number[]) {
    const frames = simulate(faces,1+(variant++ % 5));
    const closeup=cinematic && run.scale>=.8 && doc.getElementById('boardViewport')?.dataset.zoom==='1';
    rolling = true;
    try {
      await animate(run,950,t=>{
        if(closeup){
          const strength=Math.sin(Math.PI*t)**2;
          tilt(strength);
          board.style.scale=String(1+.36*strength);
        }
        frames[Math.round(t*(frames.length-1))].forEach((pose,i)=>{
          dice[i].position.copy(pose.position).add(new T.Vector3(0,.15,1));
          dice[i].quaternion.copy(pose.rotation);
        });
      });
    } finally {
      if(closeup) {
        board.style.removeProperty('scale');
        tilt(0);
        draw();
      }
      rolling = false;
    }
  }
  async function move(run: AnimationRun, motion: Parameters<typeof movementRoute>[0], token: number,
    follow: (i:number)=>void, step:()=>void) {
    const piece = pieces.get(token)?.piece;
    if (!piece) return;
    const route = movementRoute(motion);
    for (const i of route) {
      if (disposed || run.skipped()) return;
      const from = piece.position.clone();
      const [x,z] = tileCenter(i);
      const to = new T.Vector3(x-50,.1,z-50);
      follow(i);
      step();
      await animate(run,motion.distance===null ? 360 : route.length>14 ? 65 : 105,t=>{
        piece.position.lerpVectors(from,to,t);
        piece.position.y += 8*t*(1-t);
      });
    }
  }
  resize();
  function viewer(index:number) {
    return (canvas:HTMLCanvasElement,fallback:()=>void) =>
      viewLandmark(canvas,fallback,index,board.dataset.time || 'sunset',running);
  }
  return {paint,dispose,roll,move,configure,viewer};
}
