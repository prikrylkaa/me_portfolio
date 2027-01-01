/* Lístky: úvod → chaos → otázky → pořádek → hotová věc. Linka kreslí jen notebook. */
(function(){
  var root = document.documentElement, off = false;
  try { off = localStorage.getItem('klid') === '1'; } catch (e) {}
  var sys = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s, c){ return (c || document).querySelector(s); }, $$ = function(s, c){ return [].slice.call((c || document).querySelectorAll(s)); };

  /* ---------- karusel funguje vždy, i bez animací ---------- */
  $$('.work').forEach(function(w){
    var r = $('.rail', w), b = $$('.arrows button', w), bar = $('.rail__bar i', w); if (!r) return;
    function step(){ var li = r.children; return li[1].offsetLeft - li[0].offsetLeft; }
    function upd(){
      var m = r.scrollWidth - r.clientWidth, p = m > 0 ? r.scrollLeft / m : 0;
      if (bar) bar.style.transform = 'translateX(' + p * (bar.parentNode.clientWidth - bar.offsetWidth) + 'px)';
      b[0].disabled = p < .005; b[1].disabled = p > .995;
    }
    b[0].onclick = function(){ r.scrollBy({ left: -step(), behavior: 'smooth' }); };
    b[1].onclick = function(){ r.scrollBy({ left: step(), behavior: 'smooth' }); };
    r.addEventListener('keydown', function(e){ if (e.target !== r) return; if (e.key === 'ArrowRight') { b[1].click(); e.preventDefault(); } if (e.key === 'ArrowLeft') { b[0].click(); e.preventDefault(); } });
    r.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    var down = false, x0 = 0, s0 = 0, moved = false;
    r.addEventListener('pointerdown', function(e){ if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x0 = e.clientX; s0 = r.scrollLeft; });
    addEventListener('pointermove', function(e){ if (!down) return; var d = e.clientX - x0; if (Math.abs(d) > 6 && !moved) { moved = true; r.classList.add('drag'); } if (moved) r.scrollLeft = s0 - d; });
    addEventListener('pointerup', function(){ if (!down) return; down = false; if (!moved) return; var k = Math.round(r.scrollLeft / step()); r.scrollTo({ left: k * step(), behavior: 'smooth' }); setTimeout(function(){ r.classList.remove('drag'); }, 420); });
    r.addEventListener('dragstart', function(e){ e.preventDefault(); });
    r.addEventListener('click', function(e){ if (moved) { e.preventDefault(); moved = false; } }, true);
  });

  $$('[data-calm]').forEach(function(b){
    if (sys && !off) return; b.hidden = false; b.textContent = root.lang === 'en' ? (off ? 'Turn on animations' : 'Turn off animations') : off ? 'Zapnout animace' : 'Vypnout animace';
    b.addEventListener('click', function(){ try { localStorage.setItem('klid', off ? '0' : '1'); } catch (e) {} location.reload(); });
  });
  if (sys || off || !window.gsap) { root.classList.remove('anim', 'line-on'); return; }
  window.__animOK = true;
  gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
  var clamp = function(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }, sm = function(t){ t = clamp(t); return t * t * (3 - 2 * t); }, seg = function(v, a, b){ return sm((v - a) / (b - a)); };
  function draw(p, vars){ var L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L + ' ' + L, strokeDashoffset: L }); return gsap.to(p, Object.assign({ strokeDashoffset: 0, ease: 'none' }, vars)); }

  $$('[data-lines]').forEach(function(h){
    var parts = h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML = parts.map(function(x){ return '<span class="lnw"><span>' + x + '</span></span>'; }).join('');
    gsap.from($$('.lnw>span', h), { yPercent: 112, duration: 1.25, ease: 'expo.out', stagger: .1, delay: .1 });
  });
  var hf = $$('[data-in]'); if (hf.length) gsap.from(hf, { y: 22, opacity: 0, duration: 1, ease: 'power3.out', stagger: .09, delay: .45 });

  /* ---------- příběh: lístky → notebook ---------- */
  /* oblé rohy: obrys z 3D scény má krátké úsečky, spojím je hladkými oblouky */
  function smooth(q, open){
    var n = q.length, d = '', k, i;
    for (k = 0; k < n; k++) {
      var p = q[k], a = q[(k + n - 1) % n], b = q[(k + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(p[0] - b[0], p[1] - b[1]), r = Math.min(la, lb) / 2;
      if (!r) continue;
      d += (d ? 'L' : 'M') + (p[0] + (a[0] - p[0]) * r / la).toFixed(2) + ' ' + (p[1] + (a[1] - p[1]) * r / la).toFixed(2) + 'Q' + p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ' ' + (p[0] + (b[0] - p[0]) * r / lb).toFixed(2) + ' ' + (p[1] + (b[1] - p[1]) * r / lb).toFixed(2);
    }
    return d + 'Z';
  }
  function hull(p){ p = p.slice().sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }); var c = function(o, a, b){ return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, h = [], f = function(l){ var s = []; l.forEach(function(q){ while (s.length > 1 && c(s[s.length - 2], s[s.length - 1], q) <= 0) s.pop(); s.push(q); }); s.pop(); return s; }; return f(p).concat(f(p.reverse())); }
  function from(p, x, y){ var b = 0; p.forEach(function(q, k){ if (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(p[b][0] - x, p[b][1] - y)) b = k; }); return p.slice(b).concat(p.slice(0, b)); }

  var story = $('.story'), deck = null;
  if (story && window.LINES) {
    var stage = $('.story__stage', story), chs = $$('.ch', story), box = $('.draw', story), svg = $('.draw svg', story), img = $('.stage__img', story), topbar = $('.top'), foot = $('.hero-foot', story), cur = 0, act = -1, lastI = -1, clr = null;
    var P = function(k){ return LINES[k].map(function(q){ return [q[0] * 2000, q[1] * 1250]; }); };
    var base = P('base'), slab = hull(base.concat(P('base0'))), ph = P('ph'), L = slab.reduce(function(m, q){ return q[0] < m[0] ? q : m; }), R = ph.reduce(function(m, q){ return q[0] * .3 + q[1] > m[0] * .3 + m[1] ? q : m; });
    /* pořadí kreslení: [tvar, začátek, konec, výplň zakryje, co je za ním] */
    var plan = [
      ['M-1600 ' + (L[1] - 60) + 'C-900 ' + (L[1] - 60) + ' ' + (L[0] - 420) + ' ' + (L[1] + 10) + ' ' + L[0] + ' ' + L[1], 0, .2, 0],
      [smooth(from(slab, L[0], L[1])), .14, .46, 1], [smooth(from(base, L[0], L[1])), .22, .5, 1], [smooth(P('kb')), .5, .72, 0], [smooth(P('tp')), .56, .76, 0],
      [smooth(from(P('lid'), 700, 800)), .36, .7, 1], [smooth(P('scr')), .5, .78, 0],
      [smooth(from(ph, R[0], R[1])), .62, .9, 1], [smooth(P('phs')), .72, .96, 0],
      ['M' + R[0] + ' ' + R[1] + 'C' + (R[0] + 300) + ' ' + (R[1] + 26) + ' 2500 ' + (R[1] - 30) + ' 3600 ' + (R[1] - 30), .8, 1, 0]
    ].map(function(r){ var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', r[0]); p.setAttribute('pathLength', 1); p.style.strokeDasharray = '1 1.1'; p.style.strokeDashoffset = 1; if (r[3]) p.setAttribute('class', 'fill'); svg.appendChild(p); return { p: p, a: r[1], b: r[2], f: r[3] }; });
    function measure(){
      document.documentElement.style.setProperty('--th', topbar.offsetHeight + 'px'); if (!deck) return; deck.size();
      var o = stage.getBoundingClientRect(), b = box.getBoundingClientRect(), U = o.height / 10, m = [0, 0], sc = P('scr'); sc.forEach(function(q){ m[0] += q[0] / sc.length; m[1] += q[1] / sc.length; });
      var ft = foot.getBoundingClientRect(); deck.aim([(b.left - o.left + m[0] / 2000 * b.width - o.width / 2) / U, 5 - (b.top - o.top + m[1] / 2000 * b.width) / U], 5 - (ft.top - o.top - 22 - (act === 0 ? 0 : 20)) / U);
    }
    var noDeck = function(){ story.classList.add('no-deck', 'ready'); };
    if (window.Deck) try { deck = Deck($('canvas', story), { deck: 'listky-2.webp', portrait: 'listek-lucie.webp', t0: 25, onlost: noDeck, onready: function(){ measure(); story.classList.add('ready'); gsap.to(deck, { intro: 1, duration: 2.6, ease: 'power2.out', delay: .1 }); } }); } catch (e) { deck = null; }
    if (deck) deck.s = 0; else noDeck();
    measure(); addEventListener('resize', measure); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    gsap.ticker.add(function(t, ms){
      var r = story.getBoundingClientRect(), cl = r.bottom > innerHeight * .98; if (cl !== clr) { clr = cl; topbar.classList.toggle('clear', cl); } if (r.bottom < -50) return;
      var p = clamp(-r.top / (r.height - innerHeight)) * 5.3, dt = Math.min(ms / 1000, .05); cur += (p - cur) * (1 - Math.exp(-9 * dt)); if (Math.abs(p - cur) > 2.6) cur = p;
      var g = Math.min(3, Math.floor(cur)), fr = cur - g, D = clamp((cur - 3.45) / .95), I = sm((cur - 4.42) / .72);
      if (deck && !deck.dead) deck.s = g + clamp((fr - (g ? .34 : .12)) / (g ? .66 : .88));
      plan.forEach(function(q){ var v = clamp((D - q.a) / (q.b - q.a)); v = v * v * (3 - 2 * v); if (v === q.v) return; q.v = v; q.p.style.strokeDashoffset = 1 - v; q.p.style.visibility = v > 0 ? 'visible' : 'hidden'; if (q.f) q.p.style.fillOpacity = clamp((v - .55) / .45); });
      if (I !== lastI) { lastI = I; var e0 = I * 114 - 14, gr = 'linear-gradient(90deg,'; img.style.maskImage = img.style.webkitMaskImage = gr + '#000 ' + e0 + '%,transparent ' + (e0 + 14) + '%)';
        /* linka zmizí společně s kresbou, zůstane jen hotová věc */
        svg.style.opacity = 1 - sm((I - .62) / .38); svg.style.maskImage = svg.style.webkitMaskImage = 'none'; }
      var a = cur < .3 ? 0 : cur < .62 ? -2 : cur < 3.5 ? Math.min(3, Math.round(cur - .06)) : cur < 3.85 ? -2 : 4; if (a !== act) { act = a; chs.forEach(function(q, j){ q.classList.toggle('on', j === a); }); }
      if (deck && !deck.dead) { if (cur < 4.05) deck.draw(t, dt); else if (deck.vis) { deck.vis = 0; deck.draw(t, dt); deck.vis = 1; } }
    });
  }

  /* ---------- závěr: lístky se vracejí ---------- */
  var end = $('.end canvas'), d2 = null;
  if (end && window.Deck && deck) {
    ScrollTrigger.create({ trigger: '.end', start: 'top 160%', once: true, onEnter: function(){ try { d2 = Deck(end, { mode: 'ring', deck: 'listky-2.webp', portrait: 'listek-lucie.webp' }); } catch (e) {} if (d2) { d2.s = 1; d2.intro = 1; } } });
    gsap.ticker.add(function(t, ms){ if (!d2 || d2.dead) return; var r = end.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; var p = clamp((innerHeight - r.top) / innerHeight); d2.s = 1.35 - p * .35; d2.vis = p; d2.draw(t, Math.min(ms / 1000, .05)); });
  }

  /* ---------- časová osa ---------- */
  $$('.lanes').forEach(function(l){
    var tl = gsap.timeline({ scrollTrigger: { trigger: l, start: 'top 78%', end: 'bottom 82%', scrub: .6 } });
    $$('.lane', l).forEach(function(r, k){ tl.fromTo($('i', r), { clipPath: 'inset(-10px 100% -10px -10px)' }, { clipPath: 'inset(-10px -10px -10px -10px)', duration: 1, ease: 'none' }, k * .42).fromTo($('span', r), { opacity: 0 }, { opacity: 1, duration: .35, ease: 'none' }, k * .42 + .1); });
  });

  /* ---------- klidné odhalování ---------- */
  $$('.sec .h-l, .sec .h2, .work .h2, .block-head h2, .end h2').forEach(function(h){
    var parts = h.innerHTML.split(/<br\s*\/?>/i); h.innerHTML = parts.map(function(x){ return '<span class="lnw"><span>' + x + '</span></span>'; }).join('');
    gsap.from($$('.lnw>span', h), { yPercent: 112, duration: 1.15, ease: 'expo.out', stagger: .09, scrollTrigger: { trigger: h, start: 'top 90%', once: true } });
  });
  $$('.services,.steps4,.principles,.timeline,.numlist,.ticks,.metrics,.glance,.now3,.grid2').forEach(function(l){
    l.removeAttribute('data-reveal'); var it = [].slice.call(l.children);
    gsap.from(it, { y: 26, opacity: 0, duration: .9, ease: 'power3.out', stagger: { amount: Math.min(.4, it.length * .07) }, scrollTrigger: { trigger: l, start: 'top 88%', once: true } });
  });
  $$('.steps4').forEach(function(l){ gsap.fromTo(l, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: l, start: 'top 80%', end: 'bottom 55%', scrub: .5 } }); });
  $$('.rail').forEach(function(r){ gsap.from(r, { x: 140, opacity: 0, duration: 1.4, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: r, start: 'top 88%', once: true } }); });
  $$('.case-hero').forEach(function(h){ var im = $('img', h); gsap.fromTo(h, { clipPath: 'inset(0 5% round 24px)' }, { clipPath: 'inset(0 0% round 0px)', ease: 'none', scrollTrigger: { trigger: h, start: 'top 78%', end: 'top 14%', scrub: true } }); gsap.fromTo(im, { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: h, start: 'top bottom', end: 'bottom 60%', scrub: true } }); });

  /* obrázek z karuselu přeroste do detailu projektu */
  $$('a.w').forEach(function(x){ x.addEventListener('click', function(ev){ if (!ev.defaultPrevented) $('.w__img', x).style.viewTransitionName = 'projekt'; }); });
  addEventListener('pageshow', function(ev){ if (ev.persisted) $$('.w__img').forEach(function(m){ m.style.viewTransitionName = ''; }); });
  addEventListener('load', function(){ ScrollTrigger.refresh(); });
})();
