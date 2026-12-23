const fragment = `
precision highp float;
uniform float time;
uniform float size;
uniform sampler2D field;
uniform bool dream;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
// Interpolate adjacent slices of the noise volume on the rotating sphere.
float noise(vec3 v){
  float z=floor(v.z);
  vec2 p=(v.xy+z*vec2(37.,59.))/256.;
  float f=fract(v.z);
  return mix(texture2D(field,p).r,texture2D(field,p+vec2(37.,59.)/256.).r,f*f*(3.-2.*f));
}
float terrain(vec3 p){
  float f=0.;
  float a=.52;
  for(int i=0;i<6;i++){
    f+=a*noise(p);
    p=p.yzx*2.08+4.37;
    a*=.5;
  }
  return f;
}
void main(){
  vec2 q=(gl_FragCoord.xy/size-.5)*3.;
  float d=length(q);
  float t=time;
  if(dream) d+=.023*sin(q.x*5.+t*.62)*cos(5.*q.y+t*.46);
  float edge=abs(d-1.);
  vec3 glow=dream?vec3(.52,.45,.94):vec3(.88,.63,.37);
  vec3 light=normalize(vec3(dream?-.68:.84,.54,.16));
  float side=max(0.,dot(q,light.xy));
  float halo=(.08*exp(-edge*6.)+.56*exp(-edge*49.))*(.14+side);
  if(d>1.){gl_FragColor=vec4(glow,halo);return;}
  vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
  float sun=dot(n,light);
  float fres=pow(1.-n.z,2.4);
  vec3 col;
  if(!dream){
    vec3 p=n;
    p.xy=rot(-.37)*p.xy;
    p.xz=rot(t*.038+.93)*p.xz;
    float f=terrain(p*3.8);
    float land=smoothstep(.49,.516,f);
    float day=smoothstep(-.12,.24,sun);
    vec3 ocean=vec3(.035,.17,.25)+vec3(.06,.19,.14)*smoothstep(.38,.52,f);
    vec3 ground=mix(vec3(.12,.23,.16),vec3(.85,.57,.31),smoothstep(.47,.69,f));
    vec3 surface=mix(ocean,ground,land);
    float glint=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),27.);
    surface+=vec3(.95,.68,.32)*glint*(1.-land);
    vec3 cloud=p;
    cloud.xz=rot(.019*t)*cloud.xz;
    cloud.y+=.12*sin(6.*p.x+3.*p.z);
    float vapor=smoothstep(.51,.69,terrain(cloud*6.));
    surface=mix(surface,vec3(1.,.94,.85),vapor*.91);
    col=surface*(.055+1.3*max(0.,sun)) + vec3(.008,.018,.036);
    float cities=smoothstep(.68,.92,noise(p*105.))*smoothstep(.53,.71,terrain(p*15.));
    col+=vec3(1.,.54,.16)*cities*land*(1.-day)*2.7;
    col+=vec3(.23,.56,.94)*fres*(.22+day)+vec3(.99,.65,.36)*halo;
  }else{
    vec3 p=n;
    p.xz=rot(t*.08)*p.xz;
    float w=terrain(p*1.8+vec3(.12*t,.0,.04*t));
    float phase=p.y*5.+w*10.+p.x*3.+.34*t;
    float fold=sin(phase);
    float caustic=pow(1.-abs(fold),5.);
    vec3 opal=mix(vec3(.24,.12,.47),vec3(.28,.77,.93),.5+.5*cos(phase*.55));
    opal=mix(opal,vec3(.97,.54,.71),smoothstep(.2,.99,fold)*.8);
    col=opal*(.14+.55*max(.0,sun)+.48*fres+.26*w);
    col+=vec3(.61,.84,1.)*(caustic*.43+fres*.64+halo);
    col+=vec3(1.,.87,.95)*pow(max(.0,dot(n,normalize(vec3(-.57,.61,.64)))),34.);
    col+=vec3(.55,.76,1.)*pow(max(.0,dot(n,normalize(vec3(.48,-.72,.5)))),16.)*.56;
  }
  gl_FragColor=vec4(col,1.);
}`;

export function sphere(canvas,dream) {
  const gl=canvas.getContext("webgl",{premultipliedAlpha:false,antialias:false});
  if (!gl) return null;
  const program=gl.createProgram();
  for (const [type,code] of [[gl.VERTEX_SHADER,"attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const vertices=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,"p");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  let seed=157;
  const noise=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,noise);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,
    Uint8Array.from({length:65536},()=> (seed=seed*16807%2147483647)/8388608));
  const time=gl.getUniformLocation(program,"time");
  const size=gl.getUniformLocation(program,"size");
  gl.uniform1i(gl.getUniformLocation(program,"dream"),Number(dream));
  return {
    draw(t){
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1f(size,canvas.width);
      gl.uniform1f(time,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose(){
      gl.deleteBuffer(vertices);
      gl.deleteTexture(noise);
      gl.deleteProgram(program);
    }
  };
}
