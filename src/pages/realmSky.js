import { relicMotion } from "./relicMotion";
import { sphere } from "./realmSphere";

function sky(canvas) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  let seed = 391;
  const rand = () => (seed = seed*16807%2147483647)/2147483647;
  ctx.globalCompositeOperation = "lighter";
  // A diagonal dust lane with irregular knots and a dark central rift.
  for (let i=0;i<2700;i++) {
    const u = rand(), x = u*w;
    const offset = (rand()+rand()+rand()-1.5);
    const y = h*(.87-.7*u+.055*Math.sin(u*12)+.2*offset);
    const r = (.008+rand()*.078)*Math.min(w,h);
    const cloud = ctx.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0,u<.42 ? "#663321" : "#29345c");
    cloud.addColorStop(1,"transparent");
    ctx.globalAlpha = .042*Math.min(1,Math.abs(offset)*5);
    ctx.fillStyle = cloud;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  for (let i=0;i<w*h/345;i++) {
    const x=rand()*w, y=rand()*h;
    const b=rand()**5;
    ctx.globalAlpha=.15+b*.75;
    ctx.fillStyle=rand()<.25?"#efba93":"#c9ddff";
    const size=.4+b*1.35;
    ctx.fillRect(x,y,size,size);
    if (b>.965) {
      ctx.globalAlpha=.26;
      ctx.fillRect(x-4,y,10,1);
      ctx.fillRect(x,y-4,1,10);
    }
  }
}

function orbits(canvas) {
  const ctx = canvas.getContext("2d");
  const particles=Array.from({length:2700},(_,i)=>({
    a:i*2.39996, plane:i%9, radius:.72+Math.random()**3*.64,
  }));
  return { draw(t) {
    const s=canvas.width;
    ctx.setTransform(s/3,0,0,s/3,s/2,s/2);
    ctx.clearRect(-1.5,-1.5,3,3);
    ctx.globalAlpha=1;
    const core=ctx.createRadialGradient(0,0,0,0,0,1.24);
    core.addColorStop(0,"#fff8d9");
    core.addColorStop(.05,"#ffcb86");
    core.addColorStop(.17,"#c57032aa");
    core.addColorStop(.59,"#7e34182b");
    core.addColorStop(1,"transparent");
    ctx.fillStyle=core;
    ctx.fillRect(-1.5,-1.5,3,3);
    ctx.globalCompositeOperation="lighter";
    ctx.fillStyle="#ffbc78";
    for(const {a,plane,radius} of particles) {
      const angle=a+t*.42/radius;
      const tilt=plane*.72+t*.14;
      const z=Math.sin(angle)*Math.cos(tilt);
      const x=radius*Math.cos(angle)/(1.55-z*.41);
      const y=radius*Math.sin(angle)*Math.sin(tilt)/(1.55-z*.41);
      const c=Math.cos(plane*.85), d=Math.sin(plane*.85);
      ctx.globalAlpha=.56+z*.41;
      const width=.008+.005*z;
      ctx.fillRect(x*c-y*d,x*d+y*c,width,width);
    }
  }};
}

export function mountSky(scene,selected) {
  const skyCanvas=scene.querySelector(".sky-dust");
  const worlds=[...scene.querySelectorAll(".world")].filter(el=>!el.hidden);
  const renderers=worlds.map(el=>{
    const canvas=el.querySelector("canvas");
    const renderer=el.classList.contains("planet-2") ? orbits(canvas) : sphere(canvas,el.classList.contains("planet-1"));
    el.classList.toggle("no-gl",!renderer);
    return {canvas,renderer};
  });
  const moveRelics=relicMotion(scene);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dust = scene.querySelector(".gravity-dust");
  const ctx = dust?.getContext("2d");
  const pointer = {x:-1000,y:-1000};
  const grains = Array.from({length:Math.min(1450,innerWidth*1.25)},()=>({
    u:Math.random(),v:Math.random(),x:0,y:0,vx:0,vy:0,
  }));
  function disturb(now){
    ctx.clearRect(0,0,dust.width,dust.height);
    ctx.fillStyle="#ffe5bf";
    for(const g of grains){
      const x=g.u*dust.width, y=g.v*dust.height;
      const dx=pointer.x-x-g.x, dy=pointer.y-y-g.y;
      const force=Math.max(0,1-Math.hypot(dx,dy)/135)**2;
      g.vx=(g.vx-g.x*.023+force*(dx*.084-dy*.044))*.88;
      g.vy=(g.vy-g.y*.023+force*(dy*.084+dx*.044))*.88;
      g.x+=g.vx; g.y+=g.vy;
      ctx.globalAlpha=Math.min(1,.27+.16*Math.sin(now*.001+g.u*50)+force*2);
      ctx.fillRect(x+g.x,y+g.y,1+force*2,1+force*2);
    }
  }
  let frame, last=-100, x=0, y=0, tx=0, ty=0, zoom=1, drag, reset;
  function render(now) {
    if (!reduced) frame=requestAnimationFrame(render);
    if(now-last<32) return;
    last=now;
    if(ctx) disturb(now);
    x+=(tx-x)*.105;
    y+=(ty-y)*.105;
    moveRelics(reduced ? 0 : now*.001,x,y,zoom);
    skyCanvas.style.transform=`translate(${x*.38}px,${y*.38}px) scale(${1+(zoom-1)*.25})`;
    renderers.forEach(({canvas,renderer},i)=>{
      const factor=.8+i*.18;
      canvas.parentElement.style.transform=`translate(-50%,-50%) translate(${x*factor}px,${y*factor}px) scale(${zoom})`;
      renderer?.draw(reduced ? 0 : now*.001);
    });
  }
  function resize(){
    const dpi=Math.min(1.65,devicePixelRatio);
    skyCanvas.width=skyCanvas.clientWidth*dpi;
    skyCanvas.height=skyCanvas.clientHeight*dpi;
    sky(skyCanvas);
    if(dust){ dust.width=innerWidth; dust.height=innerHeight; }
    for(const {canvas} of renderers) canvas.width=canvas.height=Math.min(750,canvas.clientWidth*dpi);
    if(reduced){ last=-100; render(0); }
  }
  const events = new AbortController();
  const opts={signal:events.signal};
  window.addEventListener("resize",resize,opts);
  if(selected<0 && !reduced) {
    scene.addEventListener("pointerleave",()=>{pointer.x=-1000;},opts);
    scene.addEventListener("pointerdown",e=>{
      drag={x:e.clientX,y:e.clientY};
      clearTimeout(reset);
      delete scene.dataset.dragging;
    },opts);
    scene.addEventListener("pointermove",e=>{
      pointer.x=e.clientX; pointer.y=e.clientY;
      if(drag){
        const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)>7) {
          scene.dataset.dragging="true";
          scene.setPointerCapture(e.pointerId);
        }
        tx=Math.tanh(dx/140)*Math.min(innerWidth*.09,95);
        ty=Math.tanh(dy/140)*innerHeight*.065;
      }else{
        tx=(.5-e.clientX/innerWidth)*28;
        ty=(.5-e.clientY/innerHeight)*24;
      }
    },opts);
    function release(){
      pointer.x=-1000;
      drag=null;
      tx=ty=0;
      reset=setTimeout(()=>delete scene.dataset.dragging,80);
    }
    window.addEventListener("pointerup",release,opts);
    window.addEventListener("pointercancel",release,opts);
    scene.addEventListener("wheel",e=>{
      if(!e.ctrlKey) zoom=Math.min(1.18,Math.max(.82,zoom-e.deltaY*.0006));
    },opts);
  }
  resize();
  if(!reduced) frame=requestAnimationFrame(render);
  return ()=>{
    events.abort();
    clearTimeout(reset);
    cancelAnimationFrame(frame);
    renderers.forEach(({renderer})=>renderer?.dispose?.());
  };
}
