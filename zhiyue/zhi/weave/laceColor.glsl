float cord(float d,float r){
  float w=max(.0006,.65*fwidth(d));
  return (1.-smoothstep(max(.0,r-w),r+w,abs(d)))*min(1.,r/w);
}
vec4 pearlLining(vec3 p,vec3 n,vec3 view){
  vec3 fit=cutLace(p);
  float a=fit.z;
  float dist=min(fit.x,fit.y);
  float selvage=min(fit.y-.103,fit.x-.119);
  float warp=cos(32.*a);
  float band=1.-smoothstep(.0,.008,selvage+.015*warp);
  vec3 pearl=vec3(.96,.939,.992),frost=vec3(.535,.451,.736),thread=vec3(.992,.981,1.);
  if(wLook==1.){pearl=vec3(.48,.073,.157);frost=vec3(.24,.021,.078);thread=vec3(1.,.78,.54);}
  if(wLook==5.){pearl=vec3(.17,.175,.274);frost=vec3(.072,.066,.14);thread=vec3(.782,.801,.956);}
  vec3 dye=mix(pearl,frost,.093+.633*band);
  float scale=1.-smoothstep(.16,.44,abs(fwidth(a))*5.);
  vec2 cell=vec2(32.*a/6.2831853,dist*9.8);
  vec2 tile=vec2(fract(cell.x+.5)-.5,cell.y-.535);
  float petals=atan(tile.y,tile.x),r=length(tile);
  float lace=cord(r-.217-.112*cos(5.*petals),.038)+cord(r-.056,.027);
  float leaf=cord(length(vec2(abs(tile.x)-.41,tile.y*.58))-.152,.022);
  float lattice=cord(sin(3.141593*cell.x*3.)-sin(3.141593*cell.y*3.),.144);
  float border=cord(dist-.009,.004)+cord(dist-.021,.002)+cord(selvage+.015*warp,.0044);
  float body=cord(cos(24.*a)-sin(p.y*49.),.046);
  dye=mix(dye,thread,.22*body*scale);
  dye=mix(dye,thread,clamp(.96*border+scale*band*(lace+.74*leaf+.25*lattice),0.,1.));
  // Paired embroidered vines and a miniature five-petal clasp.
  float seam=abs(a)-.72-.14*cos((p.y-3.47)*5.);
  dye=mix(dye,frost,.53*cord(abs(seam)-.015,.006)*(1.-band));
  vec2 motif=vec2(a*.53,fit.x-.136);
  // Satin loops sit over the stitched centre. Curved side panels
  // pick up the tiny woven diamond pattern between bands.
  vec2 l=vec2(abs(motif.x),motif.y);
  float loopEdge=length(vec2((l.x-.071)*.66,(l.y+.024*l.x/.1))) - .038;
  float tail=abs(l.x-.021-.33*l.y)-.014;
  float ribbon=max(1.-smoothstep(-.002,.002,loopEdge),(1.-smoothstep(-.002,.002,tail))*smoothstep(.015,.042,l.y)*(1.-smoothstep(.098,.104,l.y+.17*cos(l.x*80.)*.03)));
  dye=mix(dye,mix(frost,thread,.29+.47*smoothstep(-.043,.022,loopEdge)),.87*ribbon);
  dye=mix(dye,frost,.6*cord(loopEdge,.0029));
  dye=mix(dye,frost,.36*body*(1.-band)*smoothstep(.69,.82,abs(a))*scale);
  float d=length(motif),t=atan(motif.y,motif.x);
  float rim=.033+.011*cos(5.*t+1.57);
  dye=mix(dye,frost,.94*cord(d-rim,.008));
  dye=mix(dye,thread,cord(d-rim+.009,.006));
  dye=mix(dye,vec3(.48,.812,.89),1.-smoothstep(.011,.016,d));
  float light=dot(n,normalize(vec3(-.51,.54,.8)));
  float gloss=pow(max(0.,dot(n,normalize(view+vec3(-.65,.62,.53)))),30.);
  return vec4(dye*(.68+.33*smoothstep(-.47,.714,light))+.085*gloss,1.);
}
