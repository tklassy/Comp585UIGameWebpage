(()=>{
"use strict";
const rad=Math.PI/180;
let device=null, current=null, request=0;
function renderer(){
  if(device&&!device.gl.isContextLost())return device;
  const surface=document.createElement("canvas");
  const gl=surface.getContext("webgl2",{alpha:true,antialias:true,depth:true,stencil:false,preserveDrawingBuffer:false});
  if(!gl)throw Error("WebGL2 unavailable");
  function shader(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const vs=shader(gl.VERTEX_SHADER,"#version 300 es\n"+[
    "precision highp float;",
    "layout(location=0) in vec3 vertex;",
    "layout(location=1) in vec3 normal;",
    "layout(location=2) in vec3 albedo;",
    "layout(location=3) in vec3 emission;",
    "uniform mat3 view;",
    "uniform vec4 frame;",
    "uniform float dark;",
    "out vec3 rgb;",
    "void main(){",
    " vec3 p=view*vertex;",
    " gl_Position=vec4(p.xy*frame.xy+frame.zw,-p.z*.8,1.);",
    " vec3 n=normalize(view*normal);",
    " float key=max(0.,dot(n,vec3(-.537,.659,.527)));",
    " float rim=max(0.,dot(n,vec3(.846,.430,-.315)));",
    " float upper=max(n.y,0.);",
    " float shine=pow(max(0.,dot(n,vec3(-.299,.383,.874))),23.);",
    " float fresnel=pow(1.-abs(n.z),3.);",
    " vec3 fill=mix(vec3(.484,.52,.605),vec3(.705,.727,.755),.5+.5*n.y);",
    " vec3 lit=albedo*(fill+vec3(.495,.451,.397)*key+.09*max(0.,n.z)+.078*rim);",
    " lit+=vec3(.83,.937,1.)*(rim*rim*.087+fresnel*(.047+.033*dark));",
    " lit+=.067*shine+vec3(.016,.021,.022)*upper;",
    " lit=mix(lit,max(lit,emission)*1.09,clamp(2.5*length(emission),0.,1.));",
    " rgb=min(lit,vec3(.915))+vec3(.085)*(1.-exp(-max(vec3(0.),lit-.915)/.085));",
    "}"
  ].join("\n"));
  const fs=shader(gl.FRAGMENT_SHADER,"#version 300 es\nprecision highp float;\nin vec3 rgb;\nout vec4 frag;\nvoid main(){frag=vec4(rgb,1.);}");
  const program=gl.createProgram();
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  // Keep back faces on thin, two-sided decorative edges.
  device={surface,gl,program,view:gl.getUniformLocation(program,"view"),frame:gl.getUniformLocation(program,"frame"),dark:gl.getUniformLocation(program,"dark")};
  return device;
}

async function unpack(encoded){
  const bytes=atob(encoded),src=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)src[i]=bytes.charCodeAt(i);
  const stream=new Blob([src]).stream().pipeThrough(new DecompressionStream("gzip"));
  const data=await new Response(stream).arrayBuffer();
  const h=new DataView(data),nv=h.getUint16(0,true),nf=h.getUint16(2,true),nc=h.getUint16(4,true);
  const pose=[6,8,10].map(offset=>h.getInt16(offset,true)*.1*rad);
  if(!nv||!nf||!nc||nc>256||data.byteLength!==12+6*nv+7*nf+6*nc)throw Error("Invalid preview");
  const coord=new Float32Array(3*nv);
  let offset=12;
  for(let j=0;j<3;j++)for(let i=0;i<nv;i++,offset+=2)coord[i*3+j]=h.getInt16(offset,true)/65534;
  const vertices=new Float32Array(36*nf);
  const pal=offset+6*nf,faces=pal+6*nc;
  let last=0;
  for(let f=0;f<nf;f++){
    const i=36*f,p=pal+h.getUint8(faces+f)*6;
    if(p>=faces)throw Error("Invalid color index");
    for(let k=i;k<i+36;k+=12){
      last+=h.getInt16(offset,true);offset+=2;
      if(last<0||last>=nv)throw Error("Invalid vertex index");
      for(let j=0;j<3;j++)vertices[k+j]=coord[last*3+j];
      for(let j=0;j<6;j++)vertices[k+6+j]=h.getUint8(p+j)/255;
    }
    const a=vertices[i+12]-vertices[i],b=vertices[i+13]-vertices[i+1],c=vertices[i+14]-vertices[i+2];
    const d=vertices[i+24]-vertices[i],e=vertices[i+25]-vertices[i+1],g=vertices[i+26]-vertices[i+2];
    let x=b*g-c*e,y=c*d-a*g,z=a*e-b*d,length=Math.hypot(x,y,z);
    for(let k=i;k<i+36;k+=12){
      vertices[k+3]=x/length;vertices[k+4]=y/length;vertices[k+5]=z/length;
    }
  }
  return {vertices,coord,pose};
}

function mount(canvas,m){
  const r=renderer(),{gl,surface}=r;
  const target=canvas.getContext("2d",{alpha:true});
  if(!target)throw Error("Preview canvas unavailable");
  const vbo=gl.createBuffer();
  if(!vbo)throw Error("Preview buffer unavailable");
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);
  for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12);
  }
  const vertexCount=m.vertices.length/12,xyz=m.coord;
  let yaw,pitch,roll,zoom,drag=null,raf=0,closed=false;
  const initial=m.pose;
  function reset(){
    [yaw,pitch,roll]=initial;zoom=1;
  }
  reset();
  function paint(){
    raf=0;
    if(closed)return;
    const rect=canvas.getBoundingClientRect();
    const width=Math.max(1,rect.width||canvas.clientWidth||400),height=Math.max(1,rect.height||canvas.clientHeight||280);
    const scale=Math.min(2.5,Math.max(1.65,window.devicePixelRatio||1),1650/Math.max(width,height));
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    if(surface.width!==w)surface.width=w;
    if(surface.height!==h)surface.height=h;
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const mat=[cr*cy+sr*sy*sp,sr*cy-cr*sy*sp,sy*cp,-sr*cp,cr*cp,sp,-cr*sy+sr*cy*sp,-sr*sy-cr*cy*sp,cy*cp];
    let l=1e9,b=1e9,rgt=-1e9,t=-1e9;
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i]*mat[0]+xyz[i+1]*mat[3]+xyz[i+2]*mat[6];
      const y=xyz[i]*mat[1]+xyz[i+1]*mat[4]+xyz[i+2]*mat[7];
      if(x<l)l=x;if(x>rgt)rgt=x;if(y<b)b=y;if(y>t)t=y;
    }
    const sz=.847*zoom*Math.min(w/Math.max(.00001,rgt-l),h/Math.max(.00001,t-b));
    const dark=!!canvas.closest('[data-orbit-dark="true"]');
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(r.view,false,mat);
    gl.uniform4f(r.frame,2*sz/w,2*sz/h,-(rgt+l)*sz/w,-(t+b)*sz/h+.013);
    gl.uniform1f(r.dark,dark?1:0);
    gl.drawArrays(gl.TRIANGLES,0,vertexCount);
    target.clearRect(0,0,w,h);
    if(pitch>-.03){
      target.save();
      target.translate(w*.5,h*.4935+(t-b)*sz*.49);
      target.scale(Math.max(1,(rgt-l)*sz*.58),Math.max(1,h*.059));
      target.globalAlpha=Math.min(1,(pitch+.03)*10);
      const shadow=target.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,dark?"rgba(1,6,12,.42)":"rgba(33,46,54,.18)");
      shadow.addColorStop(1,"rgba(18,31,44,0)");
      target.fillStyle=shadow;target.fillRect(-1,-1,2,2);
      target.restore();
    }
    target.drawImage(surface,0,0);
  }
  function queue(){
    if(!raf&&!closed)raf=requestAnimationFrame(paint);
  }
  function down(e){
    if(e.button!==0||drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.style.cursor="grabbing";
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    yaw-=(e.clientX-drag.x)*.012;
    pitch=Math.max(-1.55,Math.min(1.55,pitch+(e.clientY-drag.y)*.012));
    drag.x=e.clientX;drag.y=e.clientY;queue();
  }
  function up(e){
    if(drag&&drag.id===e.pointerId){
      if(canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
      drag=null;canvas.style.cursor="grab";
    }
  }
  function wheel(e){
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?240:1);
    zoom=Math.max(.5,Math.min(3.5,zoom*Math.exp(-.0016*delta)));queue();
  }
  function home(){reset();queue();}
  const oldTouch=canvas.style.touchAction,oldCursor=canvas.style.cursor;
  canvas.style.touchAction="none";canvas.style.cursor="grab";
  const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,wheel,dblclick:home};
  for(const [type,fn] of Object.entries(handlers))canvas.addEventListener(type,fn,{passive:type!=="wheel"});
  const resize=typeof ResizeObserver==="function"?new ResizeObserver(queue):null;
  if(resize)resize.observe(canvas);else window.addEventListener("resize",queue);
  current=()=>{
    if(closed)return;
    closed=true;
    if(raf)cancelAnimationFrame(raf);
    if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
    if(resize)resize.disconnect();else window.removeEventListener("resize",queue);
    for(const [type,fn] of Object.entries(handlers))canvas.removeEventListener(type,fn);
    canvas.style.touchAction=oldTouch;canvas.style.cursor=oldCursor;
    target.clearRect(0,0,canvas.width,canvas.height);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.deleteBuffer(vbo);
  };
  paint();
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error("Preview draw failed");
}
function releaseModel(){
  request++;
  if(current){current();current=null;}
}
async function drawModel(canvas,key){
  releaseModel();
  const token=request;
  try{
    if(!canvas||typeof DecompressionStream!=="function"||typeof MODEL_DATA==="undefined"||!Object.hasOwn(MODEL_DATA,key))return false;
    const m=await unpack(MODEL_DATA[key]);
    if(token!==request)return false;
    mount(canvas,m);
    return true;
  }catch(_){
    if(token===request)releaseModel();
    return false;
  }
}
window.drawModel=drawModel;
window.releaseModel=releaseModel;
})();
