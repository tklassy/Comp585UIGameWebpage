// Shared meshes and a dedicated fitting view for COMP585-Quartermaster.
// The projection, lighting and depth renderers are adapted from the package viewer.
const quartermaster=(()=>{
'use strict';
const $=id=>document.getElementById('qm-'+id), root=document.getElementById('quartermaster');
const stage=$('stage'),canvas=$('model'),pieces=$('pieces'),rack=$('rack');
const slots=['Helmet','Chest','Legs','Boots','Backpack'],num=i=>String(i+1).padStart(2,'0');
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),fingers=new Map();
let sets,items,base=3,worn=[3,3,3,3,3],focusSlot=-1;
let yaw=-.49,pitch=.125,zoom=1,panX=0,panY=0,spin=false,dark=false;
let frame=0,then=0,qualityTimer=0,motion=false,active=false,draw,gl;
function decode(item){
  if(item.displayGeometry)return item.displayGeometry;
  const raw=atob(item.mesh),arr=new Uint8Array(raw.length),geo=new Float32Array(raw.length),dv=new DataView(arr.buffer);
  for(let i=0;i<arr.length;i++)arr[i]=raw.charCodeAt(i);
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  for(let i=0;i<arr.length;i+=36){
    for(let v=i;v<i+36;v+=12)for(let k=0;k<3;k++){
      const x=geo[v+k]=dv.getInt16(v+2*k,true)*.0001;
      lo[k]=Math.min(x,lo[k]);hi[k]=Math.max(x,hi[k]);
      geo[v+6+k]=arr[v+6+k]/255;geo[v+9+k]=arr[v+9+k]/255;
    }
    const a=geo[i+12]-geo[i],b=geo[i+13]-geo[i+1],c=geo[i+14]-geo[i+2],d=geo[i+24]-geo[i],e=geo[i+25]-geo[i+1],f=geo[i+26]-geo[i+2];
    const x=b*f-c*e,y=c*d-a*f,z=a*e-b*d,len=Math.hypot(x,y,z)||1;
    for(let v=i;v<i+36;v+=12){geo[v+3]=x/len;geo[v+4]=y/len;geo[v+5]=z/len}
  }
  return item.displayGeometry={geo,lo,hi};
}
const pieceRating=item=>armorSets.items[item.tier-1].ratings[item.slot];
const equipped=()=>worn.map((index,slot)=>items.get(sets[index].items[slot]));
function visible(){return equipped().filter((_,i)=>focusSlot<0||focusSlot===i)}
function camera(){
  const units=visible().map(decode),lo=[0,1,2].map(k=>Math.min(...units.map(t=>t.lo[k]))),hi=[0,1,2].map(k=>Math.max(...units.map(t=>t.hi[k])));
  const center=hi.map((x,k)=>(lo[k]+x)*.5),dims=hi.map((x,k)=>x-lo[k]);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const view=[cy,-sy*sp,sy*cp, 0,cp,sp, -sy,-cy*sp,cy*cp];
  const W=canvas.clientWidth,H=canvas.clientHeight,compact=window.innerWidth<=960,isolated=focusSlot>=0;
  const top=compact?48:55,bottom=isolated?65:Math.max(70,Math.min(110,52+H*.057));
  const aspect=Math.max(.01,Math.hypot(dims[0],dims[2]));
  const span=Math.max(dims[1],aspect*.72),height=Math.min(Math.hypot(dims[1],aspect),dims[1]*Math.abs(cp)+aspect*Math.abs(sp));
  const px=zoom*Math.min((H-top-bottom)/Math.max(span*.9,height),W*(isolated?.85:.90)/aspect);
  const ox=W*.5+panX*W,oy=H*.5+(bottom-top)*.5+panY*H;
  return {W,H,center,view,units,px,ox,oy,foot:oy-dims[1]*cp*.5*px,span,isolated};
}
function renderer(gl){
  function program(src,frag){
    const p=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,src],[gl.FRAGMENT_SHADER,frag]]){
      const sh=gl.createShader(kind);gl.shaderSource(sh,"#version 300 es\nprecision highp float;\n"+code);
      gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const form=program(`
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec3 aColor;
    layout(location=3) in vec3 aEmission;
    uniform mat3 turn;
    uniform vec3 origin;
    uniform vec2 scale,offset;
    out vec3 n,c,l;
    void main(){
      vec3 p=turn*(aPos-origin);
      gl_Position=vec4(p.xy*scale+offset,-p.z*.25,1.);
      n=turn*aNorm;c=aColor;l=aEmission;
    }`,`
    in vec3 n,c,l;
    uniform float dark;
    layout(location=0) out vec4 lit;
    layout(location=1) out vec4 surface;
    void main(){
      vec3 eye=vec3(0.,0.,1.);
      vec3 N=normalize(n);
      vec3 key=normalize(vec3(-.62,.74,.6)),fill=normalize(vec3(.78,.37,.32));
      vec3 bounce=normalize(vec3(-.6,-.45,.55));
      float rim=pow(max(0.,dot(N,normalize(vec3(.8,.4,-.2)))),3.);
      float edge=pow(1.-abs(N.z),3.);
      vec3 lc=vec3(.55,.596,.67)+.12*N.y+.09*max(N.z,0.);
      lc+=max(dot(N,key),0.)*vec3(.58,.54,.48);
      lc+=max(dot(N,fill),0.)*vec3(.19,.21,.24);
      lc+=max(dot(N,bounce),0.)*vec3(.19,.14,.1);
      float spec=pow(max(dot(N,normalize(key+eye)),0.),38.);
      spec+=.62*pow(max(dot(N,normalize(fill+eye)),0.),34.);
      vec3 rgb=c*lc+spec*vec3(.108,.115,.124)+(rim*.18+edge*.10)*vec3(.54,.79,1.);
      rgb=min(rgb,vec3(.84))+.16*(1.-exp(-max(rgb-.84,0.)*6.25));
      float glow=max(max(l.x,l.y),l.z);
      rgb*=mix(vec3(1.),vec3(.37,.49,.66),dark);
      rgb=mix(rgb,max(rgb,l),glow)+l*(.22+.28*dark);
      lit=vec4(rgb,1.);
      surface=vec4(N*.5+.5,glow);
    }`);
  const pass=program(`
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`,`
    in vec2 uv;
    uniform highp sampler2D lamp,shape,depthMap;
    uniform vec2 dims,foot;
    uniform float ppm,angle,incline,reach,stageOn,dark;
    out vec4 color;
    float line(float x,float w,float aa){return 1.-smoothstep(w-aa*.5,w+aa*.5,abs(x));}
    float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    vec3 studio(){
      vec2 q=(uv-vec2(.48,.56))*vec2(1.3,1.06);
      float grad=exp(-3.5*dot(q,q));
      vec3 col=mix(vec3(.051,.091,.139),vec3(.216,.32,.418),grad);
      col+=vec3(.038,.048,.056)*smoothstep(.28,.94,uv.y)*(1.-smoothstep(.09,.53,abs(uv.x-.50)));
      col*=1.-.24*smoothstep(.3,.6,abs(uv.x-.5));
      if(stageOn<.5)return col;
      vec2 p=(gl_FragCoord.xy-foot)/ppm;
      float slope=max(.15,incline+.06);
      vec2 local=vec2(p.x,p.y/slope);
      float dist=length(local),fade=1.-smoothstep(.36,2.1,dist);
      float sa=sin(angle),ca=cos(angle);
      vec2 pt=mat2(ca,-sa,sa,ca)*local;
      float aa=mix(1.,1./slope,abs(local.y)/max(dist,0.001))/ppm;
      vec2 g=abs(fract(pt*4.+.5)-.5);
      float grid=1.-smoothstep(.002,.012+4./ppm,min(g.x,g.y));
      col=mix(col,col*.64,fade);
      col+=vec3(.046,.06,.075)*grid*fade;
      float disk=smoothstep(.577-aa,.577+aa,dist);
      col=mix(col,vec3(.124,.186,.241)+grid*.017+dist*.06,(1.-disk)*.95);
      col+=vec3(.29,.39,.47)*line(dist-.574,.0026,aa);
      col+=vec3(.24,.36,.45)*line(dist-.55,.001,aa);
      col+=vec3(.09,.12,.15)*line(dist-.448,.001,aa);
      float ang=atan(pt.y,pt.x);
      float tick=step(.64,cos(ang*72.));
      float longTick=step(.986,cos(ang*8.));
      col+=vec3(.20,.27,.34)*max(tick,longTick)*line(dist-.603,.008+.012*longTick,aa);
      col+=vec3(.78,.48,.16)*line(dist-.564,.008,aa)*smoothstep(.91,.92,cos(ang*4.));
      vec2 s1=pt/vec2(.33,.26),s2=pt/vec2(.23,.14);
      col*=1.-.48*exp(-dot(s1,s1))-.28*exp(-dot(s2,s2));
      return col;
    }
    void main(){
      float d=texture(depthMap,uv).r;
      float random=noise(gl_FragCoord.xy);
      if(d>=1.){
        color=vec4(studio()*mix(vec3(1.),vec3(.47,.56,.74),dark)+(random-.5)*.012,1.);
        return;
      }
      vec4 n=texture(shape,uv);
      vec3 rgb=texture(lamp,uv).rgb;
      vec3 N=normalize(n.xyz*2.-1.);
      float a=random*6.2831853,occ=0.;
      vec2 dr=vec2(cos(a),sin(a));
      for(int j=1;j<=16;j++){
        float r=float(j)*.0625;
        vec2 delta=dr*(r*reach*ppm+1.);
        float z=texture(depthMap,uv+delta/dims).r;
        vec3 dif=vec3(delta/ppm,(d-z)*8.);
        float len=length(dif);
        occ+=max(0.,dot(N,dif)/max(.0001,len)-.055)*max(0.,1.-len/(reach*1.45));
        dr=mat2(-.73737,.67549,-.67549,-.73737)*dr;
      }
      float ambient=1.-min(.44,occ*.155)*(1.-n.a);
      color=vec4(rgb*ambient,1.);
    }`);
  const fbo=gl.createFramebuffer(),tex=[0,1,2].map(()=>gl.createTexture()),cache=new WeakMap();
  const targets=[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1];
  let w=0,h=0;
  const loc=(p,n)=>gl.getUniformLocation(p,n);
  const uniforms=(p,s)=>Object.fromEntries(s.split(" ").map(n=>[n,loc(p,n)]));
  const f=uniforms(form,"origin turn scale offset dark"),g=uniforms(pass,"dims foot ppm angle incline reach stageOn lamp shape depthMap dark");
  gl.useProgram(pass);gl.uniform1i(g.lamp,0);gl.uniform1i(g.shape,1);gl.uniform1i(g.depthMap,2);
  function resize(W,H){
    canvas.width=w=W;canvas.height=h=H;gl.viewport(0,0,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    tex.forEach((t,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
      for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,i===2?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,i===2?gl.DEPTH_COMPONENT:gl.RGBA,i===2?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,i===2?gl.DEPTH_ATTACHMENT:targets[i],gl.TEXTURE_2D,t,0);
    });
    gl.drawBuffers(targets);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Framebuffer initialization failed");
  }
  return (cam,moving)=>{
    const {W,H,center,view,units,px,ox,oy,foot,span,isolated}=cam;
    const ratio=Math.min(moving?1.25:2,Math.sqrt((moving?950000:2400000)/(W*H)),4096/W,4096/H);
    const tw=Math.round(W*ratio),th=Math.round(H*ratio);
    if(tw!==w||th!==h)resize(tw,th);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    gl.useProgram(form);gl.uniform1f(f.dark,dark?1:0);
    gl.uniform3fv(f.origin,center);gl.uniformMatrix3fv(f.turn,false,view);
    gl.uniform2f(f.scale,2*px/W,2*px/H);gl.uniform2f(f.offset,2*ox/W-1,2*oy/H-1);
    for(const obj of units){
      if(!cache.has(obj)){
        const vao=gl.createVertexArray();gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,obj.geo,gl.STATIC_DRAW);
        for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i)}
        cache.set(obj,vao);
      }
      gl.bindVertexArray(cache.get(obj));gl.drawArrays(gl.TRIANGLES,0,obj.geo.length/12);
    }
    gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(pass);gl.uniform1f(g.dark,dark?1:0);gl.uniform2f(g.dims,w,h);gl.uniform1f(g.ppm,px*ratio);
    gl.uniform2f(g.foot,ox*ratio,foot*ratio);gl.uniform1f(g.angle,yaw);
    gl.uniform1f(g.incline,Math.sin(pitch));gl.uniform1f(g.reach,Math.min(.067,.12*span));
    gl.uniform1f(g.stageOn,isolated||pitch<-.02?0:1);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
}
// A software depth buffer keeps inspection available on devices with WebGL disabled.
function softwareRenderer(ctx){
  let depth;
  return (cam,moving)=>{
    const {W,H,center,view:m,units,px,ox,oy}=cam;
    const ratio=Math.min(moving?.92:1.6,Math.sqrt(1100000/(W*H))),w=Math.round(W*ratio),h=Math.round(H*ratio);
    if(w!==canvas.width||h!==canvas.height||!depth){canvas.width=w;canvas.height=h;depth=new Float32Array(w*h)}
    depth.fill(-Infinity);
    const image=ctx.createImageData(w,h),data=image.data,V=new Float32Array(9);
    for(const {geo:G} of units)for(let i=0;i<G.length;i+=36){
      const nx=G[i+3],ny=G[i+4],nz=G[i+5],dz=m[2]*nx+m[5]*ny+m[8]*nz;
      if(dz<=0)continue;
      const dx=m[0]*nx+m[3]*ny+m[6]*nz,dy=m[1]*nx+m[4]*ny+m[7]*nz;
      const light=.62+.14*dy+.08*dz+.58*Math.max(0,-.55*dx+.63*dy+.55*dz)+.19*Math.max(0,.78*dx+.41*dy+.32*dz);
      for(let j=0;j<3;j++){
        const a=i+12*j,x=G[a]-center[0],y=G[a+1]-center[1],z=G[a+2]-center[2];
        V[j*3]=ratio*(ox+px*(m[0]*x+m[3]*y+m[6]*z));
        V[j*3+1]=ratio*(H-oy-px*(m[1]*x+m[4]*y+m[7]*z));
        V[j*3+2]=m[2]*x+m[5]*y+m[8]*z;
      }
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=V;
      const denom=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(!denom)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/denom;if(u<0)continue;
        const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/denom;if(v<0||v+u>1)continue;
        const z=cz+u*(az-cz)+v*(bz-cz),idx=x+y*w;
        if(z>depth[idx]){
          depth[idx]=z;
          for(let q=0;q<3;q++)data[4*idx+q]=255*(G[i+6+q]*light*(dark?[.37,.49,.66][q]:1)+G[i+9+q]*(dark?1:.35));
          data[4*idx+3]=255;
        }
      }
    }
    ctx.putImageData(image,0,0);
  };
}
function paint(now){
 frame=0;if(!active)return;
 if(spin)yaw+=Math.min(.08,(now-then)/1000)*.53;
 then=now;
 if(canvas.clientHeight&&canvas.clientWidth)draw(camera(),spin||motion||fingers.size>0);
 if(spin)refresh();
 stage.dataset.ready='true';
}
function refresh(quick=false){
 if(!active)return;
 if(quick){
  motion=true;clearTimeout(qualityTimer);qualityTimer=setTimeout(()=>{motion=false;refresh()},160);
 }
 if(!frame)frame=requestAnimationFrame(paint);
}
function spinning(value){spin=value;$('spin').setAttribute('aria-pressed',String(spin));refresh()}
function magnify(value,point){
  const previous=zoom;
  zoom=clamp(value,.42,4.5);
  if(point){
    const rect=canvas.getBoundingClientRect(),cam=camera(),mult=1-zoom/previous;
    panX=clamp(panX+mult*(point.x-rect.left-cam.ox)/cam.W,-2,2);
    panY=clamp(panY+mult*(rect.bottom-point.y-cam.oy)/cam.H,-2,2);
  }else if(zoom<previous){
    panX*=zoom/previous;panY*=zoom/previous;
  }
  if(zoom<.8){panX*=.72;panY*=.72}
  $("zoom").textContent=Math.round(zoom*100)+"%";refresh();
}
function pose(direction){
  spinning(false);panX=panY=0;magnify(1);
  yaw=direction===undefined?(focusSlot===4?2.61:-.49):direction;
  pitch=direction===undefined?(focusSlot<0?.125:.226):.037;
  refresh();
}
function light(night){
 dark=night;stage.classList.toggle('qm-night',dark);
 $('day').setAttribute('aria-pressed',String(!dark));
 $('night').setAttribute('aria-pressed',String(dark));
 refresh();
}
function syncURL(){
 const mixed=worn.some(i=>i!==base);
 const tail=mixed||focusSlot!==-1?'/'+worn.map(i=>i+1).join('')+(focusSlot>=0?'/'+(focusSlot+1):''):'';
 try{history.replaceState(null,'','#quartermaster/'+(base+1)+tail)}catch{}
}
function select(i){
 base=i;worn.fill(i);focusSlot=-1;pose();update();
}
function cycle(i,delta){
 worn[i]=(worn[i]+sets.length+delta)%sets.length;
 if(worn.every(t=>t===worn[0]))base=worn[0];
 if(focusSlot!==-1&&focusSlot!==i){focusSlot=i;pose()}
 update();
}
function isolate(i){
 focusSlot=i===focusSlot?-1:i;
 pose();update();
 if(matchMedia('(max-width:770px)').matches&&!stage.classList.contains('qm-big')){
  stage.scrollIntoView({block:'nearest'});
 }
}
// Generated from the Foundry handoff. Keep the small recipe subset here so
// the viewer also works in the single-file preview without a network request.
const outfitData={"recipes":{"t01_helmet":{"inputs":{"cloth":2,"scrap":1,"glass":1},"seconds":8,"station":"bench"},"t01_armor":{"inputs":{"cloth":3,"scrap":3},"seconds":12,"station":"bench"},"t01_legs":{"inputs":{"cloth":2,"scrap":2},"seconds":8,"station":"bench"},"t01_boots":{"inputs":{"leather":1,"scrap":1,"rubber":1},"seconds":6,"station":"bench"},"t01_bag":{"inputs":{"cloth":2,"leather":1,"scrap":1},"seconds":8,"station":"bench"},"t02_helmet":{"inputs":{"cloth":2,"leather":1,"glass":1},"seconds":8,"station":"sewing_bench"},"t02_armor":{"inputs":{"cloth":4,"leather":2,"paracord":1,"scrap":2},"seconds":18,"station":"sewing_bench"},"t02_legs":{"inputs":{"cloth":3,"leather":1,"paracord":1},"seconds":10,"station":"sewing_bench"},"t02_boots":{"inputs":{"leather":2,"rubber":1,"paracord":1},"seconds":8,"station":"sewing_bench"},"t02_bag":{"inputs":{"tarp":1,"paracord":2,"leather":1},"seconds":8,"station":"sewing_bench"},"t03_helmet":{"inputs":{"plastic":2,"battery":1,"glass":1,"cloth":1},"seconds":10,"station":"sewing_bench"},"t03_armor":{"inputs":{"sewn_lining":2,"plastic":2,"steel":2},"seconds":12,"station":"sewing_bench"},"t03_legs":{"inputs":{"sewn_lining":1,"leather":1,"plastic":2},"seconds":8,"station":"sewing_bench"},"t03_boots":{"inputs":{"rubber":2,"leather":1,"plastic":1},"seconds":8,"station":"sewing_bench"},"t03_bag":{"inputs":{"cargo_frame":1,"rubber":2,"mechanical_parts":1},"seconds":8,"station":"sewing_bench"},"t04_helmet":{"inputs":{"glass":2,"steel":2,"seal_kit":1},"seconds":10,"station":"sewing_bench"},"t04_armor":{"inputs":{"steel":4,"sewn_lining":1,"seal_kit":2,"copper":1},"seconds":16,"station":"sewing_bench"},"t04_legs":{"inputs":{"rubber":2,"steel":2,"seal_kit":1},"seconds":10,"station":"sewing_bench"},"t04_boots":{"inputs":{"steel":2,"rubber":2,"seal_kit":1},"seconds":10,"station":"sewing_bench"},"t04_bag":{"inputs":{"cargo_frame":1,"copper":2,"seal_kit":1,"mechanical_parts":1},"seconds":10,"station":"sewing_bench"},"t05_helmet":{"inputs":{"optical_glass":1,"sewn_lining":2,"plastic":1},"seconds":8,"station":"sewing_bench"},"t05_armor":{"inputs":{"sewn_lining":3,"composite":2,"blanket":1},"seconds":12,"station":"sewing_bench"},"t05_legs":{"inputs":{"sewn_lining":2,"leather":2,"tarp":1},"seconds":10,"station":"sewing_bench"},"t05_boots":{"inputs":{"sewn_lining":1,"rubber":2,"steel":2},"seconds":10,"station":"sewing_bench"},"t05_bag":{"inputs":{"cargo_frame":1,"sewn_lining":2,"gauze":2,"blanket":1},"seconds":12,"station":"sewing_bench"},"t06_helmet":{"inputs":{"composite":2,"optical_glass":1,"electronics":1},"seconds":8,"station":"upgrade_bench"},"t06_armor":{"inputs":{"composite":4,"sewn_lining":2,"steel":2},"seconds":16,"station":"upgrade_bench"},"t06_legs":{"inputs":{"composite":2,"mechanical_parts":2,"sewn_lining":1},"seconds":10,"station":"upgrade_bench"},"t06_boots":{"inputs":{"composite":1,"rubber":3,"steel":2},"seconds":12,"station":"upgrade_bench"},"t06_bag":{"inputs":{"composite":2,"cargo_frame":1,"regulator":1},"seconds":8,"station":"upgrade_bench"},"t07_helmet":{"inputs":{"composite":2,"optical_glass":2,"regulator":1},"seconds":10,"station":"upgrade_bench"},"t07_armor":{"inputs":{"composite":4,"regulator":2,"ion_cell":1,"sewn_lining":2},"seconds":18,"station":"upgrade_bench"},"t07_legs":{"inputs":{"composite":2,"servo":2,"ion_cell":1},"seconds":10,"station":"upgrade_bench"},"t07_boots":{"inputs":{"composite":2,"rubber":2,"servo":1},"seconds":10,"station":"upgrade_bench"},"t07_bag":{"inputs":{"cargo_frame":1,"ion_cell":1,"regulator":1,"cooling_unit":1},"seconds":8,"station":"upgrade_bench"}},"ingredients":{"cloth":"Cloth","scrap":"Scrap metal","glass":"Glass","leather":"Leather","rubber":"Rubber","paracord":"Paracord","tarp":"Tarp","plastic":"Plastic","battery":"Battery pair","sewn_lining":"Padded lining","steel":"Steel","cargo_frame":"Cargo frame","mechanical_parts":"Mechanical parts","seal_kit":"Seal kit","copper":"Copper","optical_glass":"Optical glass","composite":"Laminated composite","blanket":"Emergency blanket","gauze":"Gauze dressing","electronics":"Electronics","regulator":"Power regulator","ion_cell":"Ion cell","servo":"Servo actuator","cooling_unit":"Cooling unit"},"stations":{"bench":"Workbench","sewing_bench":"Sewing station","upgrade_bench":"Assembly bay"}};
function ingredientList(inputs,links=false){
 const labels=Object.entries(inputs).map(([id,count])=>{
  const label=escapeHTML(outfitData.ingredients[id]);
  const text='<b>'+count+'</b> '+label;
  return '<li>'+(links?'<a href="systems.html#crafting/item/'+id+'">'+text+'</a>':text)+'</li>';
 });
 return '<ul class="qm-ingredients">'+labels.join('')+'</ul>';
}
function outfitCosts(current){
 const totals={};
 let time=0;
 $('breakdown').innerHTML=current.map((item,i)=>{
  const id=item.key.toLowerCase(),recipe=outfitData.recipes[id];
  const name=escapeHTML(item.name);
  const station=escapeHTML(outfitData.stations[recipe.station]);
  for(const [key,amount] of Object.entries(recipe.inputs))totals[key]=(totals[key]||0)+amount;
  time+=recipe.seconds;
  return `<tr class="${i===focusSlot?'qm-selected':''}">
   <th scope="row"><a href="#view/wearables/${item.key}">${name}</a><small>${slots[i]} · ${pieceRating(item)}% protection</small></th>
   <td class="qm-station"><a href="systems.html#crafting/station/${recipe.station}">${station}</a><small>${recipe.seconds} s</small></td>
   <td class="qm-cost">${ingredientList(recipe.inputs)}</td>
   <td class="qm-recipe"><a href="systems.html#crafting/item/${id}" aria-label="Recipe for ${name}">Recipe <span aria-hidden="true">→</span></a></td>
  </tr>`;
 }).join('');
 $('total').innerHTML='<th scope="row">Outfit total</th><td class="qm-time">'+time+' s</td><td class="qm-cost" colspan="2">'+ingredientList(totals,true)+'</td>';
 $('plan').href='systems.html#crafting/outfit/'+worn.map(tier=>tier+1).join('');
}
function update(){
 const current=equipped(),tier=sets[base],mixed=worn.some(t=>t!==base);
 const protection=totalProtection(current.map(pieceRating));
 const full=focusSlot<0,focus=full?null:current[focusSlot];
 $('theme').textContent=focus?'Tier '+num(worn[focusSlot])+' · '+slots[focusSlot]:mixed?'Mixed tiers':'Tier '+num(base)+' · '+tier.theme;
 $('title').textContent=focus?focus.name:mixed?'Custom outfit':tier.name;
 const pieceText=focusSlot===4?'The bag keeps its protection when the player equips a jetpack. The two items use separate slots.':focus?.description;
 $('description').textContent=focus?pieceText:mixed?'Each piece adds protection. The table below shows the materials needed for this combination.':tier.desc;
 $('dr').textContent=protection+'%';
 $('meter').style.width=protection+'%';
 $('restore').hidden=!mixed;$('full').hidden=full;
 $('select').value=String(base);
 for(let i=0;i<sets.length;i++)rack.children[i].setAttribute('aria-pressed',String(!mixed&&i===base));
 current.forEach((item,i)=>{
  const row=pieces.children[i],b=row.querySelector('.qm-inspect'),chosen=i===focusSlot;
  row.classList.toggle('qm-focused',chosen);
  b.setAttribute('aria-pressed',String(chosen));
  b.title=chosen?'Return to full outfit':'Inspect '+item.name;
  b.setAttribute('aria-label',b.title+' · '+pieceRating(item)+'% protection');
  if(row.dataset.tier!==String(item.tier)){
   row.dataset.tier=item.tier;
   row.querySelector('img').src=specialThumbs[item.key];
   row.querySelector('small').textContent=slots[i]+' · T'+num(worn[i])+' · '+pieceRating(item)+'%';
   row.querySelector('strong').textContent=item.name;
  }
 });
 outfitCosts(current);
 stage.dataset.ready='false';
 stage.dataset.tiers=worn.map(t=>t+1).join('');
 stage.dataset.slot=full?'Full':slots[focusSlot];
 syncURL();refresh();
}
function wideState(){
 const wide=document.fullscreenElement===stage||stage.classList.contains('qm-big');
 $('wide').setAttribute('aria-pressed',String(wide));
 $('wide').setAttribute('aria-label',$('wide').title=wide?'Exit expanded view':'Expand viewer');
 $('wide').querySelector('path').setAttribute('d',wide?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
 refresh();
}
async function expand(){
 if(document.fullscreenElement===stage)await document.exitFullscreen().catch(()=>{});
 else if(stage.classList.contains('qm-big'))stage.classList.remove('qm-big');
 else try{await stage.requestFullscreen()}catch{stage.classList.add('qm-big')}
 document.documentElement.classList.toggle('qm-lock',stage.classList.contains('qm-big'));
 wideState();
}
function compare(zoom){
 $('dialog').classList.toggle('zoomed',zoom);
 $('size').textContent=zoom?'Fit':'Zoom in';
 $('size').setAttribute('aria-pressed',String(zoom));
 $('lineup').parentElement.scrollTo(0,0);
}
function build(){
 const pack=window.modelPacks.quartermaster;
 sets=pack.sets;items=new Map(pack.items.map(t=>[t.key,t]));
 gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
 draw=gl?renderer(gl):softwareRenderer(canvas.getContext('2d'));
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
 canvas.addEventListener('webglcontextrestored',()=>{draw=renderer(gl);refresh()});
 sets.forEach((tier,i)=>{
  const btn=document.createElement('button');btn.className='qm-preset';
  btn.title='Tier '+(i+1)+' · '+tier.name+' · '+armorSets.items[i].dr+'% damage reduction';
  btn.setAttribute('aria-label',btn.title);
  btn.innerHTML='<img alt=""><span><small>Tier '+num(i)+'</small><b>'+escapeHTML(tier.name)+'</b></span>';
  btn.querySelector('img').src=specialThumbs[tier.items[0]];
  btn.onclick=()=>select(i);rack.append(btn);
  $('select').add(new Option('Tier '+num(i)+' · '+tier.name,i));
 });
 slots.forEach((label,i)=>{
  const row=document.createElement('div');row.className='qm-piece';
  row.innerHTML='<button class="qm-inspect"><img alt=""><span><small></small><strong></strong></span></button>'+
    ['Previous','Next'].map((dir,k)=>`<button class="qm-cycle" title="${dir} ${label.toLowerCase()}" aria-label="${dir} ${label.toLowerCase()}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${k?'m9 5 7 7-7 7':'m15 5-7 7 7 7'}"/></svg></button>`).join('');
  const [inspect,prev,next]=row.children;
  inspect.onclick=()=>isolate(i);prev.onclick=()=>cycle(i,-1);next.onclick=()=>cycle(i,1);pieces.append(row);
 });
 $('prev').onclick=()=>select((base+sets.length-1)%sets.length);
 $('next').onclick=()=>select((base+1)%sets.length);
 $('select').onchange=e=>select(Number(e.target.value));
 $('restore').onclick=()=>select(base);$('full').onclick=()=>isolate(-1);
 $('wide').onclick=expand;$('spin').onclick=()=>spinning(!spin);
 $('home').onclick=()=>pose();$('front').onclick=()=>pose(0);$('back').onclick=()=>pose(Math.PI);
 $('minus').onclick=()=>magnify(zoom/1.2);$('plus').onclick=()=>magnify(zoom*1.2);
 $('day').onclick=()=>light(false);$('night').onclick=()=>light(true);
 $('compare').onclick=()=>{
  $('lineup').src=imageSource('images/quartermaster-lineup.png');
  $('dialog').showModal();compare(matchMedia('(max-width:740px)').matches);
 };
 $('size').onclick=()=>compare(!$('dialog').classList.contains('zoomed'));
 $('close').onclick=()=>$('dialog').close();
 $('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()};
 document.addEventListener('fullscreenchange',wideState);
 new ResizeObserver(()=>refresh()).observe(stage);
canvas.ondblclick=()=>pose();
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener("wheel",e=>{
  e.preventDefault();magnify(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?19:1)*.00132,-.4,.4)),e);refresh(true);
},{passive:false});
canvas.onpointerdown=e=>{
  if(e.button>2)return;
  spinning(false);canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
};
canvas.onpointermove=e=>{
  const old=fingers.get(e.pointerId);if(!old)return;
  fingers.set(e.pointerId,e);
  const dx=e.x-old.x,dy=e.y-old.y;
  if(fingers.size===2){
    const other=[...fingers.values()].find(p=>p.pointerId!==e.pointerId);
    const a=Math.hypot(other.x-old.x,other.y-old.y),b=Math.hypot(other.x-e.x,other.y-e.y);
    if(a>1)magnify(zoom*b/a,{x:(other.x+e.x)/2,y:(other.y+e.y)/2});
  }
  if(fingers.size>1||e.buttons!==1||e.shiftKey){
    panX=clamp(panX+dx/canvas.clientWidth/fingers.size,-2,2);
    panY=clamp(panY-dy/canvas.clientHeight/fingers.size,-2,2);
  }else{
    yaw-=dx*.009;pitch=clamp(pitch+dy*.008,-1.51,1.51);
  }
  refresh();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{fingers.delete(e.pointerId);refresh()};
window.addEventListener("keydown",e=>{
  if(!active||$("dialog").open||e.target.tagName==="SELECT")return;
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.key==="Escape"){if(document.fullscreenElement)return;if(stage.classList.contains("qm-big"))expand();else if(focusSlot>=0)isolate(-1);return}
  if(e.key==="r"||e.key==="R"){pose();return}
  if(/^[1-7]$/.test(e.key)){select(+e.key-1);return}
  if(e.target!==canvas)return;
  switch(e.key){
    case "ArrowLeft":yaw-=.19;break;case "ArrowRight":yaw+=.19;break;
    case "ArrowUp":pitch=clamp(pitch+.1,-1.51,1.51);break;
    case "ArrowDown":pitch=clamp(pitch-.1,-1.51,1.51);break;
    case "+":case "=":magnify(zoom*1.2);break;case "-":magnify(zoom/1.2);break;
    case " ":e.preventDefault();spinning(!spin);return;default:return;
  }
  e.preventDefault();spinning(false);refresh(true);
});
}
function open(tier,gear,slot){
 if(!sets)build();
 active=true;
 base=/^[1-7]$/.test(tier)?Number(tier)-1:3;
 worn=/^[1-7]{5}$/.test(gear)?[...gear].map(x=>Number(x)-1):slots.map(()=>base);
 focusSlot=/^[1-5]$/.test(slot)?Number(slot)-1:-1;
 $('loading').hidden=true;$('work').hidden=false;pose();update();wideState();
}
function leave(){
 if(active){
  spin=false;active=false;cancelAnimationFrame(frame);frame=0;clearTimeout(qualityTimer);motion=false;fingers.clear();
  if($('dialog').open)$('dialog').close();
  if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
  stage.classList.remove('qm-big');document.documentElement.classList.remove('qm-lock');
 }
 root.hidden=true;$('work').hidden=true;
}
return {open,leave,decode};
})();
