// Capture only the visible profile and navigation. Keep the texture local.
async function profileTexture(width, height) {
  const sheet = document.createElement("div");
  sheet.style.background = getComputedStyle(document.body).getPropertyValue("--paper");
  sheet.style.cssText += `;position:relative;width:${width}px;height:${height}px;overflow:hidden`;
  const props = ("font-family font-size font-weight font-style line-height letter-spacing text-align " +
    "text-transform color background-color border padding box-sizing overflow object-fit filter").split(" ");
  function copy(node, parent, left, top) {
    if (node.matches("dialog,script")) return;
    const rect = node.getBoundingClientRect();
    if (!rect.width || rect.bottom < 0 || rect.top > height) return;
    const style = getComputedStyle(node);
    const el = document.createElement(node.matches("img") ? "img" : "div");
    for (const prop of props) el.style.setProperty(prop, style.getPropertyValue(prop));
    Object.assign(el.style, {
      position: "absolute", left: rect.left-left+"px", top: rect.top-top+"px",
      width: rect.width+"px", height: rect.height+"px", margin: "0",
    });
    if (node.matches("img") && node.naturalWidth && node.src.startsWith(location.origin+"/")) {
      const thumbnail = document.createElement("canvas");
      thumbnail.width = Math.min(800,node.naturalWidth);
      thumbnail.height = thumbnail.width*node.naturalHeight/node.naturalWidth;
      thumbnail.getContext("2d").drawImage(node,0,0,thumbnail.width,thumbnail.height);
      el.src = thumbnail.toDataURL("image/jpeg",.94);
    }
    for (const child of node.childNodes) {
      if (child.nodeType === 3) el.append(child.textContent);
      if (child.nodeType === 1) copy(child,el,rect.left+node.clientLeft,rect.top+node.clientTop);
    }
    parent.append(el);
  }
  copy(document.querySelector("#face"),sheet,0,0);
  copy(document.querySelector(".site-navbar"),sheet,0,0);
  const html = new XMLSerializer().serializeToString(sheet);
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`);
  await image.decode();
  return image;
}

const fragment = `
precision highp float;
uniform sampler2D page;
uniform sampler2D grain;
uniform vec2 resolution, origin;
uniform float t;
mat2 turn(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
float noise(vec2 p) {return texture2D(grain,p/256.).r;}
void main() {
  vec2 uv = gl_FragCoord.xy/resolution;
  uv.y = 1.-uv.y;
  vec2 aspect = resolution/min(resolution.x,resolution.y);
  float pull = smoothstep(.0,1.82,t);
  float flight = smoothstep(1.35,2.95,t);
  vec2 center = mix(origin,vec2(.5),smoothstep(.48,1.92,t));
  vec2 p = (uv-center)*aspect;
  float r = max(.0001,length(p));
  float depth = -log(r);
  float angle = atan(p.y,p.x);
  // The center turns first. The outer page stays anchored until the pull reaches it.
  float reach = 1.-smoothstep(.0,.09+1.55*pull,r);
  float twist = pull*reach*reach*8.5;
  float inward = 1.+pull*pull*reach*2.8;
  vec2 sampleAt = mix(center,origin,pull)+turn(twist)*p*inward/aspect;
  vec2 bounds = min(sampleAt,1.-sampleAt);
  float paper = smoothstep(-.004,.04,min(bounds.x,bounds.y));
  vec3 scene = texture2D(page,sampleAt).rgb;
  float edge = smoothstep(0.,.085,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  paper = mix(1.,paper,smoothstep(.02,.26,t));
  scene *= paper*(1.-smoothstep(.13,1.48,t))*(1.-.78*reach*pull);
  scene *= 1.-.4*(1.-edge)*pull;

  // Log-polar flow. Fibres wind into the throat, then stream past the viewer.
  float wind = mix(1.55,.09,flight);
  float phi = angle-depth*wind + .82*t + .32*sin(depth*2.+t);
  float z = depth - flight*5.6 + t*.29;
  vec2 ray = vec2(cos(phi),sin(phi));
  float wobble = noise(ray*3. + z*1.3);
  vec2 flow = ray*(22.+wobble*2.) + vec2(z*1.8,z*.7);
  float dust = noise(flow)*.5 + noise(flow*2.8)*.3 + noise(flow*8.7)*.2;
  float wisps = pow(dust,4.)*2.4;
  float strands = pow(noise(flow*4.7),12.)*.42;
  float gate = smoothstep(.24,1.32,t)*smoothstep(.02,.38,reach+flight);
  float throat = .015 + .073*pull - .067*flight;
  float iris = smoothstep(throat*.68,throat*1.35,r);
  float rim = exp(-abs(r-throat*1.25)*15.);
  float field = (wisps+strands)*(.16+.66*rim+.26*flight);
  vec3 tint = mix(vec3(.46,.52,.63),vec3(1.,.28,.18),smoothstep(.22,.86,wobble));
  vec3 light = tint * field + vec3(1.,.84,.68)*pow(dust,9.)*rim*3.;
  vec3 color = scene*iris + light*gate*iris;
  color += vec3(.019,.018,.026)*smoothstep(.15,1.5,t);
  color += (noise(gl_FragCoord.xy+t*87.)-.5)*.035*gate;
  color = mix(color,vec3(.018,.017,.024),smoothstep(2.42,3.07,t));
  gl_FragColor = vec4(color,1.);
}`;

export async function fly(canvas, point, finish, signal) {
  const width = innerWidth, height = innerHeight;
  const image = await profileTexture(width,height);
  if (signal.aborted) return;
  const gl = canvas.getContext("webgl",{alpha:false,antialias:false,depth:false});
  if (!gl) return finish();
  const scale = Math.min(1,Math.sqrt(1450000/(width*height)));
  canvas.width = Math.round(width*scale);
  canvas.height = Math.round(height*scale);
  gl.viewport(0,0,canvas.width,canvas.height);
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,"attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}");
  attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program,"pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const uniform = name => gl.getUniformLocation(program,name);
  const textures = ["page","grain"].map((name,index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+index);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    if (index) {
      const bytes = Uint8Array.from({length:65536},()=>Math.random()*256);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);
    } else {
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    }
    gl.uniform1i(uniform(name),index);
    return texture;
  });
  gl.uniform2f(uniform("resolution"),canvas.width,canvas.height);
  gl.uniform2f(uniform("origin"),point.x,point.y);
  const time = uniform("t");
  let frame;
  const start = performance.now();
  function draw(now) {
    const elapsed = (now-start)/1000;
    if (elapsed>=4 || gl.isContextLost()) return finish();
    gl.uniform1f(time,elapsed);
    gl.drawArrays(gl.TRIANGLES,0,3);
    frame = requestAnimationFrame(draw);
  }
  signal.addEventListener("abort",()=>{
    cancelAnimationFrame(frame);
    textures.forEach(tex=>gl.deleteTexture(tex));
    gl.deleteBuffer(vertices);
    gl.deleteProgram(program);
  },{once:true});
  draw(start);
  canvas.parentElement.classList.add("in-flight");
}
