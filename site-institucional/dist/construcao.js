// Orthographic architectural model. One unit system for the slabs, glazing and crane.
(() => {
  const chapter = document.querySelector('.construction');
  const view = chapter.querySelector('.construction-view');
  const canvas = view.querySelector('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return;

  const vertex = `
    attribute vec3 position;
    attribute vec3 color;
    varying lowp vec3 tint;
    uniform vec2 orbit;
    uniform vec2 extent;
    uniform float shadow;
    void main() {
      vec3 p = position;
      if (shadow > 0.5) {
        p.xz += p.y * vec2(0.36, 0.24);
        p.y = -0.19;
      }
      float across = p.x * orbit.x - p.z * orbit.y;
      float depth = p.x * orbit.y + p.z * orbit.x;
      float elevation = p.y * 0.915 - depth * 0.403;
      gl_Position = vec4(across * extent.x, (elevation - 2.36) * extent.y + 0.035,
                         -(depth * 0.915 + p.y * 0.403) * 0.074, 1.0);
      tint = shadow > 0.5 ? vec3(0.75,0.70,0.62) : color;
    }`;
  const fragment = 'precision mediump float;varying lowp vec3 tint;void main(){gl_FragColor=vec4(tint,1.0);}';
  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    return result;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const uniforms = Object.fromEntries(['extent','orbit','shadow'].map(name => [name, gl.getUniformLocation(program,name)]));
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  ['position','color'].forEach((name,i) => {
    const attr = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,i*12);
  });
  gl.enable(gl.DEPTH_TEST);
  const stone=[.83,.78,.67], ivory=[.96,.91,.79], copper=[.82,.32,.135],
        steel=[.26,.26,.235], dark=[.19,.21,.205], glass=[.34,.47,.46], safety=[.97,.37,.12];
  let points = new Float32Array(131072);
  let count = 0;
  function quad(a,b,c,d,paint,light) {
    const [r,g,blue] = paint.map(channel => channel*light);
    if(count+36>points.length){
      const larger=new Float32Array(points.length*2);
      larger.set(points);points=larger;
    }
    for (const v of [a,b,c,a,c,d]) {
      points[count++]=v[0];points[count++]=v[1];points[count++]=v[2];
      points[count++]=r;points[count++]=g;points[count++]=blue;
    }
  }
  function box(x,y,z,w,h,d,paint) {
    if (h < .002) return;
    const l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2,t=y+h;
    quad([l,t,n],[r,t,n],[r,t,f],[l,t,f],paint,1.05);
    quad([l,y,n],[r,y,n],[r,t,n],[l,t,n],paint,.88);
    quad([l,y,f],[r,y,f],[r,t,f],[l,t,f],paint,.96);
    quad([l,y,n],[l,y,f],[l,t,f],[l,t,n],paint,.81);
    quad([r,y,n],[r,y,f],[r,t,f],[r,t,n],paint,.72);
    quad([l,y,n],[r,y,n],[r,y,f],[l,y,f],paint,.62);
  }
  function beam(a,b,r,paint) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const len=Math.hypot(dx,dy,dz);
    if (!len) return;
    const horiz=Math.hypot(dx,dz);
    const u=horiz ? [-dz/horiz,0,dx/horiz] : [1,0,0];
    const v=[dy*u[2]/len,(dz*u[0]-dx*u[2])/len,-dy*u[0]/len];
    const ring=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j]) =>
      p.map((coord,k)=>coord+r*(i*u[k]+j*v[k])));
    const start=ring(a),end=ring(b);
    for(let i=0;i<4;i++) quad(start[i],start[(i+1)%4],end[(i+1)%4],end[i],paint,.78+i*.075);
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  function ease(x){const t=clamp(x);return t*t*(3-2*t);}
  function building(progress) {
    box(0,-.16,0,4.8,.16,3.65,stone);
    box(0,0,0,3.34,.15,2.52,ivory);
    for(let step=0;step<3;step++) box(.60,0,1.34+step*.09,1.12,.13-step*.038,.13,stone);
    const floors=7, pitch=.63;
    for(let floor=0;floor<floors;floor++){
      const phase=progress*(floors+1.5)-floor;
      if(phase<=0) break;
      const y=.15+floor*pitch, top=ease(phase*1.5), clad=ease((phase-.47)*1.65);
      const w=floor<2?3.18:floor<5?2.73:2.16, d=floor<5?2.3:1.94;
      const cx=floor<2?0:floor<5?-.15:-.25;
      box(cx-.28,y,-.25,.53,pitch*top,.58,stone);
      for(const side of [-1,1]){
        for(let k=0;k<5;k++) box(cx+(k/4-.5)*(w-.26),y,side*(d/2-.14),.08,.55*top,.09,stone);
      }
      const skin=.52*clad;
      box(cx,y+.018,0,w-.48,skin,d-.47,glass);
      if(clad>.01){
        for(const side of [-1,1]){
          for(let i=0;i<10;i++) box(cx+(i/9-.5)*(w-.46),y,side*(d/2-.21),.031,skin,.048,steel);
          for(let i=0;i<7;i++) box(cx+side*(w/2-.21),y,(i/6-.5)*(d-.46),.055,skin,.028,steel);
          box(cx,y+skin*.74,side*(d/2-.205),w-.42,.019,.035,dark);
        }
        // Terracotta brise-soleil, concentrated on one bay so each elevation differs.
        for(let i=0;i<8;i++) box(cx-w*.39+i*.094,y,d/2-.09,.04,skin,.16,copper);
        for(let i=0;i<7;i++) box(cx+w/2-.12,y,-d*.33+i*.105,.14,skin,.038,copper);
      }
      const slab=ease((phase-.58)*2.5);
      if(slab) box(cx,y+.55,0,w+.04,.08*slab,d+.04,ivory);
    }
    const roof=ease((progress-.89)/.11);
    if(roof){
      const y=.15+floors*pitch;
      box(-.35,y,-.18,.88,.25*roof,.7,stone);
      for(const x of [-1.03,.52]) for(const z of [-.63,.66]) box(x,y,z,.043,.35*roof,.043,copper);
      for(let i=0;i<13;i++) box(-1.08+i*.14,y+.35*roof,-.02,.061,.045*roof,1.44,copper);
    }
  }
  function crane(p) {
    const x=-1.97,z=-1.43,w=.24, mast=4.95;
    box(x,0,z,.55,.16,.56,steel);
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+w*i/2,z+w*j/2]);
    for(const [cx,cz] of corners) box(cx,.16,cz,.037,mast-.16,.037,safety);
    for(let j=0;j<14;j++){
      const y=.16+j*(mast-.16)/14, next=.16+(j+1)*(mast-.16)/14;
      for(let i=0;i<4;i++){
        const [ax,az]=corners[i],[bx,bz]=corners[(i+1)%4];
        beam([ax,y,az],[bx,next,bz],.011,copper);
        beam([ax,y,az],[bx,y,bz],.01,safety);
      }
    }
    box(x,mast,z,.41,.18,.42,steel);
    const a=.37+.44*p;
    const pos=(along,elev,side=0)=>[x+Math.cos(a)*along-Math.sin(a)*side,elev,z+Math.sin(a)*along+Math.cos(a)*side];
    const base=mast+.20, end=3.7, back=-.91;
    for(const side of [-.1,.1]) beam(pos(back,base,side),pos(end,base,side),.023,safety);
    beam(pos(back,base+.21),pos(end,base+.21),.023,safety);
    for(let i=0;i<19;i++){
      const t=back+(end-back)*i/19, next=back+(end-back)*(i+1)/19;
      for(const side of [-.1,.1]) beam(pos(t,base,side),pos(next,base+.21),.012,copper);
    }
    const peak=pos(0,base+.82);
    beam(pos(-.21,base),peak,.028,safety);beam(pos(.21,base),peak,.028,safety);
    beam(peak,pos(2.63,base+.21),.01,steel);beam(peak,pos(back,base+.21),.012,steel);
    const ballast=pos(-.7,base-.28);box(...ballast,.48,.28,.38,stone);
    const cab=pos(.12,base-.32,.19);box(...cab,.23,.30,.25,glass);
    const trolley=pos(2.1+.42*Math.sin(p*Math.PI*2),base);
    const hook=[trolley[0],1.08+p*3.79,trolley[2]];
    beam(trolley,hook,.013,steel);box(...hook,.12,.11,.12,safety);
  }
  const phase = document.querySelector('#construction-phase'), angle = document.querySelector('#orbit-angle');
  const stages=['Fundação','Estrutura','Fachada','Cobertura','Obra concluída'];
  let lastKey='', frame=0;
  function draw(){
    frame=0;
    if(chapter.hidden) return;
    const rect=chapter.getBoundingClientRect(),w=view.clientWidth,h=view.clientHeight;
    if(!w||!h) return;
    const header=document.querySelector('.header').offsetHeight;
    const p=clamp((header-rect.top)/(rect.height-h));
    const degrees=360*p;
    const dpr=Math.min(devicePixelRatio||1,1.8);
    const key=[w,h,dpr,p].join('/');
    if(key===lastKey) return;
    lastKey=key;
    const width=Math.round(w*dpr), height=Math.round(h*dpr);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,canvas.width,canvas.height);
    const unit=Math.min(w/6.8,h/10.2);
    gl.uniform2f(uniforms.extent,2*unit/w,2*unit/h);
    const yaw=-.58+p*Math.PI*2;
    gl.uniform2f(uniforms.orbit,Math.cos(yaw),Math.sin(yaw));
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    count=0;
    for(let i=-8;i<=8;i++){
      const tint=i%2?[.88,.85,.80]:[.84,.81,.76];
      box(i*.46,-.21,0,.009,.005,7.36,tint);
      box(0,-.21,i*.46,7.36,.005,.009,tint);
    }
    const grid=count/6;
    building(p);crane(p);
    gl.bufferData(gl.ARRAY_BUFFER,points.subarray(0,count),gl.DYNAMIC_DRAW);
    gl.uniform1f(uniforms.shadow,0);gl.drawArrays(gl.TRIANGLES,0,grid);
    gl.uniform1f(uniforms.shadow,1);gl.drawArrays(gl.TRIANGLES,grid,count/6-grid);
    gl.uniform1f(uniforms.shadow,0);gl.drawArrays(gl.TRIANGLES,grid,count/6-grid);
    angle.textContent=Math.round(degrees).toString().padStart(3,'0')+'°';
    chapter.style.setProperty('--travel',p*100+'%');
    phase.textContent=stages[p>=1?4:p>.86?3:p>.48?2:p>.07?1:0];
  }
  function queue(){if(!frame) frame=requestAnimationFrame(draw);}
  function resize(){
    chapter.style.setProperty('--mast',document.querySelector('.header').offsetHeight+'px');
    lastKey='';queue();
  }
  function preference(){chapter.hidden=reduced.matches;resize();}
  canvas.addEventListener('webglcontextlost',()=>{chapter.hidden=true;});
  reduced.addEventListener('change',preference);
  addEventListener('resize',resize);addEventListener('scroll',queue,{passive:true});
  preference();
})();
