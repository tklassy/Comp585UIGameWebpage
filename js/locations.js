'use strict';
const $=id=>document.getElementById(id);
const viewer=document.createElement('iframe');
viewer.title='Atropia and Torbia interactive 3D maps';viewer.allowFullscreen=true;
const details={
 A:{name:'Atropia',places:[0,4,5,11],title:'Qaya Pass',intro:'Four road crossings and a rail viaduct connect the plateau at Qaya Pass to the coastal lowlands.',desc:'The railway crosses the gorge west of Yeni Bazaar. Beyond the market district, the plateau slopes down toward the tank yards and docks at Sahil.'},
 T:{name:'Torbia',places:[0,5,9,11],title:'San Isidro Basin',intro:'Four river crossings connect the northern terraces, the island airfield and the freight towns to the south.',desc:'The river divides the basin around Isla Verde. The port, the industrial district and the residential streets of Santa Rita follow its banks.'}
};
function destination(){
 const [,region,n]=location.hash.match(/^#(A|T)(?:\/(\d+))?$/)||[];
 return {region:region||'A',index:regions[region||'A'].views[n]?Number(n):2};
}
let selected,initialized=false;
function describe(region){
 if(selected===region)return;
 selected=region;
 const d=details[region],r=regions[region],other=region==='A'?'T':'A';
 $('pageTitle').textContent=d.name;$('intro').textContent=d.intro;
 document.title='COMP 585 UI Game | '+d.name;
 $('regionTitle').textContent=d.title;$('regionText').textContent=d.desc;
 $('facts').innerHTML=[['Buildings',r.stats.buildings],['Floors',r.stats.floors],['Crates',r.stats.crates],['Views',r.views.length]].map(([label,count])=>`<div><dt>${label}</dt><dd>${count}</dd></div>`).join('');
 $('other').href='#'+other;$('other').textContent='Explore '+details[other].name+' →';
 $('places').replaceChildren();
 for(const index of d.places){
  const v=r.views[index],b=document.createElement('button'),img='images/locations/'+region+index+'.webp';
  b.className='spot';
  b.innerHTML=`<span class="frame"><img loading="lazy" src="${window.embeddedImages?.[img]||img}" alt=""></span>
   <span class="inner"><span class="title">${v.name}</span><span>${v.desc}</span><span class="action">View on map <span aria-hidden="true">→</span></span></span>`;
  b.onclick=()=>go({region,index});$('places').append(b);
 }
}
function go({region,index},scroll=true){
 describe(region);viewer.contentWindow.postMessage({type:'map585',region,index},'*');
 if(scroll)$('mapframe').scrollIntoView({block:'start'});
}
window.addEventListener('message',e=>{
 if(e.source!==viewer.contentWindow)return;
 const {type,region,index}=e.data||{};
 if(type==='map585-expand'){$('mapframe').classList.toggle('expanded');return}
 if(!['map585-ready','map585-focus'].includes(type)||!['A','T'].includes(region)||!regions[region].views[index])return;
 if(!initialized){
  initialized=true;const initial=destination();
  if(region!==initial.region||index!==initial.index){go(initial,false);return}
 }
 describe(region);
 try{history.replaceState(null,'','#'+region+(index===2?'':'/'+index))}catch{}
});
window.addEventListener('hashchange',()=>go(destination()));
window.addEventListener('keydown',e=>{if(e.key==='Escape')$('mapframe').classList.remove('expanded')});
describe(destination().region);
if(window.widgets)viewer.srcdoc=window.widgets.regions;else viewer.src='models/regions.html';
$('mapframe').append(viewer);
