(() => {
  const track = document.querySelector('.nb-track');
  const scene = track.querySelector('.nb-scene');
  const hero = track.querySelector('.opening');
  const header = document.querySelector('.header');
  const keys = scene.querySelector('.nb-keys');
  const sticky = track.querySelector('.nb-sticky');
  const set = (name, value) => scene.style.setProperty(name, value);
  const status = scene.querySelector('.nb-status span');
  const phase = scene.querySelector('.nb-foot strong');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function makeFallbackKeys() {
    if (keys.childElementCount) return;
    for (const row of ['·1234567890−+=', '⇥QWERTYUIOP[]↵', '⇪ASDFGHJKL:;↵↑', '⇧ZXCVBNM,./←↓→']) {
      for (const label of row) {
        const key = document.createElement('i');
        key.textContent = label;
        keys.append(key);
      }
    }
    for (const label of ['fn', 'ctrl', '⌥', '⌘', ' ', '⌘', '←', '→']) {
      const key = document.createElement('i');
      if (label === ' ') key.className = 'space';
      key.textContent = label;
      keys.append(key);
    }
  }
  const clamp = (n) => Math.min(1, Math.max(0, n));
  function ease(t, start, end) {
    const x = clamp((t - start) / (end - start));
    return x * x * (3 - 2 * x);
  }
  const panel = scene.querySelector('.nb-display');
  panel.setAttribute('aria-hidden', 'true');
  const fallbackFace = panel.parentElement;
  const query = panel.querySelector('.mac-query');
  const address = panel.querySelector('.mac-address');
  const searchText = 'Prates Digital';
  const phases = [
    [0, 'MacBook do estúdio'],
    [0.28, 'Ligando o MacBook'],
    [0.41, 'Abrindo o navegador'],
    [0.52, 'Buscando Prates Digital'],
    [0.75, 'Resultado da busca'],
    [0.84, 'Prates Digital'],
  ];
  // Cursor positions are percentages of the panel. The same time line runs in both directions.
  const path = [
    [0.418, 69, 55],
    [0.479, 50, 89],
    [0.497, 50, 89],
    [0.566, 36, 53.5],
    [0.581, 36, 53.5],
    [0.605, 44, 67],
    [0.694, 44, 67],
    [0.733, 78.8, 53.4],
    [0.751, 78.8, 53.4],
    [0.788, 54, 68],
    [0.83, 29, 55],
    [0.86, 29, 55],
  ];
  function movePointer(p) {
    const right = path.findIndex(([time]) => time >= p);
    const current = right < 0 ? path.length - 1 : Math.max(1, right);
    const [from, x, y] = path[current - 1];
    const [to, nextX, nextY] = path[current];
    const t = ease(p, from, to);
    set('--pointer-x', x + (nextX - x) * t + '%');
    set('--pointer-y', y + (nextY - y) * t + '%');
    set('--pointer', ease(p, 0.409, 0.425) - ease(p, 0.853, 0.868));
    set('--hover', ease(p, 0.468, 0.479) - ease(p, 0.487, 0.504));
    const clicks = [0.48, 0.567, 0.734, 0.833];
    const click = clicks.find((time) => p >= time && p < time + 0.019);
    const wave = click === undefined ? 1 : (p - click) / 0.019;
    set('--wave', 0.15 + 0.85 * wave);
    set('--tap', 1 - wave);
  }
  function renderPanel(p) {
    set('--power', ease(p, 0.28, 0.32));
    set('--loaded', 100 * ease(p, 0.318, 0.405) + '%');
    set('--desk', ease(p, 0.403, 0.424));
    const launch = ease(p, 0.488, 0.526);
    set('--browser', launch);
    set('--browser-scale', 0.16 + 0.84 * launch);
    set('--focused', ease(p, 0.567, 0.576) - ease(p, 0.73, 0.742));
    const letters = Math.floor(searchText.length * clamp((p - 0.582) / 0.109));
    const text = searchText.slice(0, letters);
    if (query.textContent !== text) query.textContent = text;
    set('--results', ease(p, 0.749, 0.765));
    set('--selected', ease(p, 0.816, 0.829));
    set('--navigating', 100 * ease(p, 0.84, 0.872) + '%');
    set('--site', ease(p, 0.863, 0.89));
    const url =
      p >= 0.84 ? 'prates-digital-site.vercel.app' : p >= 0.749 ? 'Prates Digital' : 'Buscar na web';
    if (address.textContent !== url) address.textContent = url;
    movePointer(p);
  }
  const canvas = scene.querySelector('.nb-model');
  let renderer = null;
  let requested = false;
  let frame = 0;
  function fallback() {
    renderer = null;
    fallbackFace.append(panel);
    panel.style.removeProperty('transform');
    makeFallbackKeys();
    canvas.hidden = true;
    scene.classList.remove('nb-loading');
    scene.classList.remove('nb-studio');
    schedule();
  }
  async function loadModel() {
    if (requested) return;
    requested = true;
    scene.classList.add('nb-loading');
    try {
      const { createRenderer } = await import('./notebook-renderer.js');
      renderer = await createRenderer(canvas, panel);
      if (!renderer) return fallback();
      canvas.hidden = false;
      canvas.after(panel);
      renderer.resize();
      render();
      scene.classList.replace('nb-loading', 'nb-studio');
    } catch (error) {
      console.warn('Usando a versão leve da abertura.', error);
      fallback();
    }
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    requested = false;
    configure();
  });
  function render() {
    frame = 0;
    if (!track.classList.contains('nb-live')) return;
    const p = clamp(
      (header.offsetHeight - track.getBoundingClientRect().top) /
        (track.offsetHeight - sticky.offsetHeight),
    );
    const w = scene.clientWidth,
      h = scene.clientHeight;
    const motion = Math.min(1, p * 1.65);
    const rotation = ease(motion, 0, 0.55);
    const reveal = ease(p, 0.943, 0.99);
    // Clear the on-screen type before revealing the matching live headline.
    set('--intro-copy', 1 - ease(p, 0.931, 0.959));
    set('--intro-shift', -7 * ease(p, 0.931, 0.959) + 'cqw');
    renderPanel(p);
    set('--info-alpha', 1 - (w < h ? ease(p, 0.878, 0.915) : ease(motion, 0.49, 0.59)));
    if (renderer) {
      if (p < 0.99) renderer.draw(p, motion, rotation, ease);
      set('--floor', Math.min(70, 45 + (w / h) * 17) + 6 * ease(motion, 0.08, 0.58) + '%');
      set('--shadow-alpha', 1 - ease(p, 0.37, 0.52));
    } else {
      const zoom = ease(p, 0.38, 0.62);
      const scale = Math.min(w / 930, h / 740) * (1 + zoom * 0.51 + ease(p, 0.905, 0.99) * 0.48);
      set('--logo-angle', motion < 0.19 ? '180deg' : '0deg');
      set('--logo-light', 1 - ease(motion, 0.131, 0.178) + ease(motion, 0.196, 0.24));
      set('--scale', scale);
      set('--lift', (-62 + 185 * ease(motion, 0.12, 0.55) + 41 * zoom) * scale + 'px');
      set('--pitch', -33 + 30 * zoom + 'deg');
      set('--yaw', -18 + 360 * rotation + 18 * zoom + 'deg');
      set('--hinge', -89 + 95 * ease(motion, 0.05, 0.51) + 'deg');
    }
    set('--progress', 100 * p + '%');
    status.textContent = Math.round(rotation * 360) + '°';
    const caption = phases.findLast(([time]) => p >= time)[1];
    if (phase.textContent !== caption) phase.textContent = caption;
    scene.style.opacity = 1 - reveal;
    scene.style.visibility = reveal === 1 ? 'hidden' : 'visible';
    scene.inert = reveal === 1;
    hero.style.opacity = ease(p, 0.931, 0.952);
    hero.inert = reveal < 1;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function configure() {
    const enabled = !reduced.matches && CSS.supports('transform-style', 'preserve-3d');
    track.classList.toggle('nb-live', enabled);
    scene.hidden = !enabled;
    track.style.setProperty('--mast', header.offsetHeight + 'px');
    if (enabled) {
      if (renderer) renderer.resize();
      render();
      loadModel();
    } else {
      hero.inert = false;
      hero.style.opacity = '';
    }
  }
  scene.querySelector('.nb-skip').addEventListener('click', (event) => {
    event.preventDefault();
    const end = scrollY + track.getBoundingClientRect().bottom - sticky.offsetHeight - header.offsetHeight;
    scrollTo({ top: end + 1, behavior: 'instant' });
    render();
    hero.focus({ preventScroll: true });
  });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', configure);
  reduced.addEventListener('change', configure);
  configure();
})();
