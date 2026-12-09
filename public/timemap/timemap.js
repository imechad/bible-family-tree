(async function () {
  const $ = (id) => document.getElementById(id);
  const manifest = await (await fetch('manifest.json')).json();
  const eras = manifest.eras, gl = manifest.meta.ghostLayer;
  const FADE = 600;
  // Manifest paths are rooted at the app's public/ dir ("timemap/assets/…"); this page lives in timemap/.
  const rel = (p) => String(p).replace(/^timemap\//, '');
  const GHOST_SRC = 'world.geojson';
  const fmtYear = (y) => (y < 0 ? -y + ' BCE' : y + ' CE');
  $('appTitle').textContent = manifest.meta.title;
  $('appSub').textContent = manifest.meta.subtitle;

  const map = new maplibregl.Map({
    container: 'map',
    style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#e7dcc4' } }] },
    center: [20, 25], zoom: 1.6, minZoom: 0.5, maxZoom: 8, attributionControl: false,
    renderWorldCopies: false, dragRotate: false, pitchWithRotate: false
  });
  map.touchZoomRotate.disableRotation();
  await new Promise((r) => map.on('load', r));

  map.fitBounds([[-180, -60], [180, 80]], { padding: { top: 10, left: 10, right: 10, bottom: 210 }, duration: 0 });
  const world = await (await fetch(GHOST_SRC)).json();
  map.addSource('ghost', { type: 'geojson', data: world });
  map.addLayer({ id: 'ghost-fill', type: 'fill', source: 'ghost', paint: { 'fill-color': gl.landFill } });
  map.addLayer({ id: 'ghost-line', type: 'line', source: 'ghost', paint: { 'line-color': gl.coastLine, 'line-width': 1 } });

  const isModern = (e) => e.year === 2026;
  function setGhost(e) {
    // modern era: stronger land fill + coast
    map.setPaintProperty('ghost-fill', 'fill-color', isModern(e) ? 'rgba(88, 68, 44, 0.32)' : gl.landFill);
    map.setPaintProperty('ghost-line', 'line-color', isModern(e) ? 'rgba(88, 68, 44, 0.6)' : gl.coastLine);
  }

  // ---- era rendering ----
  let active = []; // ids of layers currently shown
  let renderToken = 0;
  const failed = new Set();

  function coords(l) {
    const c = l.cornersFrom, r = c.leftEdgeLon + c.lonSpan;
    return [[c.leftEdgeLon, c.latTop], [r, c.latTop], [r, c.latBottom], [c.leftEdgeLon, c.latBottom]];
  }
  function loadImage(src) {
    return new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src; });
  }

  async function renderEra(idx) {
    const token = ++renderToken, e = eras[idx];
    setGhost(e);
    // fade out old
    const old = active; active = [];
    old.forEach((id) => { if (map.getLayer(id)) map.setPaintProperty(id, 'raster-opacity', 0); });
    setTimeout(() => old.forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    }), FADE + 80);

    const badges = $('badges'); badges.innerHTML = '';
    const shown = [];
    for (let i = 0; i < e.layers.length; i++) {
      const l = e.layers[i];
      if (!(await loadImage(rel(l.src)))) { if (!failed.has(l.src)) { failed.add(l.src); console.warn('layer image missing, skipped:', l.src); } continue; }
      if (token !== renderToken) return; // superseded
      const id = `hist-${token}-${i}`;
      map.addSource(id, { type: 'image', url: rel(l.src), coordinates: coords(l) });
      map.addLayer({ id, type: 'raster', source: id,
        paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: FADE, delay: 0 }, 'raster-fade-duration': 0, 'raster-resampling': 'linear' } }, 'ghost-line');
      active.push(id); shown.push(l);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (token !== renderToken) return;
      active.forEach((id, k) => map.getLayer(id) && map.setPaintProperty(id, 'raster-opacity', shown[k].opacity));
    }));
    shown.forEach((l) => {
      const b = document.createElement('div');
      b.className = 'badge' + (l.approximate ? ' approx' : '');
      b.textContent = l.approximate ? 'approximate placement' : 'georeferenced placement';
      badges.appendChild(b);
    });
  }

  // ---- UI ----
  const N = eras.length;
  const pos = (i) => (i / (N - 1)) * 100;
  let cur = -1;
  const stops = $('stops');
  eras.forEach((e, i) => {
    const s = document.createElement('div'); s.className = 'stop'; s.style.left = pos(i) + '%'; s.title = fmtYear(e.year) + ' — ' + e.title;
    stops.appendChild(s);
  });

  function showCards(e) {
    const el = $('cards'); el.innerHTML = '';
    if (!e.cards || !e.cards.length) { el.hidden = true; return; }
    e.cards.forEach((c) => {
      const d = document.createElement('div'); d.className = 'card';
      const img = document.createElement('img'); img.src = rel(c.img); img.alt = c.name; img.onerror = () => img.remove();
      const h = document.createElement('h3'); h.textContent = c.name;
      const dt = document.createElement('div'); dt.className = 'd'; dt.textContent = c.date;
      const cr = document.createElement('div'); cr.className = 'c'; cr.textContent = c.credit + (c.license ? ' · ' + c.license : '');
      d.append(img, h, dt, cr); el.appendChild(d);
    });
    el.hidden = false;
  }

  function setEra(i, force) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur && !force) return;
    cur = i; const e = eras[i];
    $('year').textContent = fmtYear(e.year);
    $('cov').textContent = e.coveragePct + '% mapped';
    $('etitle').textContent = e.title;
    $('edesc').textContent = e.desc;
    [...stops.children].forEach((s, k) => s.classList.toggle('on', k <= i));
    $('thumb').style.left = pos(i) + '%'; $('fill').style.width = pos(i) + '%';
    showCards(e);
    renderEra(i);
  }

  // slider
  const track = $('track'), thumb = $('thumb');
  function idxFromEvent(ev) {
    const r = $('rail').getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    return { f, i: Math.round(f * (N - 1)) };
  }
  let dragging = false;
  track.addEventListener('pointerdown', (ev) => {
    stopPlay(); dragging = true; track.setPointerCapture(ev.pointerId);
    thumb.classList.add('drag'); $('fill').classList.add('drag'); move(ev);
  });
  function move(ev) {
    const { f, i } = idxFromEvent(ev);
    thumb.style.left = f * 100 + '%'; $('fill').style.width = f * 100 + '%';
    setEra(i);
  }
  track.addEventListener('pointermove', (ev) => { if (dragging) move(ev); });
  const end = () => {
    if (!dragging) return; dragging = false;
    thumb.classList.remove('drag'); $('fill').classList.remove('drag');
    thumb.style.left = pos(cur) + '%'; $('fill').style.width = pos(cur) + '%'; // snap
  };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);

  // play
  let timer = null;
  function stopPlay() { if (timer) { clearInterval(timer); timer = null; } $('play').textContent = '▶'; }
  function startPlay() {
    if (cur >= N - 1) setEra(0);
    $('play').textContent = '❚❚';
    timer = setInterval(() => { if (cur >= N - 1) stopPlay(); else setEra(cur + 1); }, 4000);
  }
  $('play').addEventListener('click', () => (timer ? stopPlay() : startPlay()));
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') { stopPlay(); setEra(cur - 1); ev.preventDefault(); }
    else if (ev.key === 'ArrowRight') { stopPlay(); setEra(cur + 1); ev.preventDefault(); }
    else if (ev.key === 'Escape') {
      if (!$('modal').hidden) $('modal').hidden = true;
      else if (window.parent !== window) window.parent.postMessage('timemap:close', location.origin); // embedded: ask host to close
    }
  });
  map.on('dragstart', stopPlay);

  // sources modal
  function buildSources() {
    const body = $('modalBody'); body.innerHTML = '';
    const add = (h, items) => {
      if (!items.length) return;
      const hd = document.createElement('h3'); hd.textContent = h; body.appendChild(hd);
      items.forEach((t) => { const p = document.createElement('p'); p.textContent = t; body.appendChild(p); });
    };
    eras.forEach((e) => add(`${fmtYear(e.year)} — ${e.title}`, [
      ...e.layers.map((l) => `Map: ${l.credit} — ${l.license}`),
      ...e.cards.map((c) => `Card “${c.name}”: ${c.credit} — ${c.license}`)
    ]));
    const p = document.createElement('p'); p.style.marginTop = '14px';
    p.textContent = 'Modern coastline ghost layer: ' + GHOST_SRC + '.';
    body.appendChild(p);
  }
  buildSources();
  $('srcBtn').addEventListener('click', () => { stopPlay(); $('modal').hidden = false; });
  $('modalClose').addEventListener('click', () => ($('modal').hidden = true));
  $('modal').addEventListener('pointerdown', (ev) => { if (ev.target === $('modal')) $('modal').hidden = true; });

  window.__mtt = { setEra, map, get cur() { return cur; }, get active() { return active; } };
  setEra(0, true);
})();
