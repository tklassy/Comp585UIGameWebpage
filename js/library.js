const $=id=>document.getElementById(id);
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const target=(group,id)=>'#view/'+group.slug+'/'+encodeURIComponent(id||group.hero);
const imageSource=path=>window.embeddedImages?.[path]||path;
const openText=label=>`<span class="action">${label} <span aria-hidden="true">→</span></span>`;
const mapGroups=[
 {slug:'A',title:'Atropia',region:'Qaya Pass',count:135,desc:'Explore Compact V3 from Haven at Qaya Central to the coastal ports. Visit 20 resource sites or follow either train route.'},
 {slug:'T',title:'Torbia',region:'San Isidro Basin',count:33,desc:'Follow the river past the island airfield and into the freight towns of San Isidro Basin.'}
];
const libraryName=$('pageTitle').textContent,libraryIntro=$('intro').textContent;
const clean=s=>s.toLowerCase().replace(/[^\p{L}\d]/gu,'');
const byModel=new Map(collections.flatMap(g=>g.items.map(x=>[x.id,g])));
const byType=new Map(collections.map(g=>[g.slug,g]));
const typeFilter=$('type-filter'),packageFilter=$('package-filter');
const labelFor=(n,word)=>n+' '+word+(n===1?'':'s');
const sourceName=x=>packages[x.package];
const shortSource=x=>sourceName(x).replace(/^COMP585-/,'').replace('Catalog-2','Catalog 2').replace('HavenHeights','Haven Heights').replace('Humvee-Cabin','Humvee Cabin').replace('WinterKit','Winter Kit').replace('Atropia-Compact-V3','Atropia Compact V3');
function terms(q){return q.trim().split(/\s+/).map(clean).filter(Boolean)}
function match(entry,words){
 if(!words.length)return true;
 const g=byModel.get(entry.id);
 const text=clean([entry.name,entry.category,entry.variant,entry.id.replace(/^(Torbia|Atropia|Props|Attachments|Units|Resources|Buildings)__/,''),
  entry.tags,sourceName(entry)+'.unitypackage',shortSource(entry),g.title,g.short,g.tags].join(' '));
 return words.every(t=>text.includes(t));
}
for(const g of collections)typeFilter.add(new Option(g.title,g.slug));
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
 let count=0,markup='',maps='';
 for(const g of collections){
  if(type&&g.slug!==type)continue;
  const items=g.items.filter(r=>(!pkg||pkg===r.package)&&match(r,query));
  if(!items.length)continue;
  count+=items.length;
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
     <div class="preview"><img ${g.slug==='houses'?'':'loading="lazy"'} src="${imageSource('images/library/'+g.image+'.webp')}" alt="${escapeHTML(g.title)}"></div>
     <div class="collection-body"><h3>${escapeHTML(g.title)}</h3>
      <span class="amount">${label} · ${packageCount===1?sourceName(items[0]):packageCount+' source packages'}</span>
      <p>${escapeHTML(g.desc)}</p>${openText('View in 3D')}</div>
    </a><details class="inventory" ${filtering||expanded.has(g.slug)?'open':''}>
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
 $('matches').textContent=count?labelFor(count,'model')+' found'+(pkg?' in '+packages[pkg]:''):maps?'Matching maps':'No matching models. Try another search or clear the filters.';
 document.querySelector('.maps-link').hidden=filtering;
}
function updateFilters(){
 if(location.hash==='#atropia-v3')history.replaceState(null,'','#library');
 showLibrary();
}
$('query').oninput=typeFilter.onchange=packageFilter.onchange=updateFilters;
$('query').onkeydown=e=>{if(e.key==='Enter')document.querySelector('#groups .viewer-link')?.click()};
function clearFilters(){typeFilter.value=packageFilter.value=$('query').value='';updateFilters()}
$('clear').onclick=()=>{clearFilters();$('query').focus()};
$('groups').addEventListener('click',e=>{if(e.target.closest('a'))returnY=scrollY});
showLibrary();
