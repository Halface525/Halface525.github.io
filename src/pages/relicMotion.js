// Canvas units are relative to the compact object's radius.
function glow(ctx,x,y,r,stops){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  for(const [at,color] of stops) light.addColorStop(at,color);
  ctx.fillStyle=light;
  ctx.fillRect(x-r,y-r,2*r,2*r);
}

function meteor(ctx,t){
  ctx.rotate(-.51);
  ctx.globalCompositeOperation="lighter";
  const pulse=.92+.08*Math.sin(t*7);
  for(const [width,color] of [[.56,"#7babff38"],[.19,"#ffc59499"],[.056,"#fff2db"]]){
    const tail=ctx.createLinearGradient(0,0,8,0);
    tail.addColorStop(0,color);
    tail.addColorStop(1,"#11213e00");
    ctx.fillStyle=tail;
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(.35,-width,8,-width*.25);
    ctx.lineTo(8,width*.4);
    ctx.quadraticCurveTo(.36,width,0,0);
    ctx.fill();
  }
  ctx.fillStyle="#ffd5a8";
  for(let i=0;i<95;i++){
    const life=(i*.618+t*(.45+.18*Math.sin(i)))%1;
    const x=life*(2+4*Math.abs(Math.sin(i*41)));
    const y=Math.sin(i*39)*life*.43;
    ctx.globalAlpha=(1-life)**2;
    ctx.fillRect(x,y,.16,.027);
  }
  ctx.globalAlpha=1;
  glow(ctx,0,0,1.7*pulse,[[0,"white"],[.09,"#ffe4c9"],[.25,"#ffb0767a"],[.56,"#8a91e02a"],[1,"#4546ad00"]]);
}

function singularity(ctx,t){
  ctx.rotate(-.34);
  glow(ctx,0,0,3.25,[[0,"#fff2c1"],[.31,"#eb773b"],[.45,"#a7421c77"],[1,"#64201900"]]);
  ctx.fillStyle="#010107";
  ctx.beginPath();
  ctx.arc(0,0,1,0,Math.PI*2);
  ctx.fill();
  ctx.globalCompositeOperation="lighter";
  // Dust on the far side appears above the shadow, the near side crosses it.
  for(let i=0;i<1150;i++){
    const u=(i*.618034)%1;
    const radius=1.47+1.7*u*u;
    const a=i*7.21+t*5/Math.pow(radius,1.5);
    const x=radius*Math.cos(a);
    const bend=Math.max(0,1-x*x/4)**1.6;
    const y=radius*Math.sin(a)*(.135+(Math.sin(a)<0?.54*bend:0))+.09*Math.sin(i*11)*u;
    ctx.globalAlpha=(1-u)*(.26-.11*x);
    ctx.fillStyle=i%5?"#f4824e":"#ffffd7";
    ctx.fillRect(x,y,.055,.046);
  }
  ctx.globalAlpha=.85;
  ctx.strokeStyle="#ffc88c";
  ctx.lineWidth=.024;
  ctx.beginPath();
  ctx.arc(0,0,1.01,0,Math.PI*2);
  ctx.stroke();
}

export function relicMotion(scene){
  const objects=[...scene.parentElement.querySelectorAll(".relic")].map((button,i)=>{
    const canvas=button.querySelector("canvas");
    const ctx=canvas?.getContext("2d");
    const art=button.firstElementChild;
    const depth=[1.12,.65,.76,.85,1.22,.57][i];
    return (t,x,y,zoom)=>{
      button.style.transform=`translate(${x*depth}px,${y*depth}px) scale(${1+(zoom-1)*depth})`;
      const phase=t*.46+i*2.3;
      art.style.translate=`${Math.sin(phase)*3}px ${Math.cos(phase)*4}px`;
      art.style.rotate=Math.sin(phase*.8)*5+"deg";
      if(!ctx) return;
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.translate(canvas.width/2,canvas.height/2);
      ctx.scale(42,42);
      if(i===1) meteor(ctx,t);
      else singularity(ctx,t);
      ctx.restore();
    };
  });
  return (t,x,y,zoom)=>objects.forEach(update=>update(t,x,y,zoom));
}
