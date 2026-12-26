import { walker, kitten } from "./sprites";
import { currentPeriod, lightRoom } from "./weather";

// Map coordinates: hit box followed by an accessible point on the floor.
export const fixtures = [
  ["藏书架",25,23,144,125,128,148],
  ["台灯",159,66,197,106,176,148],
  ["窗外",149,10,330,86,208,148],
  ["未来信箱",260,88,288,108,276,148],
  ["留言簿",211,86,259,116,236,148],
  ["收音机",409,72,451,103,412,148],
  ["摸摸猫",326,172,369,202,320,196],
  ["壁炉",336,81,402,132,368,148],
  ["小憩",439,105,480,208,424,180],
  ["返回半境",216,261,264,300,240,284],
  ["扶手椅",33,83,100,152,68,168],
];
const dirs = {ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]};
const keys = {a:"ArrowLeft",d:"ArrowRight",w:"ArrowUp",s:"ArrowDown"};
const clamp=(a,min,max)=>Math.min(max,Math.max(a,min));

function walkable(x,y){
  if(x<16 || x>464 || y<144 || y>288) return false;
  if(y>256 && (x<228 || x>252)) return false;
  if(x<128 && y<164 || x>424 && y<212) return false;
  if(y<160 && x>412) return false;
  return Math.hypot(x-348,y-192)>20;
}
const distance=(item,x,y)=>Math.hypot(item[5]-x,item[6]-y);
function hit(x,y){
  return fixtures.findLastIndex(([,l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
}

function clearLine(a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  const count=Math.ceil(Math.hypot(dx,dy));
  for(let i=1;i<=count;i++){
    if(!walkable(a.x+dx*i/count,a.y+dy*i/count)) return false;
  }
  return true;
}

// Breadth-first search also chooses the nearest reachable tile for blocked clicks.
function path(actor,x,y){
  const target={x,y};
  if(walkable(x,y)&&clearLine(actor,target)) return [target];
  // Snap only the search grid, never the character's displayed position.
  const start={x:4*Math.round(actor.x/4),y:4*Math.round(actor.y/4)};
  if(!walkable(start.x,start.y)){
    const neighbor=Object.values(dirs).map(([dx,dy])=>({x:start.x+dx,y:start.y+dy}))
      .find(tile=>walkable(tile.x,tile.y)&&clearLine(actor,tile));
    if(!neighbor) return [];
    Object.assign(start,neighbor);
  }
  const queue=[start], visited=new Set([start.y*480+start.x]);
  let best=start, min=Infinity;
  for(let i=0;i<queue.length;i++){
    const tile=queue[i];
    const d=(tile.x-x)**2+(tile.y-y)**2;
    if(d<min){ best=tile; min=d; }
    if(d<=4) break;
    const dx=x-tile.x,dy=y-tile.y;
    const steps=[[4*Math.sign(dx||1),0],[0,4*Math.sign(dy||1)]];
    if(Math.abs(dy)>Math.abs(dx)) steps.reverse();
    for(const [a,b] of [...steps,...steps.map(([a,b])=>[-a,-b])]){
      const nx=tile.x+a,ny=tile.y+b,id=ny*480+nx;
      if(visited.has(id)||!walkable(nx,ny)) continue;
      visited.add(id);
      queue.push({x:nx,y:ny,parent:tile});
    }
  }
  // Skip intermediate tile corners wherever the whole segment is clear.
  const tiles=[], result=[];
  for(let tile=best;tile;tile=tile.parent) tiles.push(tile);
  let from=actor;
  for(let end=tiles.length-1;end>=0;){
    let i=0;
    while(i<=end&&!clearLine(from,tiles[i])) i++;
    if(i>end) break;
    from=tiles[i];
    result.push(from);
    end=i-1;
  }
  return result.reverse();
}

export function startRoom(canvas,art,controls){
  const c=canvas.getContext("2d");
  const backdrop=document.createElement("canvas");
  backdrop.width=1440;
  backdrop.height=900;
  backdrop.getContext("2d").drawImage(art,0,0,1440,900);
  const actor={x:240,y:212,dir:"down",steps:0,walking:false};
  let touch=false;
  let route=[],goal=-1,hover=-1,near=-1,frame,previous=0,elapsed=0,press,offset=0;
  let width=480,follow=true,petUntil=0,note="",noteUntil=0;
  const held=new Set();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const events=new AbortController();
  const opts={signal:events.signal};
  function resize(){
    width=Math.min(480,Math.round(300*canvas.clientWidth/canvas.clientHeight));
    canvas.width=width*3;
    canvas.height=900;
    c.scale(3,3);
    c.imageSmoothingEnabled=false;
    offset=clamp(actor.x-width/2,0,480-width);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function activate(index){
    if(index<0) return;
    actor.dir=index===9?"down":index===6||index===8?"right":"up";
    if(index===6) petUntil=elapsed+2.4;
    const text=controls.current.action(index);
    if(text){ note=text; noteUntil=elapsed+2.6; }
  }
  function destination(index,x,y){
    noteUntil=0;
    held.clear();
    goal=index;
    follow=true;
    if(index>=0) [x,y]=fixtures[index].slice(5);
    route=path(actor,x,y);
  }
  controls.current.go=destination;
  function point(e){
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)*width/rect.width+offset,(e.clientY-rect.top)*300/rect.height];
  }
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0) return;
    touch=e.pointerType==="touch";
    canvas.setPointerCapture(e.pointerId);
    press={x:e.clientX,y:e.clientY,offset};
    canvas.focus({preventScroll:true});
  },opts);
  canvas.addEventListener("pointermove",e=>{
    if(press && width<480 && Math.abs(e.clientX-press.x)>6){
      follow=false;
      press.drag=true;
      offset=clamp(press.offset+(press.x-e.clientX)*width/canvas.clientWidth,0,480-width);
    }
    hover=press?.drag?-1:hit(...point(e));
    canvas.style.setProperty("cursor",hover>=0?"pointer":"crosshair","important");
  },opts);
  canvas.addEventListener("pointerleave",()=>{hover=-1;},opts);
  canvas.addEventListener("pointercancel",()=>{press=null;},opts);
  canvas.addEventListener("pointerup",e=>{
    if(press&&!press.drag){
      const xy=point(e);
      destination(hit(...xy),...xy);
    }
    press=null;
    hover=-1;
  },opts);
  window.addEventListener("keydown",e=>{
    if(controls.current.paused()||e.altKey||e.ctrlKey||e.metaKey) return;
    touch=false;
    const key=keys[e.key.toLowerCase()]||e.key;
    if(dirs[key]){
      e.preventDefault();
      route=[]; goal=-1; follow=true; hover=-1; noteUntil=0;
      held.add(key);
      if(!e.repeat) step();
    }
    if(e.key.toLowerCase()==="e"&&!e.repeat){
      goal=-1; route=[]; held.clear();
      activate(near);
    }
  },opts);
  window.addEventListener("keyup",e=>held.delete(keys[e.key.toLowerCase()]||e.key),opts);
  window.addEventListener("blur",()=>held.clear(),opts);
  function step(stride=3){
    if(controls.current.paused()){held.clear();actor.walking=false;return;}
    let dx=0,dy=0;
    for(const key of held){dx+=dirs[key][0];dy+=dirs[key][1];}
    const next=route.at(-1);
    if(next){dx=next.x-actor.x;dy=next.y-actor.y;}
    const length=Math.hypot(dx,dy);
    actor.walking=false;
    if(length){
      const ratio=next&&length<=stride ? 1 : stride/length;
      let x=actor.x+dx*ratio,y=actor.y+dy*ratio;
      if(!clearLine(actor,{x,y})){
        if(!next&&clearLine(actor,{x,y:actor.y})) y=actor.y;
        else if(!next&&clearLine(actor,{x:actor.x,y})) x=actor.x;
        else {x=actor.x;y=actor.y;}
      }
      const moved=Math.hypot(x-actor.x,y-actor.y);
      if(moved>.001){
        actor.dir=Math.abs(x-actor.x)>=.8*Math.abs(y-actor.y)
          ? (x>actor.x?"right":"left") : (y>actor.y?"down":"up");
        actor.x=x;actor.y=y;actor.steps+=moved/4;
        actor.walking=true;
      }
    }
    if(next&&length<=stride) route.pop();
    if(!route.length && goal>=0){
      const index=goal;
      goal=-1;
      if(distance(fixtures[index],actor.x,actor.y)<7) activate(index);
    }
    near=-1;
    let best=29;
    fixtures.forEach((f,i)=>{
      const d=distance(f,actor.x,actor.y);
      if(d<best){best=d; near=i;}
    });
  }
  function bubble(text,x,y){
    c.font="bold 11px sans-serif";
    c.textAlign="center";
    const w=Math.ceil(c.measureText(text).width)+16;
    x=clamp(x,offset+w/2+2,offset+width-w/2-2);
    y=Math.max(22,y);
    c.fillStyle="#2f1923";
    c.fillRect(x-w/2,y-18,w,21);
    c.fillStyle="#ffd58e";
    c.fillRect(x-w/2+1,y-17,w-2,19);
    c.fillStyle="#49262b";
    c.fillText(text,x,y-4);
  }
  function paint(now){
    frame=requestAnimationFrame(paint);
    if(now-previous<32) return;
    step(Math.min(6,(now-previous)*.118));
    previous=now; elapsed=now/1000;
    if(follow) offset+=(clamp(actor.x-width/2,0,480-width)-offset)*.24;
    const t=reduced?0:elapsed;
    c.save();
    c.translate(-Math.round(offset),0);
    c.drawImage(backdrop,0,0,480,300);
    lightRoom(c,t,controls.current);
    if(route.length){
      c.fillStyle="#fff3bdad";
      let from=actor;
      for(let i=route.length-1;i>=0;i--){
        const dx=route[i].x-from.x,dy=route[i].y-from.y;
        const n=Math.max(1,Math.round(Math.hypot(dx,dy)/12));
        for(let j=1;j<=n;j++) c.fillRect(from.x+dx*j/n-1,from.y+dy*j/n-1,2,2);
        from=route[i];
      }
    }
    const night=(controls.current.period??currentPeriod())===3;
    kitten(c,348,192,t,petUntil>elapsed,night);
    walker(c,actor,t);
    const item=hover>=0?hover:near;
    if(noteUntil>elapsed) bubble(note,actor.x,actor.y-51);
    else if(item>=0 && !route.length){
      const [,l,top,r]=fixtures[item];
      bubble((item===near?(touch?"点按 · ":"E · "):"")+controls.current.label(item),(l+r)/2,top-3);
    }
    c.restore();
  }
  frame=requestAnimationFrame(paint);
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();events.abort();};
}
