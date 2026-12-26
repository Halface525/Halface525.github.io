// All coordinates are integer pixels. The cabinet and book spines need no image files.
const oak=["#291423","#4a2125","#673026","#894027","#ab582d","#d47d3e","#f6b957"];
const bindings=[
  ["#571931","#943049","#ce5149"],["#173749","#236068","#39908a"],
  ["#493046","#785179","#b37184"],["#71321d","#b34c23","#e58731"],
  ["#222646","#394375","#5768a0"],["#2c3832","#476043","#73884b"],
  ["#4d233a","#823447","#b95350"],["#14334a","#245571","#4381a0"],
];
function tools(canvas){
  const c=canvas.getContext("2d");
  let seed=153;
  const random=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
  function rect(x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function stamp(x,y,rows,colors){
    rows.forEach((row,j)=>[...row].forEach((key,i)=>{
      if(colors[key]) rect(x+i,y+j,1,1,colors[key]);
    }));
  }
  return {rect,stamp,random};
}

export function paintCabinet(canvas){
  if(!canvas)return;
  const {rect,stamp,random}=tools(canvas);
  rect(0,0,240,220,oak[0]);
  // Recessed boards with seams and worn edges.
  for(let x=1;x<240;x+=17){
    rect(x,0,16,220,["#452025","#522627","#482125"][random(3)]);
    rect(x,0,1,220,"#672f26");
    for(let i=0;i<50;i++)rect(x+random(15),random(218),1,random(14),"#2c111f48");
  }
  for(const y of [0,106]){
    for(let i=0;i<16;i++)rect(0,y+i*2,240,2,"rgba(20,6,20,"+(.56-i*.034)+")");
    rect(0,y+95,240,8,oak[2]);
    rect(0,y+99,240,2,oak[4]);
    rect(0,y+95,240,1,oak[0]);
  }
  for(const x of [0,228]){
    rect(x,0,12,220,oak[0]);
    rect(x+1,0,10,220,oak[4]);
    rect(x+2,0,8,220,oak[3]);
    for(let i=0;i<90;i++)rect(x+2+random(8),random(220),1,random(11),oak[2+random(3)]);
    rect(x+2,0,1,220,oak[5]);
  }
  for(const y of [0,101,207]){
    rect(0,y,240,13,oak[0]);
    rect(1,y+1,238,10,oak[3]);
    rect(1,y+1,238,1,oak[6]);
    rect(2,y+2,236,2,oak[5]);
    for(let i=0;i<75;i++)rect(2+random(220),y+4+random(6),2+random(16),1,oak[2+random(3)]);
    rect(3,y+10,234,1,oak[2]);
    for(const x of [4,231]){
      rect(x,y+4,5,5,oak[1]);rect(x+1,y+4,3,4,oak[5]);rect(x+1,y+4,2,2,oak[6]);
    }
  }
  // A jade planter and a trailing vine.
  rect(15,96,25,3,oak[0]);
  rect(19,79,17,18,"#202031");rect(20,79,15,16,"#337070");
  rect(22,82,3,12,"#64ab91");rect(32,83,3,13,"#294658");
  rect(17,77,21,5,"#162333");rect(18,78,19,2,"#6eb998");
  const leaf=["  22  "," 2332 ","233331","123221"," 1211 ","  11  "];
  for(let i=0;i<27;i++){
    const x=14+random(23),y=57+random(19);
    rect(x+2,y+4,1,78-y,"#384b29");
    stamp(x,y,leaf,[null,"#183632","#416837",i%2?"#85a541":"#aec75b"]);
  }
  for(let i=0;i<10;i++)stamp(13+i%2*3,74+i*4,leaf,[null,"#15342c","#416837","#8eaf49"]);
  // Stacked pocket volumes.
  for(let i=0;i<5;i++){
    const y=197-i*8,x=15+random(5);
    rect(x,y,28,9,oak[0]);rect(x+1,y+1,26,7,bindings[i][1]);
    rect(x+3,y+2,24,4,"#d79e62");rect(x+5,y+2,21,2,"#ffe4a1");
    rect(x+4,y+4,14,1,"#b16e44");
  }
  // A nighttime brass candle and a pot of ink.
  rect(202,96,21,3,oak[0]);rect(204,94,17,3,oak[5]);rect(208,90,9,5,oak[4]);
  rect(207,88,11,3,oak[6]);rect(208,67,9,21,"#bb6631");rect(209,67,6,20,"#ffdb88");
  rect(210,67,2,15,"#fff3be");rect(212,64,1,4,oak[1]);
  stamp(209,54,["   1   ","   11  ","  121  ","  121  "," 12221 "," 12221 ","1223221","1233321"," 13331 ","  121  "],[null,"#ff7523","#ffd446","#fffdd6"]);
  for(let i=0;i<25;i++){
    rect(208+Math.floor(i*.56),185-i,2,1,"#bf803f");
    if(i>3&&i<23)rect(205+Math.floor(i*.56),185-i,6-i%4,1,i%5?"#eacb99":"#aa735e");
  }
  rect(198,187,17,17,oak[0]);rect(202,182,10,6,oak[0]);
  rect(200,188,13,14,"#314675");rect(203,184,8,3,"#8cb6c9");
  rect(201,190,3,5,"#66a6c4");rect(203,196,8,4,"#dba964");
}

export function paintBinding(canvas,index){
  if(!canvas)return;
  const {rect,random,stamp}=tools(canvas);
  const [dark,base,lit]=bindings[index];
  const gold="#ffc968";
  rect(1,0,28,88,oak[0]);rect(0,2,30,84,oak[0]);
  rect(1,2,28,84,dark);rect(3,2,22,82,base);
  rect(3,2,2,81,lit);rect(5,2,18,1,lit);
  for(let i=0;i<160;i++)rect(4+random(21),3+random(80),1,1,i%2?"#ffdf8523":"#1a09292e");
  for(const y of [6,12,68,81]){
    rect(1,y,28,3,dark);rect(3,y,22,1,gold);rect(6,y,18,1,"#f0ac52");
    rect(3,y+2,22,1,lit);
  }
  const motifs=[
    [" 11 11 ","1111111","1111111"," 11111 ","  111  ","   1   "],
    ["111 111","1 111 1","1  1  1","1  1  1","1111111"],
    ["   1   ","  111  "," 1 1 1 ","1  1  1","  111  "],
    ["   1   ","  111  ","1111111","  111  ","   1   "],
    ["1  1  1"," 1 1 1 ","  111  "," 1 1 1 ","1  1  1"],
    ["   1   ","  1 1  "," 1   1 ","1     1","1111111"],
    ["1     1"," 1   1 "," 1   1 ","  1 1  ","   1   "],
    ["   1   "," 1 1 1 "," 1 1 1 ","11 1 11","11 1 11"],
  ];
  stamp(11,16,motifs[index],[null,gold]);
}
