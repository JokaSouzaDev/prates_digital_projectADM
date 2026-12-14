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
vec3 metal(vec3 N,vec3 R,vec3 V) {
  float edgeLight=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float strip=band(R.x+.22*R.y,-.24,.29);
  float softBox=band(R.x-.18*R.y,.45,.5);
  float rim=band(R.x+.33*R.z,.83,.22);
  float shade=clamp(.62+.37*N.y+.12*N.z,.1,1.);
  vec3 tone=vec3(.42,.436,.465)*shade;
  tone+=vec3(.20,.21,.235)*strip*(.9-.45*R.z);
  tone+=vec3(.145,.131,.117)*softBox;
  tone+=vec3(.48,.36,.30)*rim*(.27+.31*edgeLight);
  tone+=vec3(.22,.20,.18)*edgeLight;
  // Narrow light strips define the machined radius of each edge.
  tone+=vec3(.72,.69,.64)*band(R.y+.23*R.x,.57,.085)*(.42+.58*abs(R.x));
  tone+=vec3(.52,.39,.32)*band(R.x+.12*R.y,.72,.12)*(.33+.22*R.y);
  tone+=vec3(.45,.54,.61)*band(R.x,-.85,.13);
  tone+=vec3(.38,.34,.32)*band(R.y,-.94,.035);
  return tone;
}
void main(){
  vec3 N=normalize(n), V=normalize(eye), R=reflect(-V,N);
  float noise=grain(gl_FragCoord.xy);
  vec3 color;
  if(finish==DISPLAY){
    vec3 luminous=vec3(.012,.015,.021);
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
      color+=vec3(.082,.055,.022)*smoothstep(89.,165.,local.x);
      color*=.91+.09*smoothstep(0.,160.,abs(local.x));
      color+=vec3(.065,.059,.052)*band(local.z-.3*local.x,120.,52.);
      if (finish==MARK) {
        // Rotate the polished inlay as the view passes the thin edge of the lid.
        vec2 printUV=progress<.19 ? tex : vec2(1.)-tex;
        float lit=1.-smoothstep(.131,.178,progress)+smoothstep(.196,.24,progress);
        float emblem=texture(atlas,(vec2(0.,800.)+1200.*printUV)/2048.).a;
        vec3 reflection=vec3(.024,.026,.03)+color*.045+.17*band(R.x+.55*R.y,.16,.085);
        color=mix(color,reflection,lit*emblem);
      }
    } else {
      color*=mix(.3,1.,smoothstep(-100.,-36.,local.z));
      color*=.54+.30*smoothstep(.03,.72,hinge);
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
