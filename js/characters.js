// Character previews share the library's animated meshes, equipment sockets and renderer.
const characterPreview=(()=>{
 'use strict';
 const root=document.getElementById('character-preview');
 const el=name=>root.querySelector('#cp-'+name);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const keys=['Helmets','Armor','Bags'], labels=['Helmet','Chest','Backpack'];
 const gear=new Map(),fingers=new Map();
 const num=n=>n.toLocaleString('en-US');
 const constrain=(n,min,max)=>Math.max(min,Math.min(max,n));
 const setPressed=(id,v)=>el(id).setAttribute('aria-pressed',String(v));
 const thumbnail=m=>specialThumbs[m.id]||'data:image/webp;base64,'+thumbnails.people[m.id];
 const list=()=>roster.filter(m=>!filter||m.group===filter);
 const prevIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
 const nextIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
 let roster,actor,cv,stage,scene,filter='',active=false,ticket=0,camera,offsetX,offsetY;
 let spinning=false,moving=!reduced.matches,bind=false,nightMode=false,clock=.16;
 let raf=0,last=0,settle=0,quick=false,observed=true;
 function ui(){
  root.innerHTML=`
   <div class="cp-layout">
    <div class="cp-rail">
     <select id="cp-filter" aria-label="Character group"><option value="">All characters</option></select>
     <div id="cp-list" role="group" aria-label="Characters"></div>
    </div>
    <div class="cp-compact">
     <button id="cp-prev" aria-label="Previous character">${prevIcon}</button>
     <select id="cp-select" aria-label="Character"></select>
     <button id="cp-next" aria-label="Next character">${nextIcon}</button>
    </div>
    <div id="cp-stage">
     <canvas id="cp-canvas" tabindex="0" aria-label="3D character. Drag or use arrow keys to orbit. Scroll or pinch to zoom."></canvas>
     <div class="cp-overlay">
      <div class="cp-light" role="group" aria-label="Character lighting">
       <button id="cp-day" aria-pressed="true">Day</button>
       <button id="cp-night" aria-pressed="false">Night</button>
      </div>
      <button id="cp-wide" aria-label="Expand viewer" title="Expand viewer" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
     </div>
     <p id="cp-message" role="status" hidden></p>
     <div class="cp-camera" role="group" aria-label="Camera controls">
      <button id="cp-front">Front</button><button id="cp-back">Back</button>
      <button id="cp-spin" aria-pressed="false">Rotate</button>
      <button id="cp-minus" aria-label="Zoom out">−</button><output id="cp-zoom">100%</output><button id="cp-plus" aria-label="Zoom in">+</button>
      <button id="cp-reset" title="Reset view" aria-label="Reset view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 1.2 5M4 4v7h7"/></svg></button>
     </div>
    </div>
    <div class="cp-detail">
     <div aria-live="polite">
      <span class="cp-eyebrow" id="cp-role"></span>
      <h2 id="cp-name"></h2>
      <p id="cp-note"></p>
     </div>
     <div id="cp-palette" role="group" aria-label="Model colors"></div>
     <dl class="cp-specs">
      <div><dt>Height</dt><dd id="cp-height"></dd></div>
      <div><dt>Triangles</dt><dd id="cp-tris"></dd></div>
      <div><dt>Bones</dt><dd id="cp-bones"></dd></div>
     </dl>
     <div class="cp-pose" role="group" aria-label="Animation">
      <button id="cp-motion"></button><button id="cp-bind" aria-pressed="false">Bind pose</button>
     </div>
     <div id="cp-related"><h3 id="cp-heading"></h3><div id="cp-links"></div></div>
     <div id="cp-kit">
      <div class="cp-kit-top"><h3>Recruit gear</h3><button id="cp-clear" hidden>Clear gear</button></div>
      <div id="cp-slots"></div>
     </div>
     <small id="cp-source"></small>
    </div>
   </div>
   <p class="cp-help">Drag to orbit · Scroll or pinch to zoom · Shift-drag to pan · Double-click to reset</p>`;
  stage=el('stage');cv=el('canvas');
  const people=window.modelPacks.people;
  // Initialize exactly the same palette if this is the first character view visited.
  if(!colors){
   colors=people.palette.map(pair=>pair.flatMap(s=>s.match(/../g).map(h=>parseInt(h,16))));
   grid=colors.length<=64?8:colors.length<=256?16:32;
  }
  const catalogIds=new Set(collections.find(c=>c.slug==='characters').items.map(a=>a.id));
  roster=people.items.filter(m=>catalogIds.has(m.id));
  for(const groupName of new Set(roster.map(m=>m.group))){
   el('filter').add(new Option(groupName,groupName));
   const heading=document.createElement('optgroup');heading.label=groupName;
   for(const model of roster.filter(m=>m.group===groupName)){
    const btn=document.createElement('button');btn.dataset.key=model.id;
    btn.innerHTML=`<img alt="" src="${thumbnail(model)}"><span><small>${model.group}</small>${model.name}</span>`;
    btn.onclick=()=>select(model);
    el('list').append(btn);
    heading.append(new Option(model.name,model.id));
   }
   el('select').append(heading);
  }
  keys.forEach((groupName,i)=>{
   const options=people.items.filter(m=>m.group===groupName&&m.socket);
   gear.set(groupName,{options:[null,...options],index:0});
   const row=document.createElement('div');
   row.className='cp-slot';
   row.innerHTML=`<img alt="" hidden><div><small>${labels[i]}</small><span>None</span></div>
    <button aria-label="Previous ${labels[i].toLowerCase()}">${prevIcon}</button>
    <button aria-label="Next ${labels[i].toLowerCase()}">${nextIcon}</button>`;
   row.querySelectorAll('button').forEach((btn,k)=>btn.onclick=()=>{
    const slot=gear.get(groupName);
    slot.index=(slot.index+(k?1:-1)+slot.options.length)%slot.options.length;
    showGear();
    if(groupName==='Bags'&&slot.index)cameraReset(Math.PI-.5);
    else if(groupName!=='Bags'&&slot.index&&Math.cos(camera.yaw)<0)cameraReset();
    load();
   });
   el('slots').append(row);
  });
  el('clear').onclick=()=>{
   gear.forEach(s=>s.index=0);showGear();cameraReset();load();
  };
  el('filter').onchange=e=>{filter=e.target.value;select(list().find(m=>m===actor)||list()[0])};
  el('select').onchange=e=>{filter='';select(roster.find(m=>m.id===e.target.value))};
  function step(delta){
   const index=roster.indexOf(actor);
   filter='';select(roster[(index+delta+roster.length)%roster.length]);
  }
  el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1);
  el('motion').onclick=()=>{moving=!moving;bind=false;last=0;syncPose();request()};
  el('bind').onclick=()=>{bind=!bind;moving=false;syncPose();request()};
  el('day').onclick=()=>light(false);el('night').onclick=()=>light(true);
  el('front').onclick=()=>cameraReset(0);el('back').onclick=()=>cameraReset(Math.PI);
  el('plus').onclick=()=>magnify(camera.zoom*1.2);el('minus').onclick=()=>magnify(camera.zoom/1.2);
  el('spin').onclick=()=>spin(!spinning);el('reset').onclick=()=>cameraReset();
  el('wide').onclick=expand;
  document.addEventListener('fullscreenchange',syncWide);
  document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'&&stage.classList.contains('cp-wide'))expand()});
  bindControls();
  new ResizeObserver(()=>{if(camera)delete camera.fit;request()}).observe(cv);
  if('IntersectionObserver' in window)new IntersectionObserver(events=>{
   observed=events.at(-1).isIntersecting;
   if(observed){last=0;request()}
  }).observe(stage);
 }
 function showGear(){
  let equipped=false;
  keys.forEach((key,i)=>{
   const slot=gear.get(key),equippedItem=slot.options[slot.index];
   const row=el('slots').children[i],img=row.querySelector('img');
   row.querySelector('span').textContent=equippedItem?.name||'None';
   img.hidden=!equippedItem;
   if(equippedItem){img.src=thumbnail(equippedItem);equipped=true}
   row.classList.toggle('cp-equipped',!!equippedItem);
  });
  el('clear').hidden=!equipped;
 }
 function syncPose(){
  setPressed('motion',moving);setPressed('bind',bind);
  el('motion').textContent=moving?'Pause idle':'Play idle';
 }
 function select(item){
  actor=item;clock=.16;last=0;
  const recruit=item.id==='Recruit';
  el('name').textContent=item.name;
  el('role').textContent=item.group+' · '+item.role;
  el('note').textContent=recruit?'The Recruit wears the base uniform. Use the arrows below to try different helmets, body armor and backpacks.':item.note;
  el('palette').innerHTML=item.colors.map(hex=>`<span style="background:#${hex}" title="#${hex}" aria-label="Color #${hex}" role="img"></span>`).join('');
  el('height').textContent=item.height.toFixed(2)+' m';el('tris').textContent=num(item.tri);el('bones').textContent=item.bones;
  el('kit').hidden=!recruit;el('related').hidden=recruit;
  el('source').textContent=sourceName(byType.get('characters').items.find(entry=>entry.id===item.id));
  el('select').value=item.id;el('filter').value=filter;
  el('links').replaceChildren();el('heading').textContent='More from this group';
  for(const other of roster.filter(m=>m.group===item.group&&m!==item)){
   const b=document.createElement('button');b.innerHTML=`<img alt="" src="${thumbnail(other)}"><span>${other.name}</span>${nextIcon}`;
   b.onclick=()=>select(other);
   el('links').append(b);
  }
  const filtered=list();const panel=el('list');
  for(const b of panel.children){
   b.hidden=!filtered.some(m=>m.id===b.dataset.key);
   const current=b.dataset.key===item.id;
   b.setAttribute('aria-pressed',String(current));
  }
  const chosen=panel.querySelector('[aria-pressed=true]');
  const bounds=chosen.getBoundingClientRect(),box=panel.getBoundingClientRect();
  if(bounds.top<box.top||bounds.bottom>box.bottom)panel.scrollTop+=bounds.top-box.top-(box.height-bounds.height)/2;
  if(location.hash!=='#view/characters/'+item.id)try{history.replaceState(null,'','#view/characters/'+item.id)}catch{}
  showGear();syncPose();cameraReset();
  return load();
 }
 async function load(){
  const generation=++ticket;
  stage.dataset.ready='false';el('message').hidden=true;scene=null;
  const models=[actor];
  if(actor.id==='Recruit')gear.forEach(({options,index})=>{if(index)models.push(options[index])});
  try{
   const parts=await Promise.all(models.map(async m=>[m,await peopleGeometry(m)]));
   if(!active||ticket!==generation)return;
   scene=parts;
   cv.setAttribute('aria-label',actor.name+' in 3D. Drag or use arrow keys to orbit. Scroll or pinch to zoom.');
   delete camera.fit;request();
  }catch(error){
   if(ticket!==generation||!active)return;
   el('message').textContent='The 3D character could not load. Reopen the complete preview to try again.';
   el('message').hidden=false;
   console.error(error);
  }
 }
 function request(fast=false){
  if(!active||!scene)return;
  if(fast){quick=true;clearTimeout(settle);settle=setTimeout(()=>{quick=false;request()},140)}
  if(!raf)raf=requestAnimationFrame(paint);
 }
 function paint(now){
  raf=0;
  if(!active||!scene||!cv.clientWidth)return;
  const dt=last?Math.min(80,now-last):0;
  if(observed&&(moving||spinning)&&!quick&&last&&dt<32){request();return}
  last=now;
  if(moving)clock=(clock+dt/2000)%1;
  if(spinning)camera.yaw+=dt*.00055;
  stage.classList.toggle('cp-free',camera.zoom!==1||offsetX!==0||offsetY!==0||Math.abs(camera.pitch)>.38||bind);
  // paintField takes its screen offset from the regular viewer. Keep both views independent.
  const oldX=panX,oldY=panY;
  try{
   panX=offsetX;panY=offsetY;
   paintField(cv,pose(scene,bind?-1:clock),camera,nightMode,quick||moving||spinning);
  }finally{panX=oldX;panY=oldY}
  cv.dataset.rendered=actor.id;stage.dataset.ready='true';
  if(observed&&(spinning||moving))request();
 }
 function cameraReset(angle){
  spinning=false;setPressed('spin',false);
  offsetX=0;offsetY=0;
  camera={yaw:angle??.36,pitch:angle===undefined?.105:.04,zoom:1};
  magnify(1);
 }
 function magnify(value){
  camera.zoom=constrain(value,.45,4);
  el('zoom').textContent=Math.round(camera.zoom*100)+'%';
  el('minus').disabled=camera.zoom<=.45;el('plus').disabled=camera.zoom>=4;
  request(true);
 }
 function spin(flag){spinning=flag;setPressed('spin',flag);request()}
 function light(flag){
  nightMode=flag;stage.classList.toggle('cp-night',flag);setPressed('day',!flag);setPressed('night',flag);request();
 }
 function turn(x,y){
  spin(false);camera.yaw-=x*.009;camera.pitch=constrain(camera.pitch+y*.009,-Math.PI/2,Math.PI/2);
  request(true);
 }
 function bindControls(){
  const distance=()=>{const [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  cv.oncontextmenu=e=>e.preventDefault();
  cv.ondblclick=()=>cameraReset();
  cv.onwheel=e=>{e.preventDefault();magnify(camera.zoom*Math.exp(-e.deltaY*(e.deltaMode?19:1)*.0014))};
  cv.onpointerdown=e=>{
   spin(false);cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
  };
  cv.onpointermove=e=>{
   const prev=fingers.get(e.pointerId);if(!prev)return;
   const d=fingers.size===2?distance():0;
   fingers.set(e.pointerId,e);
   if(d>1)magnify(camera.zoom*distance()/d);
   const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;
   if(e.buttons===2||e.shiftKey||fingers.size>1){
    offsetX=constrain(offsetX+dx/cv.clientWidth/fingers.size,-1.2,1.2);
    offsetY=constrain(offsetY+dy/cv.clientHeight/fingers.size,-1.2,1.2);request(true);
   }else turn(dx,dy);
  };
  cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{fingers.delete(e.pointerId);request()};
  cv.onkeydown=e=>{
   const arrows={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,20],ArrowDown:[0,-20]};
   if(arrows[e.key])turn(...arrows[e.key]);
   else if(['=','+'].includes(e.key))magnify(camera.zoom*1.2);
   else if(e.key==='-')magnify(camera.zoom/1.2);
   else if(e.key==='Home'||e.key.toLowerCase()==='r')cameraReset();
   else if(e.key===' ')spin(!spinning);
   else return;
   e.preventDefault();
  };
 }
 function syncWide(){
  const full=document.fullscreenElement===stage||stage.classList.contains('cp-wide');
  setPressed('wide',full);
  el('wide').setAttribute('aria-label',el('wide').title=full?'Exit expanded view':'Expand viewer');
  el('wide').querySelector('path').setAttribute('d',full?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
  request();
 }
 async function expand(){
  if(document.fullscreenElement===stage)await document.exitFullscreen().catch(()=>{});
  else if(stage.classList.contains('cp-wide'))stage.classList.remove('cp-wide');
  else try{await stage.requestFullscreen()}catch{stage.classList.add('cp-wide')}
  document.documentElement.classList.toggle('cp-scroll-lock',stage.classList.contains('cp-wide'));
  syncWide();
 }
 async function open(id){
  if(!cv)ui();
  root.hidden=false;active=true;filter='';
  const selected=roster.find(m=>m.id===id)||roster.find(m=>m.id==='Recruit');
  await select(selected);
 }
 function leave(){
  if(active){
   active=false;++ticket;scene=null;fingers.clear();
   cancelAnimationFrame(raf);raf=0;clearTimeout(settle);quick=false;
   if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
   stage.classList.remove('cp-wide');document.documentElement.classList.remove('cp-scroll-lock');
  }
  root.hidden=true;
 }
 return {open,leave};
})();
