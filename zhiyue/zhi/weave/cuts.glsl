// Rest-space yarn coordinates are shared by the beauty and ID passes.
// The paired circular coordinates avoid a discontinuity at a tube seam.
varying vec3 vPanel;
varying vec2 vCylinder;
uniform vec4 wMode, wTouch, wTug, wKeep;
uniform int wCount;
uniform highp sampler2D wRoute;
uniform vec4 wCuts[28], wPath[14];
bool tube(float zone){
   return zone==2.||zone==5.||zone==8.||zone==9.;
}
vec2 loomChart(float zone){
   return vec2(tube(zone)?fract(atan(vCylinder.x,vCylinder.y)*.15915494309+1.):vPanel.x,vPanel.y);
}
float pickDu(float d,float zone){return tube(zone)?d-floor(d+.5):d;}
float fabricRand(float t){
   vec2 p=fract(vec2(t)*vec2(.10315,.13587));p+=dot(p,p.yx+21.74);
   return fract(p.x*p.y*12.117);
}
vec4 fibreTear(vec2 uv,float zone){
   vec4 outv=vec4(0.);
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   if(abs(dx.x)>.5)dx.x-=sign(dx.x);
   if(abs(dy.x)>.5)dy.x-=sign(dy.x);
   for(int h=0;h<14;h++){
      if(h>=wCount)break;
      vec4 a=wCuts[2*h],b=wCuts[2*h+1];
      if(abs(a.z-zone)>.25) continue;
      vec4 path=wPath[h];
      vec2 d=vec2(pickDu(uv.x-a.x,zone),uv.y-a.y)*path.xy;
      vec2 dir=vec2(cos(a.w),sin(a.w));
      float along=dot(d,vec2(-dir.y,dir.x))/b.y;
      float v=along-path.w;
      if(zone<7.5&&(abs(v)>1.64||length(d)>2.14*b.y))continue;
      if(zone>7.5&&(abs(d.x)>1.74*b.y+.08||abs(d.y)>1.74*b.y+.39))continue;
      float q=b.z*203.57;
      float address=clamp(v*.5+.5,0.,1.)*48.;
      int cell=min(47,int(address));
      vec4 route=mix(texelFetch(wRoute,ivec2(cell,h),0),texelFetch(wRoute,ivec2(cell+1,h),0),address-float(cell));
      float fine=zone>7.5?.58:1.;
      float centre=route.x+b.x*fine*(.034*sin(29.*v+q)+.013*sin(73.*v-q));
      float x=(dot(d,dir)-centre)/b.x;
      float edge=sign(x);
      float halfSpan=b.w*(mix(.914,(edge>0.?route.z:route.y),fine)+.098*sin(5.3*v+q)+.049*cos(9.*v-q+edge)+.024*sin(33.*v+q*edge));
      vec2 e=vec2(x/max(.09,halfSpan),v);
      float exponent=zone>7.5?1.68+.63*b.z:1.42;
      float r=pow(pow(abs(e.x),exponent)+pow(abs(e.y),exponent),1./exponent);
      float phase=atan(e.y,e.x);
      float sd=r-1.+fine*(.045*sin(phase*7.+q)+.027*cos(phase*16.-q)+.015*sin(phase*37.+q));
      vec2 px=(abs(dx)+abs(dy))*path.xy;
      float aa=clamp(dot(px,abs(dir))/(b.x*max(.15,halfSpan))*.61+length(px)/b.y*.27,.002,.34);
      // A split advances in short groups of stitches. Left and right
      // edges can lose different courses. Keep the pattern in cloth space.
      if(zone>7.5){
         float pos=along*b.y*91.+q*.48;
         float row=floor(pos),bias=q+edge*12.35;
         float dr=mix(fabricRand(row+bias),fabricRand(row+1.+bias),smoothstep(.18,.82,fract(pos)));
         float necking=.117*sin(8.2*v+q*.58+edge*.61)+.04*cos(20.4*v+q+edge);
         float broken=fabricRand(floor(pos*2.26)+bias*1.28);
         sd+=smoothstep(.085,.7,abs(e.x))*(necking+.128*(dr-.5)+.037*(broken-.5));
         sd+=.056*sin(16.*e.x+q+v*3.2)*smoothstep(.69,1.12,abs(v));
      }
      float outside=smoothstep(-aa,aa,sd);
      float lip=1.-smoothstep(.002,.014+aa,abs(sd-.012));
      float welt=exp(-abs(sd-.029)*22.);
      float lane=phase*12.732395+q+.37*sin(phase*7.+q)+sd*1.18;
      float seed=fabricRand(floor(lane)+floor(q));
      float curl=fract(lane)-.5+.132*sin(sd*40.+seed*6.);
      float tip=mix(.023,.25,seed*seed);
      float fuzz=(1.-smoothstep(.013,.087+aa*2.,abs(curl)))*
         smoothstep(-tip,-tip+.018,sd)*(1.-smoothstep(.0,.022,sd))*
         (1.-smoothstep(.009,.042,aa));
      // Short pulled loops along the wale at either end of the run.
      float tail=abs(v)-.943;
      float track=abs(x+.024*sin(18.*v+q));
      float run=smoothstep(.0,.083,tail)*(1.-smoothstep(.08,.51,tail))*
         (1.-smoothstep(.009,.033+aa,abs(track-.046)))*(1.-smoothstep(.025,.108,aa));
      float wale=along*b.y*128.+q+sd*(.48+route.w);
      float thread=fabricRand(floor(wale)*1.92+q);
      float comb=abs(fract(wale)-.5+.12*sin(sd*14.+q));
      float fringe=(1.-smoothstep(.035,.104+aa,comb))*smoothstep(-.025-.28*thread*thread,.01,sd)*
         (1.-smoothstep(.02,.045,sd))*(1.-smoothstep(.03,.16,aa));
      fuzz=max(fringe,fuzz);
      if(zone>7.5){
         // A dropped stitch frees successive courses along a single
         // wale. A few course threads bridge the opening under tension.
         float scale=136.;
         float skew=.124*sin(24.*d.y+q)+.12*sin(43.*d.y+q*.19);
         float column=d.x*scale+skew+.136*sin(d.x*69.+q)+.126*sin(d.y*33.+q+d.x*108.);
         float strandId=floor(column+.5);
         float seed=fabricRand(strandId+q);
         float limit=b.x*(.487+.522*b.w)+.064*b.y*abs(dir.y);
         float wing=pow(abs(dir.y),2.);
         float verticalFlaw=abs(d.y-b.y*path.w*dir.x);
         limit*=1.-.21*smoothstep(.077,.282,verticalFlaw);
         float cluster=fabricRand(floor((strandId+q)*.31)+sign(d.y)*11.);
         float span=limit*(.72+.247*cluster+.205*seed)+.004;
         float at=abs(d.x)/span;
         float vertical=abs(d.y-b.y*path.w*dir.x);
         float core=b.y*abs(dir.x)+b.x*b.w*abs(dir.y);
         float reach=core+(.061+.193*fabricRand(q+sign(d.y)))*(.58+.55*seed)*(.96+.255*b.w);
         reach+=.031*sin(column*.51+sign(d.y)+q)-.072*pow(min(1.,at),2.);
         reach+=.075*(cluster-.5)+.024*(seed-.5);
         float gradX=max(.014,px.x*scale*.68);
         float gradY=max(.014,px.y*scale*.62);
         float sideline=abs(fract(column+.5)-.5);
         float thread=1.-smoothstep(max(.0,.084-gradX),.084+gradX,sideline);
         float gate=(1.-smoothstep(.69,1.08,at))*(1.-smoothstep(reach-.033,reach+.007,vertical));
         gate*=smoothstep(.09*core,.656*core+.005,vertical);
         gate*=.94-.227*wing+.06*sin(column*1.7);
         float course=d.y*scale*.968+.15*sin(d.x*106.+q)+.37*seed;
         float barId=floor(course);
         float bar=1.-smoothstep(.025,.101+gradY,abs(fract(course)-.5));
         float loose=bar*step(.842,fabricRand(q+barId*2.17+strandId*.39));
         float lod=1.-smoothstep(.23,.88,max(gradX,gradY));
         float tucked=sin(course*6.283+.24*sin(36.*d.y));
         float kLoop=abs(sideline-.227-.171*tucked);
         float legs=1.-smoothstep(.024,.089+gradX,kLoop);
         float missing=mix(.36,1.,smoothstep(.11,.61,.55*cluster+.45*seed));
         float runGap=gate*missing*(.54+.231*seed-lod*(.414*thread+.29*loose+.134*legs));
         // Surviving transverse yarns sag inwards after release.
         // Broken ends curl towards one bank, a few adjacent courses
         // survive together. A loaded thread is straighter than a slack one.
         float slack=1.-smoothstep(.23,1.04,b.w);
         float cy=d.y*157.+q*.34;
         float row=floor(cy),cellY=fract(cy)-.5;
         float key=fabricRand(row*1.721+q);
         float adjacent=fabricRand((row-1.)*1.721+q);
         float bend=fabricRand(row*2.721+q+.35);
         float bank=sign(d.x);
         // Spaced anchors keep occasional doubled courses in a long run.
         // Their stagger is deterministic over pauses, undo and replay.
         float bundle=floor(row/13.);
         float anchor=floor(fabricRand(q+bundle*2.45+2.7)*10.)+1.;
         float fromAnchor=mod(row,13.)-anchor;
         float twin=1.-step(.5,abs(fromAnchor-1.));
         float group=max(step(.966,key),1.-step(.5,abs(fromAnchor)));
         float kept=max(group,max(twin*step(.46,bend),step(.977,adjacent)*step(.43,bend)));
         if(abs(dir.x)<.38)kept*=1.-smoothstep(.024,.097,abs(d.x)*(.84+.32*bend));
         float len=.064+.432*pow(fabricRand(row*1.69+q+bank*4.37),2.);
         float ends=(1.-kept)*step(.38,key)*smoothstep(-len-.013,-len+.032,sd);
         float slackArc=(.067+.22*slack)*(.65+.33*bend)*cos(column*.246+q+3.53*bend);
         float curlEnd=(1.-kept)*sin(column*.986+4.17*key+q)*.125;
         float dist=abs(cellY+slackArc+curlEnd+.031*sin(2.*column+row));
         float radius=.032+.028*bend+.019*group;
         float sy=max(.011,px.y*88.+px.x*6.);
         float hairline=(1.-smoothstep(max(.0,radius-sy),radius+sy,dist))*min(1.,1.26*radius/sy);
         float crossing=hairline*max(.91*kept,.77*ends)*(1.-smoothstep(.29,1.1,sy));
         float split=(1.-smoothstep(.004,.023+aa*.6,abs(sd)))*min(1.,.034/aa);
         float tear=1.-max(outside,.56*fuzz);
         float remnant=crossing*tear;
         float gap=max(tear,max(0.,runGap))*(1.-.916*remnant);
         float lipShade=.226*split+.053*gate*thread*lod+.52*remnant+.093*fuzz;
         outv=max(outv,vec4(gap,.031*split+.024*gate*loose,lipShade,.215*split+.092*gate*thread*lod));
         continue;
      }
      float coverage=max(outside,.87*fuzz);
      outv=max(outv,vec4(1.-coverage,.135*lip+.102*run+.085*fuzz,.27*welt+.18*run,.52*welt));
   }
   return outv;
}
