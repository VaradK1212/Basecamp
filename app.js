/* ==========================================================================
   BASECAMP — capstone app logic (dev source, minified for production build)
   Single-page app: hash-based router, no full page reloads after first load.
   ========================================================================== */

/* ---------------------------- data ---------------------------- */
const GEAR = [
  { id:"tent-2p", title:"2-Person Backpacking Tent", category:"Shelter", price:12, unit:"/night", img:"https://picsum.photos/seed/tent2p/500/375", desc:"Freestanding 3-season tent, packs under 1.4kg. Fits two with gear vestibule." },
  { id:"tent-4p", title:"4-Person Basecamp Tent", category:"Shelter", price:18, unit:"/night", img:"https://picsum.photos/seed/tent4p/500/375", desc:"Roomy family tent with full-height doors and mesh ceiling for stargazing." },
  { id:"pack-60", title:"60L Trekking Backpack", category:"Carry", price:9, unit:"/night", img:"https://picsum.photos/seed/pack60/500/375", desc:"Adjustable torso harness, rain cover included, hip-belt pockets." },
  { id:"pack-30", title:"30L Daypack", category:"Carry", price:5, unit:"/night", img:"https://picsum.photos/seed/pack30/500/375", desc:"Lightweight day hiking pack with hydration sleeve." },
  { id:"stove-canister", title:"Canister Camp Stove", category:"Cook", price:6, unit:"/night", img:"https://picsum.photos/seed/stovecan/500/375", desc:"Boils 1L in under 3 minutes. Piezo ignition, wind-resistant burner." },
  { id:"cookset", title:"2-Pot Cook Set", category:"Cook", price:4, unit:"/night", img:"https://picsum.photos/seed/cookset/500/375", desc:"Nesting aluminum pots with folding handles and lids." },
  { id:"sleep-bag-20", title:"20°F Sleeping Bag", category:"Sleep", price:8, unit:"/night", img:"https://picsum.photos/seed/bag20/500/375", desc:"Synthetic fill, mummy shape, compresses to the size of a loaf of bread." },
  { id:"sleep-pad", title:"Insulated Sleep Pad", category:"Sleep", price:5, unit:"/night", img:"https://picsum.photos/seed/pad/500/375", desc:"Self-inflating pad, R-value 4.2, packs to water-bottle size." },
  { id:"headlamp", title:"Rechargeable Headlamp", category:"Gear", price:3, unit:"/night", img:"https://picsum.photos/seed/headlamp/500/375", desc:"350 lumens, red night-vision mode, USB-C charging." },
  { id:"poles", title:"Trekking Pole Pair", category:"Gear", price:4, unit:"/night", img:"https://picsum.photos/seed/poles/500/375", desc:"Collapsible carbon poles with cork grips and mud baskets." },
  { id:"water-filter", title:"Gravity Water Filter", category:"Gear", price:5, unit:"/night", img:"https://picsum.photos/seed/filter/500/375", desc:"Filters 4L in under 3 minutes, removes bacteria and protozoa." },
  { id:"tarp", title:"Ultralight Rain Tarp", category:"Shelter", price:4, unit:"/night", img:"https://picsum.photos/seed/tarp/500/375", desc:"9x9ft silnylon tarp with guylines, packs to fist size." }
];

const DEFAULT_PACKING = [
  { text:"Map and compass / offline GPS", done:false },
  { text:"First-aid kit", done:false },
  { text:"Extra layers", done:false },
  { text:"1L water per 2 hours hiked", done:false }
];

/* ---------------------------- storage helpers ---------------------------- */
const KEYS = {
  theme:"basecamp:theme",
  cart:"basecamp:cart",
  wishlist:"basecamp:wishlist",
  gearFilters:"basecamp:gear-filters",
  packing:"basecamp:packing",
  draft:"basecamp:contact-draft"
};

function get(key, fallback){
  try{ const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
  catch(e){ return fallback; }
}
function set(key, value){
  try{ localStorage.setItem(key, JSON.stringify(value)); }
  catch(e){ /* storage unavailable — app still works in-memory for this session */ }
}

let cart = get(KEYS.cart, {});
let wishlist = get(KEYS.wishlist, []);
let packing = get(KEYS.packing, DEFAULT_PACKING);

/* ---------------------------- utilities ---------------------------- */
function debounce(fn, delay){
  let t;
  return function(...args){ clearTimeout(t); t = setTimeout(()=>fn.apply(this,args), delay); };
}
function toast(msg){
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=> el.remove(), 2800);
}
function byId(id){ return GEAR.find(g=>g.id===id); }

/* ---------------------------- theme ---------------------------- */
function applyTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeToggle');
  if(btn) btn.textContent = theme === 'light' ? '☾' : '☀';
}
function initTheme(){
  applyTheme(get(KEYS.theme, 'dark'));
  document.getElementById('themeToggle').addEventListener('click', ()=>{
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    set(KEYS.theme, next);
  });
}

/* ---------------------------- lazy image loading ---------------------------- */
/* Uses native loading="lazy" as the primary mechanism (supported in all major
   evergreen browsers). IntersectionObserver is layered on top to swap a
   data-src into src only when a card scrolls near the viewport, and to fade
   images in once loaded — this keeps initial network requests to only the
   gear cards visible above the fold. */
let imgObserver;
function initImgObserver(){
  imgObserver = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const img = entry.target;
        if(img.dataset.src){ img.src = img.dataset.src; img.removeAttribute('data-src'); }
        img.addEventListener('load', ()=> img.classList.add('loaded'), {once:true});
        imgObserver.unobserve(img);
      }
    });
  }, {rootMargin:"200px 0px"});
}
function observeLazyImages(container){
  container.querySelectorAll('img[data-src]').forEach(img=> imgObserver.observe(img));
}

/* ---------------------------- reveal-on-scroll ---------------------------- */
let revealObserver;
function initRevealObserver(){
  revealObserver = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting){ e.target.classList.add('revealed'); revealObserver.unobserve(e.target); }
    });
  }, {threshold:0.08});
}

/* ---------------------------- cart ---------------------------- */
function cartCount(){ return Object.values(cart).reduce((s,q)=>s+q,0); }
function cartTotal(){ return Object.entries(cart).reduce((s,[id,q])=> s + byId(id).price*q, 0); }
function addToCart(id){
  cart[id] = (cart[id]||0) + 1;
  set(KEYS.cart, cart);
  renderCartBadge();
  renderCartDrawer();
  toast(byId(id).title + " added to cart");
}
function updateCartQty(id, delta){
  cart[id] = (cart[id]||0) + delta;
  if(cart[id] <= 0) delete cart[id];
  set(KEYS.cart, cart);
  renderCartBadge();
  renderCartDrawer();
}
function removeFromCart(id){
  delete cart[id];
  set(KEYS.cart, cart);
  renderCartBadge();
  renderCartDrawer();
}
function renderCartBadge(){
  document.getElementById('cartCount').textContent = cartCount();
}
function renderCartDrawer(){
  const wrap = document.getElementById('drawerItems');
  const ids = Object.keys(cart);
  if(ids.length === 0){
    wrap.innerHTML = '<p class="empty-state" style="border:none; padding:30px 0;">Cart is empty — rent some gear.</p>';
  } else {
    wrap.innerHTML = ids.map(id=>{
      const g = byId(id), q = cart[id];
      return `
        <div class="drawer-item">
          <div>
            <div class="di-title">${g.title}</div>
            <div class="qty-row">
              <button class="qty-btn" data-act="dec" data-id="${id}">−</button>
              <span class="mono">${q}</span>
              <button class="qty-btn" data-act="inc" data-id="${id}">+</button>
            </div>
            <button class="remove-link" data-act="remove" data-id="${id}">Remove</button>
          </div>
          <div class="mono">$${(g.price*q).toFixed(0)}${g.unit}</div>
        </div>`;
    }).join('');
    wrap.querySelectorAll('[data-act]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const id = btn.dataset.id, act = btn.dataset.act;
        if(act==='inc') updateCartQty(id, 1);
        if(act==='dec') updateCartQty(id, -1);
        if(act==='remove') removeFromCart(id);
      });
    });
  }
  document.getElementById('drawerTotal').textContent = '$' + cartTotal().toFixed(0);
}
function openDrawer(){ document.getElementById('cartDrawer').classList.add('open'); document.getElementById('overlay').classList.add('open'); }
function closeDrawer(){ document.getElementById('cartDrawer').classList.remove('open'); document.getElementById('overlay').classList.remove('open'); }

/* ---------------------------- wishlist ---------------------------- */
function toggleWishlist(id){
  wishlist = wishlist.includes(id) ? wishlist.filter(w=>w!==id) : [...wishlist, id];
  set(KEYS.wishlist, wishlist);
}

/* ---------------------------- router ---------------------------- */
const VIEWS = ["home","gear","planner","dashboard","contact"];
function navigate(){
  const hash = (location.hash || "#home").replace('#','');
  const view = VIEWS.includes(hash) ? hash : "home";
  VIEWS.forEach(v=>{
    document.getElementById('view-'+v).classList.toggle('hidden', v!==view);
  });
  document.querySelectorAll('nav.primary a').forEach(a=>{
    a.classList.toggle('active', a.getAttribute('href') === '#'+view);
  });
  document.getElementById('navPrimary').classList.remove('open');
  window.scrollTo({top:0, behavior:'instant' in window ? 'instant' : 'auto'});
  if(view === 'gear') renderGearGrid();
  if(view === 'dashboard') renderDashboard();
  if(view === 'planner') renderPacking();
}
window.addEventListener('hashchange', navigate);

/* ---------------------------- gear catalog ---------------------------- */
const defaultGearFilters = { category:"All", search:"", sort:"title" };
let gearFilters = Object.assign({}, defaultGearFilters, get(KEYS.gearFilters, {}));

function persistGearFilters(){ set(KEYS.gearFilters, gearFilters); }

function renderGearControls(){
  const cats = ["All", ...new Set(GEAR.map(g=>g.category))];
  const chipWrap = document.getElementById('categoryChips');
  chipWrap.innerHTML = '';
  cats.forEach(c=>{
    const btn = document.createElement('button');
    btn.className = 'chip' + (gearFilters.category===c ? ' active':'');
    btn.textContent = c;
    btn.addEventListener('click', ()=>{
      gearFilters.category = c;
      persistGearFilters();
      renderGearControls();
      renderGearGrid();
    });
    chipWrap.appendChild(btn);
  });
  document.getElementById('gearSearch').value = gearFilters.search;
  document.getElementById('gearSort').value = gearFilters.sort;
}

function getFilteredGear(){
  let list = GEAR.filter(g=>{
    const matchCat = gearFilters.category === "All" || g.category === gearFilters.category;
    const matchSearch = !gearFilters.search || (g.title+" "+g.desc).toLowerCase().includes(gearFilters.search.toLowerCase());
    return matchCat && matchSearch;
  });
  if(gearFilters.sort === 'price-asc') list.sort((a,b)=>a.price-b.price);
  else if(gearFilters.sort === 'price-desc') list.sort((a,b)=>b.price-a.price);
  else list.sort((a,b)=>a.title.localeCompare(b.title));
  return list;
}

function renderGearGrid(){
  const grid = document.getElementById('gearGrid');
  const list = getFilteredGear();
  document.getElementById('gearResultsCount').textContent = `${list.length} item${list.length!==1?'s':''} found`;

  if(list.length === 0){
    grid.innerHTML = '<div class="empty-state">No gear matches that search. Try a different category or term.</div>';
    return;
  }

  grid.innerHTML = list.map(g=>{
    const saved = wishlist.includes(g.id);
    return `
      <article class="gear-card">
        <div class="gear-img-wrap">
          <img data-src="${g.img}" alt="${g.title}" width="500" height="375" loading="lazy" decoding="async">
        </div>
        <div class="gear-body">
          <div class="gear-tag-row">
            <span class="gear-cat mono">${g.category}</span>
            <button class="wish-btn ${saved?'active':''}" data-id="${g.id}" aria-label="Save ${g.title}">${saved?'♥':'♡'}</button>
          </div>
          <h3 class="gear-title">${g.title}</h3>
          <p class="gear-desc">${g.desc}</p>
          <div class="gear-foot">
            <span class="price">$${g.price}<span>${g.unit}</span></span>
            <button class="btn small primary" data-id="${g.id}" data-act="add">Add to cart</button>
          </div>
        </div>
      </article>`;
  }).join('');

  grid.querySelectorAll('.gear-card').forEach(c=> revealObserver.observe(c));
  observeLazyImages(grid);
  grid.querySelectorAll('[data-act="add"]').forEach(btn=>{
    btn.addEventListener('click', ()=> addToCart(btn.dataset.id));
  });
  grid.querySelectorAll('.wish-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{ toggleWishlist(btn.dataset.id); renderGearGrid(); if(location.hash==='#dashboard') renderDashboard(); });
  });
}

const debouncedSearch = debounce((val)=>{
  gearFilters.search = val;
  persistGearFilters();
  renderGearGrid();
}, 300);

/* ---------------------------- weather / trip planner ---------------------------- */
async function fetchWeather(place){
  const panel = document.getElementById('weatherPanel');
  panel.innerHTML = '<p class="placeholder">Looking up conditions…</p>';
  try{
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1`);
    const geoData = await geoRes.json();
    if(!geoData.results || geoData.results.length === 0){
      panel.innerHTML = '<p class="placeholder">No location found — try a nearby town or park name.</p>';
      return;
    }
    const loc = geoData.results[0];
    const wxRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,wind_speed_10m,relative_humidity_2m&temperature_unit=celsius`);
    const wxData = await wxRes.json();
    const cur = wxData.current;
    panel.innerHTML = `
      <div class="weather-loc">${loc.name}${loc.admin1 ? ', '+loc.admin1 : ''}</div>
      <div class="weather-temp">${Math.round(cur.temperature_2m)}°C</div>
      <div class="weather-desc">Current trailhead conditions</div>
      <div class="weather-grid">
        <div class="wcell"><div class="v mono">${Math.round(cur.wind_speed_10m)} km/h</div><div class="l">Wind</div></div>
        <div class="wcell"><div class="v mono">${cur.relative_humidity_2m}%</div><div class="l">Humidity</div></div>
        <div class="wcell"><div class="v mono">${loc.country || '—'}</div><div class="l">Region</div></div>
      </div>`;
  }catch(err){
    panel.innerHTML = '<p class="placeholder">Couldn\'t reach the weather service right now — check your connection and try again.</p>';
  }
}

function initPlannerForm(){
  const form = document.getElementById('plannerForm');
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const place = document.getElementById('tripLocation').value.trim();
    const errEl = document.getElementById('err-tripLocation');
    if(place.length < 2){ errEl.textContent = 'Enter a location to check trail conditions.'; return; }
    errEl.textContent = '';
    fetchWeather(place);
  });
}

/* ---------------------------- packing list ---------------------------- */
function renderPacking(){
  const wrap = document.getElementById('packingList');
  wrap.innerHTML = packing.map((item, i)=>`
    <label class="packing-item ${item.done?'checked':''}">
      <input type="checkbox" data-i="${i}" ${item.done?'checked':''}>
      <span>${item.text}</span>
    </label>
  `).join('');
  wrap.querySelectorAll('input[type="checkbox"]').forEach(cb=>{
    cb.addEventListener('change', ()=>{
      const i = parseInt(cb.dataset.i);
      packing[i].done = cb.checked;
      set(KEYS.packing, packing);
      renderPacking();
    });
  });
}
function initPackingAdd(){
  document.getElementById('addPackBtn').addEventListener('click', addPackItem);
  document.getElementById('newPackItem').addEventListener('keydown', (e)=>{
    if(e.key === 'Enter'){ e.preventDefault(); addPackItem(); }
  });
}
function addPackItem(){
  const input = document.getElementById('newPackItem');
  const val = input.value.trim();
  if(!val) return;
  packing.push({text:val, done:false});
  set(KEYS.packing, packing);
  input.value = '';
  renderPacking();
}

/* ---------------------------- dashboard ---------------------------- */
function renderDashboard(){
  document.getElementById('dashCartCount').textContent = cartCount();
  document.getElementById('dashCartTotal').textContent = '$' + cartTotal().toFixed(0);
  document.getElementById('dashWishCount').textContent = wishlist.length;

  const cartList = document.getElementById('dashCartList');
  const ids = Object.keys(cart);
  cartList.innerHTML = ids.length ? ids.map(id=>`<li><span>${byId(id).title}</span><span class="mono">×${cart[id]}</span></li>`).join('') : '<li>No gear reserved yet</li>';

  const wishList = document.getElementById('dashWishList');
  wishList.innerHTML = wishlist.length ? wishlist.map(id=>`<li><span>${byId(id).title}</span><span class="mono">$${byId(id).price}${byId(id).unit}</span></li>`).join('') : '<li>Nothing saved yet</li>';

  const packDone = packing.filter(p=>p.done).length;
  document.getElementById('dashPackProgress').textContent = `${packDone}/${packing.length}`;
}

/* ---------------------------- contact form ---------------------------- */
function initContactForm(){
  const fields = ['name','email','subject','message'];
  const els = {}; fields.forEach(f=> els[f] = document.getElementById('contact-'+f));

  const draft = get(KEYS.draft, null);
  if(draft){
    let has = false;
    fields.forEach(f=>{ if(draft[f]){ els[f].value = draft[f]; has = true; } });
    if(has) document.getElementById('draftNote').classList.remove('hidden');
  }

  function saveDraft(){
    const data = {}; fields.forEach(f=> data[f] = els[f].value);
    set(KEYS.draft, data);
  }
  fields.forEach(f=> els[f].addEventListener('input', debounce(saveDraft, 250)));

  function setErr(f, msg){
    document.getElementById('err-'+f).textContent = msg;
    els[f].classList.toggle('error-field', !!msg);
  }
  function validate(){
    let valid = true;
    if(els.name.value.trim().length < 2){ setErr('name','Enter your name.'); valid=false; } else setErr('name','');
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(els.email.value.trim());
    if(!emailOk){ setErr('email','Enter a valid email address.'); valid=false; } else setErr('email','');
    if(els.subject.value.trim().length < 3){ setErr('subject','Give it a short subject.'); valid=false; } else setErr('subject','');
    if(els.message.value.trim().length < 10){ setErr('message','Message should be at least 10 characters.'); valid=false; } else setErr('message','');
    return valid;
  }

  document.getElementById('contactForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    if(!validate()) return;
    document.getElementById('successBox').classList.add('show');
    e.target.reset();
    localStorage.removeItem(KEYS.draft);
    document.getElementById('draftNote').classList.add('hidden');
    toast('Message queued');
  });

  document.getElementById('clearDraftBtn').addEventListener('click', ()=>{
    fields.forEach(f=>{ els[f].value=''; setErr(f,''); });
    localStorage.removeItem(KEYS.draft);
    document.getElementById('draftNote').classList.add('hidden');
  });
}

/* ---------------------------- init ---------------------------- */
document.addEventListener('DOMContentLoaded', ()=>{
  initTheme();
  initImgObserver();
  initRevealObserver();
  renderCartBadge();
  renderCartDrawer();
  renderGearControls();
  initPlannerForm();
  initPackingAdd();
  initContactForm();
  navigate();

  document.getElementById('cartOpenBtn').addEventListener('click', openDrawer);
  document.getElementById('cartCloseBtn').addEventListener('click', closeDrawer);
  document.getElementById('overlay').addEventListener('click', closeDrawer);
  document.getElementById('hamburger').addEventListener('click', ()=>{
    document.getElementById('navPrimary').classList.toggle('open');
  });
  document.getElementById('gearSearch').addEventListener('input', (e)=> debouncedSearch(e.target.value));
  document.getElementById('gearSort').addEventListener('change', (e)=>{
    gearFilters.sort = e.target.value;
    persistGearFilters();
    renderGearGrid();
  });
  document.getElementById('resetGearFilters').addEventListener('click', ()=>{
    gearFilters = Object.assign({}, defaultGearFilters);
    persistGearFilters();
    renderGearControls();
    renderGearGrid();
  });
});
