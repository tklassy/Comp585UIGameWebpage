(()=>{
 'use strict';
 const items={"bandage":{"name":"Bandage","model":"BandageRoll","inputs":{"cloth":2}},"medkit":{"name":"Medkit","model":"AidPouch","inputs":{"cloth":3,"chemicals":2}},"light_armor_vest":{"name":"Light armor vest","model":"Foundry_ArmorPickup","inputs":{"cloth":4,"scrap":3}},"bench":{"name":"Workbench","model":"Foundry_bench","outputs":81},"forge":{"name":"Recovery furnace","model":"Foundry_forge","outputs":4},"recycler":{"name":"Salvage recycler","model":"Foundry_recycler","outputs":3},"sewing_bench":{"name":"Sewing station","model":"Foundry_sewing_bench","outputs":46},"kitchen":{"name":"Camp galley","model":"Foundry_kitchen","outputs":13},"infirmary":{"name":"Medical station","model":"Foundry_infirmary","outputs":5},"electronics_bench":{"name":"Electronics lab","model":"Foundry_electronics_bench","outputs":34},"upgrade_bench":{"name":"Assembly bay","model":"UpgradeBench","outputs":17},"dispatch_board":{"name":"Dispatch board","model":"DispatchBoard","outputs":1},"cloth":{"name":"Cloth","model":"ClothBundle"},"chemicals":{"name":"Chemicals","model":"Foundry_chemicals"},"scrap":{"name":"Scrap metal","model":"ScrapBundle"}};
 const $=id=>document.getElementById(id);
 const image=k=>{const src='images/systems/'+k+'.png';return window.embeddedImages?.[src]||src};
 const model=k=>'models.html#view/crafting/'+items[k].model;
 const picked=(section,b)=>{for(const child of section.querySelectorAll('button'))child.setAttribute('aria-pressed',String(b===child))};
 const effects={bandage:'Restores up to 20 HP.',medkit:'Restores up to 75 HP.',light_armor_vest:'Reduces incoming damage by 15% while equipped.'};
 function sample(key){
  const part=(k,n)=>`<a href="${model(k)}" title="Inspect ${items[k].name} in 3D"><img src="${image(k)}" alt=""><span>${n} × ${items[k].name}</span></a>`;
  $('formula').innerHTML=`<div class="steps">${Object.entries(items[key].inputs).map(([k,n])=>part(k,n)).join('<b>+</b>')}<b>→</b>${part(key,1)}</div><p>${effects[key]}</p>`;
 }
 $('recipe-picks').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  picked($('recipe-picks'),b);sample(b.dataset.recipe);
 };
 sample('bandage');
 const notes={
  bench:'Tools and specialist stations',forge:'Steel, glass and composites',recycler:'Recovered components',sewing_bench:'Clothing, armor and packs',kitchen:'Meals and drinks',infirmary:'Field care and recovery',electronics_bench:'Power and control systems',upgrade_bench:'Mobility and large equipment',dispatch_board:'Supply exchange'
 };
 $('stations').innerHTML=Object.entries(notes).map(([id,note])=>{
  const it=items[id];
  return `<div class="station"><a class="station-pic" href="${model(id)}"><img src="${image(id)}" alt="Inspect ${it.name} in 3D"></a><div><h5><a href="#crafting/item/${id}">${it.name}</a></h5><p>${note}</p><div class="station-actions"><a href="${model(id)}">3D view</a><a href="#crafting/station/${id}">${id==='dispatch_board'?'1 exchange':it.outputs+' recipes'}</a></div></div></div>`;
 }).join('');
 function speeds(multiplier){
  $('speed-bars').innerHTML=[['Crouch',2],['Walk',2.5],['Run',6],['Sprint',8]].map(([name,s])=>`<div><span>${name}</span><i><span style="width:${s*multiplier/12*100}%"></span></i><strong>${s*multiplier} m/s</strong></div>`).join('');
 }
 $('speed-picks').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  picked($('speed-picks'),b);speeds(Number(b.dataset.speed));
 };
 speeds(1);
 const progression=[
  ['Headquarters','The garage, stash, rest quarters and dispatch desk are available on arrival.'],
  ['Rain tanks','The filter connects to the rain tanks. Resting or using the terminal refills water.'],
  ['Greenhouse','The greenhouse supplies the kitchen. Resting or using the terminal restores food.'],
  ['Solar array','The solar array powers the charging dock. Resting or using the terminal recharges an equipped Kestrel.'],
  ['Clinic','The clinic restores health and stamina through the terminal without advancing the clock.']
 ];
 const benefits=['Home services','Water','Food','Jetpack charge','Health and stamina'];
 $('tier-picks').innerHTML=progression.map(([name],i)=>`<button><small>Tier ${i+1}</small>${name}</button>`).join('');
 const showTier=i=>{
  picked($('tier-picks'),$('tier-picks').children[i]);
  $('service').innerHTML=`<p>${progression[i][1]}</p><div class="benefits">${benefits.slice(0,i+1).map(label=>'<span>✓ '+label+'</span>').join('')}</div>`;
 };
 for(const [i,b] of [...$('tier-picks').children].entries())b.onclick=()=>showTier(i);
 showTier(0);

 // The field guide uses chest coordinates in metres, with north at the top.
 const radioTiers=[
  {"n":1,"key":"01","site":"High Water","number":16,"name":"Receiver chassis","x":-43.9,"z":129.85,"view":107},
  {"n":2,"key":"02","site":"Qaya Coal","number":13,"name":"Power cell","x":-196.45,"z":265.9,"view":104},
  {"n":3,"key":"03","site":"Cedar Mill","number":1,"name":"Tuning dial","x":-336.35,"z":-125.3,"view":94},
  {"n":4,"key":"04","site":"Atlas Radio","number":4,"name":"Frequency crystal","x":-177.1,"z":-262.35,"view":96},
  {"n":5,"key":"05","site":"Canal Hospital","number":6,"name":"Speaker module","x":-122.45,"z":-101.9,"view":6},
  {"n":6,"key":"06","site":"Bazaar Plaza","number":11,"name":"Filter board","x":185.5,"z":70.65,"view":102},
  {"n":7,"key":"07","site":"Copper House","number":18,"name":"Copper coil","x":11.45,"z":266.9,"view":109},
  {"n":8,"key":"08","site":"Caspian Motel","number":9,"name":"Signal meter","x":306.75,"z":223.7,"view":100},
  {"n":9,"key":"09","site":"Cypress Salvage","number":10,"name":"Antenna mast","x":306.75,"z":133.7,"view":101},
  {"n":10,"key":"10","site":"Relay Centre","number":20,"name":"Relay decoder","x":143.95,"z":-79.7,"view":111}
 ];
 const parts=$('radio-parts'),pins=$('radio-pins');
 const stepBack=$('radio-prev'),stepForward=$('radio-next');
 let currentTier=0;
 function showRadio(index){
  currentTier=Math.max(0,Math.min(index,radioTiers.length-1));
  const tier=radioTiers[currentTier],last=currentTier===radioTiers.length-1;
  const unit=$('radio-unit');
  unit.src=image('radio/unit-'+tier.key);
  unit.alt='Assembled Haven radio at tier '+tier.n;
  $('radio-tier').textContent='Tier '+tier.key+' of 10';
  $('radio-part').textContent=tier.name;
  $('radio-status').textContent=last?'Signal restored. Game won.':'Next up · '+radioTiers[currentTier+1].name;
  $('radio-site').textContent='Chest '+tier.key+' · Site '+String(tier.number).padStart(2,'0');
  $('radio-location').textContent=tier.site+' ↗';
  $('radio-location').href='atropia.html#A/'+tier.view;
  $('radio-contents').textContent=tier.name;
  $('radio-coords').textContent='X '+tier.x.toFixed(2)+' · Z '+tier.z.toFixed(2)+' m';
  stepBack.disabled=currentTier===0;
  stepForward.disabled=last;
  picked(parts,parts.children[currentTier]);
  picked(pins,pins.children[currentTier]);
 }
 radioTiers.forEach((tier,index)=>{
  const button=document.createElement('button'),pin=document.createElement('button');
  const icon=new Image();
  icon.alt='';icon.loading='lazy';icon.src=image('radio/part-'+tier.key);
  button.append(icon,tier.key);
  pin.textContent=tier.key;
  pin.style.left=(tier.x+399.6)/799.2*100+'%';
  pin.style.top=(318.2-tier.z)/636.4*100+'%';
  for(const control of [button,pin]){
   control.title='Tier '+tier.key+' · '+tier.name+' · '+tier.site;
   control.setAttribute('aria-label',control.title);
   control.onclick=()=>showRadio(index);
  }
  parts.append(button);pins.append(pin);
 });
 stepBack.onclick=()=>showRadio(currentTier-1);
 stepForward.onclick=()=>showRadio(currentTier+1);
 $('radio-upgrades').addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  showRadio(currentTier+(e.key==='ArrowLeft'?-1:1));
  const group=e.target.closest('#radio-parts,#radio-pins');
  if(group)group.children[currentTier].focus();
 });
 showRadio(0);
})();
