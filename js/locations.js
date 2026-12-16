'use strict';
const $ = id => document.getElementById(id);
const viewer = document.createElement('iframe');
viewer.title = 'Atropia and Torbia interactive 3D maps';
viewer.allowFullscreen = true;
const details = {
  A: {
    name: 'Atropia', places: [0, 1, 6, 78, 88, 125], title: 'Qaya Pass',
    intro: $('intro').textContent,
    desc: 'The main line runs from Qaya Yard through Yeni Bazaar to Sahil Camp. The northern branch climbs to Plateau. Four road bridges span the ravines between the towns.'
  },
  T: {
    name: 'Torbia', places: [0, 5, 9, 11], title: 'San Isidro Basin',
    intro: 'This map study shows the northern terraces, island airfield and freight towns. The game’s level selector offers Atropia and Wasteland.',
    desc: 'The river divides the basin around Isla Verde. The port, the industrial district and the residential streets of Santa Rita follow its banks.'
  }
};

function destination() {
  const [, region = 'A', n] = location.hash.match(/^#(A|T)(?:\/(\d+))?$/) || [];
  return {region, index: regions[region].views[n] ? Number(n) : 2};
}
let selected, initialized = false, initial = destination();

function describe(region) {
  if (selected === region) return;
  selected = region;
  const d = details[region], r = regions[region], other = region === 'A' ? 'T' : 'A';
  $('pageTitle').textContent = d.name;
  $('intro').textContent = d.intro;
  document.title = 'COMP 585 UI Game | ' + d.name + (region === 'A' ? ' Compact V3' : '');
  $('edition').hidden = $('field-guide').hidden = $('atropia-story').hidden = region !== 'A';
  $('regionTitle').textContent = d.title;
  $('regionText').textContent = d.desc;
  const facts = [
    ['Buildings', r.stats.buildings], ['Floors', r.stats.floors],
    [region === 'A' ? 'Containers' : 'Crates', r.stats.crates], ['Views', r.views.length]
  ];
  $('facts').innerHTML = facts.map(([label, count]) =>
    `<div><dt>${label}</dt><dd>${count}</dd></div>`).join('');
  $('other').href = '#' + other;
  $('other').textContent = other === 'T' ? 'View the Torbia map study →' : 'Explore Atropia →';
  $('places').replaceChildren();
  for (const index of d.places) {
    const v = r.views[index], b = document.createElement('button');
    const img = `images/locations/${region}${index}.webp${region==="A"?"?v=compact3":""}`;
    b.className = 'spot';
    b.innerHTML = `<span class="frame"><img loading="lazy" src="${window.embeddedImages?.[img] || img}" alt=""></span>
      <span class="inner">
        <span class="title">${v.name.replace(/\s+\/\s+\d+$/, '')}</span>
        <span>${v.desc}</span>
        <span class="action">View on map <span aria-hidden="true">→</span></span>
      </span>`;
    b.onclick = () => go({region, index});
    $('places').append(b);
  }
}

function go({region, index}, scroll = true) {
  describe(region);
  if (initialized) viewer.contentWindow.postMessage({type:'map585', region, index}, '*');
  else initial = {region, index};
  if (scroll) {
    $('mapframe').scrollIntoView({block:'start'});
    viewer.focus({preventScroll:true});
  }
}
window.addEventListener('message', e => {
  if (e.source !== viewer.contentWindow) return;
  const {type, region, index} = e.data || {};
  if (type === 'map585-expand') {
    $('mapframe').classList.toggle('expanded');
    return;
  }
  if (!['map585-ready','map585-focus'].includes(type) || !['A','T'].includes(region) || !regions[region].views[index]) return;
  if (!initialized) {
    initialized = true;
    if (region !== initial.region || index !== initial.index) {
      go(initial, false);
      return;
    }
  }
  describe(region);
  try { history.replaceState(null, '', '#' + region + (index === 2 ? '' : '/' + index)); } catch {}
});
window.addEventListener('hashchange', () => go(destination()));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') $('mapframe').classList.remove('expanded');
});

// Site numbers follow the printed map. The final value is the matching 3D camera.
const sites = [
  ['Cedar Mill', 'Sawmill', 'Wood', 94],
  ['West Forge', 'Construction site', 'Metal', 95],
  ['Oasis Foods', 'Supermarket', 'Food', 77],
  ['Atlas Radio', 'Comms tower', 'Electronics', 96],
  ['Sunset Diner', 'Rest stop', 'Fuel', 97],
  ['Canal Hospital', 'Hospital', 'Water', 6],
  ['Iron Heights', 'Jail', 'Metal', 98],
  ['Saffron Camp', 'Campsite', 'Food', 99],
  ['Caspian Motel', 'Motel', 'Water', 100],
  ['Cypress Salvage', 'Junkyard', 'Wood', 101],
  ['Bazaar Plaza', 'Shopping center', 'Electronics', 102],
  ['Amber Fuel', 'Bunker', 'Fuel', 103],
  ['Qaya Coal', 'Abandoned mine', 'Coal', 104],
  ['Stone Lab', 'Field laboratory', 'Sulfur', 105],
  ['Pine Yard', 'Timber yard', 'Wood', 106],
  ['High Water', 'Water tower', 'Water', 107],
  ['Quay Petro', 'Fuel depot', 'Fuel', 108],
  ['Copper House', 'Foundry', 'Metal', 109],
  ['Grain Bank', 'Grain store', 'Food', 110],
  ['Relay Centre', 'Signal station', 'Electronics', 111]
];
// Order follows the radio console at Haven, independent of the site numbers.
const radioParts = new Map([
  ['High Water', 'Receiver chassis'],
  ['Qaya Coal', 'Power cell'],
  ['Cedar Mill', 'Tuning dial'],
  ['Atlas Radio', 'Frequency crystal'],
  ['Canal Hospital', 'Speaker module'],
  ['Bazaar Plaza', 'Filter board'],
  ['Copper House', 'Copper coil'],
  ['Caspian Motel', 'Signal meter'],
  ['Cypress Salvage', 'Antenna mast'],
  ['Relay Centre', 'Relay decoder']
]);
const filter = $('resource-type');
for (const resource of [...new Set(sites.map(site => site[2]))].sort()) {
  filter.add(new Option(resource, resource));
}
sites.forEach(([name, landmark, resource, index], i) => {
  const id = String(i + 1).padStart(2, '0');
  const item = document.createElement('li');
  item.dataset.resource = resource;
  const part = radioParts.get(name);
  item.innerHTML = `<span class="marker">${id}</span>
    <div class="site-name"><strong>${name}</strong><span>${landmark} · <a href="systems.html#crafting/map/${i+1}" aria-label="See ${resource.toLowerCase()} and other supplies at ${name}">${resource}</a></span>
      ${part ? `<span>Signal chest · ${part}</span>` : ''}</div>
    <div class="site-actions">
      <button aria-label="View ${name} on map">View on map</button>
      <a href="models.html#view/buildings/V3_Works${id}" aria-label="Open ${name} 3D model">3D model</a>
    </div>`;
  item.querySelector('button').onclick = () => go({region:'A', index});
  $('resource-list').append(item);
});
filter.onchange = () => {
  let count = 0;
  for (const item of $('resource-list').children) {
    item.hidden = !!filter.value && item.dataset.resource !== filter.value;
    if (!item.hidden) count++;
  }
  $('site-count').textContent = count + (count === 1 ? ' site' : ' sites');
};
filter.onchange();

// The field sheet stays local, even in the self-contained HTML preview.
const dialog = $('field-dialog'), sheet = $('sheet-large'), viewport = $('sheet-scroll');
const source = $('map-sheet');
const width = Number(source.getAttribute('width')), height = Number(source.getAttribute('height'));
let scale = 1, fit = 1, drag;
function zoomSheet(next, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
  const old = sheet.getBoundingClientRect(), rect = viewport.getBoundingClientRect();
  const fx = (x + rect.left - old.left) / old.width, fy = (y + rect.top - old.top) / old.height;
  scale = Math.max(fit, Math.min(2, next));
  sheet.style.width = width * scale + 'px';
  const resized = sheet.getBoundingClientRect();
  viewport.scrollBy(fx * resized.width + resized.left - rect.left - x, fy * resized.height + resized.top - rect.top - y);
  $('zoom-out').disabled = scale === fit;
  $('zoom-in').disabled = scale === 2;
  viewport.classList.toggle('zoomed', scale > fit);
}
function fitSheet() {
  sheet.style.width = '1px';
  fit = Math.min(1, viewport.clientWidth / width, viewport.clientHeight / height);
  zoomSheet(fit);
}
function openSheet() {
  fitSheet();
  // On narrow screens, open over Haven at a readable size. Fit still shows the entire sheet.
  if (viewport.clientWidth < 720 && viewport.clientHeight > viewport.clientWidth) {
    zoomSheet(viewport.clientHeight / height);
    viewport.scrollLeft = sheet.width * .35 - viewport.clientWidth / 2;
  }
}
$('open-map').onclick = $('preview-map').onclick = () => {
  if (!sheet.hasAttribute('src')) sheet.src = source.src;
  dialog.showModal();
  openSheet();
};
$('close-sheet').onclick = () => dialog.close();
$('zoom-in').onclick = () => zoomSheet(scale * 1.5);
$('zoom-out').onclick = () => zoomSheet(scale / 1.5);
$('fit-sheet').onclick = fitSheet;
$('actual-size').onclick = () => zoomSheet(1);
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
window.addEventListener('resize', () => { if (dialog.open) openSheet(); });
viewport.addEventListener('wheel', e => {
  if (e.ctrlKey || e.deltaY === 0) return;
  e.preventDefault();
  const rect = viewport.getBoundingClientRect();
  zoomSheet(scale * (e.deltaY < 0 ? 1.2 : 1/1.2), e.clientX - rect.left, e.clientY - rect.top);
}, {passive:false});
viewport.ondblclick = e => {
  const rect = viewport.getBoundingClientRect();
  zoomSheet(scale === fit ? 1 : fit, e.clientX - rect.left, e.clientY - rect.top);
};
viewport.onpointerdown = e => {
  if (e.pointerType === 'touch' || e.button !== 0 || scale <= fit) return;
  viewport.setPointerCapture(e.pointerId);
  drag = {x: e.clientX + viewport.scrollLeft, y: e.clientY + viewport.scrollTop};
};
viewport.onpointermove = e => {
  if (drag) viewport.scrollTo(drag.x - e.clientX, drag.y - e.clientY);
};
viewport.onlostpointercapture = () => { drag = null; };

describe(initial.region);
if (window.widgets) viewer.srcdoc = window.widgets.regions;
else viewer.src = `models/regions.html?v=422406276dd1#${initial.region}-${initial.index}`;
$('mapframe').append(viewer);
// A specific location link should land on the map. The main tab starts at the story.
if (/^#[AT]\/\d+$/.test(location.hash)) $('mapframe').scrollIntoView({block:'start'});
for(const a of $('atropia-story').querySelectorAll('a[href="#A/0"]')){
  a.addEventListener('click',event=>{
    if (location.hash === a.hash) {event.preventDefault();go(destination())}
  });
}
