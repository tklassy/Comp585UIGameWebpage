'use strict';
// The workshop is part of the crafting panel. Other systems keep their state.
const $=id=>document.getElementById(id),I=DB.items,R=DB.recipes,S=DB.stations,M=DB.models,H=DB.sites,V=Object.values,E=Object.entries,K=Object.keys;
// Match the installed Foundry catalog while retaining the shared model and icon bundle.
R.gunpowder={"id":"make_gunpowder","output":"gunpowder","count":1,"inputs":{"sulfur":1,"coal":1},"station":"hands","seconds":0,"mode":"craft","phase":1};
I.gunpowder.recipe=R.gunpowder.id;
for(const ids of [S.hands.outputs,...K(R.gunpowder.inputs).map(k=>I[k].uses)]){
 if(!ids.includes('gunpowder'))ids.push('gunpowder');
}

// The two field scenes share these five-slot damage ratings.
const protection={"light_armor_vest":15,"moss_carrier":18,"dune_engineer":20,"salvage_vest":13,"t01_armor":10,"t02_armor":16,"t03_armor":22,"t04_armor":28,"t05_armor":34,"t06_armor":40,"t07_armor":46,"exo_legs":3,"kestrel_helmet":4,"field_satchel":0.5,"trail_pants":1,"trail_boots":1,"patrol_helmet":3,"rescue_helmet":3,"recon_helmet":4,"patrol_pack":1.5,"relay_pack":2,"medic_pack":1,"t01_helmet":2,"t01_legs":1,"t01_boots":1,"t01_bag":0.5,"t02_helmet":3,"t02_legs":2,"t02_boots":1.5,"t02_bag":1,"t03_helmet":4,"t03_legs":3,"t03_boots":2,"t03_bag":1.5,"t04_helmet":5,"t04_legs":4,"t04_boots":2.5,"t04_bag":2,"t05_helmet":6,"t05_legs":5,"t05_boots":3,"t05_bag":2.5,"t06_helmet":7,"t06_legs":6,"t06_boots":4,"t06_bag":3,"t07_helmet":8,"t07_legs":7,"t07_boots":5,"t07_bag":4,"frost_cap":1,"bell_cap":1,"holly_antlers":0.5};
const installRooms={
  "bench":"Ground · Workshop",
  "kitchen":"Floor 2 · Galley",
  "recycler":"Ground · Stores",
  "forge":"Ground · Stores",
  "sewing_bench":"Floor 2 · Armor",
  "infirmary":"Ground · Clinic",
  "electronics_bench":"Floor 2 · Comms",
  "upgrade_bench":"Ground · Workshop",
  "dispatch_board":"Floor 2 · Armory",
  "stove":"Floor 2 · Galley",
  "rain_collector":"Ground · Washroom",
  "terminal":"Floor 2 · Comms",
  "charging_dock":"Ground · Power"
};
for(const [shelf,items] of E({
  "Metals · Garage":["scrap","steel","copper","coal","sulfur","mechanical_parts","fuel","electric_motor","cargo_frame","gunpowder"],
  "Fabrication · Workshop":["wood","stone","rubber","plastic","glass","duct_tape","seal_kit","composite","filter_media","pallet","floodlight","field_patch","paint_drop","supply_case","snowball"],
  "Provisions · Galley":["food","grain","fruit","tea","snow","empty_bottle","dirty_water","water","bread","cooling_unit","jug","beans","fish","ration","crackers","energy_bar","brewed_tea","sprout_pod","ginger_friend","cocoa_mug","cookie_platter","festive_roast","yule_roll","plum_pudding"],
  "Medical · Clinic":["chemicals","medkit","antiseptic","gauze","blanket","bandage","blister_pack","splint","med_relay"],
  "Electronics · Comms":["electronics","circuit_board","insulated_wire","battery","utility_battery","fuse","ion_cell","regulator","optical_glass","servo","copper_winding","hand_radio","gps","portable_battery","glow_bundle","glacier_seed","echo_puck","relay_ball","waystar"],
  "Textiles · Armor room":["cloth","leather","paracord","tarp","sewn_lining"]
})){
 for(const id of items)I[id].shelf=shelf;
}
for(const [rank,items] of E({
  "Common":["wood","stone","scrap","cloth","plastic","rubber","coal","glass","water","food","empty_bottle","dirty_water","fruit","grain","bread","snow","snowball","fish","crackers","beans","bandage","gauze","pallet","pine_cone","hearth_stocking","candy_crook","road_marker","field_patch","paint_drop","barrier","fence","fir_doormat","yard_cane_gate","snow_mitts","plaid_armchair","t01_helmet","t01_armor","t01_legs","t01_boots","t01_bag"],
  "Uncommon":["t02_helmet","t02_armor","t02_legs","t02_boots","t02_bag","t03_helmet","t03_armor","t03_legs","t03_boots","t03_bag"],
  "Rare":["electric_motor","utility_battery","regulator","optical_glass","composite","servo","circuit_board","cooling_unit","medkit","filter_straw","water_filter","rain_collector","cooler","portable_battery","supply_case","charging_dock","access_card","phone","gps","hand_radio","medical_trunk","battery_case","mechanics_chest","electronics_case","courier_locker","hazard_beacon","yard_beacon","floodlight","salvage_cache","recycler","forge","infirmary","dispatch_board","recon_helmet","rescue_helmet","salvage_vest","moss_carrier","dune_engineer","patrol_pack","frost_crystal","gift_sack","ginger_cottage","plum_pudding","yard_sleigh","yule_roll","suncrest_star","snow_treks","parlor_spruce","t04_helmet","t04_armor","t04_legs","t04_boots","t04_bag","t05_helmet","t05_armor","t05_legs","t05_boots","t05_bag"],
  "Epic":["ion_cell","solar_charger","wind_turbine","med_relay","jetpack","exo_legs","glacier_seed","echo_puck","relay_ball","trail_bike","terminal","fuel_pump","upgrade_bench","electronics_bench","cold_freight","kestrel_helmet","medic_pack","relay_pack","relief_drop","festive_roast","globe_village","advent_chalet","yard_ice_fort","luminous_parcel","t06_helmet","t06_armor","t06_legs","t06_boots","t06_bag"],
  "Legendary":["phase_cube","waystar","relic_cache","dune_buggy","maple_pony","yard_express","t07_helmet","t07_armor","t07_legs","t07_boots","t07_bag"]
})){
 for(const id of items)I[id].rarity=rank;
}
for(const [id,percent] of E(protection))I[id].armorPercent=percent;

// World interaction points can be several metres from the mapped site centres.
const collectionPoints=[[-351.07,-113.48],[-358.47,-209.68],[-286.12,-284.47],[-182.52,-277.07],[-100.33,-197.32],[-107.73,-115.92],[115.92,284.47],[226.92,284.47],[321.47,209.68],[321.47,128.28],[180.08,55.93],[41.13,152.92],[-181.73,254.08],[-335.48,25.47],[-189.92,100.33],[-49.32,115.13],[284.47,39.48],[-3.27,278.72],[-41.92,-254.87],[158.67,-93.72]];
for(const [i,site] of H.entries())[site.x,site.z]=collectionPoints[i];
const resetTime='05:00 · Days 3, 6, 9…';
const sourceNotes={
 start:'Beside the garage. The crate holds enough for one workbench and one bandage. Prestige restocks it.',
 homes:'Look for the marked cupboard at Caspian Motel.',
 access:'Collect the keycard at Relay Centre. The terminal in Comms locates a stocked cache.',
 tap:'Use an empty bottle at a pump at Canal Hospital, Caspian Motel or High Water.',
 shore:'Check the outcrops near Qaya Coal and Stone Lab.',
 fabric:'The sewing basket at Haven supplies cloth for bandages.'
};
for(const s of DB.interactions)if(sourceNotes[s.id])s.where=sourceNotes[s.id];

// Describe only effects that the in-game services and item handlers apply.
const currentUses={
 bench:'Install the workbench in the workshop to build specialist stations and field equipment.',
 kitchen:'Prepare food and drinks upstairs. The camp stove also accepts galley recipes.',
 stove:'Install in the upstairs galley as a second cooking station.',
 dispatch_board:'Trade one sealed supply item for a case containing two cloth and one water. Radio tasks appear in Dispatch.exe on the phone.',
 charging_dock:'A depleted, equipped jetpack can recharge here in one game hour.',
 exo_legs:'Equip in the legs slot for 50% faster movement. New games include a pair in the bag.',
 jetpack:'The pack recharges on its own, even in the air. It hides the equipped bag without removing its protection.',
 moss_carrier:'An olive chest piece for woodland runs.',
 dune_engineer:'A heavy workshop vest.',
 salvage_vest:'A chest piece between the Rivet and Briar vests in protection.',
 frost_cap:'A red Santa cap for the helmet slot.',
 bell_cap:'A bell-tipped elf cap for the helmet slot.',
 holly_antlers:'An antler headband for the helmet slot.',
 gauze:'Restore up to 12 HP or save a dressing for the medic pack.',
 brewed_tea:'Restore 18 hydration per cup.',
 yule_roll:'Each batch makes three slices. Each slice restores 14 food.',
 bandage:'Restore up to 20 HP before skill bonuses.',
 antiseptic:'Use at the medical station to prepare gauze dressings.',
 blanket:'Use in the alpine equipment recipes for the chest and bag slots.',
 hand_radio:'This hand crank radio goes into the relay pack. The radio used for the main objective stays on the roof.',
 gps:'An electronics component for the smartphone recipe.',
 portable_battery:'A power component for the smartphone recipe.',
 phone:'A craftable phone model. Press G to use the field phone from the start of a run.',
 fuel:'Use in camp stove and lantern recipes.',
 gunpowder:'Available at Amber Fuel or by hand. The Dispatch board trades one unit for a supply case.',
 scrap:'Build a workbench, refine steel or trade for field equipment.',
 battery:'A single inventory unit holds two batteries. Three pairs go into one utility battery.',
 trail_bike:'An assembly bay project. The drivable vehicle in Atropia is the Humvee.',
 dune_buggy:'An assembly bay project. Use the Humvee for supply runs.',
 map:'A paper map for the field kit. The digital map is available on the tablet.',
 compass:'A craftable compass. The HUD already shows the current heading.',
 water_filter:'Fit one filter to the rain collector for six clean withdrawals.',
 lockbox:'Display a lockbox at Haven. The garage and bedroom chests hold personal items.',
 salvage_cache:'Display a salvage crate at Haven. Use the shelves to store crafting supplies.',
 terminal:'Redeem an access keycard to see a stocked cache’s distance, heading and coordinates.',
 bedroll:'A bedroll for display at Haven.',
 chime:'A hanging decoration for the entrance at Haven.',
 gate:'A decorative entrance for a fence line.',
 solar_charger:'A solar panel display for Haven. The charging dock services the jetpack.',
 wind_turbine:'A turbine display for Haven. The charging dock works independently.',
 fuel_pump:'A fuel pump display for the garage area.',
};
for(const [id,desc] of E(currentUses))I[id].purpose=desc;
for(const id of K(DB.containers)){
 I[id].purpose='Search field caches for supplies. Crafted copies are display pieces at Haven.';
}
for(const id of ['med_relay','splint','blister_pack','glow_bundle','field_patch','glacier_seed','echo_puck','relay_ball','paint_drop','waystar','snowball']){
 I[id].purpose='A supply item with no direct recovery effect. Check the recipe for batch size and materials.';
}
for(const id of ['wrench','binoculars','mask','phase_cube','cooler','canteen','jug','mess_tin','filter_straw','thermos','patrol_light','belt_light','headlamp']){
 const item=I[id];
 item.purpose=item.uses.length?'Keep this component for the recipes listed below.':'A field kit item made at the '+S[R[id].station].name.toLowerCase()+'.';
}
for(const id of ['hurricane_lantern','camp_lantern','floodlight','hazard_beacon','tripod','yard_beacon']){
 I[id].purpose='A lighting prop for display at Haven.';
}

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
function goBook(group='',station='',phase='',needle=''){filters={group,station,phase,needle};go('book',{preserve:true})}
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
 if(button)go(button.dataset.tool,{scroll:false});
});
function paintNav(){
 for (const b of menu.children) b.setAttribute('aria-pressed',String(b.dataset.tool===page));
}
function go(v,{preserve=false,scroll=true}={}){
 if(dlg.open)dlg.close();
 page=v;historyItems=[];
 if(!preserve){
  if(page==='map'){selected=0;mapQuery=''}
  if(page==='core')coreGroup='Core';
  if(page==='book')filters={group:'',station:'',phase:'',needle:''};
  if(page==='library'){groupArt='';queryArt=''}
 }
 renderTool();
 syncPage();
 if(scroll)menu.scrollIntoView({block:'start'});
}
function renderTool(){
 const v=page;
 pageNum=0;
 paintNav();
 $('workstation-list').hidden=v!=='stations';
 main.innerHTML=({home,core,book,stations,map:mapPage,plan,library})[v]();
 if(v==='book')updateBook();
 if(v==='library')updateArt();
 if(v==='map')updateMap();
 if(v==='plan')updatePlan();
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
<div class="panel"><div class="flow five">${mapjoin([['wood','4 wood','Pallets or sawmills'],['scrap','3 scrap metal','Piles or metal sites'],['bench','Workbench','Build by hand'],['tool_kit','Tool kit','Bonus salvage']],([k,n,txt],j)=>(j?ico(j===1?'plus':'arrow'):'')+`<button onclick="inspect('${k}')">${img(I[k].art)}<b>${n}</b><small>${txt}</small></button>`)}</div><div class="sepline"></div><p class="minor">The garage welcome crate covers the workbench and one bandage. Press E at the workshop marker to install the bench. For the tool kit, collect <b>two more wood, three scrap and one duct tape</b>. Keep the kit in your bag to earn extra parts at marked salvage piles.</p></div>
${head('How progression works',link('Compare stations',"go('stations')"))}
<div class="phases">${mapjoin(['Make a bandage or a field ration directly from the bag. No station is required.','Install a workbench at Haven for tools and specialist stations. Add a galley for food.','Use a furnace, recycler, medical station, sewing station or electronics lab for precise materials.','The assembly bay makes replacement jetpacks, Exo Legs and vehicle models.'],(p,j)=>`<button class="stage" onclick="goBook('','','${j+1}')"><div class="over">Phase 0${j+1}</div><h3>${phases[j+1]}</h3><p>${p}</p></button>`)}</div>
${head('Follow the power supply',link('Plan an ion cell',"preset('power')"))}
<div class="panel">${flow([['battery','3 pairs'],['utility_battery','Battery storage'],['ion_cell','Regulated power'],['jetpack','2 cells per pack']])}<div class="sepline"></div><p class="minor">This diagram follows one ingredient at a time. Open a model for the full recipe. The planner shares leftover batches across everything you select.</p></div>
${head('Equipment for the road',link('All 35 Quartermaster recipes',"goBook('Quartermaster')"))}<a style="width:100%;display:block" href="models.html#quartermaster"><img style="display:block;width:100%;border-radius:13px" src="${LINE}" alt="Try the seven Quartermaster armor sets, from Rivet to Zenith"></a>
`}
function core(){
 let pool=V(I).filter(x=>x.group===coreGroup);
 const families=coreGroup==='Core'?['Field','Industrial','Electrical','Survival']:[coreGroup];
 return title('Materials & components','Select a material to see where it comes from, how to process it and every recipe that uses it.')+
 `<div class="tabs">${mapjoin(['Core','Components','Pantry'],k=>`<button class="chip ${k===coreGroup?'on':''}" onclick="coreGroup='${k}';go('core',{preserve:true,scroll:false})">${k} · ${V(I).filter(x=>x.group===k).length}</button>`)}</div><div class="notice">${coreGroup==='Core'?'The 29 core material types cover four families. The common stock stays useful throughout the game. Advanced parts are made on demand.':coreGroup==='Components'?'Refine small batches before long expeditions. The copper winding is a motor part, distinct from the insulated wire used in lighting.':'Grain, fruit and tea support optional food recipes. Cold stores supply packed snow in any season.'}</div>`+
 mapjoin(families,f=>{let a=pool.filter(x=>!x.family||x.family===f);return head(f,tag(a.length+' items','gray'))+`<div class="grid">${mapjoin(a,x=>card(x.id,`${x.uses.length} uses · ${x.harvest?'Gather':R[x.id]?S[R[x.id].station].name:'Loot'}`))}</div>`})+
 head('When supplies run low')+`<div class="panel">${flow([['dirty_water','Collect or fill a bottle'],['filter_media','Coal + cloth makes three'],['water','Spend one cartridge']])}<div class="sepline"></div><p>Combine one dirty bottle and one cartridge by hand. Drinking the resulting water restores 35 hydration and returns one empty bottle. Crafting with water consumes the unit, including its container.</p></div>`;
}
function options(list,val,empty){return `<option value="">${empty}</option>`+mapjoin(list,([id,n])=>`<option value="${esc(id)}" ${String(id)===String(val)?'selected':''}>${n}</option>`)}
function book(){
 const groups=[...new Set(V(I).map(x=>x.group))];
 return title('Recipes & item uses','Search the 236 Foundry recipes and one Dispatch exchange. Select an item for its model, sources and build plan. The game lists scrap trades for field gear separately.')+
 `<div class="filters recipe-filters"><input type="search" class="wide" id="needle" value="${esc(filters.needle)}" placeholder="Item name, ingredient or ID" aria-label="Search by name, ingredient or ID" oninput="filters.needle=this.value;updateBook()">
 <select aria-label="Category" id="group" onchange="filters.group=this.value;updateBook()">${options(groups.map(g=>[g,g]),filters.group,'All categories')}</select>
 <select aria-label="Station" id="station" onchange="filters.station=this.value;updateBook()">${options([['craft','All formulas'],['loot','Collection only'],...E(S).map(([k,s])=>[k,s.name])],filters.station,'All sources')}</select>
 <select aria-label="Phase" id="phase" onchange="filters.phase=this.value;updateBook()">${options(phases.slice(1).map((g,i)=>[i+1,'P'+(i+1)+' · '+g]),filters.phase,'Any phase')}</select>
 <button class="link" onclick="go('book',{scroll:false})">Clear</button></div>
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


function viewSite(n){selected=n;mapQuery='';go('map',{preserve:true})}
function mapPage(){
 return title('Where to gather','Each pin marks the pickup point for a site bundle. Select one to see coordinates and base amounts before skill bonuses. Supplies return at 05:00 on days 3, 6, 9 and so on.')+
 `<div class="filters" style="margin-bottom:15px"><select aria-label="Highlight supply" id="res" onchange="mapQuery=this.value;selected=H.findIndex(x=>x.base[mapQuery]||x.extra[mapQuery]);if(selected<0)selected=0;updateMap()">${options([...new Set(H.flatMap(x=>[...K(x.base),...K(x.extra)]))].sort().map(k=>[k,I[k].name]),mapQuery,'Highlight a material')}</select><span class="minor small" id="siteCount"></span></div>
 <section class="maplayout"><div class="map"><img src="${ATLAS}" alt="North-up Atropia with the V3 roads, towns and rail lines"><div id="pins"></div><div class="mapcaption spread"><span>H &nbsp; Haven</span> 799 × 636 m &nbsp;·&nbsp; North ↑</div></div><div class="panel stack" id="spot"></div></section>
 ${head('Run a collection route')}<div class="trio">${mapjoin([['First workshop','Pick up wood and cloth at Pine Yard, collect coal at Qaya, then take the lab’s glass and chemicals.',[15,13,14]],['Power supply','Collect batteries and wire at the relay, then recover electronics, copper and spare parts.',[20,11,18]],['Pantry and clinic','Make a southwest circuit for sealed water, chemicals, food and grain.',[6,3,19]]],([t,p,ids])=>`<section class="panel stack"><h3>${t}</h3><p class="minor small">${p}</p><div class="path">${ids.map(v=>`<button class="link" onclick="viewSite(${v-1})">${pad(v)} ${H[v-1].name}</button>`).join(ico('arrow'))}</div></section>`)}</div>
 <div class="barhead"><h2>All resource sites</h2>${tag(resetTime)}</div>
 ${table(['Site','Landmark','Main yield','Also guaranteed'],H.map((x,j)=>[link(pad(x.index)+' '+x.name,'viewSite('+j+')','arrowr'),x.landmark,mini(x.base),mini(x.extra)]))}
 ${head('Salvage away from sites')}<div class="notice">Press E to search a marked object. Carry a tool kit in the bag or hotbar to receive the listed bonus. The kit stays in the inventory. Renewable sources follow the same 05:00 schedule as the sites.</div>
 <div style="height:14px"></div>${table(['Source','Collect','Kit bonus','Reset'],DB.interactions.map(x=>[`<b>${x.name}</b><p class="small minor">${x.where}</p>`,mini(x.yields),K(x.bonus).length?mini(x.bonus):'—',x.hours?'Every 3rd day':x.id==='start'?'On Prestige':'Per use']))}
 ${head('Twelve kinds of loot container',tag('188 field caches'))}<p class="minor">Each field cache holds fixed supplies and one random bonus. A full bag can leave part of the bundle inside. Return before the next reset to collect the rest. Emptying a cache can also yield ammo.</p><div style="height:14px"></div>
 ${table(['Container','Fixed contents','One random bonus'],V(DB.containers).map(x=>[itemrow(x.id,I[x.id].worldCopies+' in the field'),mini(x.guaranteed),mini(x.pickOne)]))}
 ${head('Collection timing')}<div class="duo"><div class="panel stack"><h3>Loose supplies</h3><p>The map has 433 loose pickups with pale markers. Gold markers identify the 188 field caches and disappear once the cache is empty.</p></div><div class="panel stack"><h3>After a time skip</h3><p>Skipping several reset days still yields one fresh bundle per source. Prestige refreshes field loot immediately, including the welcome crate.</p></div></div>`
}
function updateMap(){
 syncPage();
 const matches=x=>!mapQuery||x.base[mapQuery]||x.extra[mapQuery];
 $('siteCount').textContent=H.filter(matches).length+' of 20 sites · Select any number';
 $('pins').innerHTML=mapjoin(H,(x,i)=>`<button class="dot ${selected===i?'active':matches(x)?'':'faint'}" title="${x.name}" aria-label="${x.name}" onclick="selected=${i};updateMap()" style="left:${50+x.x/7.992}%;top:${50-x.z/6.364}%">${pad(i+1)}</button>`)+`<button class="dot base ${selected===-1?'active':''}" style="left:${50-26.75/7.992}%;top:${50+7.65/6.364}%" onclick="selected=-1;updateMap()" aria-label="Haven">H</button>`;
 const x=H[selected];if(!x){$('spot').innerHTML=`<div class="over">Qaya Central</div><h2>Haven</h2><p>The welcome crate sits by the garage at X −26.75, Z −7.65. The sewing basket supplies two more cloth each cycle. Prestige brings the crate back.</p>${mini(DB.interactions[0].yields)}${btn('Plan the starter kit',"preset('starter')")}<a class="link" href="atropia.html#A/0">View Haven on the map ${ico('arrow')}</a>`;return}
 $('spot').innerHTML=`<div class="spread"><div class="over">Site ${pad(x.index)} / ${x.resource}</div>${tag(resetTime,'amber')}</div><div><h2>${x.name}</h2><p class="minor">${x.landmark}</p></div><div class="tight"><div class="over">Main yield</div>${mini(x.base)}</div><div class="tight"><div class="over">Local supplies</div>${mini(x.extra)}</div><span class="mono minor">X ${x.x} &nbsp; Z ${x.z} · Entry ${x.approach}</span><div class="flex wrap">${link('Site model',"viewArt('"+x.model+"')",'cube')}${link('Cargo',"viewArt('"+x.cargo+"')",'cube')}</div><a class="link" href="atropia.html#A/${siteCameras[selected]}">View site in 3D ${ico('arrow')}</a>`
}

function stations(){
 return `<details class="station-help">
 <summary>Build order and station services</summary>
 <p>The four phases group recipes by the stations they use. Players can make an item as soon as they have the supplies and the right station. ${link('See hand recipes',"goBook('','hands')")}</p>
 <div class="panel stack"><h3>Build order</h3><p>Start by hand with a workbench or galley. Use the bench for specialist stations. Before the assembly bay, secure a furnace and electronics lab. Direct salvage can replace individual crafted inputs.</p>${flow([['bench','Built by hand'],['electronics_bench','Make a regulator'],['regulator','One per bay'],['upgrade_bench','Unlock mobility']])}</div>
 ${head('Working at Haven')}<div class="duo"><article class="panel stack"><h3>Installation</h3><p>Carry the finished station to its marked spot and press E. Press E again to work at its screen. Each station lists its own recipes alongside hand recipes.</p></article><article class="panel stack"><h3>Craft time</h3><p>Hand recipes finish immediately. Timed jobs run one at a time. Stay within 2.5 metres of the station until the job finishes. Moving away cancels the job and keeps the materials.</p></article></div>
 ${head('Service actions')}<div class="panel stack"><p><b>Storage.</b> Press E at the garage chute to sort eligible supplies from the bag. The hotbar stays intact. Crafting uses bag items first, then the hotbar, then nearby shelves. Garage and bedroom chests stay separate.</p><p><b>Water.</b> Use a tap with an empty bottle or visit the rain collector in the washroom. It stores four charges and collects one every six game hours. Each filter provides six clean fills.</p><p><b>Power.</b> The charging dock fills an equipped jetpack in one game hour. Its battery also recovers during movement.</p><p><b>Dispatch.</b> Use the Comms terminal with a keycard to locate a stocked cache. The Dispatch board in the armory trades one sealed item for a supply case with two cloth and one water.</p><p><b>Growing.</b> Plant a sprout pod in the garden. Return after 24 game hours for two fruit.</p></div></details>`;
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
 let n=s.base?.[k]||s.extra?.[k]||s.yields?.[k]||0,bonus=s.bonus?.[k]||0;return `<button onclick="showSource('${s.id}')">${s.index?pad(s.index)+' · ':''}${s.name} ×${n||bonus}${bonus?(n?' + '+bonus+' with kit':' with kit'):''}</button>`});
 const rr=r?`<div class="panel stack"><div class="spread"><h3>${r.mode==='exchange'?'Supply exchange':'Recipe'} &nbsp; ×${r.count}</h3>${tag(r.seconds?r.seconds+' s':'Instant','amber')}</div><div class="spread"><span class="minor small">Made at</span>${r.station==='hands'?'<b>By hand</b>':link(S[r.station].name,"inspect('"+r.station+"')",'arrowr')}</div>${mini(r.inputs)}<div class="spread wrap"><div class="qty"><button onclick="changeQty(-1)" aria-label="Decrease batches">−</button><span id="detailQ">1</span><button onclick="changeQty(1)" aria-label="Increase batches">+</button></div>${btn('Add to plan',"addItem('"+k+"')",'','plus')}</div><small id="batchHint">One batch yields ${r.count}.</small></div>`:`<div class="notice">Collection only. Use a listed source to obtain this item.</div>`;
 const pre='Use';
 const place=installRooms[k]?'<p>Press E at the marked spot to install.</p>'+tag(installRooms[k],'gray'):x.shelf?tag('Shelf · '+x.shelf,'gray'):'';
 const limit=x.armorPercent?'<small>Five equipped pieces contribute up to 70% total protection.</small>':'';
 openModal(`<div class="duo detail"><section class="stack">${viewer(x.art)}
 <div><div class="over">${x.group.toLowerCase().replace(/s$/,'')===x.kind.toLowerCase()?x.group:x.group+' · '+x.kind}</div><h2>${x.name}</h2><div class="flex wrap">${tag('Stack '+x.stack,'gray')}${tag(x.rarity||'Uncommon','gray')}${x.slot?tag(x.slot,'amber'):''}${x.armorPercent?tag(x.armorPercent+'% protection','amber'):''}</div></div>
 <div class="tight"><div class="over">${pre}</div><p>${esc(x.purpose)}</p>${limit}${place}</div>
 ${x.group==='Quartermaster'?`<a class="link" href="models.html#quartermaster/${x.tier}">Try the full armor set ${ico('arrow')}</a>`:''}
 ${x.altArt?link('Inspect original pickup',"viewArt('"+x.altArt+"')",'cube'):''}${artInfo(x.art)}</section>
 <section class="stack">${rr}
 ${S[k]?btn(k==='dispatch_board'?'Browse the exchange':'Browse '+S[k].outputs.length+' station recipes',"goBook('','"+k+"')",'outline'):''}
 ${world?`<div class="panel stack"><h3>Where to find it</h3>${sourceList?'<div class="detailsources">'+sourceList+'</div>':''}${x.caches.length?`<div class="tight"><small>World containers</small>${mapjoin(x.caches,id=>pick(id,DB.containers[id].guaranteed[k]?'Guaranteed ×'+DB.containers[id].guaranteed[k]:'Possible bonus ×'+DB.containers[id].pickOne[k]))}</div>`:''}</div>`:''}
 ${DB.containers[k]?`<div class="panel stack"><h3>World loot</h3><small>Always</small>${mini(DB.containers[k].guaranteed)}<small>One random bonus</small>${mini(DB.containers[k].pickOne)}<small>Crafted copies are for display. Store personal items in the garage or bedroom chest.</small></div>`:''}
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
function preset(name){planner=({starter:{bench:1,bandage:1,tool_kit:1},power:{ion_cell:1},armor:{t07_helmet:1,t07_armor:1,t07_legs:1,t07_boots:1,t07_bag:1},trek:{bedroll:1,headlamp:1,water:3,ration:2,bandage:2},jet:{jetpack:1}})[name];withFacilities=false;go('plan',{scroll:page!=='plan'})}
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
    visits.push({id:best.id,name:best.name,runs,reset:resetTime,take});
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
 <div class="panel stack"><h3>Suggested collection stops</h3><small>These stops cover the supply list using guaranteed drops. Quantities show what to keep. Repeated visits need another object or the next 05:00 reset on days 3, 6, 9 and so on. Stops are grouped by yield. Check the map for travel paths.</small><div class="tight">${mapjoin(supplyRun(gather),v=>`<button class="pick compact" onclick="showSource('${v.id}')"><div class="grown"><strong>${v.name} ×${v.runs}</strong><small>${E(v.take).map(([k,n])=>I[k].name+' ×'+n).join(' · ')}</small></div>${ico('arrowr')}</button>`)}</div></div>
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
renderTool();
follow();
