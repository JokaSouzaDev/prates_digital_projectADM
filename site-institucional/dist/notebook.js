(() => {
  const track = document.querySelector('.nb-track');
  const scene = track.querySelector('.nb-scene');
  const hero = track.querySelector('.opening');
  const header = document.querySelector('.header');
  const keys = scene.querySelector('.nb-keys');
  const status = scene.querySelector('.nb-status span');
  const phase = scene.querySelector('.nb-foot strong');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const row of ['·1234567890−+=','⇥QWERTYUIOP[]↵','⇪ASDFGHJKL:;↵↑','⇧ZXCVBNM,./←↓→']) {
    for (const label of row) {
      const key = document.createElement('i');
      key.textContent = label;
      keys.append(key);
    }
  }
  for (const label of ['fn','ctrl','alt','⌘',' ','alt','←','→']) {
    const key = document.createElement('i');
    if (label === ' ') key.className = 'space';
    key.textContent = label;
    keys.append(key);
  }
  const clamp = n => Math.min(1,Math.max(0,n));
  function ease(t,start,end) {
    const x=clamp((t-start)/(end-start));
    return x*x*(3-2*x);
  }
  let frame=0;
  function render() {
    frame=0;
    if (!track.classList.contains('nb-live')) return;
    const sticky=track.firstElementChild;
    const p=clamp((header.offsetHeight-track.getBoundingClientRect().top)/(track.offsetHeight-sticky.offsetHeight));
    const w=sticky.clientWidth,h=sticky.clientHeight;
    const rotation=ease(p,0,.55),zoom=ease(p,.56,.94), reveal=ease(p,.91,.99);
    const fit=Math.min(w/840,h/610,1.3);
    const scale=fit*(1+zoom*.69);
    const set=(name,value)=>scene.style.setProperty(name,value);
    set('--scale',scale);set('--lift',((-62+180*ease(p,.12,.7))*scale)+'px');
    set('--pitch',(-33+30*zoom)+'deg');set('--yaw',(-18+360*rotation)+'deg');
    set('--hinge',(-89+95*ease(p,.04,.58))+'deg');
    set('--boot',ease(p,.43,.51));set('--os',ease(p,.56,.64));
    set('--site',ease(p,.73,.83));set('--window',.18+.82*ease(p,.73,.83));
    set('--progress',100*p+'%');
    status.textContent=Math.round(rotation*360)+'°';
    phase.textContent=p<.42?'Notebook do estúdio':p<.58?'Ligando o notebook':p<.74?'Área de trabalho': 'Prates Digital';
    scene.style.opacity=1-reveal;
    scene.style.visibility=reveal===1?'hidden':'visible';
    scene.inert=reveal===1;
    hero.style.opacity=reveal;hero.inert=reveal<.98;
  }
  function schedule(){if(!frame) frame=requestAnimationFrame(render);}
  function configure(){
    const enabled=!reduced.matches && CSS.supports('transform-style','preserve-3d');
    track.classList.toggle('nb-live',enabled);scene.hidden=!enabled;
    track.style.setProperty('--mast',header.offsetHeight+'px');
    if(enabled) render();else {hero.inert=false;hero.style.opacity='';}
  }
  scene.querySelector('.nb-skip').addEventListener('click',event=>{
    event.preventDefault();
    const end=scrollY+track.getBoundingClientRect().bottom-track.firstElementChild.offsetHeight-header.offsetHeight;
    scrollTo({top:end+1,behavior:'instant'});render();hero.focus({preventScroll:true});
  });
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',configure);reduced.addEventListener('change',configure);
  configure();
})();
