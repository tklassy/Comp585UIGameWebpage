const $=id=>document.getElementById(id);
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const target=(group,id)=>'#view/'+group.slug+'/'+encodeURIComponent(id||group.hero);
const imageSource=path=>window.embeddedImages?.[path]||path;
const openText=label=>`<span class="action">${label} <span aria-hidden="true">→</span></span>`;
const mapGroups=[
 {slug:'A',title:'Atropia',region:'Qaya Pass',desc:'Explore the markets, hillside neighborhoods and waterfront industries of Qaya Pass.'},
 {slug:'T',title:'Torbia',region:'San Isidro Basin',desc:'Follow the river past the island airfield and into the freight towns of San Isidro Basin.'}
];
const titles={game:'Game models',field:'World models',maps:'Maps'};
const libraryName=$('pageTitle').textContent,libraryIntro=$('intro').textContent;
const clean=s=>s.toLowerCase().replace(/[^\p{L}\d]/gu,'');
let returnY=0;
function showLibrary(){
 const raw=$('query').value.trim(),terms=raw.split(/\s+/).map(clean).filter(Boolean);
 const search=terms.length>0;
 const matches=str=>terms.every(t=>clean(str).includes(t));
 const opened=new Set([...document.querySelectorAll('details[open]')].map(d=>d.parentElement.id));
 let found=0,places=0,markup='';
 for(const [section,title] of Object.entries(titles)){
  let cards='';
  if(section==='maps'){
   for(const m of mapGroups){
    if(!matches([m.title,m.region,'map'].join(' ')))continue;
    places++;
    cards+=`<article class="collection" style="--tint:${m.slug==='T'?'#d6e8e5':'#eadcc4'}">
      <a class="viewer-link" href="atropia.html#${m.slug}">
       <div class="preview map"><img loading="lazy" src="${imageSource('images/locations/'+m.slug+'2.webp')}" alt="${m.region} in 3D"></div>
       <div class="collection-body"><h3>${m.title}</h3><span class="amount">${m.region} · 33 destinations</span>
       <p>${m.desc}</p>${openText('View map')}</div>
      </a></article>`;
   }
  }
  for(const g of collections.filter(g=>g.section===section)){
   const items=g.items.filter(r=>matches([r.name,r.id,r.category,r.tags,g.title,g.short].join(' ')));
   if(!items.length)continue;
   found+=items.length;
   const rows=new Map();
   for(const item of items){
    if(!rows.has(item.category))rows.set(item.category,[]);
    rows.get(item.category).push(item);
   }
   const label=items.length===1?'1 model':items.length+' models';
   const summary=search?label+' found':'Browse '+label;
   const preview=search?items[0].id:g.hero;
   const groups=[...rows].map(([category,models])=>`<div class="set"><h4>${escapeHTML(category)}</h4>${models.map(x=>`<a href="${target(g,x.id)}">${escapeHTML(x.name)}</a>`).join('')}</div>`).join('');
   cards+=`<article class="collection" id="${g.slug}" style="--tint:${g.color}">
    <a class="viewer-link" href="${target(g,preview)}">
     <div class="preview"><img ${g.slug==='people'?'':'loading="lazy"'} src="${imageSource('images/library/'+g.slug+'.webp')}" alt="${escapeHTML(g.items.find(a=>a.id===g.hero).name)}"></div>
     <div class="collection-body"><h3>${escapeHTML(g.title)}</h3><span class="amount">${label}${rows.size>1?' · '+rows.size+' categories':''}</span>
     <p>${escapeHTML(g.desc)}</p>${openText('View in 3D')}</div>
    </a>${g.items.length===1?'':`<details class="inventory" ${search||(!showLibrary.searched&&opened.has(g.slug))?'open':''}><summary>${summary}</summary><div class="sets">${groups}</div></details>`}
   </article>`;
  }
  if(cards)markup+=`<section class="collections" id="${section}"><h2>${title}</h2>${cards}</section>`;
 }
 showLibrary.searched=search;
 $('groups').innerHTML=markup;
 $('library').classList.toggle('searching',search);
 $('clear').hidden=!raw;$('matches').hidden=!search;
 $('matches').textContent=found||places?`${found} ${found===1?'model':'models'}${places?' and '+places+(places===1?' map':' maps'):''} found`:'No matches. Try another name or clear the search.';
 for(const a of document.querySelectorAll('.jumps a'))a.hidden=!$(a.hash.slice(1));
}
$('query').oninput=showLibrary;
$('query').onkeydown=e=>{if(e.key==='Enter')document.querySelector('#groups .viewer-link')?.click()};
$('clear').onclick=()=>{$('query').value='';showLibrary();$('query').focus()};
$('groups').addEventListener('click',e=>{if(e.target.closest('a'))returnY=scrollY});
showLibrary();
