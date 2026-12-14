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
    for (const label of ['fn', 'ctrl', 'alt', '⌘', ' ', 'alt', '←', '→']) {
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
  const canvas = scene.querySelector('.nb-model');
  let renderer = null;
  let requested = false;
  let frame = 0;
  function fallback() {
    renderer = null;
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
      renderer = await createRenderer(canvas, hero.querySelector('.opening-art img'));
      if (!renderer) return fallback();
      canvas.hidden = false;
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
    const rotation = ease(p, 0, 0.55),
      reveal = ease(p, 0.91, 0.99);
    if (renderer) {
      if (p < 0.99) renderer.draw(p, rotation, ease);
      set('--floor', Math.min(70, 45 + (w / h) * 17) + 6 * ease(p, 0.08, 0.58) + '%');
      set('--shadow-alpha', 1 - ease(p, 0.6, 0.82));
      set('--info-alpha', 1 - ease(p, 0.49, 0.59));
    } else {
      const zoom = ease(p, 0.56, 0.94);
      const scale = Math.min(w / 920, h / 700) * (1 + zoom * 0.53);
      set('--logo-angle', p < 0.19 ? '180deg' : '0deg');
      set('--logo-light', 1 - ease(p, 0.131, 0.178) + ease(p, 0.196, 0.24));
      set('--scale', scale);
      set('--lift', (-62 + 180 * ease(p, 0.12, 0.7)) * scale + 'px');
      set('--pitch', -33 + 30 * zoom + 'deg');
      set('--yaw', -18 + 360 * rotation + 'deg');
      set('--hinge', -89 + 95 * ease(p, 0.04, 0.58) + 'deg');
      set('--boot', ease(p, 0.43, 0.51));
      set('--os', ease(p, 0.56, 0.64));
      set('--site', ease(p, 0.73, 0.83));
      set('--window', 0.18 + 0.82 * ease(p, 0.73, 0.83));
    }
    set('--progress', 100 * p + '%');
    status.textContent = Math.round(rotation * 360) + '°';
    phase.textContent =
      p < 0.42
        ? 'Notebook do estúdio'
        : p < 0.58
          ? 'Ligando o notebook'
          : p < 0.74
            ? 'Área de trabalho'
            : 'Prates Digital';
    scene.style.opacity = 1 - reveal;
    scene.style.visibility = reveal === 1 ? 'hidden' : 'visible';
    scene.inert = reveal === 1;
    hero.style.opacity = reveal;
    hero.inert = reveal < 0.98;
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
