'use strict';
const canvas=$('view'),ctx=canvas.getContext('2d'),layer=document.createElement('canvas'),mask=document.createElement('canvas');
const raster=layer.getContext('2d'),bloom=mask.getContext('2d'),clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),deg=Math.PI/180;
window.modelPacks=window.modelPacks||{};
const cache={},scripts={},pointers=new Map();
const librarySummary='Explore '+byModel.size.toLocaleString('en-US')+' unique 3D models, compare armor sets and browse the crafting collection. '+libraryIntro;
let cutaway=null;
let colors,grid,model,geo,original,car,pack,group,selection,shown=[],ticket=0,routeToken=0;
let night=false,lamp=true,zoom=1,yaw=0,pitch=0,roll=0,panX=0,panY=0;
let spin=false,animated=false,bound=false,alt=false,parked=false,ready=false,time=.16,last=0,raf,refine,fastUntil=0,fit={};
function pressed(id,value){$(id).setAttribute('aria-pressed',String(value))}
function script(name){
 if(window.inlined)return Promise.resolve();
 return scripts[name]??=new Promise((ok,fail)=>{
  const s=document.createElement('script');s.onload=ok;s.onerror=()=>fail(new Error(name));s.src=name;document.head.appendChild(s)
 })
}
function resetFrame(){
 cancelAnimationFrame(raf);raf=0;clearTimeout(refine);last=0;ready=false;spin=animated=false;
 ticket++;pointers.clear();$('custom').replaceChildren();
}
function paintScene(t){
 raf=0;if(!ready||$('viewer').hidden||$('stage').hidden)return;
 const delta=last?Math.min(90,t-last):0;last=t;
 if(spin)yaw+=delta*.00055;
 if(animated)time=(time+delta/2000)%1;
 const quick=spin||animated||t<fastUntil;
 if(model.kind===3)paintGear(quick);
 else{
  const value=model.kind===2?pose([[model,geo]],bound?-1:time):(cutaway||model);
  Object.assign(fit,{yaw,pitch,zoom});
  paintField(canvas,value,fit,night,quick);
 }
 canvas.dataset.rendered=model.key;
 if(animated||spin)draw();else last=0;
}
function draw(fast=false){
 if(fast){fastUntil=performance.now()+120;clearTimeout(refine);refine=setTimeout(()=>draw(),145)}
 if(!raf)raf=requestAnimationFrame(paintScene)
}
function rotate(flag){spin=flag;pressed('rotate',spin);draw()}
function lighting(value){
 night=value;$('stage').classList.toggle('night',night);
 pressed('night',night);pressed('day',!night);draw();
}
function zoomTo(n){
 zoom=clamp(n,.45,4);$('scale').textContent=Math.round(zoom*100)+'%';
 $('minus').disabled=zoom<=.45;$('plus').disabled=zoom>=4;draw(true);
}
function mark(value){document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===value)))}
function preset(view){
 if(!model)return;
 rotate(false);mark(view);panX=panY=roll=0;fit={};
 const initial=model.kind===1?fieldView(model):model.kind===2?peopleView(model):{
  yaw:((alt?model.altYaw:null)??model.yaw??34)*deg,pitch:((alt?model.altPitch:null)??model.pitch??14)*deg};
 yaw=initial.yaw;pitch=cutaway?1.02:initial.pitch;
 if(model.kind===3)roll=((alt?model.altRoll:null)??model.roll??0)*deg;
 if(view!=='orbit'){roll=0;pitch=view==='top'?Math.PI/2:0;yaw=view==='side'?Math.PI/2:0}
 zoom=1;$('scale').textContent='100%';$('minus').disabled=$('plus').disabled=false;draw()
}
function drag(dx,dy){
 rotate(false);mark('');yaw-=dx*.01;pitch=clamp(pitch+dy*.01,-Math.PI/2,Math.PI/2);draw(true);
}
const distance=()=>{const [p,q]=pointers.values();return Math.max(.01,Math.hypot(p.x-q.x,p.y-q.y))};
canvas.onpointerdown=e=>{rotate(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId);if(!last)return;
 const d=pointers.size===2?distance():0;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(d){zoomTo(zoom*distance()/d);return}
 const dx=e.clientX-last.x,dy=e.clientY-last.y;
 if(e.shiftKey||e.buttons===2){panX=clamp(panX+dx/canvas.clientWidth,-1,1);panY=clamp(panY+dy/canvas.clientHeight,-1,1);draw(true)}else drag(dx,dy)
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);draw(true)};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();zoomTo(zoom*Math.exp(-.0015*e.deltaY))};
canvas.ondblclick=()=>preset('orbit');
canvas.onkeydown=e=>{
 const arrows={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,16],ArrowDown:[0,-16]};
 if(arrows[e.key]){drag(...arrows[e.key]);e.preventDefault()}
 if(['+','='].includes(e.key))zoomTo(zoom*1.2);
 if(e.key==='-')zoomTo(zoom/1.2);
 if(e.key==='Home')preset('orbit');
};
new ResizeObserver(()=>{fit={};draw()}).observe(canvas);
function changeId(id){try{history.replaceState(null,'',target(group,id))}catch{}}
function motion(run=false,bind=false){
 animated=run;bound=bind;
 $('animate').textContent=animated?'Pause motion':'Play motion';
 pressed('animate',animated);pressed('pose',bound);draw()
}
function parkedCar(){
 geo=parked&&model.cat==='Homes'&&car?combineCar(original,car):original;
 $('park').textContent=parked?'Remove Humvee':'Park Humvee';pressed('park',parked);draw()
}
function lampOn(on){lamp=on;$('lamp').textContent=lamp?'Light on':'Light off';pressed('lamp',lamp);draw()}
function selectVariants(entry){
 const options=entry.variant?group.items.filter(x=>x.name===entry.name&&x.variant):[];
 $('variant').hidden=options.length<2;
 $('variant').replaceChildren(...options.map(x=>new Option(x.variant,x.id,false,x===entry)));
}
function floorOptions(item){
 const levels=item.layers,menu=$('floor');
 if(item.kind!==1||!levels?.length)return;
 menu.replaceChildren(new Option('Full model',''));
 // The roof is the final layer. In a single-storey building, removing it
 // exposes the only floor, so one control serves both purposes.
 const roof=levels.at(-1)[0]==='Roof';
 if(roof&&levels.length>2)menu.add(new Option('Roof off','open'));
 levels.forEach(([label],i)=>{
  if(label==='Ground')label='Ground floor';
  if(roof&&levels.length===2&&i===0)label='Roof off';
  menu.add(new Option(label,String(i)));
 });
 menu.hidden=false;
}
$('floor').onchange=()=>{
 if(!ready||!model.layers)return;
 const selected=$('floor').value,wasOpen=!!cutaway;
 cutaway=null;
 if(selected!==''){
  const levels=model.layers,open=selected==='open';
  const start=open?0:levels.slice(0,+selected).reduce((sum,[,count])=>sum+count,0);
  const end=open?model.tri-levels.at(-1)[1]:start+levels[+selected][1];
  // Reference the original triangle buffers so switching floors stays instant.
  const {pts,norm,bytes}=model.geom;
  cutaway={tri:end-start,geom:{
   pts:pts.subarray(start*9,end*9),
   norm:norm.subarray(start*3,end*3),
   bytes:bytes.subarray(start*24,end*24)
  }};
  // The RTS facility shells include a solid ceiling in the ground mesh.
  // Cut just that layer above head height, keeping the upper floors intact.
  if(start===0&&/^V3_(?!.*Airstrip).*_L[12]$/.test(model.key)){
   cutaway.clip={end:levels[0][1],height:model.geom.baseY+2.55};
  }
 }
 $('tris').textContent=(cutaway||model).tri.toLocaleString('en-US')+' triangles';
 fit={};
 if(wasOpen!==!!cutaway)preset('orbit');else draw();
};
function showError(){ready=false;$('report').textContent='Unable to open this 3D view. Reopen the complete preview in Chrome or Edge.';$('report').hidden=false}
function highlight(entry){
 for(const b of $('list').querySelectorAll('.choice')){
  if(b.dataset.id!==entry.id){b.removeAttribute('aria-current');continue}
  b.setAttribute('aria-current','true');
  const list=$('list'),r=b.getBoundingClientRect(),a=list.getBoundingClientRect();
  if(r.top<a.top||r.bottom>a.bottom)list.scrollTop+=r.top-a.top-a.height*.3;
 }
}
async function choose(entry,alternate=false){
 if(!entry)return;
 const generation=++ticket;
 selection=entry;model=cutaway=null;ready=false;canvas.dataset.rendered='';
 $('floor').hidden=true;
 ctx.clearRect(0,0,canvas.width,canvas.height);$('report').hidden=true;
 changeId(entry.id);motion();rotate(false);time=.16;
 $('name').textContent=entry.name;
 $('sub').textContent=group.title===entry.category?group.title:group.short+' / '+entry.category;
 const linked=Number.isInteger(entry.stop);
 $('origin').textContent='Package · '+sourceName(entry)+(entry.maps&&!linked?'   /   '+entry.maps:'');
 $('origin').title=sourceName(entry)+'.unitypackage';
 $('seeMap').hidden=!linked;
 if(linked)$('seeMap').href='atropia.html#A/'+entry.stop;
 else $('seeMap').removeAttribute('href');
 $('seeSet').hidden=entry.package!=='quartermaster';
 if(!$('seeSet').hidden){
  $('seeSet').href='#quartermaster/'+entry.tier;
  $('seeSet').textContent='View Tier '+entry.tier+' set →';
 }
 $('seeFoundry').hidden=!entry.foundry;
 if(entry.foundry){
  const {art,item,group:kind}=entry.foundry;
  $('seeFoundry').href='systems.html#crafting/'+(item && kind!=='Legacy pickups'?'item/'+item:'art/'+art);
  $('seeFoundry').textContent=item && kind!=='Legacy pickups'?'Crafting details →':'Collection details →';
 }
 $('position').textContent=(shown.indexOf(entry)+1)+' / '+shown.length;
 highlight(entry);
 const custom=['humvee','haven'].includes(entry.bundle);
 $('regular').classList.toggle('special',custom);
 $('stage').hidden=$('controls').hidden=$('tips').hidden=custom;
 $('custom').hidden=!custom;
 if(custom){viewerFrame(entry);return}
 $('custom').replaceChildren();
 for(const id of ['animate','pose','alternate','park','lamp','variant'])$(id).hidden=true;
 $('tris').textContent='';
 const timer=setTimeout(()=>{if(!ready&&generation===ticket){$('report').textContent='Loading model…';$('report').hidden=false}},250);
 try{
  await script('models/'+entry.bundle+'.js');
  if(generation!==ticket)return;
  pack=modelPacks[entry.bundle];
  if(pack.palette&&!colors){colors=pack.palette.map(pair=>pair.flatMap(s=>s.match(/../g).map(h=>parseInt(h,16))));grid=colors.length<=64?8:colors.length<=256?16:32}
  const item=pack.items.find(m=>m.key===entry.id);
  model=item;alt=!!(item.alt&&alternate);
  $('tris').textContent=Number(alt?item.altTris??item.tris:item.tris).toLocaleString('en-US')+' triangles';
  $('animate').hidden=$('pose').hidden=!item.bones;$('alternate').hidden=!item.alt;
  $('alternate').textContent=alt?item.backLabel||'Close':item.switchLabel||'Open';pressed('alternate',alt);
  $('park').hidden=item.cat!=='Homes';$('lamp').hidden=item.kind!==3||!item.light;lampOn(true);
  selectVariants(entry);preset('orbit');
  const value=await (item.kind===1?fieldGeometry(item):item.kind===2?peopleGeometry(item):parse(alt?item.alt:item.glb));
  if(generation!==ticket)return;
  if(item.cat==='Homes'&&!car)car=await parse(pack.car);
  if(generation!==ticket)return;
  original=geo=value;
  floorOptions(item);
  if(item.cat==='Homes')parkedCar();
  ready=true;$('report').hidden=true;draw()
 }catch(err){if(generation===ticket){showError();console.error(err)}}finally{clearTimeout(timer)}
}
function browse(open){
 $('regular').classList.toggle('browsing',open);$('browse').setAttribute('aria-expanded',String(open));
 if(open){$('close-browser').focus({preventScroll:true});highlight(selection)}
}
$('close-browser').onclick=()=>{browse(false);$('browse').focus({preventScroll:true})};
function step(n){
 if(!shown.length)return;
 browse(false);choose(shown[(shown.indexOf(selection)+n+shown.length)%shown.length]);
}
function listItems(id){
 const words=terms($('filter').value),category=$('category').value;
 shown=group.items.filter(r=>(!category||r.category===category)&&match(r,words));
 $('prev').disabled=$('next').disabled=shown.length<2;
 $('list').replaceChildren();$('list').scrollTop=0;
 if(!shown.length){$('position').textContent='0 results';$('list').innerHTML='<p>No matches. Clear the search or change the subtype.</p>';return}
 let previous;
 for(const r of shown){
  if(previous!==r.category){const h=document.createElement('h3');h.textContent=r.category;$('list').append(h);previous=r.category}
  const b=document.createElement('button');b.className='choice';b.dataset.id=r.id;
  const image=specialThumbs[r.id]||'data:image/webp;base64,'+thumbnails[r.bundle][r.id];
  b.innerHTML=`<img alt="" src="${image}"><span>${escapeHTML(r.name)}<small>${escapeHTML(r.variant||shortSource(r))}</small></span>`;
  b.title=sourceName(r)+'.unitypackage';
  b.onclick=()=>{browse(false);choose(r)};$('list').append(b)
 }
 choose(shown.find(x=>x.id===id)||shown[0])
}
function switcher(){
 $('switches').innerHTML='<a href="#library">← Library</a>'+libraryGroups.map(g=>`<a href="${target(g)}" ${g===group?'aria-current="page"':''}>${escapeHTML(g.short)}</a>`).join('');
 const menu=document.createElement('select');menu.setAttribute('aria-label','Switch model type');
 menu.replaceChildren(...libraryGroups.map(g=>new Option(g.title,target(g),false,g===group)));
 menu.onchange=()=>location.hash=menu.value;$('switches').append(menu);
}
function viewerFrame(entry){
 const frame=document.createElement('iframe');frame.title=entry.name+' 3D viewer';frame.name=entry.id;frame.allowFullscreen=true;
 frame.onload=()=>{if(frame.isConnected&&night)frame.contentWindow.postMessage({type:'apply-lighting',dark:true},'*')};
 if(window.widgets)frame.srcdoc=window.widgets[entry.bundle];else frame.src={"haven": "models/haven.html?v=c1a242cb944a", "humvee": "models/humvee.html?v=ea9414b31b63"}[entry.bundle];
 $('custom').replaceChildren(frame);
}
window.addEventListener('message',e=>{
 const frame=$('custom').firstElementChild;
 if(!frame||e.source!==frame.contentWindow)return;
 if(e.data?.type==='step585'&&[-1,1].includes(e.data.dir))step(e.data.dir);
 if(e.data?.type==='lighting585')lighting(!!e.data.dark)
});

function setExpanded(){
 const full=!!document.fullscreenElement||$('viewer').classList.contains('expanded');
 for(const b of document.querySelectorAll('#expand,#switches button')){
  b.title=full?'Exit full screen':'Expand viewer';b.setAttribute('aria-label',b.title);
  b.querySelector('path').setAttribute('d',full?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5')
 }
}
async function expand(){
 const panel=$('viewer');
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(panel.classList.contains('expanded'))panel.classList.remove('expanded');
 else try{await panel.requestFullscreen()}catch{panel.classList.add('expanded')}
 setExpanded();
}
document.addEventListener('fullscreenchange',setExpanded);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){browse(false);$('viewer').classList.remove('expanded');setExpanded()}});
$('expand').onclick=expand;
$('browse').onclick=()=>browse(!$('regular').classList.contains('browsing'));
document.querySelector('.studio').addEventListener('pointerdown',e=>{if(!e.target.closest('#browse'))browse(false)});
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('filter').oninput=$('category').onchange=()=>listItems(selection?.id);
$('variant').onchange=e=>{$('filter').value=$('category').value='';listItems(e.target.value)};
$('alternate').onclick=()=>choose(selection,!alt);
$('animate').onclick=()=>motion(!animated);
$('pose').onclick=()=>motion(false,!bound);
$('park').onclick=()=>{if(ready){parked=!parked;parkedCar()}};
$('lamp').onclick=()=>lampOn(!lamp);
$('rotate').onclick=()=>{mark('');rotate(!spin)};
$('day').onclick=()=>lighting(false);$('night').onclick=()=>lighting(true);
$('minus').onclick=()=>zoomTo(zoom/1.2);$('plus').onclick=()=>zoomTo(zoom*1.2);
$('reset').onclick=()=>preset('orbit');
for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>preset(b.dataset.preset);
const oldAnchors={people:'characters',haven:'houses',humvee:'vehicles',gear:'tools',winter:'decorations',ranged:'weapons',props:'infrastructure',civic:'buildings',field:'buildings'};
async function route(){
 const [mode,slug,key,focus]=location.hash.slice(1).split('/');
 const token=++routeToken,wasOpen=!$('library').hidden;
 resetFrame();browse(false);
 quartermaster.leave();
 characterPreview.leave();
 // Resolve older character and outfit links through the same category bar.
 const inCrafting=slug==='crafting'&&(!key||crafting.items.some(i=>i.id===key));
 const normal=inCrafting?crafting:byModel.get(key)||byType.get(slug)||byType.get(oldAnchors[slug]);
 group=mode==='character-preview'?byType.get('characters'):mode==='quartermaster'?armorSets:mode==='view'?normal:null;
 const characters=group?.slug==='characters',showcase=characters||group===armorSets;
 $('library').hidden=!!group;
 $('viewer').hidden=!group||showcase;
 $('showcase').hidden=!showcase;
 if(group){
  $(showcase?'showcase':'viewer').prepend($('switches'));
  switcher();
 }
 if(showcase){
  $('pageTitle').textContent=group.title;
  $('intro').textContent=characters
   ?'Explore 13 characters across five groups. Compare poses, play animations and try equipment on the Recruit.'
   :'Explore seven armor sets in 3D. Mix and match 35 pieces to compare protection and crafting costs.';
  document.title='COMP 585 UI Game | '+group.title;
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  $('viewer').classList.remove('expanded');
  const panel=$(characters?'character-preview':'quartermaster');
  panel.hidden=false;
  if(!characters)$('qm-loading').hidden=false;
  try{
   await Promise.all([script('js/thumbnails.js?v=e6e83a8916a3'),script(characters?'models/people.js':'models/quartermaster.js')]);
   if(token!==routeToken)return;
   if(characters)await characterPreview.open(mode==='character-preview'?slug:key);
   else if(mode==='quartermaster')quartermaster.open(slug,key,focus);
   else quartermaster.open(key);
  }catch(err){
   if(token===routeToken){
    const notice=characters?panel:$('qm-loading');
    notice.textContent='The viewer could not load. Reload the page to try again.';
   }
   console.error(err);
  }
  if(token===routeToken)$('showcase').scrollIntoView({block:'start'});
  return;
 }
 $('pageTitle').textContent=group?group.title:libraryName;
 $('intro').textContent=group?group.desc:librarySummary;document.title='COMP 585 UI Game | '+$('pageTitle').textContent;
 if(!group){
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  $('viewer').classList.remove('expanded');
  if(mode==='crafting'||mode==='armor-sets'){
   typeFilter.value=mode;
   $('query').value=packageFilter.value='';
   showLibrary();
   $('library').scrollIntoView({block:'start'});
  }else if(mode==='atropia-v3'||mode==='armor-pieces'){
   typeFilter.value=$('query').value='';packageFilter.value=mode==='armor-pieces'?'quartermaster':'v3';showLibrary();
   $('library').scrollIntoView({block:'start'});
  }else if(mode==='library'||(!mode&&wasOpen))scrollTo(0,returnY);
  else if(mode){
   const anchor=oldAnchors[mode]||mode;
   if(!$(anchor)&&(byType.has(anchor)||anchor==='maps'))clearFilters();
   $(anchor)?.scrollIntoView()
  }
  return
 }
 const id=group.items.some(r=>r.id===key)?key:group.hero;
 setExpanded();
 $('filter').value='';$('list').replaceChildren();$('name').textContent='Loading…';$('sub').textContent=group.short;
 $('origin').textContent='';$('seeMap').hidden=$('seeSet').hidden=$('floor').hidden=$('seeFoundry').hidden=true;
 $('category').replaceChildren();$('prev').disabled=$('next').disabled=true;
 $('stage').hidden=$('controls').hidden=$('tips').hidden=false;$('custom').hidden=true;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(!document.fullscreenElement)$('viewer').scrollIntoView({block:'start'});
 try{
  await script('js/thumbnails.js?v=e6e83a8916a3');
  if(token!==routeToken)return;
  const cats=[...new Set(group.items.map(a=>a.category))];
  $('category').replaceChildren(new Option('All subtypes',''),...cats.map(s=>new Option(s,s)));
  $('category').hidden=cats.length<2;
  listItems(id)
 }catch(err){console.error(err);showError()}
}
window.addEventListener('hashchange',route);route();

