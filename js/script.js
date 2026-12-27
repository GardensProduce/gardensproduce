// =========================================================
// Gardens Produce Inc. — Movimiento e interacción
// =========================================================
{
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);

  // ---------- Si una foto no se encuentra, muestra la foto de muestra ----------
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    const useFallback = () => {
      if (!img.src.endsWith(img.dataset.fallback)) img.src = img.dataset.fallback;
    };
    img.addEventListener('error', useFallback);
    if (img.complete && img.naturalWidth === 0) useFallback();
  });

  // ---------- Encabezado con sombra al bajar ----------
  const header = $('header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Menú del celular ----------
  const menuToggle = $('menuToggle');
  const nav = $('nav');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    menuToggle.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.querySelectorAll('a, button').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // ---------- Título que se vuelve blanco encima de la foto ----------
  const title = $('heroTitle');
  const photo = $('heroPhoto');
  if (title && photo) {
    const cutTitle = () => {
      const cut = photo.getBoundingClientRect().left - title.getBoundingClientRect().left;
      title.style.setProperty('--cut', Math.max(0, cut) + 'px');
    };
    const titleObserver = new ResizeObserver(cutTitle);
    titleObserver.observe(document.body);
    if (document.fonts) document.fonts.ready.then(cutTitle);
  }

  // ---------- Botón de pausa (sirve para cualquier video) ----------
  const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>';
  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
  const setBtn = (btn, playing) => {
    btn.innerHTML = playing ? pauseIcon : playIcon;
    btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
  };

  // Video sencillo (página Produce)
  const video = $('bandVideo');
  const videoBtn = $('videoBtn');
  if (video && videoBtn) {
    const setVideo = play => { if (play) video.play().catch(() => {}); else video.pause(); setBtn(videoBtn, play); };
    if (reduceMotion) setVideo(false);
    videoBtn.addEventListener('click', () => setVideo(video.paused));
  }

  // ---------- Video de cine del inicio: varias tomas con fundido ----------
  const cine = $('cine');
  if (cine) {
    const players = cine.querySelectorAll('.cine__video');
    const cineBtn = $('cineBtn');
    let list = cine.dataset.videos.split(',').map(v => v.trim()).filter(Boolean);
    const speeds = {};
    (cine.dataset.speeds || '').split(',').forEach((v, k) => { if (list[k]) speeds[list[k]] = parseFloat(v) || 1; });
    const brand = cine.querySelector('.cine__brand');
    const popLogo = (first) => {
      if (reduceMotion || !brand) return;
      brand.classList.remove('is-first', 'is-pop'); void brand.offsetWidth;
      brand.classList.add(first ? 'is-first' : 'is-pop');
    };
    const flare = () => {
      if (reduceMotion) return;
      cine.classList.remove('is-switching'); void cine.offsetWidth; cine.classList.add('is-switching');
    };
    let idx = 0, cur = 0, paused = reduceMotion, switching = false;

    const load = (player, i) => {
      player.src = list[i]; player.load();
      const r = speeds[list[i]] || 1;
      player.defaultPlaybackRate = r; player.playbackRate = r;
      player.addEventListener('loadedmetadata', () => { player.playbackRate = r; }, { once: true });
    };
    const next = () => {
      if (list.length < 2) return;
      switching = true;
      const nxt = 1 - cur;
      idx = (idx + 1) % list.length;
      load(players[nxt], idx);
      players[nxt].play().catch(() => {});
      flare();
      players[nxt].classList.remove('is-leaving');
      players[nxt].classList.add('is-on');
      players[cur].classList.remove('is-on');
      players[cur].classList.add('is-leaving');
      const old = players[cur];
      setTimeout(() => old.classList.remove('is-leaving'), 1900);
      cur = nxt;
      setTimeout(() => popLogo(false), 500);
      setTimeout(() => { switching = false; }, 1700);
    };
    players.forEach(p => {
      // si un video no existe, lo quita de la lista
      p.addEventListener('error', () => {
        const bad = p.getAttribute('src');
        list = list.filter(v => v !== bad);
        if (p === players[cur] && list.length) { idx = idx % list.length; load(p, idx); if (!paused) p.play().catch(() => {}); }
      });
      // empieza el fundido un poco antes de que termine la toma
      p.addEventListener('timeupdate', () => {
        if (p !== players[cur] || switching || !isFinite(p.duration) || !p.duration) return;
        const left = (p.duration - p.currentTime) / (p.playbackRate || 1);
        if (list.length > 1 && left < 1.4) next();
      });
      // si por algo no se hizo el cambio antes, al terminar pasa al siguiente video (o repite si es el unico)
      p.addEventListener('ended', () => {
        if (p !== players[cur]) return;
        if (list.length < 2) { p.currentTime = 0; p.play().catch(() => {}); return; }
        switching = false; next();
      });
    });

    load(players[0], 0);
    if (!paused) players[0].play().catch(() => {});
    popLogo(true);
    setBtn(cineBtn, !paused);
    cineBtn.addEventListener('click', () => {
      paused = !paused;
      if (paused) players[cur].pause(); else players[cur].play().catch(() => {});
      setBtn(cineBtn, !paused);
    });
  }

  // ---------- Reseñas: flechas y teclado ----------
  const slider = $('slider');
  if (slider) {
    const step = () => (slider.querySelector('.review')?.offsetWidth || 340) + 24;
    $('prev').addEventListener('click', () => slider.scrollBy({ left: -step() }));
    $('next').addEventListener('click', () => {
      const atEnd = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 4;
      atEnd ? slider.scrollTo({ left: 0 }) : slider.scrollBy({ left: step() });
    });
    slider.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); slider.scrollBy({ left: step() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); slider.scrollBy({ left: -step() }); }
    });
  }

  // ---------- Capas que se mueven al bajar (efecto de profundidad) ----------
  const movers = document.querySelectorAll('[data-speed]');
  if (movers.length && !reduceMotion) {
    let ticking = false;
    const moveLayers = () => {
      movers.forEach(el => {
        const host = el.closest('.scene') || el.parentElement;
        const r = host.getBoundingClientRect();
        const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        const speed = parseFloat(el.dataset.speed) || 0;
        const rot = parseFloat(el.dataset.rot) || 0;
        el.style.transform = `translate3d(0, ${(p * speed).toFixed(1)}px, 0) rotate(${(p * rot).toFixed(2)}deg)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(moveLayers); }
    }, { passive: true });
    window.addEventListener('resize', moveLayers);
    moveLayers();
  }

  // ---------- Elementos que aparecen al bajar ----------
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); revealObserver.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 3) * 0.12}s`;
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  // ---------- Ventana emergente (se abre sola una vez a los 5 segundos) ----------
  const modal = $('modal');
  const openModal = () => { modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); };
  const closeModal = () => { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); };
  document.querySelectorAll('[data-open-modal]').forEach(b => b.addEventListener('click', openModal));
  document.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); setMenu(false); } });

  let seen = false;
  try { seen = sessionStorage.getItem('gp-modal') === '1'; } catch (e) {}
  if (false) { // false = la ventana "Let's work together" ya no se abre sola
    setTimeout(() => {
      openModal();
      try { sessionStorage.setItem('gp-modal', '1'); } catch (e) {}
    }, 5000);
  }

  // ---------- Formularios ----------
  // ---------- Formularios: los mensajes llegan a gardensproduce@gmail.com (Web3Forms) ----------
  const W3F_KEY = 'd23f0276-1d14-4497-959d-300708cc12b5';
  const noteFor = (form) => {
    let n = form.querySelector('.form__note');
    if (!n) { n = document.createElement('p'); n.className = 'form__note'; n.setAttribute('role', 'status'); form.appendChild(n); }
    return n;
  };
  const sendForm = async (form, fields) => {
    const btn = form.querySelector('button[type="submit"]'), note = noteFor(form), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending…'; note.textContent = ''; note.classList.remove('is-ok', 'is-err');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.assign({ access_key: W3F_KEY, from_name: 'Gardens Produce Website', botcheck: '' }, fields))
      });
      const out = await res.json();
      if (!out.success) throw new Error(out.message || 'error');
      form.reset();
      note.textContent = 'Thank you! We got your message and will contact you soon.';
      note.classList.add('is-ok');
    } catch (err) {
      note.innerHTML = 'Sorry, it did not send. Please call <a href="tel:5716459610">(571) 645-9610</a> or <a href="https://wa.me/15716459610" target="_blank" rel="noopener">message us on WhatsApp</a>.';
      note.classList.add('is-err');
    }
    btn.disabled = false; btn.textContent = label;
  };
  const quoteForm = (formId, nameId, emailId, where) => {
    const f = $(formId); if (!f) return;
    f.addEventListener('submit', e => {
      e.preventDefault();
      sendForm(f, { subject: `Quote request from ${$(nameId).value}`, name: $(nameId).value, email: $(emailId).value,
        message: `Quote request sent from the website (${where}).`, replyto: $(emailId).value });
    });
  };
  quoteForm('bandForm', 'bandName', 'bandEmail', 'Become a Customer');
  quoteForm('modalForm', 'modalName', 'modalEmail', 'Get a Quote window');

  const form = $('contactForm');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const biz = d.get('business') ? ' – ' + d.get('business') : '';
    sendForm(form, { subject: `Website message from ${d.get('name')}${biz}`, name: d.get('name'), business: d.get('business') || '',
      email: d.get('email'), message: d.get('message'), replyto: d.get('email') });
  });

  // ---------- Año automático ----------
  $('year').textContent = new Date().getFullYear();
}

// ---------- Videos de fondo (como el del mercado): arrancarlos siempre, sin sonido ----------
document.querySelectorAll('video.band__video').forEach(v => {
  v.muted = true;
  const go = () => v.play().catch(() => {});
  if (v.readyState >= 2) go(); else v.addEventListener('loadeddata', go, { once: true });
  // si el navegador lo detiene, intentarlo otra vez cuando se vea en pantalla
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && v.paused) go(); })).observe(v);
  }
});

// ---------- Galeria de videos: el video grande y las miniaturas ----------
(() => {
  const player = document.querySelector('.vids__player');
  const video = document.getElementById('vidsVideo');
  if (!player || !video) return;
  const playBtn = document.getElementById('vidsPlay');
  const now = document.getElementById('vidsNow');
  const items = document.querySelectorAll('.vids__item');
  const play = () => video.play().catch(() => {});
  playBtn.addEventListener('click', play);
  video.addEventListener('play', () => { player.classList.add('is-playing'); video.controls = true; });
  video.addEventListener('pause', () => player.classList.remove('is-playing'));
  video.addEventListener('ended', () => player.classList.remove('is-playing'));
  items.forEach(it => it.addEventListener('click', () => {
    items.forEach(x => x.classList.remove('is-active'));
    it.classList.add('is-active');
    video.src = it.dataset.src; video.poster = it.dataset.poster; now.textContent = it.dataset.title;
    play();
    player.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
})();

// ---------- Galeria de videos con reproductor propio (play, volumen, tiempo, pantalla completa) ----------
(() => {
  const box = document.getElementById('vp'), v = document.getElementById('vpVideo');
  if (!box || !v) return;
  const $ = id => document.getElementById(id);
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const play = () => v.play().catch(() => {});
  const toggle = () => (v.paused ? play() : v.pause());
  let hideT;
  const showUI = () => { box.classList.add('show-ui'); clearTimeout(hideT); hideT = setTimeout(() => box.classList.remove('show-ui'), 2200); };
  const time = () => { $('vpTime').textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration); $('vpFill').style.width = (v.duration ? v.currentTime / v.duration * 100 : 0) + '%'; };

  $('vpBig').addEventListener('click', play);
  $('vpToggle').addEventListener('click', toggle);
  v.addEventListener('click', toggle);
  v.addEventListener('play', () => { box.classList.add('is-playing'); showUI(); });
  v.addEventListener('pause', () => box.classList.remove('is-playing'));
  v.addEventListener('ended', () => box.classList.remove('is-playing'));
  v.addEventListener('timeupdate', time);
  v.addEventListener('loadedmetadata', time);
  box.addEventListener('mousemove', showUI);
  box.addEventListener('touchstart', showUI, { passive: true });

  $('vpMute').addEventListener('click', () => { v.muted = !v.muted; box.classList.toggle('is-muted', v.muted); });
  $('vpVol').addEventListener('input', e => { v.volume = +e.target.value; v.muted = v.volume === 0; box.classList.toggle('is-muted', v.muted); });
  $('vpProg').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); if (v.duration) v.currentTime = (e.clientX - r.left) / r.width * v.duration; });
  $('vpFull').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (box.requestFullscreen) box.requestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();   // iPhone
  });

  document.querySelectorAll('.vp__item').forEach(it => it.addEventListener('click', () => {
    document.querySelectorAll('.vp__item').forEach(x => x.classList.remove('is-active'));
    it.classList.add('is-active');
    v.src = it.dataset.src; v.poster = it.dataset.poster; $('vpTitle').textContent = it.dataset.title;
    play();
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
})();

// ---------- Pantalla completa en el celular: el video se voltea solo a horizontal (Android) ----------
document.addEventListener('fullscreenchange', () => {
  const o = screen.orientation;
  if (!o || !o.lock) return;
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  if (document.fullscreenElement && document.fullscreenElement.id === 'vp' && isPhone) {
    o.lock('landscape').catch(() => {});
  } else if (!document.fullscreenElement && o.unlock) {
    o.unlock();
  }
});

// ---------- Clima en la barra del menu: el tiempo de hoy en el norte de Virginia, medido en Woodbridge (Open-Meteo, gratis, sin llave) ----------
// Iconos animados: Meteocons de Bas Milius (licencia MIT, gratis), en images/weather/
(() => {
  const box = document.getElementById('wx'), ico = document.getElementById('wxIco'), now = document.getElementById('wxNow');
  if (!box || !ico || !now) return;
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=38.6582&longitude=-77.2497&current=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=America%2FNew_York';
  const pick = c => {
    if (c >= 95) return ['thunderstorms-rain', 'Storms', "Storms don't change our schedule."];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['snow', 'Snow', "Snow doesn't stop us. Your order arrives on time."];
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return ['rain', 'Rain', 'Rain or shine, our trucks are on the road.'];
    if (c === 45 || c === 48) return ['fog-day', 'Fog', "Fog won't slow us down. Your order is on its way."];
    if (c === 3) return ['overcast-day', 'Cloudy', 'Your order arrives before you open your doors.'];
    if (c === 1 || c === 2) return ['partly-cloudy-day', 'Partly cloudy', 'Your order arrives before you open your doors.'];
    return ['clear-day', 'Sunny', 'Your order arrives before you open your doors.'];
  };
  fetch(url).then(r => r.json()).then(d => {
    const t = Math.round(d.current.temperature_2m), [icon, label, text] = pick(d.current.weather_code);
    ico.src = `images/weather/${icon}.svg`;
    now.innerHTML = `<b>${t}&deg;F<span class="wx__lbl"> &middot; ${label}</span></b><small>Northern Virginia</small>`;
    box.title = text;
  }).catch(() => {});   // si no hay internet, se queda el icono y el mensaje de siempre
})();

// ---------- Fresh List: buscador y botones de categoria ----------
(() => {
  const grid = document.getElementById('flGrid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.fl-card')];
  const search = document.getElementById('flSearch'), chips = document.querySelectorAll('.fl-chip');
  const count = document.getElementById('flCount'), empty = document.getElementById('flEmpty');
  let cat = 'All';
  const apply = () => {
    const q = (search.value || '').trim().toLowerCase();
    let n = 0;
    cards.forEach(c => {
      const ok = (cat === 'All' || c.dataset.cat === cat) && (!q || c.dataset.name.includes(q));
      c.hidden = !ok; if (ok) n++;
    });
    count.textContent = n + (n === 1 ? ' product' : ' products');
    empty.hidden = n > 0;
  };
  chips.forEach(b => b.addEventListener('click', () => {
    chips.forEach(x => x.classList.toggle('is-on', x === b)); cat = b.dataset.cat; apply();
  }));
  search.addEventListener('input', () => {
    if (search.value.trim() && cat !== 'All') { cat = 'All'; chips.forEach(x => x.classList.toggle('is-on', x.dataset.cat === 'All')); }
    apply();
  });
  // La lupa o la tecla "Buscar" del celular: busca, cierra el teclado y baja a los resultados
  const sform = document.getElementById('flSearchForm');
  if (sform) sform.addEventListener('submit', e => {
    e.preventDefault();
    if (search.value.trim()) { cat = 'All'; chips.forEach(x => x.classList.toggle('is-on', x.dataset.cat === 'All')); }
    apply(); search.blur();
    const target = document.getElementById('flCount') || document.getElementById('flGrid');
    const y = target.getBoundingClientRect().top + window.scrollY - 100;
    window.scrollTo({ top: y, behavior: 'smooth' });
  });
})();
