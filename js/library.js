const $=id=>document.getElementById(id);
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const target=(group,id)=>group.slug==='armor-sets'?'#quartermaster/'+(id||4):'#view/'+group.slug+'/'+encodeURIComponent(id||group.hero);
const imageSource=path=>window.embeddedImages?.[path]||path;
const openText=label=>`<span class="action">${label} <span aria-hidden="true">→</span></span>`;
const mapGroups=[
 {slug:'A',title:'Atropia',region:'Qaya Pass',count:135,desc:'Explore the playable region around Haven. Find 20 resource sites, ten radio parts and two rail routes.'},
 {slug:'T',title:'Torbia',region:'San Isidro Basin',count:33,desc:'Torbia is a map study in the model library. Follow the river from the island airfield to the freight towns of San Isidro Basin.'}
];
// The catalog includes source models beyond the equipment and vehicles in the playable scenes.
const collectionNotes={
 vehicles:'The player can drive the Humvee. The collection also includes parked vehicles, rail cars, aircraft and ships.',
 weapons:'The collection includes 25 models. In Atropia, Locator.exe lists the 21 weapons available to the player.',
 wearables:'Compare seven Quartermaster outfits with other helmets, bags, mobility gear and winter clothing. The game assigns protection to 53 wearable items.'
};
for(const group of collections)if(collectionNotes[group.slug])group.desc=collectionNotes[group.slug];
const libraryName=$('pageTitle').textContent,libraryIntro=$('intro').textContent;
const clean=s=>s.toLowerCase().replace(/[^\p{L}\d]/gu,'');
const byModel=new Map(collections.flatMap(g=>g.items.map(x=>[x.id,g])));
// The library counts each model once. The two extra views reuse those assets.
// Atropia and Wasteland rate helmet, chest, legs, boots and bag in this order.
const armorSets={slug:'armor-sets',title:'Armor Sets',short:'Armor Sets',items:[
 {name:'Rivet',theme:'Scrapyard salvager',tier:1,ratings:[2, 10, 1, 1, 0.5]},
 {name:'Briar',theme:'Woodland scout',tier:2,ratings:[3, 16, 2, 1.5, 1]},
 {name:'Kiln',theme:'Fire & rescue',tier:3,ratings:[4, 22, 3, 2, 1.5]},
 {name:'Sounder',theme:'Harbor salvage',tier:4,ratings:[5, 28, 4, 2.5, 2]},
 {name:'Drift',theme:'Alpine medic',tier:5,ratings:[6, 34, 5, 3, 2.5]},
 {name:'Bastion',theme:'Heavy response',tier:6,ratings:[7, 40, 6, 4, 3]},
 {name:'Zenith',theme:'Experimental exosuit',tier:7,ratings:[8, 46, 7, 5, 4]}
]};
const totalProtection=ratings=>Math.min(70,ratings.reduce((sum,value)=>sum+value,0));
for(const set of armorSets.items)set.dr=totalProtection(set.ratings);
const craftingOrder=['Workstations','Core materials','Components','Pantry','Food & water','Medical','Field gear','Equipment','Quartermaster','Lighting','Survey','Storage','Haven','Transport','Resource nodes','Resource cargo','Natural sources','Legacy pickups','Winter'];
const crafting={slug:'crafting',title:'Crafting',short:'Crafting',hero:'Foundry_bench',image:'crafting',color:'#efdcc1',
 desc:'Inspect workstations, materials, components and finished items. Each model links to its recipe or collection site in the crafting system.',
 items:collections.flatMap(g=>g.items.filter(i=>i.foundry).map(i=>({
  ...i,category:i.foundry.group,variant:'',name:i.foundry.group==='Legacy pickups'?i.name:i.foundry.name
 }))).sort((a,b)=>craftingOrder.indexOf(a.category)-craftingOrder.indexOf(b.category)||(a.id==='Foundry_bench'?-1:b.id==='Foundry_bench'?1:0))};
const libraryGroups=collections.flatMap(g=>g.slug==='wearables'?[g,armorSets]:g.slug==='tools'?[g,crafting]:[g]);
const byType=new Map(libraryGroups.map(g=>[g.slug,g]));
function findArmor(words){
 return armorSets.items.filter(s=>{
  const text=clean([s.name,s.theme,'tier '+s.tier,'tier 0'+s.tier,s.dr+' percent','Quartermaster armor sets outfits'].join(' '));
  return words.every(w=>text.includes(w));
 });
}
function armorCard(entries,filtering){
 const chosen=entries.find(x=>x.tier===4)||entries[0];
 const setLinks=entries.map(x=>`<a class="set-link" href="#quartermaster/${x.tier}"><b>Tier ${x.tier} · ${x.name}</b><span>${escapeHTML(x.theme)}</span><small>${x.dr}% full outfit</small></a>`).join('');
 return `<article class="collection" id="armor-sets" style="--tint:#dae5ee">
   <a class="viewer-link" href="#quartermaster/${chosen.tier}">
    <div class="preview"><img loading="lazy" src="${imageSource('images/library/armor-sets.webp')}" alt="Rivet, Sounder and Zenith armor sets"></div>
    <div class="collection-body"><h3>Armor Sets</h3><span class="amount">7 sets · 35 pieces · COMP585-Quartermaster</span>
     <p>Compare complete outfits from Rivet to Zenith. Swap individual pieces and check damage reduction and material costs.</p>${openText('Preview armor sets')}</div>
   </a>
   <details class="inventory" ${filtering||expanded.has('armor-sets')?'open':''}>
     <summary>Browse ${labelFor(entries.length,'set')}</summary>
     <div class="outfit-list">${setLinks}<a class="all-pieces" href="#armor-pieces">View all 35 individual pieces →</a></div>
   </details>
 </article>`;
}
function relatedViews(g){
 if(g===crafting)return `<div class="craft-actions"><a href="systems.html#crafting">Crafting system</a><a href="systems.html#crafting/book">Recipe book</a><a href="systems.html#crafting/plan">Build planner</a></div>`;
 return '';
}
const typeFilter=$('type-filter'),packageFilter=$('package-filter');
const labelFor=(n,word)=>n+' '+word+(n===1?'':'s');
const sourceName=x=>packages[x.package];
const shortSource=x=>sourceName(x).replace(/^COMP585-/,'').replace('Catalog-2','Catalog 2').replace('HavenHeights','Haven Heights').replace('Humvee-Cabin','Humvee Cabin').replace('WinterKit','Winter Kit').replace('Atropia-Compact-V3','Atropia Compact V3');
function terms(q){return q.trim().split(/\s+/).map(clean).filter(Boolean)}
function match(entry,words){
 if(!words.length)return true;
 const g=byModel.get(entry.id);
 const text=clean([entry.name,entry.category,entry.variant,entry.id.replace(/^(Torbia|Atropia|Props|Attachments|Units|Resources|Buildings)__/,''),
  entry.tags,entry.foundry?.name,entry.foundry?.item,entry.foundry?.group,entry.foundry?'foundry crafting':'',sourceName(entry)+'.unitypackage',shortSource(entry),g.title,g.short,g.tags].join(' '));
 return words.every(t=>text.includes(t));
}
for(const g of libraryGroups)typeFilter.add(new Option(g.title,g.slug));
for(const [id,name] of Object.entries(packages).sort((a,b)=>a[1].localeCompare(b[1])))packageFilter.add(new Option(name,id));
let returnY=0;
const expanded=new Set();
function indexSection(g,category,entries){
 const sets=new Map();
 for(const item of entries){
  const key=item.variant?item.name:item.id;
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(item);
 }
 const links=[...sets.values()].map(list=>{
  const first=list[0];
  if(!first.variant)return `<a href="${target(g,first.id)}" title="${sourceName(first)}.unitypackage"><span>${escapeHTML(first.name)}</span><small>${sourceName(first)}</small></a>`;
  return `<div class="family"><strong>${escapeHTML(first.name)}</strong><small>${sourceName(first)}</small>
     <div class="variants">${list.map(v=>`<a href="${target(g,v.id)}" aria-label="${escapeHTML(v.name+' · '+v.variant)}" title="${sourceName(v)}.unitypackage">${escapeHTML(v.variant)}</a>`).join('')}</div></div>`;
 }).join('');
 return `<div class="set"><h4>${escapeHTML(category)} <small>${entries.length}</small></h4><div class="index-links">${links}</div></div>`;
}
function showLibrary(){
 const query=terms($('query').value),type=typeFilter.value,pkg=packageFilter.value;
 const search=!!(query.length||pkg),filtering=!!(search||type);
 const matched=new Set();
 let outfits=0,markup='',maps='';
 const craftSearch=!type&&(pkg==='foundry'||query.some(w=>w==='crafting'||w==='foundry'));
 for(const g of libraryGroups){
  if(type&&g.slug!==type)continue;
  if(craftSearch&&g!==crafting)continue;
  if(g===armorSets){
   if(pkg&&pkg!=='quartermaster')continue;
   const result=findArmor(query);
   outfits=result.length;
   if(outfits)markup+=armorCard(result,filtering);
   continue;
  }
  if(g===crafting&&search&&!type&&!craftSearch)continue;
  const items=g.items.filter(r=>(!pkg||pkg===r.package||pkg==='foundry'&&r.foundry)&&match(r,query));
  if(!items.length)continue;
  for(const item of items)matched.add(item.id);
  const rows=new Map();
  for(const item of items){
   if(!rows.has(item.category))rows.set(item.category,[]);
   rows.get(item.category).push(item);
  }
  const label=labelFor(items.length,'model');
  const summary=search?label+' found':'Browse '+label;
  const hero=items.find(i=>i.id===g.hero)||items[0];
  const groups=[...rows].map(([category,models])=>indexSection(g,category,models)).join('');
  const packageCount=new Set(items.map(x=>x.package)).size;
  markup+=`<article class="collection" id="${g.slug}" style="--tint:${g.color}">
    <a class="viewer-link" href="${target(g,hero.id)}">
     <div class="preview"><img ${g.slug==='houses'?'':'loading="lazy"'} src="${imageSource('images/library/'+g.image+(g===crafting?'.png':'.webp'))}" alt="${escapeHTML(g.title)}"></div>
     <div class="collection-body"><h3>${escapeHTML(g.title)}</h3>
      <span class="amount">${label} · ${g===crafting?'Foundry collection':packageCount===1?sourceName(items[0]):packageCount+' source packages'}</span>
      <p>${escapeHTML(g.desc)}</p>${openText('View in 3D')}</div>
    </a>${relatedViews(g)}
    <details class="inventory" ${filtering||expanded.has(g.slug)?'open':''}>
      <summary>${summary}</summary><div class="sets">${groups}</div></details>
   </article>`;
 }
 if(!type&&!pkg){
  for(const m of mapGroups){
   if(!query.every(t=>clean(m.title+' '+m.region+' maps '+m.desc).includes(t)))continue;
   maps+=`<article class="collection" style="--tint:${m.slug==='T'?'#d6e8e5':'#eadcc4'}">
     <a class="viewer-link" href="atropia.html#${m.slug}">
      <div class="preview map"><img loading="lazy" src="${imageSource('images/locations/'+m.slug+'2.webp'+(m.slug==='A'?'?v=compact3':''))}" alt="${m.region} in 3D"></div>
      <div class="collection-body"><h3>${m.title}</h3><span class="amount">${m.region} · ${m.count} saved views</span>
      <p>${m.desc}</p>${openText('View map')}</div>
     </a></article>`;
  }
 }
 $('groups').innerHTML=(markup?`<section class="collections" id="game"><h2 ${filtering?'hidden':''}>Models by type</h2>${markup}</section>`:'')+
    (maps?`<section class="collections" id="maps"><h2>Maps</h2>${maps}</section>`:'');
 if(!filtering)for(const el of document.querySelectorAll('.inventory'))el.ontoggle=()=>{if(el.isConnected){const id=el.parentElement.id;if(el.open)expanded.add(id);else expanded.delete(id)}};
 $('library').classList.toggle('searching',search);
 $('clear').hidden=!filtering;$('matches').hidden=!filtering;
 const summary=[matched.size?labelFor(matched.size,'model'):'',outfits?labelFor(outfits,'armor set'):''].filter(Boolean).join(' and ');
 $('matches').textContent=summary?summary+' found'+(pkg?' in '+packages[pkg]:''):maps?'Matching maps':'No matching models. Try another search or clear the filters.';
 document.querySelector('.craft-link').hidden=type==='crafting';
 document.querySelector('.maps-link').hidden=filtering;
}
function updateFilters(){
 if(['#atropia-v3','#armor-pieces','#armor-sets','#crafting'].includes(location.hash))history.replaceState(null,'','#library');
 showLibrary();
}
$('query').oninput=typeFilter.onchange=packageFilter.onchange=updateFilters;
$('query').onkeydown=e=>{if(e.key==='Enter')document.querySelector('#groups .viewer-link')?.click()};
function clearFilters(){typeFilter.value=packageFilter.value=$('query').value='';updateFilters()}
$('clear').onclick=()=>{clearFilters();$('query').focus()};
$('groups').addEventListener('click',e=>{if(e.target.closest('a'))returnY=scrollY});
showLibrary();
