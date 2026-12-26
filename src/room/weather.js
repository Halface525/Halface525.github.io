export const periods=["清晨","午后","黄昏","深夜"];
export function currentPeriod(){
  const h=new Date().getHours();
  return h<6 || h>=20 ? 3 : h<11 ? 0 : h<17 ? 1 : 2;
}
function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,"transparent");
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
}
function view(c,t,phase,rain){
  c.save();
  c.beginPath();
  c.rect(195,16,94,62);
  // The narrow panes are partly masked by the curtains and the desk lamp.
  c.moveTo(171,32);c.lineTo(185,32);c.lineTo(185,66);
  c.lineTo(161,66);c.closePath();
  c.moveTo(297,32);c.lineTo(308,32);c.lineTo(319,75);
  c.lineTo(310,75);c.lineTo(310,64);c.lineTo(297,64);c.closePath();
  c.clip();
  if(phase!==3 || !rain){
    const skies=[["#68accf","#ffdfad"],["#3386c5","#cfedef"],["#693f85","#ff9462"],["#111536","#42608b"]];
    const [top,bottom]=skies[phase];
    const gradient=c.createLinearGradient(0,16,0,72);
    gradient.addColorStop(0,top); gradient.addColorStop(1,bottom);
    c.fillStyle=gradient;c.fillRect(159,16,165,62);
    c.fillStyle=phase===3?"#eeefff":"#ffeb9c";
    c.beginPath();c.arc(260,phase===2?43:29,6,0,Math.PI*2);c.fill();
    if(phase===3){
      c.fillStyle="#162042";c.beginPath();c.arc(263,27,6,0,Math.PI*2);c.fill();
    }
    c.fillStyle="#fff4d646";
    for(let i=0;i<10;i++){
      const x=Math.floor(165+(i*37+t*1.3)%135);
      c.fillRect(x,21+i*3,15,1);c.fillRect(x+4,20+i*3,8,1);
    }
    for(let i=-36;i<130;i++){
      c.fillStyle=["#6f92a6","#5286a0","#925370","#223759"][phase];
      c.fillRect(195+i,Math.round(48+Math.sin(i*.12)*5+Math.sin(i*.32)*2),1,30);
      c.fillStyle=phase===3?"#17263d":"#284662";
      c.fillRect(195+i,Math.round(57+Math.sin(i*.09)*3+Math.sin(i*.48)),1,25);
    }
    for(let i=-8;i<27;i++){
      const x=195+i*5,y=Math.floor(60+11*Math.sin(i*73)**2);
      c.fillStyle=i%2?"#18243a":"#253651";c.fillRect(x,y,5,22);
      c.fillStyle=phase>1?"#ffcf79":"#7298af";
      for(let j=0;j<5;j++) if((i+j)%3)c.fillRect(x+1+j%2*2,y+2+j*3,1,1);
    }
  }
  if(rain){
    c.fillStyle="#0b275330";c.fillRect(159,16,165,62);
    c.fillStyle="#c2ecff80";
    for(let i=0;i<99;i++){
      c.fillRect(159+(i*37)%165,Math.floor(10+(t*(55+i%8*7)+i*37)%70),.6,2+i%5);
    }
  }
  c.restore();
}

export function lightRoom(c,t,{lamp,rain,period,playing}){
  const phase=period??currentPeriod();
  view(c,t,phase,rain);
  c.fillStyle=["#ffde9720","#ffedc419","#dd554329","#0b104352"][phase];
  c.fillRect(0,0,480,300);
  if(phase<3){
    c.fillStyle=rain?"#eadeed0b":"#ffdb7633";
    for(let i=0;i<3;i++){
      const x=175+i*47;
      const delta=(phase-1)*90;
      c.beginPath();c.moveTo(x,134);c.lineTo(x+39,134);c.lineTo(x+delta+65,243);
      c.lineTo(x+delta,243);c.fill();
    }
  }
  if(!lamp){
    c.fillStyle="#0b0c314a";c.fillRect(0,0,480,300);
    halo(c,177,93,69,"#130e2cc9");
    c.fillStyle="#283b33";c.fillRect(169,78,21,3);
  } else {
    halo(c,178,88,59,"#fff28363");
    for(let i=0;i<26;i++){
      c.fillStyle="#fffbbf8c";
      c.fillRect(143+i*13%61+Math.sin(t+i)*2,116-(t*3+i*15)%44,.75,.75);
    }
  }
  const fire=4*Math.sin(t*8)+2*Math.cos(t*17);
  c.globalCompositeOperation="screen";
  halo(c,370,110,53+fire,"#ff801a93");
  for(let i=0;i<11;i++){
    const h=4+Math.round((1+Math.sin(i*218+t*9))*4);
    c.fillStyle=i%3?"#ff943170":"#fff87eaa";
    c.fillRect(355+i*3,113-h,3,h);
    c.fillRect(356+i*3,110-h,1,3);
    c.fillRect(356+(i*17)%26,111-(t*14+i*8)%21,1,1);
  }
  c.globalCompositeOperation="source-over";
  if(playing){
    c.font="bold 12px serif";c.fillStyle="#fff2a2";
    c.fillText("♪",429+4*Math.sin(t*2),76-(t*11)%19);
  }
}
