import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tileRect, tileCenter } from '../classic/geometry.mts';
import type { ClassicBoardSnapshot } from '../classic/board.mts';
import { movementRoute } from '../../animations/movement.mts';
import type { AnimationRun } from '../../animations/timing.mts';
import { harbour, pawn, die } from './models.mts';
import { faceUp, simulate } from './throw.mts';

type Snapshot = ClassicBoardSnapshot & { activeToken: number | null; dice: number[] };
function release(root: T.Object3D) {
  root.traverse(obj => {
    if (obj instanceof T.Mesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  root.clear();
}

export function mountSea(board: HTMLElement, failed: () => void) {
  const renderer = new T.WebGLRenderer({antialias:true});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  canvas.className = 'sea-board';
  const scene = new T.Scene();
  scene.background = new T.Color('#08263a');
  // Project the board plane onto the existing percentage-based hit targets.
  const elevation = Math.PI*.36;
  const edge = 50*Math.sin(elevation);
  const camera = new T.OrthographicCamera(-50,50,edge,-edge,.1,300);
  camera.position.set(0,150*Math.sin(elevation),150*Math.cos(elevation));
  camera.lookAt(0,0,0);
  const sun = new T.DirectionalLight('#ffdfaa',2.2);
  sun.position.set(-40,65,35);
  scene.add(sun,new T.HemisphereLight('#f0f6ff','#82acff',1.65),harbour());
  const tiles = Array.from({length:40},(_,i)=>{
    const [x,z,w,d] = tileRect(i);
    const tile = new T.Mesh(new RoundedBoxGeometry(w-.35,1.7,d-.4,2,.48),
      new T.MeshStandardMaterial());
    tile.position.set(x+w/2-50,-.85,z+d/2-50);
    scene.add(tile);
    return tile;
  });
  const enamel = new T.MeshStandardMaterial({roughness:.27});
  const dots = new T.MeshBasicMaterial();
  const dice = [die(enamel,dots),die(enamel,dots)];
  const shadows = dice.map(()=>{
    const shadow = new T.Mesh(new T.PlaneGeometry(8.5,8.5),
      new T.MeshBasicMaterial({color:0x001d26,transparent:true,opacity:.36}));
    shadow.rotation.x = -Math.PI/2;
    scene.add(shadow);
    return shadow;
  });
  const pieces = new Map<number,T.Group>();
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
  function resize() {
    const side = Math.min(1800,Math.ceil(board.clientWidth*Math.min(devicePixelRatio,2)));
    if (!side || disposed) return;
    renderer.setSize(side,side,false);
    draw();
  }
  const observer = new ResizeObserver(resize);
  function dispose() {
    disposed = true;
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
    const color = board.ownerDocument.body.dataset.diceColor;
    enamel.color.set(color==='coral'?'#d34835':color==='onyx'?'#202337':color==='lagoon'?'#097880':'#fff4d7');
    dots.color.set(color && color!=='ivory'?'#fff5ce':'#192639');
    if (!rolling) dice.forEach((cube,i)=>{
      cube.position.set(i?5.3:-5.3,4.15,1);
      cube.quaternion.copy(faceUp(snapshot.dice[i] || (i?5:3)));
    });
    for (const piece of pieces.values()) {
      scene.remove(piece);
      release(piece);
    }
    pieces.clear();
    snapshot.cells.forEach((cell,i)=>{
      tiles[i].material.color.set(cell.active?'#ffcd61':i%10===0?'#ffc980':'#ffedd2');
      const [x,z] = tileCenter(i);
      const n = cell.tokens?.length ?? 0;
      cell.tokens?.forEach((token,j)=>{
        const piece = pawn(token.borderColor ?? '#247594', snapshot.activeToken===token.index);
        const cols = Math.min(n,3);
        const scale = n>2 ? .54 : n===2 ? .8 : 1;
        piece.scale.setScalar(scale);
        const side = i%10!==0 && Math.floor(i/10)%2===1;
        piece.position.set(x-50-(side?3.5:0)+(j%cols-(cols-1)/2)*3.9*scale,.1,z-50+(side?1:-.8)+(n>3? (j<3?-1:1)*1.25:0));
        pieces.set(token.index,piece);
        scene.add(piece);
      });
    });
    draw();
  }
  async function animate(run: AnimationRun, duration: number, update:(t:number)=>void) {
    const start = performance.now();
    while (!disposed && !run.skipped()) {
      const t = Math.min(1,(performance.now()-start)/(duration*run.scale));
      update(t);
      draw();
      if (t===1) break;
      await run.wait(16/run.scale);
    }
  }
  async function roll(run: AnimationRun, faces: number[]) {
    const frames = simulate(faces,1+(variant++ % 5));
    rolling = true;
    try {
      await animate(run,950,t=>{
        frames[Math.round(t*(frames.length-1))].forEach((pose,i)=>{
          dice[i].position.copy(pose.position).add(new T.Vector3(0,.15,1));
          dice[i].quaternion.copy(pose.rotation);
        });
      });
    } finally { rolling = false; }
  }
  async function move(run: AnimationRun, motion: Parameters<typeof movementRoute>[0], token: number,
    follow: (i:number)=>void, step:()=>void) {
    const piece = pieces.get(token);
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
  return {paint,dispose,roll,move};
}
