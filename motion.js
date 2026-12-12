/* ===== Motion kit JS (from "1, own web"). Copy the whole file; it skips effects whose elements are missing.
   Static page: <script src="motion.js" defer></script>
   Page drawn by JS: <script src="motion.js" data-manual></script>, then call motion() after you render. ===== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const manual = document.currentScript?.hasAttribute('data-manual');

  // word-reveal + scroll-lit-text: wrap every word in <span class="w" style="--i:n">, keeping <em>/<strong> etc.
  function split(el) {
    if ($('.w', el)) return;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    let i = 0;
    nodes.forEach(n => {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t.trim()) return t && frag.append(t);
        const s = document.createElement('span');
        s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = t;
        frag.append(s);
      });
      n.replaceWith(frag);
    });
  }

  // count-up
  function countUp(el) {
    const end = el.textContent;
    if (reduced || !/\d/.test(end)) return;
    const t0 = performance.now(), dur = 1500;
    const tick = now => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      el.textContent = t < 1 ? end.replace(/\d[\d,]*/g, n => Math.round(+n.replace(/,/g, '') * e).toLocaleString('en-IN')) : end;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let started = false;
  function motion() {
    if (started) return;
    started = true;
    document.body.classList.remove('loading'); // page-fade-in
    $$('.split, [data-scrub]').forEach(split);
    motion3d();

    // fade-up, word-reveal, card-fan, dot-grid, cross-out, count-up: add .in when scrolled to
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('.count', e.target).concat(e.target.matches('.count') ? [e.target] : []).forEach(countUp);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-reveal], [data-io]').forEach(el => io.observe(el));

    const top = $('#top'), wa = $('#waFloat, .wa-float'), scrubs = $$('[data-scrub]'), stepList = $('.steps');
    const clamp = v => Math.max(0, Math.min(1, v));
    // header-on-scroll, whatsapp-button, scroll-lit-text, progress-steps
    const onScroll = () => {
      const vh = innerHeight;
      top?.classList.toggle('scrolled', scrollY > 20);
      wa?.classList.toggle('show', scrollY > vh * .9);
      scrubs.forEach(el => {
        const r = el.getBoundingClientRect(), ws = $$('.w', el);
        const p = clamp((vh * .9 - r.top) / (r.height + vh * .45));
        ws.forEach((w, i) => w.classList.toggle('lit', reduced || i < p * ws.length + .5));
      });
      if (stepList) {
        const r = stepList.getBoundingClientRect(), p = clamp((vh * .62 - r.top) / r.height);
        stepList.style.setProperty('--p', p);
        $$('.step', stepList).forEach(s => s.classList.toggle('on', s.getBoundingClientRect().top < vh * .62));
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();

    // giant-name: scale the name to fill the width (wordmark needs one inner <span>)
    const wm = $('.wordmark');
    const fit = () => { if (!wm?.firstElementChild) return; wm.style.fontSize = '100px'; wm.style.fontSize = Math.min(240, 100 * wm.clientWidth / wm.firstElementChild.offsetWidth) + 'px'; };
    fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit);

    if (reduced || matchMedia('(hover: none)').matches) return;

    // mouse-glow, spotlight-cards, card-fan parallax, 3d-tilt
    const glow = $('.fx-cursor'), fan = $('.fan-in');
    let mx = -999, my = -999, gx = mx, gy = my;
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      const spot = e.target.closest?.('.spot');
      if (spot) { const r = spot.getBoundingClientRect(); spot.style.setProperty('--x', `${mx - r.left}px`); spot.style.setProperty('--y', `${my - r.top}px`); }
      if (fan && scrollY < innerHeight) {
        fan.style.setProperty('--ry', `${(mx / innerWidth - .5) * 10}deg`);
        fan.style.setProperty('--rx', `${(.5 - my / innerHeight) * 6}deg`);
      }
    }, { passive: true });
    if (glow) (function loop() {
      gx += (mx - gx) * .12; gy += (my - gy) * .12;
      glow.style.setProperty('--mx', `${gx}px`); glow.style.setProperty('--my', `${gy}px`);
      requestAnimationFrame(loop);
    })();
    $$('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ty', `${((e.clientX - r.left) / r.width - .5) * 10}deg`);
        el.style.setProperty('--tx', `${(.5 - (e.clientY - r.top) / r.height) * 10}deg`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--tx', '0deg'); el.style.setProperty('--ty', '0deg'); });
    });
// fire-embers: glowing sparks rise from the bottom of the hero; runs only while on screen
(() => {
  const c = document.querySelector('.embers');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const x = c.getContext('2d'), N = innerWidth < 700 ? 45 : 90, P = [];
  let w, h, on = true;
  const size = () => { const d = Math.min(devicePixelRatio, 2); w = c.offsetWidth; h = c.offsetHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
  const spawn = (p = {}) => Object.assign(p, { x: Math.random() * w, y: h + Math.random() * h * .6, r: .6 + Math.random() * 2.2,
    vy: .4 + Math.random() * 1.3, sway: Math.random() * 6.28, life: 1 });
  size(); addEventListener('resize', size);
  for (let i = 0; i < N; i++) P.push(Object.assign(spawn({}), { y: Math.random() * h })); // first frame: already spread out
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(tick); }).observe(c);
  function tick() {
    if (!on) return;
    x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
    for (const p of P) {
      p.y -= p.vy; p.sway += .03; p.x += Math.sin(p.sway) * .6; p.life = Math.min(1, p.y / h * 1.4);
      if (p.y < -10) spawn(p);
      const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `rgba(255,${180 + p.r * 20 | 0},90,${p.life})`); g.addColorStop(1, 'rgba(255,80,20,0)');
      x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r * 4, 0, 6.28); x.fill();
    }
    requestAnimationFrame(tick);
  }
})();
  }

  // ================= 3D =================
  // run fn(time) every frame, only while el is on screen
  function animate(el, fn) {
    let id = 0;
    const loop = t => { fn(t); id = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !id) id = requestAnimationFrame(loop);
      else if (!e.isIntersecting && id) { cancelAnimationFrame(id); id = 0; }
    }).observe(el);
  }

  // drag sideways to spin; after release it eases back to the auto speed (deg or rad per second)
  function spinner(el, auto, perPx) {
    const s = { rot: 0, v: auto, drag: null, last: 0 };
    el.addEventListener('pointerdown', e => { s.drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      const d = s.drag; if (!d) return;
      const step = (e.clientX - d.x) * perPx;
      s.v = step / Math.max(.008, (e.timeStamp - d.t) / 1000);
      s.rot += step; s.dy = (s.dy || 0) + (e.clientY - d.y) * perPx;
      Object.assign(d, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { s.drag = null; }));
    s.tick = (t, target = auto) => {
      const dt = Math.min(.05, (t - (s.last || t)) / 1000); s.last = t;
      if (!s.drag) { s.v += (target - s.v) * Math.min(1, dt * 1.5); s.rot += s.v * dt; }
    };
    return s;
  }

  function motion3d() {
    const hover = !matchMedia('(hover: none)').matches;
    const wrap = (el, cls) => { const w = document.createElement(el.tagName === 'SPAN' ? 'span' : 'div'); w.className = cls; w.append(...el.children); el.append(w); return w; };

    // 3d-carousel: ring of cards, spins by itself, slows on hover, drag to spin
    $$('.carousel-3d').forEach(el => {
      const ring = wrap(el, 'c3d-ring'), items = [...ring.children], n = items.length;
      if (n < 3) return;
      el.style.setProperty('--n', n);
      items.forEach((it, k) => it.style.setProperty('--k', k));
      const size = () => el.style.setProperty('--r', `${ring.offsetWidth / 2 / Math.tan(Math.PI / n) + 40}px`);
      size(); addEventListener('resize', size);
      const auto = reduced ? 0 : -10, s = spinner(el, auto, .35);
      const draw = t => {
        s.tick(t, el.matches(':hover') ? 0 : auto);
        ring.style.setProperty('--rot', `${s.rot}deg`);
        items.forEach((it, k) => it.style.setProperty('--f', ((Math.cos((k * 360 / n + s.rot) * Math.PI / 180) + 1) / 2).toFixed(3)));
      };
      animate(el, draw);
    });

    // flip-card: tap to flip on touch screens (hover flips on desktop)
    if (!hover) $$('.flip').forEach(el => el.addEventListener('click', () => el.classList.toggle('on')));

    // word-cube: words on the sides of a turning prism
    $$('.word-cube').forEach(el => {
      const faces = [...el.children], n = faces.length;
      if (n < 2) return;
      const inner = wrap(el, 'wc-in');
      faces.forEach((f, k) => f.style.setProperty('--k', k));
      inner.style.setProperty('--n', n);
      el.style.setProperty('--n', n);
      el.style.setProperty('--r', `${.575 / Math.tan(Math.PI / n)}em`);
      if (reduced) return;
      let step = 0;
      setInterval(() => inner.style.setProperty('--s', ++step), 2200);
    });

    // depth-layers: scene turns toward the mouse, .layer children float at different depths
    const scenes = $$('.depth');
    if (scenes.length && hover && !reduced) addEventListener('pointermove', e => scenes.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const c = v => Math.max(-1, Math.min(1, v)).toFixed(3);
      el.style.setProperty('--dx', c((e.clientX - r.left) / r.width * 2 - 1));
      el.style.setProperty('--dy', c((e.clientY - r.top) / r.height * 2 - 1));
    }), { passive: true });

    // screen-rise + stack-cards: driven by scroll position
    const rises = $$('.rise'), stacks = $$('.stack');
    if (!reduced && (rises.length || stacks.length)) {
      const clamp = v => Math.max(0, Math.min(1, v));
      stacks.forEach(st => [...st.children].forEach((c, k) => c.style.setProperty('--k', k)));
      const onScroll = () => {
        const vh = innerHeight;
        rises.forEach(el => el.style.setProperty('--p', clamp((vh - el.getBoundingClientRect().top) / (vh * .75)).toFixed(3)));
        stacks.forEach(st => {
          const cards = [...st.children];
          cards.forEach((c, i) => {
            const next = cards[i + 1];
            const s = next ? clamp(1 - (next.getBoundingClientRect().top - c.getBoundingClientRect().top) / c.offsetHeight) : 0;
            c.style.setProperty('--s', s.toFixed(3));
          });
        });
      };
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll);
      onScroll();
    }

    // dot-globe: <canvas class="dot-globe">, dots on a turning sphere, drag to spin. Colours: CSS color + --accent
    $$('canvas.dot-globe').forEach(cv => {
      const ctx = cv.getContext('2d'), N = 900, pts = [];
      for (let i = 0; i < N; i++) { // fibonacci sphere: evenly spread dots
        const y = 1 - (i + .5) / N * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
        pts.push([Math.cos(th) * rr, y, Math.sin(th) * rr, i % 29 === 0]);
      }
      let w = 0, h = 0, dpr = 1, tilt = -.35;
      const cs = getComputedStyle(cv), col = cs.color, acc = cs.getPropertyValue('--accent').trim() || '#ff6a1f';
      const s = spinner(cv, reduced ? 0 : .3, .01);
      const draw = t => {
        s.tick(t);
        if (s.dy) { tilt = Math.max(-1.2, Math.min(1.2, tilt - s.dy)); s.dy = 0; }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
        const R = Math.min(w, h) * .4, cx = w / 2, cy = h / 2;
        const sa = Math.sin(s.rot), ca = Math.cos(s.rot), sb = Math.sin(tilt), cb = Math.cos(tilt);
        pts.forEach(([x, y, z, hot], i) => {
          const x1 = x * ca + z * sa, z1 = z * ca - x * sa;   // spin
          const y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb; // tilt
          const p = 3 / (3 - z2), front = (z2 + 1) / 2, px = cx + x1 * R * p, py = cy + y2 * R * p;
          ctx.globalAlpha = .1 + front * .9; ctx.fillStyle = hot ? acc : col;
          ctx.beginPath(); ctx.arc(px, py, (hot ? 2.4 : 1.1) * p, 0, 7); ctx.fill();
          if (hot && front > .5 && !reduced) { // pulse ring on accent dots
            const ph = (t / 1800 + i * .37) % 1;
            ctx.globalAlpha = (front - .5) * 1.2 * (1 - ph); ctx.strokeStyle = acc;
            ctx.beginPath(); ctx.arc(px, py, 2.4 + ph * 12, 0, 7); ctx.stroke();
          }
        });
      };
      new ResizeObserver(() => {
        dpr = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight;
        cv.width = w * dpr; cv.height = h * dpr; draw(performance.now());
      }).observe(cv);
      if (!reduced) animate(cv, draw);
    });

    // orbit-icons: count the items for the CSS
    $$('.orbit').forEach(el => {
      const items = $$('.orbit-item', el);
      el.style.setProperty('--n', items.length);
      items.forEach((it, k) => it.style.setProperty('--k', k));
    });
  }

  window.motion = motion;
  if (!manual) document.readyState === 'loading' ? addEventListener('DOMContentLoaded', motion) : motion();
})();
