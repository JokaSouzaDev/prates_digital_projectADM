import { material } from './notebook-model.js';

export const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float surface;
layout(location=3) in vec2 uv;
layout(location=4) in float onLid;
uniform mat3 view;
uniform vec3 target;
uniform vec2 focus;
uniform float hinge;
uniform float center;
out vec3 local;
out vec3 eye;
out vec3 n;
out vec2 tex;
flat out int finish;

void main() {
  vec3 p = position;
  vec3 norm = normal;
  if (onLid > .5) {
    float s=sin(hinge), c=cos(hinge);
    mat2 fold=mat2(c,-s,s,c);
    p.yz=fold*p.yz+vec2(4.22,-97.7);
    norm.yz=fold*norm.yz;
  }
  local=position;
  tex=uv;
  finish=int(surface);
  n=view*norm;
  vec3 camera=view*(p-target);
  camera.z-=685.;
  eye=-camera;
  float depth=-camera.z;
  gl_Position=vec4(camera.xy*focus+vec2(0.,center*depth),depth*1.75-1125.,depth);
}`;

// The studio lights are evaluated in view space so highlights travel across the metal.
export const fragmentSource = `#version 300 es
precision highp float;
precision highp int;
in vec3 local;
in vec3 eye;
in vec3 n;
in vec2 tex;
flat in int finish;
uniform sampler2D atlas;
uniform sampler2D homepage;
uniform float progress;
uniform float hinge;
out vec4 frag;
${Object.entries(material)
  .map(([name, value]) => 'const int ' + name.toUpperCase() + ' = ' + value + ';')
  .join('\n')}

float band(float x,float pos,float width) {
  float d=(x-pos)/width;
  return exp(-d*d);
}
float grain(vec2 q) {
  return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))))-.5;
}
vec4 atlasPatch(vec2 p,vec2 origin,vec2 size) {
  if (any(lessThan(p,vec2(0.))) || any(greaterThan(p,vec2(1.)))) return vec4(0.);
  return texture(atlas,(origin+p*size)/2048.);
}
vec3 overlay(vec3 base,vec4 art) {
  return mix(base,art.rgb,art.a);
}
vec3 desktop(vec2 p) {
  // Flowing folds, rendered at the actual pixel density of the panel.
  float x=p.x, y=p.y;
  vec3 color=mix(vec3(.027,.065,.16),vec3(.09,.26,.48),y);
  float curve=.54+.20*cos(x*4.05+.35)-.3*x+.55*x*x;
  for (int i=0; i<5; i++) {
    float f=float(i);
    float path=curve+.095*f-.14*sin(x*4.1+f*.72-1.3)-.05;
    float d=y-path;
    vec3 tint=mix(vec3(.13,.49,.85),vec3(.48,.78,.94),.5+.5*cos(x*7.+f*1.8));
    vec3 fold=tint*(.42+.58*band(d,.02,.065)) + vec3(.28,.35,.4)*band(d,.003,.012);
    fold*=.22+.78*band(d,0.,.135);
    color=mix(color,fold,smoothstep(-.002,.001,d));
    color+=tint*.12*band(d,0.,.035);
  }
  vec4 icon=atlasPatch((p-vec2(.035,.052))/vec2(.078,.154),vec2(0,1556),vec2(152,190));
  vec4 dock=atlasPatch((p-vec2(.335,.898))/vec2(.33,.081),vec2(0,1800),vec2(1030,144));
  return overlay(overlay(color,icon),dock);
}
vec3 screen(vec2 p) {
  vec3 color=vec3(.012,.015,.021);
  if (progress<.42) return color;
  if (progress<.63) {
    vec4 title=atlasPatch((p-vec2(.18,.39))/vec2(.64,.179),vec2(0.,1222.),vec2(2048.,322.));
    color+=title.a*vec3(.91,.955,1.);
    vec2 q=(p-vec2(.5,.65))*vec2(1.77778,1.);
    float arc=fract(atan(q.y,q.x)*.159155-progress*8.);
    color+=vec3(.88,.91,1.)*band(length(q),.021,.0022)*arc;
    color*=smoothstep(.42,.475,progress);
  }
  if(progress>.575 && progress<.82) color=mix(color,desktop(p),smoothstep(.575,.63,progress));
  if(progress>.727) {
    float t=smoothstep(.727,.818,progress);
    float size=mix(.04,1.,t);
    vec2 offset=mix(vec2(.059,.087),vec2(0.),t);
    vec2 page=(p-offset)/size;
    if(all(greaterThanEqual(page,vec2(0.))) && all(lessThanEqual(page,vec2(1.)))) {
      color=mix(color,texture(homepage,page).rgb,smoothstep(0.,.12,t));
    }
  }
  return color;
}
vec3 metal(vec3 N,vec3 R,vec3 V) {
  float edgeLight=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float strip=band(R.x+.22*R.y,-.24,.29);
  float softBox=band(R.x-.18*R.y,.45,.5);
  float rim=band(R.x+.33*R.z,.83,.22);
  float shade=clamp(.62+.37*N.y+.12*N.z,.1,1.);
  vec3 tone=vec3(.174,.175,.184)*shade;
  tone+=vec3(.20,.21,.235)*strip*(.9-.45*R.z);
  tone+=vec3(.145,.131,.117)*softBox;
  tone+=vec3(.93,.31,.12)*rim*(.27+.31*edgeLight);
  tone+=vec3(.22,.20,.18)*edgeLight;
  // Narrow light strips define the machined radius of each edge.
  tone+=vec3(.72,.69,.64)*band(R.y+.23*R.x,.57,.085)*(.42+.58*abs(R.x));
  tone+=vec3(.91,.29,.09)*band(R.x+.12*R.y,.72,.12)*(.33+.22*R.y);
  tone+=vec3(.45,.54,.61)*band(R.x,-.85,.13);
  tone+=vec3(.38,.34,.32)*band(R.y,-.94,.035);
  return tone;
}
void main(){
  vec3 N=normalize(n), V=normalize(eye), R=reflect(-V,N);
  float noise=grain(gl_FragCoord.xy);
  vec3 color;
  if(finish==DISPLAY){
    vec3 luminous=screen(tex);
    float glare=band(R.x+R.y*.49,-.41,.29);
    float light=mix(.92,.075,smoothstep(.4,.55,progress));
    color=luminous+light*(vec3(.085,.10,.13)*glare+vec3(.032,.024,.027)*(1.-tex.y));
    color+=noise*.003;
  } else if(finish==BEZEL || finish==PORT || finish==RUBBER) {
    color=finish==PORT ? vec3(.016,.015,.014) : vec3(.054,.051,.05);
    if(finish==BEZEL) color+=vec3(.031,.034,.039)*band(R.x+.5*R.y,-.41,.3);
  } else if(finish==LENS) {
    color=vec3(.07,.14,.24)+.2*band(R.x,.1,.15);
  } else if(finish==CHARGE) {
    color=vec3(1.,.48,.13);
  } else if(finish==KEY || finish==LEGEND) {
    color=vec3(.064,.065,.071)+vec3(.066,.07,.08)*max(0.,N.y);
    color+=.12*band(R.y,.91,.19)+.024*noise;
    if(finish==LEGEND) {
      float ink=texture(atlas,tex).a;
      color=mix(color,vec3(.92,.9,.86),ink);
    }
  } else {
    color=metal(N,R,V);
    if(finish==EDGE) color=1.28*color+.11;
    if(finish==CAP || finish==MARK) {
      color+=vec3(.15,.078,.035)*smoothstep(89.,165.,local.x);
      color*=.71+.24*smoothstep(0.,160.,abs(local.x));
      color+=vec3(.065,.059,.052)*band(local.z-.3*local.x,120.,52.);
      if (finish==MARK) {
        // The illuminated wordmark reorients while it is turned off during the orbit.
        vec2 printUV=progress<.19 ? tex : vec2(1.)-tex;
        float lit=1.-smoothstep(.131,.178,progress)+smoothstep(.196,.24,progress);
        vec4 logo=texture(atlas,vec2(printUV.x,.375+printUV.y*.2114));
        color=mix(color,logo.rgb*(.8+.28*color),lit*smoothstep(.36,.79,logo.a));
      }
    } else {
      color*=mix(.3,1.,smoothstep(-100.,-36.,local.z));
      color*=.45+.55*smoothstep(.03,.72,hinge);
      if(finish==TRACKPAD) color*=.845;
      if(finish==SPEAKER) {
        vec2 grid=local.xz/.97;
        float aa=clamp(fwidth(grid.x)+fwidth(grid.y),.03,.8);
        float holes=1.-smoothstep(.14-aa*.28,.245+aa*.28,length(fract(grid)-.5));
        color*=1.-mix(.9*holes,.16,smoothstep(.35,.78,aa));
      }
    }
    color+=.026*noise;
  }
  frag=vec4(color,1.);
}`;
