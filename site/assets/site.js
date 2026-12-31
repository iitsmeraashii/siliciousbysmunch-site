(function(){
  'use strict';
  var WA = '919821502255';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var G = window.gsap, ST = window.ScrollTrigger, SS = window.ScrollSmoother;
  var hasG = !!(G && ST);
  if (hasG) G.registerPlugin.apply(G, SS ? [ST, SS] : [ST]);

  // Shared state read by the 3D table (assets/table3d.js)
  var SILI = window.SILI = window.SILI || { rot: 0, reduce: reduce };

  // ---------- Menu data: takeaway (counter) prices ----------
  var MENU = [
    ['Pizzas', [['Margherita Pizza','veg',159],['Farmhouse Pizza','veg',189],['Paneer Tikka Pizza','veg',199],['Chicken Tikka Pizza','non',199],['Chicken Kebab Pizza','non',219]]],
    ['Burgers', [['Veg Burger','veg',89],['Egg Burger','egg',99],['Paneer Burger','veg',119],['Chicken Burger','non',149]]],
    ['Burger Combos (fries + Coke)', [['Veg Burger Combo','veg',159],['Paneer Burger Combo','veg',189],['Chicken Burger Combo','non',219]]],
    ['Kulcha Combos', [['Keema Kulcha','non',159],['Egg Bhurji Kulcha','egg',109],['Paneer Bhurji Kulcha','veg',159]]],
    ['Momos', [['Steam Momos','mix',[89, 109, 129]],['Tandoori Momos','mix',[109, 129, 149]],['Kurkure Momos','mix',[149, 159, 169]],['Fried Momos','mix',[109, 129, 139]]]],
    ['Rolls', [['Veg Roll','veg',89],['Egg Roll','egg',99],['Paneer Roll','veg',119],['Chicken Roll','non',129]]],
    ['Wraps', [['Veg Wrap','veg',119],['Paneer Wrap','veg',139],['Chicken Wrap','non',149]]],
    ['Pasta', [['Veg Pasta','veg',169],['Chicken Pasta','non',179]]],
    ['Starters', [['French Fries','veg',100],['Peri Peri Fries','veg',120],['Spring Roll','veg',140],['Chilli Potato','veg',160],['Honey Chilli Potato','veg',180],['Veg Manchurian (Dry)','veg',189],['Chilli Paneer','veg',199],['Loaded Nachos','veg',199],['Chilli Chicken','non',229]]],
    ['Tandoor Se', [['Masala Chaap','veg',189],['Malai Chaap','veg',199],['Mushroom Tikka','veg',199],['Paneer Tikka','veg',229],['Chicken Seekh Kebab','non',229],['Chicken Tikka','non',260]]],
    ['North Indian', [['Dal Tadka','veg',190],['Dal Makhani','veg',210],['Mix Veg','veg',220],['Kadai Paneer','veg',250],['Shahi Paneer','veg',250],['Egg Curry (2 pcs)','egg',180],['Butter Chicken','non',[250, 480]],['Kadai Chicken','non',[280, 510]],['Chicken Curry','non',320]]],
    ['Breads', [['Tandoori Roti','veg',12],['Butter Tandoori Roti','veg',15]]],
    ['Noodles', [['Veg Noodles','veg',120],['Veg Chilli Garlic Noodles','veg',129],['Egg Noodles','egg',140],['Paneer Noodles','veg',149],['Chicken Noodles','non',169],['Chicken Egg Noodles','non',189],['Chicken Chilli Noodles','non',190]]],
    ['Fried Rice', [['Veg Fried Rice','veg',120],['Veg Chilli Garlic Fried Rice','veg',130],['Egg Fried Rice','egg',139],['Paneer Fried Rice','veg',150],['Chicken Fried Rice','non',169],['Chicken Egg Fried Rice','non',189],['Chicken Chilli Fried Rice','non',190]]],
    ['Beverages', [['Hot Tea','veg',[15, 25]],['Hot Coffee','veg',49],['Ice Tea','veg',60],['Cold Coffee','veg',80],['Mojito','veg',90]]]
  ];
  // Delivery = takeaway + 30%, rounded up to end in 0, 5 or 9
  var MARKUP = 0.30;
  function r059(x){ var c=Math.ceil(Math.round(x*100)/100); return Math.min(Math.ceil(c/10)*10, Math.ceil((c-5)/10)*10+5, Math.ceil((c-9)/10)*10+9); }
  function price(base, m){ return m==='delivery' ? r059(base*(1+MARKUP)) : base; }
  function slug(s){ return s.toLowerCase().replace(/[^a-z0-9]+/g,'-'); }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
  var VARIANTS = { mix:['Veg','Paneer','Chicken'], 'Hot Tea':['Regular','Large'], 'Butter Chicken':['Half','Full'], 'Kadai Chicken':['Half','Full'] };
  function variantNames(it){ return VARIANTS[it[0]] || VARIANTS[it[1]] || []; }
  function findItem(name){ var f=null; MENU.forEach(function(c){ c[1].forEach(function(it){ if(it[0]===name) f=it; }); }); return f; }

  // Chef's picks: [dish, variant, line, photo or null]. A null photo shows a placeholder to swap later.
  // Chef's picks: [dish, variant, line, photo, sample]. sample=true marks a stand-in photo of a similar dish, to swap for your own.
  var PICKS = [
    ['Chicken Tikka Pizza', null, 'Smoky chicken tikka on a cheesy, golden base.', 'assets/photos/chicken-tikka-pizza.webp', true],
    ['Kurkure Momos', 'Chicken', 'Crunchy-coated momos: golden outside, juicy inside.', 'assets/photos/chicken-kurkure-momos.webp', true],
    ['Chilli Chicken', null, 'The Indo-Chinese classic, tossed with peppers, onion and a punchy chilli sauce.', 'assets/photos/chilli-chicken.webp', false],
    ['Paneer Tikka', null, 'Chargrilled paneer in a spiced marinade, smoky at the edges.', 'assets/photos/paneer-tikka.webp', true],
    ['Malai Chaap', null, 'Soya chaap in a mild, creamy malai marinade, grilled until golden.', 'assets/photos/malai-chaap.webp', true],
    ['Loaded Nachos', null, 'Crisp nachos piled high with toppings and sauces. Made for sharing.', 'assets/photos/loaded-nachos.webp', false]
  ];
  var PICKSET = {}; PICKS.forEach(function(p){ PICKSET[p[0]] = 1; });

  var mode = 'takeaway';
  try { mode = localStorage.getItem('silicious-price') || 'takeaway'; } catch(e){}

  var grid = document.getElementById('menu-grid'), cats = document.getElementById('cats');
  var LABEL = { veg:'Veg', egg:'Egg', non:'Non-veg', mix:'Veg and non-veg options' };
  function renderMenu(){
    var html = '';
    MENU.forEach(function(c){
      html += '<div class="cat" id="m-'+slug(c[0])+'"><h3>'+esc(c[0])+'</h3>';
      c[1].forEach(function(it){
        var tag = PICKSET[it[0]] ? '<span class="tag">Chef\'s pick</span>' : '';
        var mark = '<i class="mark '+it[1]+'" role="img" aria-label="'+LABEL[it[1]]+'"></i>';
        if (Array.isArray(it[2])) {
          var names = variantNames(it);
          html += '<div class="item">'+mark+'<span class="name">'+esc(it[0])+tag+'</span></div><div class="variants">'+
            it[2].map(function(pr,i){ var v=names[i]||''; return '<button type="button" class="chip" data-add="'+esc(it[0])+'" data-v="'+esc(v)+'" aria-label="Add '+esc(v+' '+it[0])+', ₹'+price(pr,mode)+'">+ '+esc(v)+' · ₹'+price(pr,mode)+'</button>'; }).join('')+'</div>';
        } else {
          html += '<div class="item">'+mark+'<span class="name">'+esc(it[0])+tag+'</span><span class="lead" aria-hidden="true"></span><span class="price">₹'+price(it[2],mode)+'</span><button type="button" class="add" data-add="'+esc(it[0])+'" data-v="" aria-label="Add '+esc(it[0])+'">+</button></div>';
        }
      });
      html += '</div>';
    });
    grid.innerHTML = html;
    document.getElementById('price-note').textContent = mode==='delivery'
      ? 'Showing delivery prices (WhatsApp delivery, Swiggy and Zomato).'
      : 'Showing takeaway prices, for pickup from the counter.';
  }
  cats.innerHTML = MENU.map(function(c){ return '<a href="#m-'+slug(c[0])+'">'+esc(c[0])+'</a>'; }).join('');

  var track = document.getElementById('track');
  var CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/></svg>';
  function renderPicks(){
    track.innerHTML = PICKS.map(function(p){
      var it = findItem(p[0]); if (!it) return '';
      var names = variantNames(it), base = Array.isArray(it[2]) ? it[2][names.indexOf(p[1])] : it[2];
      var nm = p[1] ? p[1]+' '+p[0] : p[0];
      var t = it[1]==='mix' ? (p[1]==='Chicken' ? 'non' : 'veg') : it[1];
      var pic = p[3] ? '<div class="img"><img src="'+p[3]+'" alt="'+(p[4]?'Sample photo, not our '+esc(nm):esc(nm))+'" loading="lazy" width="720" height="720">'+(p[4]?'<span class="sample" aria-hidden="true">Sample photo</span>':'')+'</div>'
        : '<div class="ph" role="img" aria-label="Placeholder for a photo of '+esc(nm)+'"><div>'+CAM+'<b>'+esc(nm)+'</b>Photo coming soon<br><code>assets/photos/'+slug(nm)+'.jpg</code></div></div>';
      return '<article class="pick">'+pic+'<h3><i class="mark '+t+'" role="img" aria-label="'+LABEL[t]+'"></i>'+esc(nm)+'</h3><p>'+esc(p[2])+'</p><div class="row"><span class="pp">₹'+price(base,mode)+'</span><button type="button" class="add-pill" data-add="'+esc(p[0])+'" data-v="'+esc(p[1]||'')+'" aria-label="Add '+esc(nm)+'">+ Add</button></div></article>';
    }).join('');
  }

  renderMenu(); renderPicks();

  // ---------- Category pills ----------
  var pills = [].slice.call(cats.querySelectorAll('a')), current = -1, lockUntil = 0;
  function setActive(idx){
    if (idx === current) return; current = idx;
    pills.forEach(function(a,i){ a.classList.toggle('on', i===idx); if(i===idx) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); });
    var pill = pills[idx]; if (pill) cats.scrollTo({ left: pill.offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' });
  }
  function markActive(){
    if (Date.now() < lockUntil) return;
    var idx = 0, best = -Infinity;
    grid.querySelectorAll('.cat').forEach(function(el,i){ var t=el.getBoundingClientRect().top; if (t<=190 && t>best){ best=t; idx=i; } });
    setActive(idx);
  }

  document.querySelectorAll('.toggle button').forEach(function(b){
    b.setAttribute('aria-pressed', b.dataset.mode===mode ? 'true':'false');
    b.addEventListener('click', function(){
      mode = b.dataset.mode;
      document.querySelectorAll('.toggle button').forEach(function(x){ x.setAttribute('aria-pressed', x===b?'true':'false'); });
      try { localStorage.setItem('silicious-price', mode); } catch(e){}
      renderMenu(); renderPicks(); renderCart(); current=-1; markActive();
    });
  });

  // ---------- Basket, sent on WhatsApp ----------
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem('silicious-cart') || '{}') || {}; } catch(e){ cart = {}; }
  function save(){ try { localStorage.setItem('silicious-cart', JSON.stringify(cart)); } catch(e){} }
  function baseOf(name, v){ var it=findItem(name); if(!it) return 0; if(Array.isArray(it[2])){ var i=variantNames(it).indexOf(v); return it[2][i<0?0:i]; } return it[2]; }
  function count(){ var n=0; for (var k in cart) n+=cart[k].q; return n; }
  function total(m){ var t=0; for (var k in cart) t+=price(cart[k].b,m)*cart[k].q; return t; }
  var bar = document.createElement('button'); bar.type='button'; bar.className='cartbar';
  document.body.appendChild(bar);
  var dlg = document.createElement('dialog'); dlg.className='cart'; dlg.setAttribute('aria-labelledby','cart-title');
  dlg.innerHTML = '<div class="cart-in"><button type="button" class="xclose" aria-label="Close">×</button><h2 id="cart-title">Your order</h2><div id="clines"></div>'+
    '<div class="seg" role="group" aria-label="Order type"><button type="button" data-m="takeaway">Takeaway pickup</button><button type="button" data-m="delivery">Delivery</button></div>'+
    '<div class="ctotal"><span>Total</span><span id="ctotal"></span></div>'+
    '<label>Your name<input id="cname" autocomplete="name"></label>'+
    '<label id="caddr-l">Delivery address<textarea id="caddr" autocomplete="street-address" placeholder="House or flat, society, sector"></textarea></label>'+
    '<label>Anything else?<input id="cnote" placeholder="Less spicy, extra sauce, pickup time…"></label>'+
    '<button type="button" class="btn btn-teal" id="csend">Send order on WhatsApp</button>'+
    '<p class="cnote">Opens WhatsApp with your order filled in. We\'ll confirm the total and timing there.</p></div>';
  document.body.appendChild(dlg);
  function renderCart(){
    var n = count();
    bar.innerHTML = n+' item'+(n===1?'':'s')+' · <b>₹'+total(mode)+'</b> · View order';
    bar.classList.toggle('show', n>0);
    bar.tabIndex = n>0 ? 0 : -1;
    var keys = Object.keys(cart);
    document.getElementById('clines').innerHTML = keys.length ? keys.map(function(k){
      return '<div class="cline"><span class="n">'+esc(k)+'</span><span class="qty"><button type="button" data-q="-1" data-k="'+esc(k)+'" aria-label="One less '+esc(k)+'">−</button><span>'+cart[k].q+'</span><button type="button" data-q="1" data-k="'+esc(k)+'" aria-label="One more '+esc(k)+'">+</button></span><span class="lp">₹'+price(cart[k].b,mode)*cart[k].q+'</span></div>';
    }).join('') : '<p class="cnote">Your order is empty. Tap + next to a dish to add it.</p>';
    document.getElementById('ctotal').textContent = '₹'+total(mode);
    dlg.querySelectorAll('.seg button').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.m===mode?'true':'false'); });
    document.getElementById('caddr-l').style.display = mode==='delivery' ? '' : 'none';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-add]'); if (!b) return;
    var name=b.dataset.add, v=b.dataset.v||'', k=v ? v+' '+name : name;
    if (!cart[k]) cart[k] = { n:name, v:v, b:baseOf(name,v), q:0 };
    cart[k].q++; save(); renderCart();
    bar.classList.remove('added'); void bar.offsetWidth; if(!reduce) bar.classList.add('added');
  });
  bar.addEventListener('click', function(){ renderCart(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open',''); });
  dlg.addEventListener('click', function(e){
    if (e.target.classList.contains('xclose') || e.target===dlg) { dlg.close ? dlg.close() : dlg.removeAttribute('open'); return; }
    var q = e.target.closest('[data-q]');
    if (q) { var k=q.dataset.k; cart[k].q += +q.dataset.q; if (cart[k].q<=0) delete cart[k]; save(); renderCart(); return; }
    var m = e.target.closest('.seg [data-m]');
    if (m) { var tb=document.querySelector('.toggle button[data-mode="'+m.dataset.m+'"]'); if (tb) tb.click(); renderCart(); }
  });
  document.getElementById('csend').addEventListener('click', function(){
    var keys=Object.keys(cart); if(!keys.length) return;
    var lines=['Hi Silicious! I\'d like to order ('+(mode==='delivery'?'Delivery':'Takeaway pickup')+'):'];
    keys.forEach(function(k){ lines.push(cart[k].q+' × '+k+' – ₹'+price(cart[k].b,mode)*cart[k].q); });
    lines.push('Total: ₹'+total(mode));
    var nm=document.getElementById('cname').value.trim(), ad=document.getElementById('caddr').value.trim(), nt=document.getElementById('cnote').value.trim();
    if (nm) lines.push('Name: '+nm);
    if (mode==='delivery' && ad) lines.push('Address: '+ad);
    if (nt) lines.push('Note: '+nt);
    var url='https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n'));
    var w=window.open(url,'_blank','noopener'); if(!w) location.href=url;
  });
  renderCart();

  // WhatsApp links carry a starter message
  document.querySelectorAll('.js-wa').forEach(function(a){ if (a.dataset.msg) a.href='https://wa.me/'+WA+'?text='+encodeURIComponent(a.dataset.msg); });

  // Catering form → WhatsApp
  var form = document.getElementById('cater-form');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var f = new FormData(form);
    var missing = ['name','phone','date','guests'].filter(function(k){ return !String(f.get(k)||'').trim(); });
    if (missing.length){ form.querySelector('[name="'+missing[0]+'"]').focus(); if (form.reportValidity) form.reportValidity(); return; }
    var msg = ['Hi Silicious! Catering enquiry:','Name: '+f.get('name'),'Phone: '+f.get('phone'),'Date: '+f.get('date'),'Guests: '+f.get('guests'),
      'Occasion: '+f.get('occasion'),'Preference: '+f.get('pref'),'Notes: '+(f.get('notes')||'-')].join('\n');
    window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg), '_blank', 'noopener');
  });
  document.getElementById('yr').textContent = new Date().getFullYear();

  // If the 3D table can't load (old browser, blocked CDN), show the still version
  setTimeout(function(){ var st=document.getElementById('stage'); if (st && !st.classList.contains('ready')) st.classList.add('nogl'); }, 6000);

  // ---------- Header ----------
  var head = document.getElementById('head');
  function headState(y){ head.classList.toggle('solid', y > 24); }

  // ---------- Smooth scrolling (mouse and trackpad only; touch keeps native scrolling) ----------
  var smoother = null;
  if (hasG && SS && !reduce && fine) {
    smoother = SS.create({ wrapper:'#smooth-wrapper', content:'#smooth-content', smooth:1.1, effects:false,
      onUpdate:function(self){ headState(self.scrollTop()); markActive(); } });
    root.classList.add('has-smoother');
  }
  window.addEventListener('scroll', function(){ headState(window.scrollY); if (!smoother) markActive(); }, { passive:true });
  headState(window.scrollY); markActive();

  function goTo(el, offset){
    if (!el) return;
    if (smoother) smoother.scrollTo(el, true, 'top '+offset+'px');
    else { var y = el.getBoundingClientRect().top + window.scrollY - offset; window.scrollTo({ top:y, behavior: reduce?'auto':'smooth' }); }
  }
  document.addEventListener('click', function(e){
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1); var el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    var isCat = /^m-/.test(id);
    if (isCat) { setActive(pills.indexOf(a) >= 0 ? pills.indexOf(a) : current); lockUntil = Date.now()+1000; }
    goTo(el, isCat ? 150 : (id==='top' ? 0 : 64));
    if (history.replaceState) history.replaceState(null,'','#'+id);
  });

  // ---------- Hero: lines and table turns ----------
  var lines = [].slice.call(document.querySelectorAll('#lines .line'));
  var dots = [].slice.call(document.querySelectorAll('.dots button'));
  var countEl = document.getElementById('count');
  var N = lines.length, STEP = Math.PI/4, step = -1, heroST = null;
  function showLine(i){
    if (i===step) return; step = i;
    lines.forEach(function(l,j){ var on=j===i; l.classList.toggle('on',on); l.setAttribute('aria-hidden', on?'false':'true'); l.querySelector('a').tabIndex = on?0:-1; });
    dots.forEach(function(d,j){ if(j===i) d.setAttribute('aria-current','true'); else d.removeAttribute('aria-current'); });
    countEl.textContent = '0'+(i+1)+' / 0'+N;
  }
  showLine(0);
  dots.forEach(function(d,i){ d.addEventListener('click', function(){
    if (heroST) {
      var y = heroST.start + (heroST.end-heroST.start)*i/(N-1);
      if (smoother) smoother.scrollTo(y, true); else window.scrollTo({ top:y, behavior:'smooth' });
    } else { SILI.rot = -i*STEP; showLine(i); }
  }); });

  if (reduce || !hasG) { var hint=document.querySelector('.hint'); if (hint) hint.lastChild.textContent='Drag the table or tap the dashes to turn it'; }
  if (!hasG) return;
  if (!reduce) root.classList.add('js-motion');

  var mm = G.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function(){
    heroST = ST.create({
      trigger:'.hero', start:'top top',
      end:function(){ return '+=' + Math.round(window.innerHeight*(window.innerWidth<860?0.45:0.6)*(N-1)); },
      pin:true, anticipatePin:1,
      snap: fine ? { snapTo:1/(N-1), duration:{min:.25,max:.7}, delay:.1, ease:'power2.inOut' } : false,
      onUpdate:function(s){ SILI.rot = -s.progress*(N-1)*STEP; showLine(Math.round(s.progress*(N-1))); }
    });

    // Intro sentence lights up word by word
    var intro = document.getElementById('intro-line');
    if (intro && !intro.dataset.split) {
      intro.dataset.split = '1';
      var parts = [];
      intro.childNodes.forEach(function(n){
        if (n.nodeType===3) n.textContent.split(/(\s+)/).forEach(function(w){ parts.push(/^\s+$/.test(w)||!w ? w : '<span class="w">'+w+'</span>'); });
        else parts.push('<em>'+n.textContent.split(/(\s+)/).map(function(w){ return /^\s+$/.test(w)||!w ? w : '<span class="w">'+w+'</span>'; }).join('')+'</em>');
      });
      intro.innerHTML = parts.join('');
    }
    G.fromTo('#intro-line .w', { opacity:.14 }, { opacity:1, ease:'none', stagger:.08,
      scrollTrigger:{ trigger:'.intro', start:'top 70%', end:'bottom 60%', scrub:true } });

    // Headings and blocks rise in
    ST.batch('[data-reveal]', { start:'top 88%', once:true,
      onEnter:function(els){ G.to(els, { opacity:1, y:0, duration:.9, ease:'power3.out', stagger:.08 }); } });

    return function(){ heroST = null; G.set('[data-reveal]', { clearProps:'all' }); };
  });

  // Chef's picks slide sideways while you scroll (wide screens with a mouse)
  mm.add('(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', function(){
    var sec = document.getElementById('picks');
    sec.classList.add('pinned');
    var dist = function(){ return Math.max(0, track.scrollWidth - window.innerWidth); };
    G.to(track, { x:function(){ return -dist(); }, ease:'none',
      scrollTrigger:{ trigger:sec, start:'top top', end:function(){ return '+='+dist(); }, pin:true, scrub:.6, invalidateOnRefresh:true } });
    return function(){ sec.classList.remove('pinned'); };
  });

  // Category pills stay pinned under the header while the menu scrolls (smooth-scroll mode)
  if (smoother) {
    ST.create({ trigger:'#cats-wrap', start:'top '+64+'px', endTrigger:'#menu-grid', end:'bottom 200px', pin:true, pinSpacing:false });
  }

  window.addEventListener('load', function(){
    ST.refresh();
    if (/^#/.test(location.hash) && location.hash.length>1) { var el=document.getElementById(location.hash.slice(1)); if (el) setTimeout(function(){ goTo(el, /^#m-/.test(location.hash)?150:64); }, 60); }
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ ST.refresh(); });
})();
