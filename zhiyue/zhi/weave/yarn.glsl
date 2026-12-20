uniform float wKnitSide;
/*KNIT_BOUNDARY*/
uniform vec4 wYarn[4],wGlint,wPleat[3];
 // Fine buckles between the physical ridges. Construct the surface
 // gradient in view space, so the reflected highlights turn with the mesh.
 vec3 buckle(vec3 N,vec2 uv,vec4 grip,bool stocking){
    vec2 p=uv-grip.xy;
    if(stocking)p.x-=floor(p.x+.5);
    p*=stocking?vec2(1.04,2.51):vec2(mix(3.34,7.7,grip.y),4.23);
    float along=abs(p.y);
    float span=(stocking?.078:.185)+along*(stocking?.30:.53);
    float u=(p.x+grip.w*along*.42)/span;
    float h=along/(stocking?.348:.97);
    float w=grip.z*exp(-.47*u*u-h*h)*smoothstep(.015,stocking?.072:.16,length(p));
    float phase=8.71*u+.62*sin(2.71*u+5.32*p.y)+.56*sin(8.37*p.y);
    float ridges=sin(phase)+.271*sin(phase*2.+.81);
    float lift=w*ridges*(stocking?.0038:.0097);
    vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
    vec3 a=cross(dy,N),b=cross(N,dx);
    float det=dot(dx,a);
    vec3 slope=(a*dFdx(lift)+b*dFdy(lift))*sign(det)/max(1.e-9,abs(det));
    return normalize(N-slope/(1.+1.6*length(slope)));
 }
uniform vec3 wPigment[4];
varying float vLoad;
float weftFilter(vec2 f,vec2 dd){
   vec2 t=cos(f*6.2831853);
   vec2 fade=1.-smoothstep(vec2(.172),vec2(.49),dd);
   return dot(t,fade*vec2(.51,.49))+.19*t.x*t.y*fade.x*fade.y;
}
float silverLine(float x,float r){
    float a=clamp(fwidth(x)*.53,.00015,.014);
    return 1.-smoothstep(max(0.,r-a),r+a,abs(x));
}
float loomPetal(vec2 q,float rotation){
   float a=atan(q.y,q.x)+rotation,r=length(q);
   float cat=.266+.113*cos(a*5.);
   float contour=silverLine(r-cat,.025);
   float split=silverLine(sin(a*5.)*.185,.018)*(1.-smoothstep(.06,cat,r))*.65;
   return max(max(contour,split),1.-smoothstep(.049,.077,r));
}
// A fine embroidered border made from two woven waves, lotus petals and
// small beads. It is parameterised by the same UVs as the physical hem.
vec2 brocade(vec2 uv,float zone,float style,float load){
    bool dress=zone==1.;
    float c=dress?33.:tube(zone)?10.:6.;
    float rise=dress?23.:tube(zone)?17.:10.;
    float x=(uv.x*c),h=(1.-uv.y)*rise;
    float rim=dress?2.76:2.81;
    if(h>rim+2.21)return vec2(0.);
    float width=max(fwidth(x),fwidth(h));
    float a=6.2831853*x;
    float b=h-rim,swell=sin(a);
    float wire=1.-smoothstep(.017,.031+width*.74,abs(b-.176*swell));
    float wire2=1.-smoothstep(.013,.024+width*.5,abs(b+.19*swell-.065));
    float peak=1.-smoothstep(.023,.047+width*.43,length(vec2(fract(x*2.+.5)-.5,b-.033)));
    vec2 petal=vec2(fract(x+.246)-.5,(b-.744)*.72);
    float flower=loomPetal(petal,1.54);
    float t=abs(fract(x+.241)-.5);
    float leaf=1.-smoothstep(.015,.032+width*.56,abs(length(vec2(1.22*t-.324,abs(b-.754)*.86-.159))-.158));
    leaf*=1.-smoothstep(.06,.478,abs(b-.744));
    float spine=1.-smoothstep(.016,.046+width,abs(b-1.54)-.32+abs(t)*1.73);
    spine*=smoothstep(1.11,1.4,b)*(1.-smoothstep(1.51,1.92,b))*.35;
    float light=max(wire*.89,max(peak,max(.81*flower,leaf*.62)));
    float dark=max(.56*wire2,max(.49*flower,spine));
    return vec2(light,dark)*(1.-smoothstep(.135,.45,width))*(.64+.21*step(1.81,style))*(1.-.24*load);
}
uniform float wDots;
void finishFabric(vec3 light,vec3 N,vec3 V,float lambert,out vec4 result){
   result=vec4(light,1.);
   float zone=floor(vPanel.z+.5);
   bool hair=(PART==1||PART==2||PART==11)&&aDye<.5;
   if(!hair&&zone<.8){
      if(abs(vRobe+4.5)<.57)light=exposedSkin(light,N,V);
      if(PART==6&&(abs(vInk16.w+1.)<.25||abs(vRobe+5.)<.1)&&texPoint.y>5.74){
        vec3 q=(restSkull16*vec4(texPoint,1.)).xyz;
        float core=1.-smoothstep(.137,.245,abs(q.x));
        float back=1.-smoothstep(.095,.27,q.z);
        float near=core*back*smoothstep(-.584,-.462,q.y)*(1.-smoothstep(-.338,-.242,q.y));
        float under=smoothstep(-.528,-.373,q.y);
        float key=.5+.5*clamp(q.x*6.4,-1.,1.);
        vec3 cool=mix(vec3(.95,.716,.694),vec3(.887,.594,.61),key);
        cool*=mix(vec3(1.),vec3(.934,.866,.882),under*(.69+.31*uCel));
        light=mix(light,cool,near);
      }
      if(abs(vRobe+5.)<.1&&wLook<6.5&&wMode.y>.5&&vPanel.y<3.44)light=skinSurface(light,N,V);
      result=vec4(light,1.);return;
   }
   int id=hair?3:zone==1.?0:zone>7.5?2:1;
   vec4 yarn=wYarn[id];
   float den=yarn.x,elastic=yarn.y,gloss=yarn.z,style=yarn.w;
   vec3 pigment=wPigment[id];
   vec4 cut=vec4(0.);
   if(wCount>0&&id==2)cut=fibreTear(loomChart(zone),zone);
   float creaseLight=0.;
   if(id==0||id==2){
      vec4 grip=wPleat[id==0?0:zone==8.?1:2];
      if(grip.z>.001){
        vec3 n=buckle(N,loomChart(zone),grip,id==2);
        if(id==2)n=normalize(mix(n,N,smoothstep(.015,.39,cut.x)));
        creaseLight=dot(n-N,vec3(-.67,.55,.45));
        N=n;lambert+=creaseLight;
      }
   }
   float incidence=clamp(dot(N,V),.0,1.);
   float rim=pow(1.-incidence,2.27);
   vec3 L=normalize(vec3(-.62,.59,.496));
   float ndl=dot(N,L),side=wMode.x*(.31+1.15*wMode.z);
   vec3 sideKey=vec3(.165,.192,.247)*pow(max(0.,dot(N,normalize(vec3(.82,.381,-.47)))),1.72)*side;
   float edge=pow(max(0.,dot(N,normalize(V+L))),21.+34.*gloss);
   if(hair&&uCel>.5){
      result=vec4(pearlLock16(vTone,N,V,pigment,wGlint[3],gloss),1.);return;
   }
   if(hair){
     // Streaks run along the sculpted clumps. Clamp the high octaves
     // with screen derivatives so the filaments do not sparkle at distance.
     float s=texPoint.x*67.+texPoint.z*46.+sin(texPoint.y*4.+texPoint.z*8.)*.47;
     float t=sin(s*1.8)+.45*cos(s*3.01);
     float f=1.-smoothstep(.46,1.94,fwidth(s));
     vec3 hairBase=mix(light,light*pigment,wGlint[3]*.84);
     float plane=smoothstep(.16,.29,ndl+.06*sin(s*.27)*f);
     float ice=smoothstep(.79,.99,incidence);
     hairBase=min(hairBase,vec3(1.08,1.04,1.16));
     hairBase*=mix(vec3(.736,.69,.864),vec3(.946,.914,.996),.66*plane+.34*ice);
     float quartz=pow(max(0.,dot(N,normalize(vec3(-.32,.857,.215)+V))),27.);
     vec3 ribbon=vec3(.934,.874,1.)*(edge*.54+quartz*.44+rim*.23);
     result=vec4(hairBase*(1.+.021*f*t)+gloss*ribbon*(.51+.13*t*f)+sideKey*.217,1.);return;
   }
   bool hosiery=id==2;
   if(hosiery&&hiddenKnit(zone)){result=vec4(-1.);return;}
   vec2 uv=loomChart(zone);
   vec2 shapeUV=uv;
   vec2 m=vec2(zone==1.?mix(3.47,8.73,smoothstep(.2,1.,uv.y)):hosiery?1.04:tube(zone)?mix(1.01,2.73,uv.y):.83,
              zone==1.?4.13:hosiery?2.51:tube(zone)?3.71:2.4);
   vec2 d=abs(dFdx(uv))+abs(dFdy(uv));d.x=min(d.x,.115);
   float tug=0.,disk=0.;
   if(abs(wTouch.x-zone)<.36){
     vec2 dp=vec2(pickDu(uv.x-wTouch.y,zone),uv.y-wTouch.z)*m;
     tug=exp(-dot(dp,dp)*(hosiery?20.:6.21))*wTouch.w;
     disk=0.;
   }
   float load=clamp(vLoad*.99+.11*tug,0.,1.);
   float shine=gloss*(.62+.51*side);
   float twill=style==2.?1.:0.;
   float ribbed=style==3.?1.:0.;
   vec2 grid=vec2(uv.x,uv.y)*(mix(132.,51.,min(den,1.))*vec2(zone==1.?5.:hosiery?1.:tube(zone)?1.82:.86,m.y));
   grid.x+=.18*cos(grid.y*.75)*ribbed+.35*grid.y*twill;
   float line=weftFilter(grid,d*mix(132.,51.,min(den,1.))*vec2(zone==1.?5.:m.x,m.y));
   float grain=.051*line+.062*disk;
   float tone=dot(pigment,vec3(.28,.6,.12));
   float az=uv.x*6.2831853;
   vec3 base=light;
   vec3 toned=mix(vec3(.982,.968,1.02),pigment,wGlint[id]);
   float wave=.5+.5*sin(az*4.-1.54*uv.y+N.y*3.1);
   float pearl=pow(max(.0,dot(N,normalize(V+vec3(-.397,.863,.197)))),54.);
   float bar=pow(max(.0,N.x*.094+N.z*.922+N.y*.347),17.);
   vec3 coolGlow=vec3(.787,.848,1.)*(.072*rim+.143*edge+.062*bar+.14*pearl);
   vec3 warmGlow=vec3(1.,.802,.569)*(.195*pearl+.079*rim+.092*edge);
   vec3 highlight=mix(coolGlow,warmGlow,.426*wave);
   if(wCount>0&&!hosiery)cut=fibreTear(uv,zone);
   // Keep a continuous depth surface for the cel outline pass.
   // Yarn coverage alone controls visibility. Picking still tests real cuts.
   if(!hosiery&&cut.x>.5){result=vec4(-1.);return;}
   float opacity=1.;
   if(hosiery){
      float hem=uv.y-.006*cos(az*10.);
      float rib=silverLine(fract(az*5.093+.5)-.5,.093)*(1.-smoothstep(.014,.071,d.x*10.));
      float border=silverLine(hem-.041,.0024)+silverLine(hem-.009,.0032)+.48*silverLine(hem-.033,.001);
      float bud=loomPetal(vec2(fract(uv.x*9.+.5)-.5,(hem-.061)*25.),3.14159);
      float strand=abs(sin(az*10.+uv.y*1.17))-.116;
      float stitch=silverLine(strand,.057)*(1.-smoothstep(.009,.026,d.x));
      float lace=PART==14?0.:max(border,bud)+.49*step(hem,.043)*stitch;
      float seam=1.-smoothstep(.109,.112,abs(uv.y-.942));
      float scallop=uv.y-.898-.014*cos(az*9.-1.);
      lace=max(lace,silverLine(scallop,.0021)+silverLine(scallop-.008,.001));
      if(PART==14)lace=0.;
      float trace=abs(pickDu(uv.x-(zone==8.?.926:.074),zone));
      float leaf=loomPetal(vec2(trace*10.,(uv.y-.793)*23.),0.);
      leaf=max(leaf,loomPetal(vec2((trace-.032)*10.,(uv.y-.836)*23.),.5));
      leaf=max(leaf,loomPetal(vec2(trace*10.,(uv.y-.879)*23.),1.));
      lace+=leaf*.86;
      vec2 du=dFdx(uv),dv=dFdy(uv);
      du.x-=floor(du.x+.5);dv.x-=floor(dv.x+.5);
      vec3 weave=jersey(uv,den,load,style,du,dv);
      float dark=1.-dot(toned,vec3(.316,.543,.141));
      // Recover the course tangent from the deformed triangle.
      vec3 dpdx=-dFdx(vViewPosition),dpdy=-dFdy(vViewPosition);
      vec3 tc=dpdx*dv.y-dpdy*du.y;
      vec3 course=tc/max(length(tc),1.e-10);
      vec3 wale=normalize(cross(N,course)+vec3(.0000001));
      vec3 halfV=normalize(L+V);
      float hn=max(.0,dot(N,halfV));
      float ht=dot(halfV,course),hb=dot(halfV,wale);
      float anis=exp(-(ht*ht*15.2+hb*hb*2.37)/max(.085,hn*hn));
      float backLight=pow(max(0.,dot(N,normalize(vec3(.73,.29,.67)))),5.);
      float diffuse=.62+.38*max(ndl,0.)+.071*backLight;
      float drape=1.-smoothstep(.13,.69,load);
      float shimmer=.5+.5*sin(6.2831853*uv.x*9.+uv.y*13.);
      float scatter=.052+.086*anis+.11*rim+.021*shimmer;
      float aim=1.-smoothstep(.23,.72,max(length(du),length(dv))*179.);
      float fiber=(fleckNoise(uv*vec2(363.,719.))-.5)*aim;
      float tau=(.175+1.62*den+.493*dark+.44*dark*smoothstep(.23,.61,den))*(.66+.34*drape);
      tau*=1.+(wScope>0.?.066:.144)*weave.x+.066*fiber+.083*weave.z;
      tau*=1.-.247*load;
      if(wScope>0.)tau*=.977;
      float path=inversesqrt(.135+.865*incidence*incidence);
      opacity=clamp(1.-exp(-tau*path),.04,.99);
      base=toned*(.82+.11*wave)*diffuse;
      base+=vec3(.72,.78,.88)*(scatter*(.28+.82*gloss)+.048*weave.y+.018*fiber);
      base+=vec3(.781,.83,.93)*(.18*anis+.058*backLight)*shine+sideKey*.21;
      base*=1.-.113*weave.z;
      if(!gl_FrontFacing){base*=vec3(.71,.69,.76);opacity*=.765;}
      if(PART==14&&wMode.y<2.5)lace=0.;
      if(PART!=14){
         float elasticBand=1.-smoothstep(.033,.046,hem);
         float binding=1.-smoothstep(.0042,.0063,uv.y);
         float cord=silverLine(uv.y-.0015,.00104);
         float loops=(.5+.5*cos(az*91.))*(1.-smoothstep(.24,.49,91.*d.x));
         float ribs=cos(az*164.)*(1.-smoothstep(.22,.52,164.*d.x));
         opacity=mix(opacity,.858+.037*ribs,elasticBand);
         opacity=mix(opacity,.974,binding);
         base*=1.+elasticBand*(.029*ribs-.023)+.097*silverLine(uv.y-.003,.0012)-.17*binding;
         lace=mix(lace,.26+.56*cord+.11*loops,binding);
         if(uv.y>=1.){
            lace=0.;
            if(wMode.y>2.5){base*=vec3(.966,.946,1.);base+=vec3(.062,.085,.139)*rim;}
            else if(wMode.y>1.5)base+=vec3(.021,.027,.031)*anis;
            float reinforced=smoothstep(1.117,1.173,uv.y);
            opacity=mix(opacity,.91,reinforced);
            base*=1.-.065*reinforced;
         }
      }
      else{
         float waist=smoothstep(3.81,3.89,texPoint.y);
         float foot=1.-smoothstep(.156,.245,texPoint.y);
         if(wMode.y<2.5){
             float line=abs(trace-.051-.011*sin(uv.y*13.));
             lace=.32*lace+.114*silverLine(line,.00196)*(1.-smoothstep(.003,.012,d.x))*(1.-smoothstep(.934,1.,uv.y));
             base+=vec3(.021,.027,.031)*anis;
         }else{
             float edgeU=pickDu(uv.x-(zone==8.?.875:.125),zone);
             float angle=uv.y*11.;
             float vine=silverLine(edgeU-.019*sin(angle*3.14159),.003);
             float bloom=loomPetal(vec2((edgeU-.022*cos(angle*3.14159))*10.7,fract(angle+.5)-.5),angle*.14);
             lace=max(lace,(.38*vine+.79*bloom)*(1.-smoothstep(.87,.97,uv.y))*smoothstep(-.18,.03,uv.y));
             base*=vec3(.966,.946,1.);
             base+=vec3(.062,.085,.139)*rim;
         }
         lace=max(lace,silverLine(texPoint.y-3.92,.008));
         opacity=mix(opacity,.968,max(waist,.67*foot));
      }
      if(PART!=14){
           float start=zone==8.?wRollTop.x:wRollTop.y;
           float gather=smoothstep(.04,.53,2.86-start)*(1.-smoothstep(.105,.261,start-texPoint.y));
           float shade=.5-.5*clamp(N.y*1.47,-1.,1.);
           base*=1.-gather*(.067+.37*shade);
           opacity=mix(opacity,.86+.118*shade,.54*gather);
       }
       if(wDots>.5&&PART!=14){
          // Two staggered rows. Filter in the deformed material domain,
          // including the circular UV seam, before resolving opacity.
          vec2 shape=uv*vec2(13.,27.);
          vec2 q=fract(shape+.5)-.5;
          vec2 q2=fract(shape)-.5;
          float dmin=min(length(q*vec2(1.,.91)),length(q2*vec2(1.,.91)));
          float footprint=max(length(du*vec2(13.,27.)),length(dv*vec2(13.,27.)));
          float aa=clamp(footprint*.49,.008,.18);
          float mask=1.-smoothstep(.086-aa,.086+aa,dmin);
          mask=mix(mask,.04,smoothstep(.29,.74,footprint))*smoothstep(.064,.071,uv.y);
          float hemEdge=silverLine(uv.y-.003,.0047)+silverLine(uv.y-.054,.0035);
          float band=1.-smoothstep(.049,.058,uv.y);
          float dense=clamp(mask*1.21+hemEdge+.31*band,0.,1.);
          base=mix(base*.80+vec3(.014,.009,.015),vec3(.013,.006,.021),dense);
          float collapse=smoothstep(.05,.81,2.86-(zone==8.?wRollTop.x:wRollTop.y));
          float depth=(zone==8.?wRollTop.x:wRollTop.y)-texPoint.y;
          float front=clamp(N.y*1.53,-1.,1.);
          float pinch=collapse*(1.-smoothstep(.069,.227,depth));
          opacity=mix(opacity*.63,.966,dense);
          opacity=mix(opacity,.784-front*.161,pinch*.78);
          base+=vec3(.076,.062,.078)*max(0.,front)*pinch;
          lace=0.;
       }
       base=mix(base,mix(vec3(.547,.467,.784),vec3(.91,.929,1.),.52*dark+.42*wave)+warmGlow*1.65,clamp(lace,0.,1.)*.97);
      opacity=max(opacity,clamp(lace*.92,0.,1.));
   }else{
      if(aDye>4.5&&aDye<5.5){
        base+=highlight*.88+sideKey*.19;
      }else{
        float split=smoothstep(.39,.832,lambert);
        vec3 shadowTone=mix(vec3(.932,.913,.998),vec3(1.),split);
        base*=shadowTone*toned;
        float fabricBody=smoothstep(.09,.935,den);
        float glossCurve=pow(max(.0,dot(N,normalize(V+vec3(-.6,.29,.68)))),19.);
        float brow=pow(max(0.,1.-abs(.22*N.x+N.y+.174*N.z)),4.31);
        vec3 shade=vec3(.75,.672,.943);
        float fold=clamp(.739*lambert+.173*incidence+.162+.09*wave,.0,1.);
        base*=mix(shade,vec3(1.013,.982,.997),.191+.765*fold+.058*fabricBody);
        base*=1.+.81*grain-.071*load+.017*wave;
        base+=highlight*(.03+shine*.83)+sideKey*.396;
        base+=vec3(.79,.846,1.)*(.142*glossCurve+(.029+.036*wave)*brow)*shine;
        if(wMode.w>.5){
           vec2 thread=brocade(uv,zone,style,load);
           vec3 silver=mix(vec3(.935,.84,.61),vec3(.794,.924,1.),smoothstep(-.46,.296,N.x));
           vec3 foil=mix(vec3(.464,.355,.621),silver,.29+.51*(1.-tone)+.16*wave);
           float pearl=.14+.31*smoothstep(-.31,.79,lambert)+.27*rim+shine*(.117+.49*brow);
           base=mix(base,vec3(.321,.204,.493)*(.8+.235*wave),thread.y*(.33+.14*tone));
           base=mix(base,foil*pearl+highlight*(.45+shine),thread.x*.864);
        }
        // Low-denier gauze transmits light through the free lower layers.
        // The reinforced lining, waist, cuffs and silver piping stay opaque.
        float veil=style==1.?clamp(.42-den*.738,.0,.42):.194*(1.-smoothstep(.08,.244,den));
        float freePart=zone==1.?smoothstep(.68,.84,uv.y):smoothstep(.056,.341,uv.y);
        opacity=1.-veil*freePart*(.41+.52*incidence)*(.93+.07*load);
        if(style==2.){
           vec2 xy=vec2(uv.x*(zone==1.?26.:8.),uv.y*(zone==1.?16.:11.));
           float ivy=sin(6.283*xy.x+2.19*sin(3.14159*xy.y));
           float stitch=silverLine(ivy-cos(6.283*xy.y),.096);
           base=mix(base,base*.745+vec3(.29,.251,.168),.48*stitch*(1.-smoothstep(.45,1.,max(fwidth(xy.x),fwidth(xy.y)))));
        }
      }
   }
   // Fray and run-ladders belong to the two sides of an actual opening.
   base*=1.-.334*cut.w;
   base*=1.+.62*creaseLight;
   if(hosiery)opacity=clamp(opacity-.34*creaseLight,.07,1.);
   base=mix(base,toned*.66+vec3(.163,.149,.221),.89*cut.z);
   base+=cut.y*vec3(.421,.416,.402);
   opacity=max(opacity,max(cut.y,cut.z));
   if(hosiery){
      // Pale yarn scatters the key light. Where fibres overlap, lay in
      // a soft coloured contact shadow proportional to actual thread area.
      float pale=smoothstep(.55,.91,dot(toned,vec3(.213,.715,.072)));
      float threadShade=min(.64,1.95*cut.z+.76*cut.w);
      base*=vec3(1.)-pale*threadShade*vec3(.74,.81,.55);
      opacity*=1.-cut.x;
   }
   result=vec4(base,opacity);
}
