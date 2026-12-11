/* Raqm — studio redesign interactions (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- rolling letters: each char stacked twice, slides up on hover ---- */
  $$('[data-roll]').forEach(el => {
    const t = el.textContent;
    el.setAttribute('aria-label', t);
    el.textContent = '';
    [...t].forEach((c, i) => {
      const ch = document.createElement('span');
      ch.className = 'ch'; ch.style.setProperty('--i', i); ch.setAttribute('aria-hidden', 'true');
      ch.innerHTML = `<span>${c}</span><span>${c}</span>`;
      el.appendChild(ch);
    });
  });

  /* ---- 3D extruded logos: stacked masked layers along Z (any .mark3d) ---- */
  let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const marks = $$('.mark3d').map((m3, k) => {
    const N = innerWidth < 700 ? 22 : 40;            // layer count
    const grey = m3.classList.contains('grey');
    let html = '';
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const cls = i === 0 ? 'front' : i === N - 1 ? 'back' : '';
      // side walls: rim light near the face fading back (cyan/black, or grey for .grey)
      const rim = Math.max(0, 1 - t * 2.4);
      const side = grey
        ? `linear-gradient(140deg,rgba(235,234,230,${(.5 * rim).toFixed(2)}),rgb(${lerp(150, 52, t)},${lerp(149, 51, t)},${lerp(146, 50, t)}) 60%)`
        : `linear-gradient(140deg,rgba(0,237,255,${(.55 * rim).toFixed(2)}),rgb(${lerp(30, 3, t)},${lerp(33, 4, t)},${lerp(34, 5, t)}) 60%)`;
      const dside = `rgb(0,${lerp(170, 45, t)},${lerp(185, 52, t)})`;
      html += `<div class="l ${cls}" data-z="${t}">` +
        `<div class="b"${cls ? '' : ` style="background:${side}"`}></div>` +
        `<div class="d"${cls ? '' : ` style="background:${dside}"`}></div></div>`;
    }
    m3.innerHTML = html;
    return { el: m3, layers: $$('.l', m3), dir: parseFloat(m3.dataset.dir || 1), phase: k * 1.7, pin: m3.hasAttribute('data-pin') ? m3.closest('.intro') : null };
  });
  const placeMarks = () => marks.forEach(m => {
    const d = m.el.offsetWidth * 0.28;               // extrusion depth ~28% of width (Velorn)
    m.layers.forEach(l => l.style.transform = `translateZ(${(.5 - l.dataset.z) * d}px)`);
  });
  placeMarks(); addEventListener('resize', placeMarks);
  const spin = now => {
    cx += (mx - cx) * .05; cy += (my - cy) * .05;
    const vh = innerHeight;
    marks.forEach(m => {
      const r = m.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;   // off-screen: skip
      let ry, rx, rz = 0;
      const ty = Math.sin(now / 1900 + m.phase) * 12;
      if (m.pin) {
        // pinned, Velorn timing: settles face-on at 1/3 screen, then ~95° per screen of scroll
        const c = m.pin.getBoundingClientRect();
        const v = Math.max(0, -c.top) / vh;                  // screens scrolled into the intro
        const settle = Math.max(0, 1 - v / .33);             // 1 → 0 over the first third of a screen
        ry = v < .33 ? 16 * settle : (v - .33) * 95;
        ry += Math.sin(now / 2600) * 2 + cx * 6;
        rx = 12 * settle + Math.cos(now / 3400) * 1.5 - cy * 4;
        rz = 0;
      } else {
        const p = (vh - r.top) / (vh + r.height);          // 0 → 1 while passing through view
        ry = m.dir * (Math.sin(now / 2600 + m.phase) * 24 + p * 90 - 40) + cx * 40;
        rx = Math.cos(now / 3400 + m.phase) * 8 - cy * 22 + 6;
      }
      m.el.style.transform = `translateY(${ty}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      m.el.style.setProperty('--sx', (ry * 1.6).toFixed(1));
    });
    requestAnimationFrame(spin);
  };
  if (reduce) marks.forEach(m => m.el.style.transform = `rotateY(${m.dir * -22}deg) rotateX(6deg)`);
  else requestAnimationFrame(spin);

  /* ---- headline line masks: split on <br> ---- */
  $$('[data-lines]').forEach(el => {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map((p, i) => `<span class="ln"><span style="--i:${i}">${p}</span></span>`).join('');
  });

  /* ---- reveal on scroll ---- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  $$('.rv,.lines').forEach(el => io.observe(el));

  /* ---- menu ---- */
  const btn = $('#menuBtn');
  const setNav = open => {
    document.body.classList.toggle('nav-open', open);
    btn.setAttribute('aria-expanded', open);
    const lbl = $('[data-roll]', btn); if (lbl) $$('.ch', lbl).forEach((c, i) => {
      const word = open ? 'CLOSE' : 'MENU'; const ch = word[i] || '';
      c.innerHTML = `<span>${ch}</span><span>${ch}</span>`;
    });
    // add/remove extra char slot for CLOSE (5) vs MENU (4)
    if (lbl) {
      const need = open ? 5 : 4, have = lbl.children.length;
      if (have < need) { const ch = document.createElement('span'); ch.className = 'ch'; ch.style.setProperty('--i', have); ch.innerHTML = '<span>E</span><span>E</span>'; lbl.appendChild(ch); }
      if (have > need) lbl.lastElementChild.remove();
    }
  };
  btn.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
  $('#navVeil').addEventListener('click', () => setNav(false));
  $$('#nav a').forEach(a => a.addEventListener('click', () => setNav(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });

  /* ---- scroll-linked parallax / drift / works tilt ---- */
  const para = $$('[data-parallax]'), drift = $$('[data-drift]'), cards = $$('.work-card');
  const float = $('#floatCard');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = innerHeight;
    para.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      const p = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.parallax);
      el.style.transform = `translate3d(0,${p}px,0)`;
    });
    drift.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      const p = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.drift);
      el.style.translate = `0 ${p}px`;
    });
    cards.forEach(el => {
      const r = el.getBoundingClientRect();
      const k = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      el.style.translate = `0 ${k * 60}px`;
    });
    // hide floating card over the footer
    const f = $('.foot').getBoundingClientRect().top < vh * .9;
    float.classList.toggle('hide', f);
  };
  if (!reduce) addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  setInterval(() => float.classList.toggle('flip'), 3200);

  /* ---- clients carousel ---- */
  const clients = [
    ['MSI', 'Technology', 'assets/img/1.png'],
    ['Mansour Group', 'Consumer goods', 'assets/img/2.png'],
    ['COP27', 'Global event', 'assets/img/3.png'],
    ['Gold’s Gym', 'Fitness', 'assets/img/4.png'],
    ['Helnan Palace', 'Hospitality', 'assets/img/5.png'],
    ['Al Ittihad Club', 'Sports', 'assets/img/6.png', 'keep'],
    ['Beit El Gomla', 'Retail', 'assets/img/7.png'],
    ['Al-Asdekaa', 'Food & beverage', 'assets/img/8.png'],
    ['Orouba Misr', 'Real estate', 'assets/img/9.png'],
    ['Cardoo', 'Consumer tech', 'assets/img/10.png'],
    ['Bruxie’s', 'Food & beverage', 'assets/img/11.png']
  ];
  const track = $('#track');
  track.innerHTML = clients.map(([n, c, src, k], i) => `
    <article class="client">
      <div class="meta"><div><strong>${n}</strong><span class="mono">${c}</span></div><span class="idx">(${String(i + 1).padStart(2, '0')})</span></div>
      <div class="pic"><img src="${src}" alt="${n} logo" loading="lazy" draggable="false" class="${k || ''}"></div>
    </article>`).join('');
  const step = () => track.querySelector('.client').getBoundingClientRect().width + 12;
  $('#cPrev').onclick = () => track.scrollBy({ left: -step(), behavior: 'smooth' });
  $('#cNext').onclick = () => track.scrollBy({ left: step(), behavior: 'smooth' });
  // drag to scroll
  let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 3) moved = true; track.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('drag'); });

  /* ---- DRAG cursor ---- */
  const cur = $('#cursor');
  if (matchMedia('(hover:hover)').matches) {
    addEventListener('pointermove', e => { cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; }, { passive: true });
    $$('[data-cursor]').forEach(el => {
      el.addEventListener('pointerenter', () => { cur.textContent = el.dataset.cursor; cur.classList.add('on'); });
      el.addEventListener('pointerleave', () => cur.classList.remove('on'));
    });
  }

  /* ---- project notes slider ---- */
  const notes = [
    ['MSI Egypt', 'Community events', 'assets/img/1.png', 'Working with MSI Egypt was all about energy and connection: media coverage, the right influencers and engaging activities. Events that made a buzz.'],
    ['Mansour Group', 'Launching new products', 'assets/img/2.png', 'From the campaign message to eye-catching promotions, we made sure the launch turned heads. Our goal was simple: make the new products impossible to miss.'],
    ['Orouba Misr', 'Advertising & website', 'assets/img/9.png', 'We brought their coastal developments into the spotlight with campaigns that captured the spirit of each destination, and we’re building their new website.'],
    ['Al-Asdekaa', 'Marketing material & website', 'assets/img/8.png', 'Dairy, feteer and coffee, each with its own standout identity. New visuals, every e-commerce image revamped, and a branch launch that became the talk of the town.'],
    ['Cardoo', 'Product ad', 'assets/img/10.png', 'Bold, product-driven ads for their smart watch and earbuds, capturing not just how they work, but how they fit into everyday life.']
  ];
  const qText = $('#qText'), qLogo = $('#qLogo'), qCount = $('#qCount'), qPeople = $('#qPeople');
  qPeople.innerHTML = notes.map(([n, r], i) => `<button data-i="${i}"><strong>${n}</strong><span>${r}</span></button>`).join('');
  let qi = 0, qTimer;
  const showQ = (i, instant) => {
    qi = (i + notes.length) % notes.length;
    const [n, , src, t] = notes[qi];
    const apply = () => {
      qText.textContent = t; qLogo.src = src; qLogo.alt = n + ' logo';
      qCount.textContent = `${String(qi + 1).padStart(2, '0')} / ${String(notes.length).padStart(2, '0')}`;
      $$('button', qPeople).forEach((b, j) => b.classList.toggle('on', j === qi));
      qText.classList.remove('fade'); qLogo.classList.remove('fade');
    };
    if (instant) return apply();
    qText.classList.add('fade'); qLogo.classList.add('fade');
    setTimeout(apply, 350);
  };
  const autoQ = () => { clearInterval(qTimer); qTimer = setInterval(() => showQ(qi + 1), 7000); };
  $('#qPrev').onclick = () => { showQ(qi - 1); autoQ(); };
  $('#qNext').onclick = () => { showQ(qi + 1); autoQ(); };
  qPeople.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { showQ(+b.dataset.i); autoQ(); } });
  showQ(0, true); autoQ();

  $('#yr').textContent = new Date().getFullYear();

  /* ---- mini runner game in the approach tile ---- */
  const cv = $('#game'), ctx = cv.getContext('2d'), scoreEl = $('#score'), startBtn = $('#startGame');
  const INK = '#001417';
  const mark = new Image(); mark.src = 'img/logo.png';
  let W, H, ground, g, running = false, over = false, raf, t0;
  const size = () => {
    const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
    cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    W = r.width; H = r.height; ground = H - 24;
  };
  const reset = () => {
    g = { y: 0, vy: 0, obs: [], speed: 5.2, score: 0, next: 60, dust: [] };
    over = false;
  };
  const jump = () => {
    if (!running) return start();
    if (over) { reset(); return; }
    if (g.y === 0) g.vy = 11.5;
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    // ground with dashes
    ctx.strokeStyle = INK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ground + .5); ctx.lineTo(W, ground + .5); ctx.stroke();
    g.dust.forEach(d => ctx.fillRect(d.x, ground + 6 + d.y, d.w, 1));
    // player = Raqm mark
    const ps = 46, px = 60, py = ground - ps - g.y;
    if (mark.complete) { ctx.save(); ctx.filter = 'brightness(0)'; ctx.drawImage(mark, px, py, ps, ps); ctx.restore(); }
    // obstacles = little blocks / bars
    ctx.fillStyle = INK;
    g.obs.forEach(o => ctx.fillRect(o.x, ground - o.h, o.w, o.h));
    ctx.font = '12px "IBM Plex Mono", monospace';
    if (!running) { ctx.textAlign = 'center'; ctx.fillText('PRESS START — SPACE / TAP TO JUMP', W / 2, H / 2 - 20); }
    if (over) { ctx.textAlign = 'center'; ctx.fillText('GAME OVER — TAP TO RETRY', W / 2, H / 2 - 20); }
  };
  const tick = () => {
    if (!over) {
      g.vy -= .62; g.y = Math.max(0, g.y + g.vy); if (g.y === 0) g.vy = 0;
      g.speed += .0025; g.score += .2;
      if (--g.next <= 0) { const h = 18 + Math.random() * 34; g.obs.push({ x: W + 10, w: 10 + Math.random() * 16, h }); g.next = 55 + Math.random() * 70; }
      g.obs.forEach(o => o.x -= g.speed); g.obs = g.obs.filter(o => o.x > -40);
      if (Math.random() < .3) g.dust.push({ x: W, y: Math.random() * 12, w: 2 + Math.random() * 6 });
      g.dust.forEach(d => d.x -= g.speed); g.dust = g.dust.filter(d => d.x > -10);
      const px = 66, pw = 34, py = ground - 42 - g.y;
      if (g.obs.some(o => px < o.x + o.w && px + pw > o.x && py + 40 > ground - o.h)) over = true;
      scoreEl.textContent = String(Math.floor(g.score)).padStart(4, '0');
    }
    draw(); raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (running && !over) return;
    reset(); running = true; cancelAnimationFrame(raf); tick();
    startBtn.querySelector('[data-roll]')?.setAttribute('aria-label', 'Restart');
  };
  size(); reset(); mark.onload = draw; draw();
  addEventListener('resize', () => { size(); draw(); });
  startBtn.addEventListener('click', start);
  cv.addEventListener('pointerdown', jump);
  addEventListener('keydown', e => {
    if (e.code !== 'Space' || !running) return;
    const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    e.preventDefault(); jump();
  });
  // pause when off-screen
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && running) { cancelAnimationFrame(raf); running = false; draw(); } }).observe(cv);
})();
