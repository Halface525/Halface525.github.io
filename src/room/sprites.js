// Each character in the sprite maps to one logical pixel.
const palette = {
  x:"#24192a", h:"#352434", H:"#553443", b:"#835044",
  s:"#ed995e", S:"#ffd294", p:"#e28067", w:"#fff2c6",
  j:"#244367", J:"#3576a0", l:"#74b3c4", d:"#322c4a", D:"#514663",
  o:"#dd7633", O:"#ffa94a", y:"#ffdf8e", r:"#ff6666",
};
function sprite(c,rows,x,y) {
  rows.forEach((row,i)=>{
    for(let k=0;k<row.length;k++){
      const color=palette[row[k]];
      if(color){ c.fillStyle=color; c.fillRect(x+k,y+i,1,1); }
    }
  });
}

const hair=[
  "     xx  xx",
  "    xHHxxhhxx",
  "   xhHHHHHhhxx",
  "  xHHbHHHHHhhhx",
  " xHHbHHHHHHHhhx",
  " xhHHHhhHHHhhhhx",
];
const faces={
  down:[
    " xhhhhsHhhshhhhx",
    " xhhhSSShSSSShhx",
    "  xhSSSSSSSSSSx",
    " xsSShSSSSSShSsx",
    " xsSSxSSSSSSxSsx",
    "  xxSppSSSSSppx",
    "    xsSSSssSSx",
    "     xssssssx",
  ],
  side:[
    " xhhhhhhHHhhshhx",
    " xhhhhhhhhSSSShx",
    " xhhhhhxhSSSSSx",
    "  xhhhsShSSSShx",
    "  xhhhsSSSSSSxSx",
    "   xhhsSSSSSppx",
    "    xhssSSSSSSx",
    "     xssssssxx",
  ],
  up:[
    " xhhhhHHhhhhhHhx",
    " xhhhhhhhhhhhhhx",
    "  xhhhhhhhhhhhx",
    "  xshhhhhhhhhsx",
    "  xshhhhhhhhhsx",
    "   xhhhhhhhhhx",
    "    xhhhhhhhx",
    "     xsssssx",
  ],
};
const coat=[
  "    xlljwwjllx",
  "   xlJJjwwjJJlx",
  "   xJjJjwwjJjJx",
  "   xJjJjwwjJjJx",
  "   xjxlJwwJlxjx",
  "   xsxjJwwJjxSx",
  "    xxjjjjjjxx",
];
const back=[
  "    xlllllllx",
  "   xlJJJJJJJlx",
  "   xJjlllllljJx",
  "   xJjJJJJJJjJx",
  "   xjxJjJJjJxjx",
  "   xsxJJJJJJxSx",
  "    xxjjjjjjxx",
];
function shadow(c,w){
  c.fillStyle="#32152680";
  c.fillRect(-w,-1,w*2,3);
  c.fillRect(-w+2,-2,w*2-4,5);
}

export function walker(c,actor,t){
  c.save();
  c.translate(Math.round(actor.x),Math.round(actor.y));
  c.scale(actor.dir==="left"?-1.6:1.6,1.6);
  shadow(c,8);
  const phase=actor.walking?Math.sin(actor.steps*.28):0;
  const step=Math.round(phase*2);
  const profile=actor.dir==="left"||actor.dir==="right";
  for(const side of [-1,1]){
    const legX=profile ? (step*2+1)*side : side*3;
    const lift=profile ? -Math.max(0,Math.round(Math.cos(actor.steps*.28)*side*2))*Number(actor.walking) : step*side;
    sprite(c,["xDDdx","xDDdx","xdddx","xwwwwx","xxxxxx"],legX-2,-5+lift);
  }
  c.translate(-9,-25+(Math.abs(step)>1?1:0));
  const face=faces[actor.dir]||faces.side;
  sprite(c,hair,0,0);
  sprite(c,face,0,6);
  if(actor.dir==="down" && t%4.6<.14){
    c.fillStyle=palette.S;
    c.fillRect(5,9,1,1);
    c.fillRect(12,9,1,1);
  }
  sprite(c,actor.dir==="up"?back:coat,0,14);
  if(face===faces.side) sprite(c,["xllx","xJJx","xJJx","xjjx","xssx"," xx"],6-step,15);
  c.restore();
}

export function kitten(c,x,y,t,pet,sleep){
  c.save();
  c.translate(x,y);
  c.scale(1.45,1.45);
  shadow(c,10);
  const bob=Math.round(.65*Math.sin(t*2.7));
  sprite(c,["   xx","  xOyx","  xox"," xOx"," xox","xOx"," xx"],5+bob,-8+bob);
  sprite(c,[
    "  xxxxxxxxx"," xOOooOOooOx","xOOOoOOOooOOx","xOOOOOOOooOox","xOOOOOOOOooox"," xooooyyyxxx","  xxxxxxx"
  ],-4,-7+bob);
  sprite(c,[
    " x       x","xOx     xOx","xOoxxxxxoOx","xOOOooOoOOx","xOOOooOoOOx",
    sleep?"xOxxOyOxxOx":"xOxOOyOOxOx","xOOyyxyyyOx"," xyyyyyyyx","  xxxxxxx",
  ],-10,-10+bob-(pet?2:0));
  sprite(c,["xyyxxyyx"," xxxxxx"],-9,-1);
  if(pet) sprite(c,[" rr rr ","rwwrrrr","rrrrrrr"," rrrrr ","  rrr  ","   r   "],-8,-23+bob);
  if(sleep&&!pet) sprite(c,["wwww","  w "," w  ","wwww"],-12,-18+bob);
  c.restore();
}
