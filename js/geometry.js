// Geometry readers and software 3D rendering adapted from the COMP 585 catalogs.
// The Quartermaster viewer needs all five meshes in the same display pose.
// Only the single-piece library views are centered on the individual item.
function armorGeometry(item){
 const n=item.tri,pts=new Float32Array(n*9),norm=new Float32Array(n*3),bytes=new Uint8Array(n*24);
 const {geo,lo,hi}=quartermaster.decode(item);
 const center=hi.map((v,i)=>(v+lo[i])/2);
 for(let face=0;face<n;face++){
  const start=face*36;
  for(let axis=0;axis<3;axis++){
   for(let v=0;v<3;v++)pts[face*9+v*3+axis]=geo[start+v*12+axis]-center[axis];
   norm[face*3+axis]=geo[start+3+axis];
   bytes[face*24+18+axis]=Math.round(255*geo[start+6+axis]);
   bytes[face*24+21+axis]=Math.round(255*geo[start+9+axis]);
  }
 }
 return {pts,norm,bytes};
}
async function fieldGeometry(r){
 if(r.geom)return r.geom;
 if(r.slot!=null && r.tier!=null)return r.geom=armorGeometry(r);
 if(r.loading)return r.loading;
 return r.loading=(async()=>{
  const x=Uint8Array.fromBase64?Uint8Array.fromBase64(r.mesh):Uint8Array.from(atob(r.mesh),c=>c.charCodeAt(0));
  let buf=await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const bounds=new Float32Array(buf,0,6), bytes=new Uint8Array(buf,24), q=new Uint16Array(buf,24),n=r.tri, pts=new Float32Array(n*9), norm=new Float32Array(n*3),freq=new Map();
  if(bytes.length!=24*n)throw Error(r.key);
  let radius=0;
  for(let i=0;i<n;i++){
   let o=9*i,b=12*i;
   for(let j=0;j<9;j++){
    let axis=j%3;
    pts[o+j]=(q[b+j]/65535-.5)*(bounds[axis+3]-bounds[axis]);
   }
   for(let j=o;j<o+9;j+=3)radius=Math.max(radius,Math.hypot(pts[j],pts[j+1],pts[j+2]));
   const ax=pts[o+3]-pts[o],ay=pts[o+4]-pts[o+1],az=pts[o+5]-pts[o+2],bx=pts[o+6]-pts[o],by=pts[o+7]-pts[o+1],bz=pts[o+8]-pts[o+2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz)||1;
   norm[3*i]=nx/len;norm[3*i+1]=ny/len;norm[3*i+2]=nz/len;
   let at=i*24+18,k=(bytes[at]<<16)|(bytes[at+1]<<8)|bytes[at+2];
   freq.set(k,(freq.get(k)||0)+len);
  }
  return r.geom={pts,norm,bytes,radius,baseY:(bounds[1]-bounds[4])/2,colors:[...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,7).map(pair=>'#'+pair[0].toString(16).padStart(6,'0'))};
 })();
}
function fieldView(r){
 if(r.key.startsWith('Foundry_'))return {yaw:r.yaw,pitch:r.pitch,zoom:1};
 if(r.slot!=null && r.tier!=null)return {yaw:r.slot===4?2.61:-.49,pitch:.215,zoom:1};
 if(r.key.startsWith('V3_'))return {yaw:r.yaw??.5,pitch:r.pitch??.38,zoom:1};
 const car=r.category=='Transport',truck=r.group=='Units',big=r.group=='Buildings'||r.group=='Resources';
 return {yaw:car?-2.45:truck?.77:2.48,pitch:big?.62:car||truck?.37:.46,zoom:1};
}
function peopleView(r){return {yaw:r.group=='Animals'?.88:r.group=='Bags'?2.61:r.group=='Vehicles'?.78:r.socket?.52:.37,pitch:r.group=='Vehicles'||r.group=='Stations'||r.socket?.29:.105,zoom:1}}
async function peopleGeometry(r){
 if(cache[r.id])return cache[r.id];
 return cache[r.id]=(async()=>{
 let src=Uint8Array.from(atob(r.mesh),c=>c.charCodeAt(0));
 let buf=await new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 let len=new DataView(buf).getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),o=28+len;
 function access(j){const a=d.accessors[j],v=d.bufferViews[a.bufferView],C=({5126:Float32Array,5121:Uint8Array,5123:Uint16Array})[a.componentType];return new C(buf,o+v.byteOffset,v.byteLength/C.BYTES_PER_ELEMENT)}
 let m=d.meshes[0].primitives[0],at=m.attributes,base=access(at.POSITION),ix=access(m.indices),tex=access(at.TEXCOORD_0);
 let bytes=new Uint8Array(r.tri*24);
 for(let k=0;k<r.tri;k++){const j=2*ix[3*k],slot=Math.floor(tex[j]*grid)+grid*Math.floor(tex[j+1]*grid);bytes.set(colors[slot],24*k+18)}
 let bone=[],curves={},skin=d.skins?.[0];
 if(skin){
  let inv=access(skin.inverseBindMatrices),animation=d.animations[0];
  for(let ch of animation.channels)curves[ch.target.node]=access(animation.samplers[ch.sampler].output);
  let parents={};
  for(let id of skin.joints){let node=d.nodes[id],j=id-1;for(let c of node.children||[])parents[c]=j;
   bone.push({name:node.name,parent:parents[id],pos:node.translation,inv:inv.slice(j*16+12,j*16+15),curve:curves[id]})}
 }
 return {buf,base,ix,bone,bytes,wt:skin?access(at.WEIGHTS_0):null,ji:skin?access(at.JOINTS_0):null};
 })();
}
function atTime(b,t){
 let R=[1,0,0,0,1,0,0,0,1],q=b.curve;
 if(q&&t>=0){
  let f=48*(t%1),i=Math.floor(f),v=f-i,k=i*4;
  let x=q[k]*(1-v)+q[k+4]*v,y=q[k+1]*(1-v)+q[k+5]*v,z=q[k+2]*(1-v)+q[k+6]*v,w=q[k+3]*(1-v)+q[k+7]*v,a=2/(x*x+y*y+z*z+w*w);
  R=[1-a*(y*y+z*z),a*(x*y-z*w),a*(x*z+y*w),a*(x*y+z*w),1-a*(x*x+z*z),a*(y*z-x*w),a*(x*z-y*w),a*(y*z+x*w),1-a*(x*x+y*y)]
 }
 return [...R,...b.pos]
}
function mul(a,b){
 if(!a)return b;
 let c=[];
 for(let i=0;i<3;i++){
  for(let j=0;j<3;j++)c[i*3+j]=a[3*i]*b[j]+a[3*i+1]*b[j+3]+a[3*i+2]*b[j+6];
  c[9+i]=a[3*i]*b[9]+a[3*i+1]*b[10]+a[3*i+2]*b[11]+a[i+9]
 }return c;
}
function pose(parts,t){
 let n=parts.reduce((s,[r])=>s+r.tri,0),pts=new Float32Array(n*9),norm=new Float32Array(n*3),bytes=new Uint8Array(n*24),sockets={},offset=0;
 for(const [r,g]of parts){
  let {base,ix,bone,wt,ji}=g,global=[],skin=[],arr=base,anchor=sockets[r.socket];
  for(const b of bone){
   let m=mul(global[b.parent],atTime(b,t));global.push(m);sockets[b.name]=m;
   let v=m.slice();for(let j=0;j<3;j++)v[9+j]+=v[j*3]*b.inv[0]+v[j*3+1]*b.inv[1]+v[j*3+2]*b.inv[2];skin.push(v);
  }
  if(ji||anchor){
   arr=new Float32Array(base.length);
   for(let i=0,j=0;i<base.length;i+=3,j+=4){
    let x=base[i],y=base[i+1],z=base[i+2],a=0,b=0,c=0;
    for(let k=0;k<(anchor?1:4);k++){let f=anchor?1:wt[j+k];if(!f)break;let m=anchor||skin[ji[j+k]];a+=f*(x*m[0]+y*m[1]+z*m[2]+m[9]);b+=f*(x*m[3]+y*m[4]+z*m[5]+m[10]);c+=f*(x*m[6]+y*m[7]+z*m[8]+m[11])}
    arr[i]=a;arr[i+1]=b;arr[i+2]=c;
   }
  }
  bytes.set(g.bytes,offset*24);
  for(let j=0,k=offset*9;j<ix.length;j++,k+=3){let i=ix[j]*3;pts[k]=arr[i];pts[k+1]=arr[i+1];pts[k+2]=arr[i+2]}
  offset+=r.tri;
 }
 for(let k=0,j=0;k<pts.length;k+=9,j+=3){
  const ax=pts[k+3]-pts[k],ay=pts[k+4]-pts[k+1],az=pts[k+5]-pts[k+2],bx=pts[k+6]-pts[k],by=pts[k+7]-pts[k+1],bz=pts[k+8]-pts[k+2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,v=Math.hypot(x,y,z)||1;
  norm[j]=x/v;norm[j+1]=y/v;norm[j+2]=z/v;
 }
 return {tri:n,geom:{pts,norm,bytes}};
}
function paintField(cv,r,c,dark=false,fast=false,mini=false){
 const g=r.geom;if(!g||!cv.clientWidth)return;
 const sz=cv.getBoundingClientRect(),ratio=mini?1.6:fast?1.05:Math.min(2,1750/sz.width),W=Math.max(1,Math.round(sz.width*ratio)),H=Math.max(1,Math.round(sz.height*ratio));
 cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d'),frame=ctx.createImageData(W,H),pix=frame.data,depth=new Float32Array(W*H);depth.fill(-1e6);
 const glow=dark&&!mini?ctx.createImageData(W,H):null,gb=glow?.data; const {pts,norm,bytes}=g,n=r.tri,coords=new Float32Array(pts.length);
 const clipEnd=r.clip?.end??0,clipY=r.clip?.height;
 let co=Math.cos(c.yaw),si=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch);
 let l=Infinity,h=-Infinity,top=Infinity,bot=-Infinity;
 for(let k=0;k<pts.length;k+=3){
  const x=pts[k],y=pts[k+1],z=pts[k+2],u=co*x-si*z,t=si*x+co*z,v=sp*t-cp*y;
  coords[k]=u;coords[k+1]=v;coords[k+2]=cp*t+sp*y;
  if(u<l)l=u;if(u>h)h=u;if(v<top)top=v;if(v>bot)bot=v;
 }
 let s=(mini?.88:.78)*Math.min(W/(h-l),H/(bot-top))*c.zoom;
 if(!mini){if(!c.fit){c.fit=s/ratio/c.zoom} s=Math.min(c.fit*ratio*c.zoom,s*1.045)}
 let tx=W*(.5+panX)-(h+l)*s*.5,ty=H*(.5+panY)-(top+bot)*s*.5;
 for(let k=0;k<coords.length;k+=3){coords[k]=coords[k]*s+tx;coords[k+1]=coords[k+1]*s+ty}
 for(let i=0;i<n;i++){
  let k=i*9,x=coords[k],y=coords[k+1],z=coords[k+2],x1=coords[k+3],y1=coords[k+4],z1=coords[k+5],x2=coords[k+6],y2=coords[k+7],z2=coords[k+8];
  let xa=Math.max(0,Math.floor(Math.min(x,x1,x2))),xb=Math.min(W-1,Math.ceil(Math.max(x,x1,x2))),ya=Math.max(0,Math.floor(Math.min(y,y1,y2))),yb=Math.min(H-1,Math.ceil(Math.max(y,y1,y2)));
  if(xa>xb||ya>yb)continue;
  let dx1=x1-x,dy1=y1-y,dx2=x2-x,dy2=y2-y,det=dx1*dy2-dx2*dy1;if(Math.abs(det)<.0001)continue;
  let ax=dy2/det,ay=-dx2/det,bx=-dy1/det,by=dx1/det;
  let nx=norm[3*i],ny=norm[3*i+1],nz=norm[3*i+2],light=ny*.82+(si*nx+co*nz)*.38-(co*nx-si*nz)*.43;
  let intensity=.66+.16*ny+.38*Math.max(0,light),p=i*24+18,str=dark?1.1:.65;
  let red=bytes[p]*intensity*(dark?.38:1.02)+bytes[p+3]*str,green=bytes[p+1]*intensity*(dark?.48:1.01)+bytes[p+4]*str,blue=bytes[p+2]*intensity*(dark?.66:1)+bytes[p+5]*str;
  for(let yy=ya;yy<=yb;yy++){
   let a=(xa+.5-x)*ax+(yy+.5-y)*ay,b=(xa+.5-x)*bx+(yy+.5-y)*by;
   for(let xx=xa,j=yy*W+xa;xx<=xb;xx++,j++,a+=ax,b+=bx){
    if(a<-.00001||b<-.00001||a+b>1.00001)continue;
    let zz=z+a*(z1-z)+b*(z2-z);if(zz<depth[j])continue;
    if(i<clipEnd&&pts[k+1]+a*(pts[k+4]-pts[k+1])+b*(pts[k+7]-pts[k+1])>clipY)continue;
    depth[j]=zz;let ix=j*4;pix[ix]=red;pix[ix+1]=green;pix[ix+2]=blue;pix[ix+3]=255;
    if(gb){gb[ix]=bytes[p+3];gb[ix+1]=bytes[p+4];gb[ix+2]=bytes[p+5];gb[ix+3]=(bytes[p+3]|bytes[p+4]|bytes[p+5])?210:0;}
   }
  }
 }
 ctx.putImageData(frame,0,0);
 if(glow){
  let temp=document.createElement('canvas');temp.width=W;temp.height=H;temp.getContext('2d').putImageData(glow,0,0);
  ctx.save();ctx.globalCompositeOperation='screen';ctx.filter='blur('+Math.round(ratio*4)+'px)';ctx.drawImage(temp,0,0);ctx.globalAlpha=.68;ctx.filter='blur('+Math.round(ratio*11)+'px)';ctx.drawImage(temp,0,0);ctx.restore()
 }
 if(!mini&&c.pitch>0){
  ctx.globalCompositeOperation='destination-over';ctx.save();
  ctx.translate(W*(.5+panX),bot*s+ty-.025*H);ctx.scale(Math.min(W*.48,(h-l)*s*.65),Math.max(H*.038,.08*(bot-top)*s));
  let grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba(22,37,27,.27)');grad.addColorStop(1,'rgba(20,34,26,0)');ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
}

async function parse(s){
  let bytes;
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(s);
  else{
    const str=atob(s);
    bytes=new Uint8Array(str.length);
    for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  }
  if(bytes[0]===31&&bytes[1]===139){
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const dv=new DataView(bytes.buffer);
  const len=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
  const attrs=g.meshes[0].primitives[0].attributes;
  function fetchData(name){
    if(attrs[name]===undefined)return null;
    const a=g.accessors[attrs[name]],v=g.bufferViews[a.bufferView],start=28+len+(v.byteOffset||0)+(a.byteOffset||0);
    const T=({5121:Uint8Array,5123:Uint16Array,5126:Float32Array})[a.componentType];
    return new T(bytes.buffer,start,a.count*(a.type==='VEC3'?3:4));
  }
  const p=fetchData('POSITION'),n=fetchData('NORMAL'),c=fetchData('COLOR_0'),e=fetchData('_EMISSION');
  const colors=new Float32Array(p.length/3),light=new Float32Array(colors.length);
  const maxCol=c instanceof Uint8Array?255:c instanceof Uint16Array?65535:1;
  const maxEm=e instanceof Uint8Array?255:e instanceof Uint16Array?65535:1;
  const linear=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
  for(let i=0;i<colors.length;i+=3){
    for(let j=0;j<3;j++){
      const k=i*4+j;
      colors[i+j]=maxCol===255?linear(c[k]/255):c[k]/maxCol;
      light[i+j]=e?linear(e[k]/maxEm):0;
    }
  }
  const a=g.accessors[attrs.POSITION];
  let diag=a.max&&a.min?Math.hypot(...a.max.map((v,i)=>v-a.min[i])):1;
  return {p,n,colors,light,diag,q:new Float32Array(p.length),bytes};
}
function axes(y,p,r){
  const sy=Math.sin(y),cy=Math.cos(y),sp=Math.sin(p),cp=Math.cos(p),sr=Math.sin(r),cr=Math.cos(r);
  return [[cy*cr+sy*sp*sr,-cp*sr,-sy*cr+cy*sp*sr],[cy*sr-sy*sp*cr,cp*cr,-sy*sr-cy*sp*cr],[sy*cp,sp,cy*cp]];
}
function project(basis,w,h){
  const [X,Y,Z]=basis,{p,q,diag}=geo;
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    const u=q[i]=X[0]*x+X[1]*y+X[2]*z,v=q[i+1]=-Y[0]*x-Y[1]*y-Y[2]*z;
    q[i+2]=Z[0]*x+Z[1]*y+Z[2]*z;
    if(u<l)l=u;if(u>r)r=u;if(v<t)t=v;if(v>b)b=v;
  }
  const safeH=.77*h;
  const scale=zoom*Math.min(w*(w<530?.82:.76)/(r-l),safeH/(b-t),1.08*Math.max(safeH,w*.75)/diag);
  const dx=(w-scale*(r+l))*.5+w*panX,dy=(h-scale*(b+t))*.5+h*panY;
  for(let i=0;i<q.length;i+=3){q[i]=q[i]*scale+dx;q[i+1]=q[i+1]*scale+dy;q[i+2]*=scale}
  const screen=pos=>[dx+scale*(X[0]*pos[0]+X[1]*pos[1]+X[2]*pos[2]),dy-scale*(Y[0]*pos[0]+Y[1]*pos[1]+Y[2]*pos[2])];
  return {scale,screen,wide:(r-l)*scale,high:(b-t)*scale,base:dy+b*scale};
}
const gamma=Uint8Array.from({length:8193},(_,i)=>Math.round(255*(i/8192<=.0031308?12.92*i/8192:1.055*Math.pow(i/8192,1/2.4)-.055)));
const srgb=v=>gamma[Math.max(0,Math.min(8192,(v*8192+.5)|0))];
let frameData,maskData,zBuf,ids,shade,glow,tiltX,tiltY;
function renderMesh(W,H,d,basis,scale,quick){
  const {q,p,n,colors,light,diag}=geo,[X,Y,Z]=basis;
  const N=q.length/9;
  if(!shade||shade.length<N){
    shade=new Uint32Array(N);glow=new Uint32Array(N);tiltX=new Float32Array(N);tiltY=new Float32Array(N);
  }
  if(layer.width!==W||layer.height!==H||!frameData){
    layer.width=mask.width=W;layer.height=mask.height=H;
    frameData=raster.createImageData(W,H);maskData=bloom.createImageData(W,H);
    zBuf=new Float32Array(W*H);ids=new Uint32Array(W*H);
  }
  zBuf.fill(-Infinity);
  const lampData=lamp&&model.light;
  const tint=lampData?lampData.color.match(/.{2}/g).map(v=>parseInt(v,16)/255):[0,0,0];
  for(let i=0,f=0;i<q.length;i+=9,f++){
    const ax=q[i],ay=q[i+1],az=q[i+2],bx=q[i+3],by=q[i+4],bz=q[i+5],cx=q[i+6],cy=q[i+7],cz=q[i+8];
    const ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,A=ex*fy-ey*fx;
    if(Math.abs(A)<1e-6)continue;
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
    const t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),b=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
    if(r<l||b<t)continue;
    const nx=X[0]*n[i]+X[1]*n[i+1]+X[2]*n[i+2],ny=Y[0]*n[i]+Y[1]*n[i+1]+Y[2]*n[i+2],nz=Z[0]*n[i]+Z[1]*n[i+1]+Z[2]*n[i+2];
    if(nz<-.0001)continue;
    const key=Math.max(0,-.47*nx+.73*ny+.496*nz),fill=Math.max(0,.85*nx+.19*ny+.49*nz);
    const rim=Math.pow(1-clamp(nz,0,1),3)*(.25+.75*Math.max(0,.6*nx+.8*ny));
    const spec=.049*Math.pow(Math.max(0,-.27*nx+.42*ny+.865*nz),22);
    let local=0;
    if(lampData){
      const dx=lampData.pos[0]-(p[i]+p[i+3]+p[i+6])/3,dy=lampData.pos[1]-(p[i+1]+p[i+4]+p[i+7])/3,dz=lampData.pos[2]-(p[i+2]+p[i+5]+p[i+8])/3;
      const dist=Math.hypot(dx,dy,dz)||.0001;
      local=Math.max(0,(dx*n[i]+dy*n[i+1]+dz*n[i+2])/dist)*(night?2:.24)/(1+Math.pow(6*dist/diag,2));
    }
    const k=f*3,em=light[k]+light[k+1]+light[k+2]>0;
    const active=em&&(!model.light||lamp);
    const ambient=night?.078+.053*ny+.088*key+.09*fill:.45+.13*ny+.66*key+.15*fill;
    const edge=night?.058*rim+.29*spec:.065*rim+spec;
    let packed=0,emit=0;
    for(let j=0;j<3;j++){
      const warm=night?[.61,.92,1.3][j]:[1.04,1,.96][j];
      let v=colors[k+j]*(ambient*warm+tint[j]*local)*(em&&!active?.26:1)+edge*(night?[.55,.82,1.4][j]:1);
      if(active)v+=light[k+j]*(night?1.58:.54);
      packed|=srgb(v)<<(8*j);
      if(active)emit|=srgb(light[k+j])<<(8*j);
    }
    shade[f]=packed;glow[f]=emit;
    const ux=fy/A,uy=-fx/A,vx=-ey/A,vy=ex/A,uz=bz-az,vz=cz-az;
    tiltX[f]=uz*ux+vz*vx;tiltY[f]=uz*uy+vz*vy;
    for(let y=t;y<=b;y++){
      let u=ux*(l-ax)+uy*(y-ay),v=vx*(l-ax)+vy*(y-ay),off=y*W+l;
      for(let x=l;x<=r;x++,u+=ux,v+=vx,off++){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const z=az+u*uz+v*vz;
        if(z>zBuf[off]){zBuf[off]=z;ids[off]=f}
      }
    }
  }
  const dst=frameData.data,blur=maskData.data;
  const step=Math.max(2,Math.round(Math.min(W,H)*.008)),reach=step*9;
  const samples=quick?[]:[[step,0],[0,step],[-step,0],[0,-step],[step*2,step*2],[-step*2,step*2],[step*2,-step*2],[-step*2,-step*2]];
  const offsets=samples.map(([x,y])=>x+y*W);
  let hasBloom=false;
  for(let i=0,k=0;i<zBuf.length;i++,k+=4){
    const z=zBuf[i];
    if(z===-Infinity){dst[k+3]=blur[k+3]=0;continue}
    const f=ids[i],rgb=shade[f],lit=glow[f];
    let ao=1;
    if(!quick&&!lit){
      let occ=0;
      for(let j=0;j<8;j++){
        const dz=zBuf[i+offsets[j]]-z;
        if(dz>0&&dz<reach){
          const delta=dz-tiltX[f]*samples[j][0]-tiltY[f]*samples[j][1];
          if(delta>.45)occ+=Math.min(1,delta/step)*(1-dz/reach);
        }
      }
      ao-=.044*occ;
    }
    dst[k]=(rgb&255)*ao;dst[k+1]=((rgb>>8)&255)*ao;dst[k+2]=(rgb>>16)*ao;dst[k+3]=255;
    if(lit){
      hasBloom=true;blur[k]=lit&255;blur[k+1]=(lit>>8)&255;blur[k+2]=lit>>16;blur[k+3]=255;
    }else blur[k+3]=0;
  }
  raster.putImageData(frameData,0,0);
  if(hasBloom)bloom.putImageData(maskData,0,0);
  return hasBloom;
}
function wash(x,y,rx,ry,tint,opacity,rotation=0){
  if(!(rx>0&&ry>0&&opacity>0))return;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(rx,ry);
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,'#'+tint+'ff');gradient.addColorStop(.45,'#'+tint+'62');gradient.addColorStop(1,'#'+tint+'00');
  ctx.globalAlpha=opacity;ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function paintGear(quick){
  if(!geo)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<2||h<2)return;
  const d=Math.min(quick?1:2.15,Math.sqrt((quick?(geo.p.length>90000?340000:610000):2650000)/(w*h)));
  const W=Math.round(w*d),H=Math.round(h*d);
  const display=Math.min(2,Math.max(1.4,devicePixelRatio||1));
  if(canvas.width!==Math.round(w*display)||canvas.height!==Math.round(h*display)){
    canvas.width=Math.round(w*display);canvas.height=Math.round(h*display);
  }
  const basis=axes(yaw,pitch,roll),{screen,scale,wide,high,base}=project(basis,w,h);
  for(let i=0;i<geo.q.length;i++)geo.q[i]*=d;
  const glowOn=renderMesh(W,H,d,basis,scale,quick);
  ctx.setTransform(display,0,0,display,0,0);
  ctx.clearRect(0,0,w,h);ctx.imageSmoothingQuality=quick?'medium':'high';
  const radius=Math.max(wide,high);
  wash(w*(.5+panX),base+Math.min(19,h*.035),Math.max(wide*.57,high*.21),Math.max(7,Math.min(h*.05,radius*.068)),night?'020b11':'314939',night?.47:.25);
  const light=lamp&&model.light;
  let x,y,glare=1;
  if(light){
    [x,y]=screen(light.pos);
    const tint=light.color;
    const spot=light.type==='Spot';
    const forward=basis[2][2];
    glare=spot?clamp((forward+.25)*1.9,0,1):1;
    const spread=radius*(spot?.31:.58);
    wash(x,y,spread,spread,tint,night?.48:.17);
    if(spot){
      const dx=basis[0][2],dy=-basis[1][2],mag=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
      const length=Math.max(w,h)*.95*mag;
      const width=length*Math.tan(deg*(light.angle||42)*.5);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      if(length>1){
        const opacity=(night?.56:.19)*Math.min(1,mag*1.35);
        const beam=ctx.createLinearGradient(0,0,length,0);
        beam.addColorStop(0,'#'+tint+'df');beam.addColorStop(.47,'#'+tint+'55');beam.addColorStop(1,'#'+tint+'00');
        ctx.fillStyle=beam;
        const start=radius*.062;
        for(let j=0;j<3;j++){
          const half=width*(.5+j*.3)+start;
          ctx.filter='blur('+Math.max(2,display*radius*(.023+j*.02))+'px)';
          ctx.globalAlpha=opacity*[.54,.44,.32][j];
          ctx.beginPath();ctx.moveTo(-2,-start);ctx.lineTo(length,-half);
          ctx.lineTo(length,half);ctx.lineTo(-2,start);ctx.closePath();ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  ctx.drawImage(layer,0,0,w,h);
  if(glowOn){
    ctx.save();ctx.globalCompositeOperation='screen';
    for(const pass of quick?[.027]:[.012,.043]){
      ctx.filter='blur('+Math.max(2,radius*pass*display)+'px)';ctx.globalAlpha=night?.78:.27;
      ctx.drawImage(mask,0,0,w,h);
    }
    ctx.restore();
  }
  if(light&&glare){
    ctx.save();ctx.globalCompositeOperation='screen';
    const a=(light.type==='Spot'?.17:.28)*radius;
    wash(x,y,a,a,light.color,glare*(night?.58:.23));ctx.restore();
  }
  
}


function combineCar(src,car){
   const result={...src};
   for(const attr of ['p','n','colors','light']){
       result[attr]=new Float32Array(src[attr].length+car[attr].length);
       result[attr].set(src[attr]); result[attr].set(car[attr],src[attr].length);
   }
   result.q=new Float32Array(result.p.length);
   return result;
}
