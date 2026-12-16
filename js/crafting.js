'use strict';
// The workshop is part of the crafting panel. Other systems keep their state.
const $=id=>document.getElementById(id),I=DB.items,R=DB.recipes,S=DB.stations,M=DB.models,H=DB.sites,V=Object.values,E=Object.entries,K=Object.keys;
const glyphs={home:"M3 10L12 3 21 10V21H15V14H9V21H3Z",map:"M2 6L9 3 15 6 22 3V18L15 21 9 18 2 21ZM9 3V18M15 6V21",box:"M2 7L12 2 22 7V18L12 23 2 18ZM2 7L12 12 22 7M12 12V23M7 4.5L17 9.5",book:"M12 6Q6 3 2 5V20Q6 18 12 21Q17 18 22 20V5Q17 3 12 6V21",work:"M3 12H21V16H3ZM5 16V22M19 16V22M5 12V3H19V12M9 6V8M15 6V8",plan:"M9 4H5V22H19V4H15M9 3H15V6H9ZM8 11L10 13 15 9M8 17H16",arrow:"M4 12H20M14 6L20 12 14 18",plus:"M5 12H19M12 5V19",back:"M20 12H4M11 5L4 12 11 19",x:"M6 6L18 18M18 6L6 18",find:"M16 16L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10",files:"M6 2H14L20 8V22H6ZM14 2V8H20M10 12H16M10 16H16",down:"M12 2V16M6 10L12 16 18 10M3 16V21H21V16",time:"M12 7V12L16 15M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12",arrowr:"M9 5L16 12 9 19",cube:"M3 8L12 3 21 8 12 13ZM3 8V18L12 23 21 18V8M12 13V23",out:"M4 6H15V17M20 13V21H9M4 12V6L10 12M4 6L12 14"};
const ico=id=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[id]}"/></svg>`;

const tools = [
 ['stations','Workstations','work'], ['book','Recipes','book'], ['core','Materials','box'],
 ['map','Collection map','map'], ['plan','Build planner','plan'], ['library','Models','cube'],
 ['home','Progression','home']
];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const pad=n=>String(n).padStart(2,'0'),mapjoin=(a,f)=>a.map(f).join(''),num=n=>Number(n).toLocaleString("en-US");
function img(key,alt=''){return `<img src="${PICTURES[key]}" alt="${esc(alt)}" loading="lazy">`}
function link(txt,command,sym='arrow'){return `<button class="link" onclick="${command}">${txt} ${ico(sym)}</button>`}
function btn(txt,command,klass='',sym=''){return `<button class="action ${klass}" onclick="${command}">${sym?ico(sym):''}${txt}</button>`}

function title(h,p){return `<div class="craft-intro"><h4>${h}</h4><p>${p}</p></div>`}
function head(txt,action=''){return `<div class="barhead"><h4>${txt}</h4>${action}</div>`}
function tag(txt,cls=''){return `<span class="tag ${cls}">${txt}</span>`}
function small(k,n=0){let it=I[k];return `<button class="mini" onclick="inspect('${k}')">${img(it.art)}<span>${it.name}</span>${n?`<b class="num">×${n}</b>`:''}</button>`}
function mini(obj){return `<div class="flex wrap">${mapjoin(E(obj),([k,v])=>small(k,v))}</div>`}
function goBook(group='',station='',phase='',needle=''){filters={group,station,phase,needle};go('book',true)}
function pick(k,sub=''){let it=I[k];return `<button class="pick" onclick="inspect('${k}')">${img(it.art)}<span class="grown"><b>${it.name}</b><small>${sub||it.group}</small></span>${ico('arrowr')}</button>`}
function card(k,sub){let it=I[k],r=R[k];return `<button class="card" onclick="inspect('${k}')"><div class="pic">${img(it.art)}</div>${tag(r?'P'+it.phase:'LOOT','corner')}<h3>${it.name}</h3><div class="sub">${sub||(r?S[r.station].name+(r.count>1?' · ×'+r.count:''):'Collection only')}</div></button>`}
const list=a=>`<div class="grid">${mapjoin(a,k=>card(k))}</div>`;
const phases=['','Fieldcraft','Workshop','Specialists','Advanced builds'];

let page='stations',historyItems=[],selected=0,mapQuery='',coreGroup='Core',
 filters={group:'',station:'',phase:'',needle:''},mode='grid',pageNum=0,
 groupArt='',queryArt='',planner={},withFacilities=false;
const main=$('craft-display'),dlg=$('craft-dialog'),menu=$('craft-nav');
menu.innerHTML=mapjoin(tools,([id,name,g])=>`<button data-tool="${id}" aria-controls="craft-display">${ico(g)}${name}</button>`);
menu.addEventListener('click',e=>{
 const button=e.target.closest('button[data-tool]');
 if(button)go(button.dataset.tool);
});
function paintNav(){
 for (const b of menu.children) b.setAttribute('aria-pressed',String(b.dataset.tool===page));
}
function go(v,preserve=false,scroll=true){
 if(dlg.open)dlg.close();
 page=v;historyItems=[];
 if(!preserve){
  if(page==='map'){selected=0;mapQuery=''}
  if(page==='core')coreGroup='Core';
  if(page==='book')filters={group:'',station:'',phase:'',needle:''};
  if(page==='library'){groupArt='';queryArt=''}
 }
 pageNum=0;
 paintNav();
 $('workstation-list').hidden=v!=='stations';
 main.innerHTML=({home,core,book,stations,map:mapPage,plan,library})[v]();
 if(v==='book')updateBook();
 if(v==='library')updateArt();
 if(v==='map')updateMap();
 if(v==='plan')updatePlan();
 if(scroll){
  syncPage();
  menu.scrollIntoView({block:'start'});
 }
}
window.addEventListener('keydown',e=>{
 if(e.key!=='/'||dlg.open||e.ctrlKey||e.altKey||e.metaKey||/input|select|textarea/i.test(e.target.tagName))return;
 const bounds=$('craft-tools').getBoundingClientRect();
 if(bounds.bottom<0||bounds.top>innerHeight)return;
 e.preventDefault();goBook();$('needle').focus({preventScroll:true});
});
function flow(points){
 return `<div class="flow ${points.length>3?'five':''}">${points.map(([k,sub])=>`<button onclick="inspect('${k}')">${img(I[k].art)}<b>${I[k].name}</b><small>${sub}</small></button>`).join(ico('arrow'))}</div>`
}

function home(){return `
${head('First steps at Haven',link('Plan this build',"preset('starter')"))}
<div class="panel"><div class="flow five">${mapjoin([['wood','4 wood','Pallets or sawmills'],['scrap','3 scrap metal','Piles or metal sites'],['bench','Workbench','Build by hand'],['tool_kit','Tool kit','Bonus salvage']],([k,n,txt],j)=>(j?ico(j===1?'plus':'arrow'):'')+`<button onclick="inspect('${k}')">${img(I[k].art)}<b>${n}</b><small>${txt}</small></button>`)}</div><div class="sepline"></div><p class="minor">The welcome crate covers the workbench and one bandage. For the tool kit, collect <b>two more wood, three scrap and one duct tape</b>. Keep the kit in your bag to earn extra parts at marked salvage piles.</p></div>
${head('How progression works',link('Compare stations',"go('stations')"))}
<div class="phases">${mapjoin(['Make a bandage or a field ration directly from the bag. No station is required.','Place a workbench or galley. Repair equipment and build the specialist stations.','Use a furnace, recycler, medical station, sewing station or electronics lab for precise materials.','Build the assembly bay for the jetpack, powered leg frames and vehicle projects.'],(p,j)=>`<button class="stage" onclick="goBook('','','${j+1}')"><div class="over">Phase 0${j+1}</div><h3>${phases[j+1]}</h3><p>${p}</p></button>`)}</div>
${head('Follow the power supply',link('Plan an ion cell',"preset('power')"))}
<div class="panel">${flow([['battery','3 pairs'],['utility_battery','Battery storage'],['ion_cell','Regulated power'],['jetpack','2 cells per pack']])}<div class="sepline"></div><p class="minor">This diagram follows one ingredient at a time. Open a model for the full recipe. The planner shares leftover batches across everything you select.</p></div>
${head('Equipment for the road',link('All 35 armor recipes',"goBook('Quartermaster')"))}<a style="width:100%;display:block" href="models.html#quartermaster"><img style="display:block;width:100%;border-radius:13px" src="${LINE}" alt="Try the seven Quartermaster armor sets, from Rivet to Zenith"></a>
`}
function core(){
 let pool=V(I).filter(x=>x.group===coreGroup);
 const families=coreGroup==='Core'?['Field','Industrial','Electrical','Survival']:[coreGroup];
 return title('Materials & components','Select a material to see where it comes from, how to process it and every recipe that uses it.')+
 `<div class="tabs">${mapjoin(['Core','Components','Pantry'],k=>`<button class="chip ${k===coreGroup?'on':''}" onclick="coreGroup='${k}';go('core',true)">${k} · ${V(I).filter(x=>x.group===k).length}</button>`)}</div><div class="notice">${coreGroup==='Core'?'The 29 core material types cover four families. The common stock stays useful throughout the game. Advanced parts are made on demand.':coreGroup==='Components'?'Refine small batches before long expeditions. The copper winding is a motor part, distinct from the insulated wire used in lighting.':'Grain, fruit and tea support optional food recipes. Packed snow is always available from cold stores.'}</div>`+
 mapjoin(families,f=>{let a=pool.filter(x=>!x.family||x.family===f);return head(f,tag(a.length+' items','gray'))+`<div class="grid">${mapjoin(a,x=>card(x.id,`${x.uses.length} uses · ${x.harvest?'Gather':R[x.id]?S[R[x.id].station].name:'Loot'}`))}</div>`})+
 head('When supplies run low')+`<div class="panel">${flow([['dirty_water','Collect or fill a bottle'],['filter_media','Coal + cloth makes three'],['water','Spend one cartridge']])}<div class="sepline"></div><p>Combine one dirty bottle and one cartridge by hand. Drinking the resulting water restores 35 hydration and returns one empty bottle. Crafting with water consumes the unit, including its container.</p></div>`;
}
function options(list,val,empty){return `<option value="">${empty}</option>`+mapjoin(list,([id,n])=>`<option value="${esc(id)}" ${String(id)===String(val)?'selected':''}>${n}</option>`)}
function book(){
 const groups=[...new Set(V(I).map(x=>x.group))];
 return title('Recipes & item uses','Search by ingredient or finished item. Select a result to inspect its model, check its sources or add it to the build planner.')+
 `<div class="filters recipe-filters"><input type="search" class="wide" id="needle" value="${esc(filters.needle)}" placeholder="Item name, ingredient or ID" aria-label="Search by name, ingredient or ID" oninput="filters.needle=this.value;updateBook()">
 <select aria-label="Category" id="group" onchange="filters.group=this.value;updateBook()">${options(groups.map(g=>[g,g]),filters.group,'All categories')}</select>
 <select aria-label="Station" id="station" onchange="filters.station=this.value;updateBook()">${options([['craft','All formulas'],['loot','Collection only'],...E(S).map(([k,s])=>[k,s.name])],filters.station,'All sources')}</select>
 <select aria-label="Phase" id="phase" onchange="filters.phase=this.value;updateBook()">${options(phases.slice(1).map((g,i)=>[i+1,'P'+(i+1)+' · '+g]),filters.phase,'Any phase')}</select>
 <button class="link" onclick="goBook()">Clear</button></div>
 <div class="toolrow"><b id="resultCount" class="small" role="status"></b><div class="treebar">${mapjoin(['grid','table'],k=>`<button id="${k}Btn" onclick="mode='${k}';updateBook(true)">${k==='grid'?'Cards':'Formulas'}</button>`)}</div></div><div id="results"></div>`
}
const norm=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'');

// Keep the next system within reach, even with the entire catalog selected.
function paged(ids,render) {
 const size=12, count=Math.ceil(ids.length/size);
 pageNum=Math.max(0,Math.min(pageNum,count-1));
 const start=pageNum*size, end=Math.min(start+size, ids.length);
 const buttons=count<=1?'':`<div class="craft-pages">
   <button onclick="turnPage(-1)" ${pageNum===0?'disabled':''}>← Previous</button>
   <span aria-live="polite">${start+1}–${end} of ${ids.length}</span>
   <button onclick="turnPage(1)" ${pageNum+1===count?'disabled':''}>Next →</button></div>`;
 return render(ids.slice(start,end))+buttons;
}
function turnPage(by){
 pageNum+=by;
 if(page==='library')updateArt(true);else updateBook(true);
 main.querySelector('.filters').scrollIntoView({block:'start'});
}
function updateBook(keepPage=false){
 if(!keepPage)pageNum=0;
 syncPage();
 let {group,station,phase,needle}=filters;
 let a=V(I).filter(x=>{let r=R[x.id];return (!group||x.group===group)&&(!phase||x.phase==phase)&&(!station||(station==='craft'?!!r:station==='loot'?!r:r?.station===station))&&(!needle||[x.name,x.id,x.art,x.existing,x.group,x.family||'',...x.aliases,...K(r?.inputs||{}).map(k=>I[k].name)].some(s=>norm(s).includes(norm(needle))))});
 const count=(n,word)=>n+' '+word+(n===1?'':'s');
 const recipes=a.filter(x=>R[x.id]&&R[x.id].mode!=='exchange').length;
 const exchange=a.some(x=>R[x.id]?.mode==='exchange');
 $('resultCount').textContent=[count(a.length,'item'),recipes?count(recipes,'recipe'):'',exchange?'1 exchange':''].filter(Boolean).join(' · ');
 for(const id of ['grid','table']){
  $(id+'Btn').classList.toggle('on',id===mode);
  $(id+'Btn').setAttribute('aria-pressed',String(id===mode));
 }
 if(!a.length){$('results').innerHTML='<div class="empty">No matches. Try a broader search or clear the filters.</div>';return}
 const src=a.map(x=>x.id);

 $('results').innerHTML=paged(src,rows=>{
  if(mode==='grid')return `<div class="grid">${mapjoin(rows,k=>card(k,I[k].group+' · '+(R[k]?S[R[k].station].name:'Gather')))}</div>`;
  return table(['Output','Station','Inputs per batch','Purpose'],rows.map(k=>{
   let r=R[k];
   return [itemrow(k,r?'×'+r.count+' · '+(r.seconds?r.seconds+' s':'Instant'):'Gather'),
     r?S[r.station].name:'Field',r?mini(r.inputs):'Find in world',esc(I[k].purpose)];
  }));
 });
}
function table(headings,lines){return `<div class="tablebox"><table><thead><tr>${mapjoin(headings,h=>'<th>'+h+'</th>')}</tr></thead><tbody>${mapjoin(lines,ln=>'<tr>'+mapjoin(ln,td=>'<td>'+td+'</td>')+'</tr>')}</tbody></table></div>`}
function itemrow(k,sub){return `<button class="itemrow" onclick="inspect('${k}')">${img(I[k].art)}<span>${I[k].name}<small>${sub}</small></span></button>`}


function viewSite(n){selected=n;mapQuery='';go('map',true)}
function mapPage(){
 return title('Where to gather','Each numbered site provides a guaranteed resource bundle and local supplies. Select a marker for exact quantities, coordinates and uses.')+
 `<div class="filters" style="margin-bottom:15px"><select aria-label="Highlight supply" id="res" onchange="mapQuery=this.value;selected=H.findIndex(x=>x.base[mapQuery]||x.extra[mapQuery]);if(selected<0)selected=0;updateMap()">${options([...new Set(H.flatMap(x=>[...K(x.base),...K(x.extra)]))].sort().map(k=>[k,I[k].name]),mapQuery,'Highlight a material')}</select><span class="minor small" id="siteCount"></span></div>
 <section class="maplayout"><div class="map"><img src="${ATLAS}" alt="North-up Atropia with the V3 roads, towns and rail lines"><div id="pins"></div><div class="mapcaption spread"><span>H &nbsp; Haven</span> 799 × 636 m &nbsp;·&nbsp; North ↑</div></div><div class="panel stack" id="spot"></div></section>
 ${head('Run a collection route')}<div class="trio">${mapjoin([['First workshop','Pick up wood and cloth at Pine Yard, collect coal at Qaya, then take the lab’s glass and chemicals.',[15,13,14]],['Power supply','Collect batteries and wire at the relay, then recover electronics, copper and spare parts.',[20,11,18]],['Pantry and clinic','Make a southwest circuit for sealed water, chemicals, food and grain.',[6,3,19]]],([t,p,ids])=>`<section class="panel stack"><h3>${t}</h3><p class="minor small">${p}</p><div class="path">${ids.map(v=>`<button class="link" onclick="viewSite(${v-1})">${pad(v)} ${H[v-1].name}</button>`).join(ico('arrow'))}</div></section>`)}</div>
 <div class="barhead"><h2>All resource sites</h2>${tag('24 game hours')}</div>
 ${table(['Site','Landmark','Main yield','Also guaranteed'],H.map((x,j)=>[link(pad(x.index)+' '+x.name,'viewSite('+j+')','arrowr'),x.landmark,mini(x.base),mini(x.extra)]))}
 ${head('Salvage away from sites')}<div class="notice">Players can search a marked object once per cycle. A tool kit in the bag or hotbar adds the listed bonus without consuming the tool. Leave buildings, drivable vehicles, live machinery and player-built objects intact. The timer starts after a successful collection.</div>
 <div style="height:14px"></div>${table(['Source','Collect','Kit bonus','Reset'],DB.interactions.map(x=>[`<b>${x.name}</b><p class="small minor">${x.where}</p>`,mini(x.yields),K(x.bonus).length?mini(x.bonus):'—',x.hours?x.hours+' h':x.id==='start'?'Once':'Per use']))}
 ${head('Twelve kinds of loot container',tag('197 placed'))}<p class="minor">The nine containers at Haven are reserved for home storage. The other 188 are candidates for world loot. The loot includes the fixed contents and one random bonus. A container refills 48 game hours after it is emptied. Crafted copies begin empty and never generate loot.</p><div style="height:14px"></div>
 ${table(['Container','Fixed contents','One random bonus','Built capacity'],V(DB.containers).map(x=>[itemrow(x.id,I[x.id].worldCopies+' world / '+I[x.id].placements+' placed'),mini(x.guaranteed),mini(x.pickOne),I[x.id].slots+' slots']))}
 ${head('Collection timing')}<div class="duo"><div class="panel stack"><h3>Loose supplies</h3><p>Of 1,029 loose supplies, 433 can be collected on a 24-hour cycle. The remaining pieces are scenery.</p></div><div class="panel stack"><h3>After a time skip</h3><p>A source can offer one fresh bundle after its timer expires. A full bag leaves the bundle in place.</p></div></div>`
}
function updateMap(){
 syncPage();
 const matches=x=>!mapQuery||x.base[mapQuery]||x.extra[mapQuery];
 $('siteCount').textContent=H.filter(matches).length+' of 20 sites · Select any number';
 $('pins').innerHTML=mapjoin(H,(x,i)=>`<button class="dot ${selected===i?'active':matches(x)?'':'faint'}" title="${x.name}" aria-label="${x.name}" onclick="selected=${i};updateMap()" style="left:${50+x.x/7.992}%;top:${50-x.z/6.364}%">${pad(i+1)}</button>`)+`<button class="dot base ${selected===-1?'active':''}" style="left:47.22%;top:51.05%" onclick="selected=-1;updateMap()" aria-label="Haven">H</button>`;
 const x=H[selected];if(!x){$('spot').innerHTML=`<div class="over">Qaya Central</div><h2>Haven</h2><p>The one-time crate starts near the garage. Return to the linen shelf every 24 game hours for two more cloth.</p>${mini(DB.interactions[0].yields)}${btn('Plan the starter kit',"preset('starter')")}<a class="link" href="atropia.html#A/0">View Haven on the map ${ico('arrow')}</a>`;return}
 $('spot').innerHTML=`<div class="spread"><div class="over">Site ${pad(x.index)} / ${x.resource}</div>${tag(x.hours+' h reset','amber')}</div><div><h2>${x.name}</h2><p class="minor">${x.landmark}</p></div><div class="tight"><div class="over">Main yield</div>${mini(x.base)}</div><div class="tight"><div class="over">Local supplies</div>${mini(x.extra)}</div><span class="mono minor">X ${x.x} &nbsp; Z ${x.z} · Entry ${x.approach}</span><div class="flex wrap">${link('Site model',"viewArt('"+x.model+"')",'cube')}${link('Cargo',"viewArt('"+x.cargo+"')",'cube')}</div><a class="link" href="atropia.html#A/${siteCameras[selected]}">View site in 3D ${ico('arrow')}</a>`
}

function stations(){
 return `<details class="station-help">
 <summary>Build order and station services</summary>
 <p>The four phases group recipes by the stations they use. Players can make an item as soon as they have the supplies and the right station. ${link('See hand recipes',"goBook('','hands')")}</p>
 <div class="panel stack"><h3>Build order</h3><p>Start by hand with a workbench or galley. Use the bench for specialist stations. Before the assembly bay, secure a furnace and electronics lab. Direct salvage can replace individual crafted inputs.</p>${flow([['bench','Built by hand'],['electronics_bench','Make a regulator'],['regulator','One per bay'],['upgrade_bench','Unlock mobility']])}</div>
 ${head('Working at Haven')}<div class="duo"><article class="panel stack"><h3>Placement & access</h3><p>A station needs 1.2 m of working space in front and a 1.5 m walkway. Doorways, stairs and garage pads must stay clear.</p></article><article class="panel stack"><h3>Craft time & power</h3><p>Hand recipes resolve immediately. Other jobs use the listed active seconds and require the nearby station. Basic stations work without grid power. The turbine and charging stand form an optional recharge loop.</p></article></div>
 ${head('Service actions')}<div class="panel stack"><p><b>Water.</b> Fill an empty bottle at a tap or draw a charge from a collector. Every six world hours the tank gains one charge, up to four. A fitted water filter supports six clean withdrawals. Without it, a withdrawal gives dirty water.</p><p><b>Power.</b> A stand refills a device in one world hour. A portable battery holds two charges and a solar charger recovers one charge per six sunlit hours. The same device can be charged again.</p><p><b>Repair.</b> Keep a wrench and spend a repair pouch for 25 condition on a damaged station, capped at 100.</p><p><b>Dispatch.</b> Redeem a keycard at a terminal to reveal an optional cache. Trade one sealed legacy pouch at the dispatch board for a supply case. Opening the parcel yields two cloth and one water.</p><p><b>Growing.</b> Plant one sprout pod in a vacant greenhouse plot for two fruit after 24 world hours. Each plot has its own harvest time.</p></div></details>`;
}
function showSource(id){
 const index=H.findIndex(x=>x.id===id);if(index!==-1)return viewSite(index);
 go('map');setTimeout(()=>{const n=V(DB.interactions).find(x=>x.id===id);if(n)Array.from(main.querySelectorAll('td b')).find(x=>x.textContent===n.name)?.scrollIntoView({block:'center'})},30)
}
function openModal(txt){
 releaseModel();syncDetail();dlg.innerHTML=`<div class="modalbar spread">${historyItems.length>1?link('Back','popDetail()','back'):'<strong>Crafting details</strong>'}<button class="square" aria-label="Close" onclick="dlg.close()">${ico('x')}</button></div>${txt}`;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
dlg.addEventListener('close',()=>{if(!dlg.open){releaseModel();historyItems=[];dlg.innerHTML='';if(location.hash.startsWith(prefix))syncPage()}});
dlg.addEventListener('click',e=>{if(e.target===dlg){let a=dlg.getBoundingClientRect();if(e.clientX<a.x||e.clientY<a.y||e.clientX>a.right||e.clientY>a.bottom)dlg.close()}});
function popDetail(){historyItems.pop();let [type,v]=historyItems.pop();if(type==='art')viewArt(v);else inspect(v)}
function viewer(a){
 return `<div class="viewer">${tag('3D','')}${img(a)}<canvas id="turn"></canvas><div class="hint" id="hint">Drag to rotate · Scroll to zoom · Double-click to reset</div></div>`
}
async function fire(a){
 const c=$('turn');c.setAttribute('aria-label','Interactive model '+a);let result=await drawModel(c,a);
 if(c!==$('turn'))return;
 if(result)c.parentElement.querySelector('img').style.visibility='hidden';else{$('hint').textContent='Inventory sprite · 3D preview unavailable';c.parentElement.querySelector('.tag').innerText='PNG'}
}
function artInfo(a){
 const z=M[a];
 return `<a class="action outline open-library" href="models.html#view/crafting/${z.model}">${ico('cube')} View in Model Library</a>`;
}
function viewArt(a){
 if(M[a].item)return inspect(M[a].item);
 historyItems.push(['art',a]);let k=M[a].altFor;
 openModal(`<div class="duo detail"><div>${viewer(a)}</div><div class="stack"><div><span class="over">${M[a].origin}</span><h2>${pretty(a)}</h2></div><p>${k?'This pickup is an alternate model of the same item.':'This model marks a source of supplies on the Atropia map.'}</p>${k?pick(k,'View item details'):btn('View collection map',"go('map')") }${artInfo(a)}</div></div>`);fire(a)
}
function inspect(k){
 const x=I[k],r=R[k],z=M[x.art];historyItems.push(['item',k]);
 const direct=x.sources.map(id=>H.find(a=>a.id===id)||DB.interactions.find(a=>a.id===id)),world=direct.length||x.caches.length;
 const sourceList=mapjoin(direct,s=>{
 let n=s.base?.[k]||s.extra?.[k]||s.yields?.[k]||s.bonus?.[k];return `<button onclick="showSource('${s.id}')">${s.index?pad(s.index)+' · ':''}${s.name} ×${n}${s.bonus?.[k]?' with kit':''}</button>`});
 const rr=r?`<div class="panel stack"><div class="spread"><h3>${r.mode==='exchange'?'Supply exchange':'Recipe'} &nbsp; ×${r.count}</h3>${tag(r.seconds?r.seconds+' s':'Instant','amber')}</div><div class="spread"><span class="minor small">Made at</span>${r.station==='hands'?'<b>By hand</b>':link(S[r.station].name,"inspect('"+r.station+"')",'arrowr')}</div>${mini(r.inputs)}<div class="spread wrap"><div class="qty"><button onclick="changeQty(-1)" aria-label="Decrease batches">−</button><span id="detailQ">1</span><button onclick="changeQty(1)" aria-label="Increase batches">+</button></div>${btn('Add to plan',"addItem('"+k+"')",'','plus')}</div><small id="batchHint">One batch yields ${r.count}.</small></div>`:`<div class="notice">Collection only. Use a listed source to obtain this item.</div>`;
 let pre='Use';
 openModal(`<div class="duo detail"><section class="stack">${viewer(x.art)}
 <div><div class="over">${x.group.toLowerCase().replace(/s$/,'')===x.kind.toLowerCase()?x.group:x.group+' · '+x.kind}</div><h2>${x.name}</h2><div class="flex wrap">${tag('Stack '+x.stack,'gray')}${x.slot?tag(x.slot,'amber'):''}${x.armorPercent?tag(x.armorPercent+'% protection','amber'):''}</div></div>
 <div class="tight"><div class="over">${pre}</div><p>${esc(x.purpose)}</p></div>
 ${x.group==='Quartermaster'?`<a class="link" href="models.html#quartermaster/${x.tier}">Try the full armor set ${ico('arrow')}</a>`:''}
 ${x.altArt?link('Inspect original pickup',"viewArt('"+x.altArt+"')",'cube'):''}${artInfo(x.art)}</section>
 <section class="stack">${rr}
 ${S[k]?btn(k==='dispatch_board'?'Browse the exchange':'Browse '+S[k].outputs.length+' station recipes',"goBook('','"+k+"')",'outline'):''}
 ${world?`<div class="panel stack"><h3>Where to find it</h3>${sourceList?'<div class="detailsources">'+sourceList+'</div>':''}${x.caches.length?`<div class="tight"><small>World containers</small>${mapjoin(x.caches,id=>pick(id,DB.containers[id].guaranteed[k]?'Guaranteed ×'+DB.containers[id].guaranteed[k]:'Possible bonus ×'+DB.containers[id].pickOne[k]))}</div>`:''}</div>`:''}
 ${DB.containers[k]?`<div class="panel stack"><h3>World loot</h3><small>Always</small>${mini(DB.containers[k].guaranteed)}<small>One random bonus</small>${mini(DB.containers[k].pickOne)}<small>Player-built copies start empty.</small></div>`:''}
 ${x.uses.length?`<div class="panel stack"><h3>Used in ${x.uses.length} formula${x.uses.length===1?'':'s'}</h3><div class="tight">${mapjoin(x.uses,i=>pick(i,'Uses '+R[i].inputs[k]+' · '+S[R[i].station].name))}</div></div>`:''}</section></div>`);
 fire(x.art)
}
function changeQty(d){
 const n=$('detailQ'),r=R[historyItems.at(-1)[1]],q=Math.min(99,Math.max(1,+n.textContent+d));n.textContent=q;$('batchHint').textContent=(q===1?'One batch yields ':q+' batches yield ')+q*r.count+'. Ingredients above are per batch.'
}
function addItem(k){
 const n=+$('detailQ').textContent;planner[k]=(planner[k]||0)+n*R[k].count;go('plan')
}


function expand(targets,build){
 const gather={},spare={},crafts={},stations=[],order=[],built=new Set();
 const plus=(dict,k,n)=>dict[k]=(dict[k]||0)+n;
 function need(k,n,root){
   if(!root){const take=Math.min(spare[k]||0,n);plus(spare,k,-take);n-=take;if(!n)return}
   if(!R[k]||(!root&&I[k].harvest)){plus(gather,k,n);return}
   const r=R[k],st=r.station;
   if(st!=='hands'&&!stations.includes(st)){
     if(build&&!built.has(st))need(st,1,true);
     if(!stations.includes(st))stations.push(st)
   }
   const runs=Math.ceil(n/r.count);
   for(const [key,count] of E(r.inputs))need(key,runs*count,false);
   plus(spare,k,r.count*runs-n);plus(crafts,k,runs);
   if(!order.includes(k))order.push(k);if(S[k])built.add(k)
 }
 const ids=K(targets).sort((x,y)=>+(!!S[x])-+(!!S[y]));
 for(const k of ids){
    let n=targets[k];
    if(build&&built.has(k))n--;
    if(n>0)need(k,n,true)
 }
 for(const k in spare)if(!spare[k])delete spare[k]
 // A later requested batch may supply spare inputs to an earlier job.
 // Replay dependencies after merging batches to keep every prefix feasible.
 const ordered=[],visited=new Set(),stack=new Set();
 function emit(k){
   if(visited.has(k)||!crafts[k])return;
   if(stack.has(k))throw Error('Circular recipe '+k);
   stack.add(k);
   if(build)emit(R[k].station);
   for(const input of K(R[k].inputs))emit(input);
   stack.delete(k);visited.add(k);ordered.push(k)
 }
 for(const k of order)emit(k);
 return {gather,crafts,stations,spare,order:ordered}
}
function preset(name){planner=({starter:{bench:1,bandage:1,tool_kit:1},power:{ion_cell:1},armor:{t07_helmet:1,t07_armor:1,t07_legs:1,t07_boots:1,t07_bag:1},trek:{bedroll:1,headlamp:1,water:3,ration:2,bandage:2},jet:{jetpack:1}})[name];withFacilities=false;go('plan')}
function supplyRun(gather){
 let left={...gather},visits=[],candidates=H.map(n=>({id:n.id,name:n.name,hours:n.hours,q:{...n.base,...n.extra}})).concat(DB.interactions.filter(a=>a.hours&&!a.consume).map(n=>({id:n.id,name:n.name,hours:n.hours,q:n.yields})));
 for(let z=0;z<candidates.length;z++){
    let best,score=0;
    for(let c of candidates){
      let value=E(c.q).reduce((v,[k,n])=>v+Math.min(n,left[k]||0)/n,0);
      if(value>score){best=c;score=value}
    }
    if(!best)break;
    const runs=Math.max(...E(best.q).map(([k,n])=>Math.ceil((left[k]||0)/n)));
    let take={};
    for(let [k,n] of E(best.q))if(left[k]){take[k]=Math.min(n*runs,left[k]);left[k]-=take[k]}
    visits.push({id:best.id,name:best.name,runs,reset:best.hours,take});
    if(!V(left).some(x=>x>0))break;
 }
 return visits;
}
function plan(){
 return title('Plan a supply run','Select finished quantities. Shared components use leftover batches before making more. Click any ingredient to find its sources.')+
 `<div class="tabs">${mapjoin([['starter','First workshop'],['trek','Overnight trip'],['power','Ion cell'],['jet','Jetpack'],['armor','Full Zenith set']],x=>`<button class="chip" onclick="preset('${x[0]}')">${x[1]}</button>`)}</div>
 <div class="duo plan"><section class="panel stack"><div class="spread"><h3>Build list</h3>${link('Clear',"planner={};updatePlan()",'x')}</div><div class="flex"><select id="selectBuild" aria-label="Choose recipe" class="grown">${options(K(R).sort((a,b)=>I[a].name.localeCompare(I[b].name)).map(k=>[k,I[k].name]),'','Select an output')}</select>${btn('Add',"changeTarget($('selectBuild').value,1)")}</div>
 <div id="goals"></div><label class="flex small"><input type="checkbox" id="fac" onchange="withFacilities=this.checked;updatePlan()" ${withFacilities?'checked':''}>Build required stations from scratch</label><div class="notice small">The list stays on this page. Save it as JSON before leaving to keep a copy. The plan assumes an empty bag. It gathers direct, repeatable site rewards before manufacturing ingredients. Random drops and optional tool bonuses do not count. Stations already owned cost nothing when the box is clear.</div></section>
 <section id="bill" class="stack"></section></div>`
}
function changeTarget(k,n){if(!k||!R[k])return;planner[k]=Math.max(0,Math.min(999,(planner[k]||0)+n));if(!planner[k])delete planner[k];updatePlan()}
function updatePlan(){
 syncPage();
 paintNav();const todo=E(planner);
 $('goals').innerHTML=todo.length?mapjoin(todo,([k,n])=>`<div class="task">${img(I[k].art)}<button class="grown" onclick="inspect('${k}')"><b>${I[k].name}</b><small>Units wanted</small></button><div class="qty"><button onclick="changeTarget('${k}',-1)" aria-label="Remove one ${I[k].name}">−</button><span>${n}</span><button onclick="changeTarget('${k}',1)" aria-label="Add one ${I[k].name}">+</button></div></div>`):'<div class="empty">Try a preset above or add a recipe.</div>';
 if(!todo.length){$('bill').innerHTML='<div class="panel stack"><h3>Start with an example</h3><p>Compare a finished ion cell with the cost of building the stations needed to make it.</p>'+btn('Plan an ion cell',"preset('power')",'outline')+'</div>';return}
 const result=expand(planner,withFacilities),{gather,crafts,stations,spare,order}=result;
 const seconds=K(crafts).reduce((t,k)=>t+crafts[k]*R[k].seconds,0),slots=K(gather).reduce((t,k)=>t+Math.ceil(gather[k]/I[k].stack),0);
 $('bill').innerHTML=`<div class="panel stack"><div class="spread wrap"><h3>Gather these supplies</h3>${tag(slots+' bag slots',slots>32?'amber':'')}</div>${mini(gather)}<small>${slots>32?'Split this haul into multiple trips. ':''}Slots count raw stacks in a 32-slot bag, before tools and finished goods.</small>
 ${stations.length?`<div class="over">${withFacilities?'Build once':'Stations assumed ready'}</div><div class="flex wrap">${mapjoin(stations,k=>small(k))}</div>`:'<b>By hand · No station needed</b>'}
 ${btn('Save plan as JSON',"savePlan()",'outline','down')}</div>
 <div class="panel stack"><h3>Suggested collection stops</h3><small>These stops cover the supply list using guaranteed drops. Quantities show what to keep. Repeated visits require a reset or another matching salvage object. Stops are grouped by yield. Check the map for travel paths.</small><div class="tight">${mapjoin(supplyRun(gather),v=>`<button class="pick compact" onclick="showSource('${v.id}')"><div class="grown"><strong>${v.name} ×${v.runs}</strong><small>${E(v.take).map(([k,n])=>I[k].name+' ×'+n).join(' · ')}</small></div>${ico('arrowr')}</button>`)}</div></div>
 <div class="panel"><div class="spread wrap"><h3>Craft in this order</h3>${tag(seconds+' s active','gray')}</div>
 ${mapjoin(order,(k,j)=>`<div class="task"><span class="seq">${pad(j+1)}</span>${img(I[k].art)}<button class="grown" onclick="inspect('${k}')"><b>${I[k].name}</b><small>${S[R[k].station].name} · ${crafts[k]} batch${crafts[k]===1?'':'es'}</small></button><b>× ${R[k].count*crafts[k]}</b></div>`)}
 ${K(spare).length?'<div class="sepline"></div><div class="tight"><b>Left over</b>'+mini(spare)+'</div>':''}</div>`
}
function pretty(k){return M[k].item?I[M[k].item].name:k.replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2')}
function library(){
 return title('Model index','Explore 279 models and icons. Select a model for a 3D preview and a link to its place in the Model Library.')+
 `<div class="filters"><input type="search" id="artfind" aria-label="Search models" placeholder="Find a model by name or key" value="${esc(queryArt)}" oninput="queryArt=this.value;updateArt()"><select id="arts" aria-label="Origin" onchange="groupArt=this.value;updateArt()">${options([...new Set(V(M).map(x=>x.origin))].map(g=>[g,g==='Foundry'?'Foundry':g]),groupArt,'All collections')}</select></div><div id="artcards"></div>`
}

function updateArt(keepPage=false){
 if(!keepPage)pageNum=0;
 const ks=K(M).filter(k=>(!groupArt||M[k].origin===groupArt)&&[k,pretty(k),M[k].origin,M[k].item,M[k].altFor].some(v=>norm(v).includes(norm(queryArt))));

 $('artcards').innerHTML=ks.length?paged(ks,rows=>`<div class="grid">${mapjoin(rows,k=>`<button class="card" onclick="viewArt('${k}')">
  <div class="pic">${img(k)}</div><h3>${pretty(k)}</h3>
  <span class="sub">${M[k].origin} · ${num(M[k].triangles)} triangles</span></button>`)}</div>`)
  :'<div class="empty">No matching models.</div>';
}
function download(name,value,mime='application/json'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:mime}));
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
}
function savePlan(){const result=expand(planner,withFacilities);download('BuildPlan.json',{requested:planner,buildStations:withFacilities,...result,visits:supplyRun(result.gather)})}
// Website routes use the stock IDs and model keys in the supplied catalog.
const siteCameras=[94,95,77,96,97,6,98,99,100,101,102,103,104,105,106,107,108,109,110,111];

const prefix='#crafting/';
function locationFor(path){
 if(location.hash===prefix+path)return;
 try{history.replaceState(null,'',prefix+path)}catch{}
}
function syncPage(){
 let route=page;
 if(page==='book'&&Object.hasOwn(S,filters.station))route='station/'+filters.station;
 if(page==='map'&&selected!==0)route='map/'+(selected+1);
 if(page==='plan'&&location.hash.startsWith(prefix+'outfit/')){
  const ids=outfit(location.hash.slice(prefix.length).split('/')[1]);
  if(ids&&ids.every(k=>planner[k]===1)&&K(planner).length===5)route=location.hash.slice(prefix.length);
 }
 if(page==='plan'&&location.hash.startsWith(prefix+'plan/')){
  const id=location.hash.slice(prefix.length).split('/')[1];
  if(K(planner).length===1&&planner[id]===1)route=location.hash.slice(prefix.length);
 }
 locationFor(route);
}
function syncDetail(){
 const [type,v]=historyItems[historyItems.length-1];
 locationFor(type+'/'+v);
}
function outfit(code){
 if(!/^[1-7]{5}$/.test(code))return null;
 return ['helmet','armor','legs','boots','bag'].map((k,i)=>'t0'+code[i]+'_'+k);
}

function follow(){
 if(!location.hash.startsWith(prefix)){
  if(dlg.open)dlg.close();
  return;
 }
 const [view,id]=location.hash.slice(prefix.length).split('/');
 if(view==='station'&&Object.hasOwn(S,id))return goBook('',id);
 if(view==='map'&&/^(?:[01]?\d|20)$/.test(id))return viewSite(Number(id)-1);
 if(view==='plan'&&Object.hasOwn(R,id)){
  planner={[id]:1};withFacilities=false;return go('plan')
 }
 if(view==='outfit'&&outfit(id)){
  planner=Object.fromEntries(outfit(id).map(k=>[k,1]));
  withFacilities=false;return go('plan')
 }

 if(view==='item'&&Object.hasOwn(I,id)){
  if(page!=='stations'||!S[id])go('book');
  else menu.scrollIntoView({block:'start'});
  return inspect(id);
 }
 if(view==='art'&&Object.hasOwn(M,id)){
  go('library');return viewArt(id);
 }
 go(tools.some(x=>x[0]===view)?view:'stations');
}
// A repeated shortcut should still return to the controls after scrolling away.
$('crafting').addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#crafting/"]');
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hash!==location.hash)return;
 e.preventDefault();
 menu.scrollIntoView({block:'start'});
});
window.addEventListener('hashchange',follow);
go('stations',false,false);
follow();
