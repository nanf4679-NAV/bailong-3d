// Actor-space cel key. Rest-space head coordinates stay attached to
// the face during blinks and do not follow screen coordinates.
varying vec4 vInk16;
uniform highp sampler2D strands16;
uniform mat3 lightFrame16;
uniform mat4 restSkull16;
uniform vec3 keyHead16,keyView16;
float ramp16(float x,float softness){
   float w=max(softness,min(.051,.76*fwidth(x)));
   return smoothstep(-w,w,x);
}
float shadeTap16(vec3 p,vec2 d){
   float h=texture2D(strands16,p.xy+d).r;
   return smoothstep(.005,.021,h-p.z);
}
float fringe16(vec3 p){
   vec3 q=(lightFrame16*p)*vec3(.775,.775,.65)+.5;
   vec2 d=vec2(.0028,.0012);
   float r=shadeTap16(q,vec2(0.))*.28;
   r+=.18*(shadeTap16(q,d)+shadeTap16(q,-d)+shadeTap16(q,vec2(-d.y,d.x))+shadeTap16(q,vec2(d.y,-d.x)));
   return r*smoothstep(-.15,.41,keyHead16.z)*smoothstep(.06,.27,p.z);
}
vec3 porcelain16(vec3 ink, vec3 base, vec3 N,vec3 V){
   vec3 p=vInk16.xyz;
   float part=-vInk16.w-1.;
   float front=smoothstep(.01,.24,p.z);
   float x=p.x,y=p.y;
   float ax=abs(x);
   float beauty=clamp(dot(N,V),0.,1.); vec3 finish=ink;
   vec2 lamp=normalize(keyHead16.xz+vec2(.0001,.0001));
   float facing=clamp(.5+.5*lamp.y,0.,1.);
   // Analytic light-distance contours for this sculpt. The lit side is
   // mirrored about the nose and the transition turns below the cheek.
   float cheek=exp(-pow(abs((y+.254)*12.),2.));
   float chin=smoothstep(.30,.435,-y);
   float width=.339-.111*chin+.014*cheek;
   float side=-x*clamp(lamp.x*12.,-1.,1.)/width;
   float arc=.5+.455*side-.036*cheek+.051*chin;
   float bridge=exp(-pow(abs(x*21.),2.)-pow(abs((y+.203)*21.),2.));
   arc-=.113*bridge;
   // Convert the incident angle to a sculpted, smoothly mirrored sweep.
   float angle=acos(clamp(lamp.y,-.99999,.99999))*.31830989;
   float threshold=1.-angle*(.92+.27*angle);
   float pen=ramp16(threshold-arc,.019);
   float shade=(1.-pen)*smoothstep(.024,.162,angle);
   float key=clamp(dot(N,keyView16)*.5+.5,0.,1.);
   float occlusion16=fringe16(p);
   float cap=occlusion16*smoothstep(-.263,-.082,y);
   if(part<.5){
      // Restrict the tint to cheek planes; the liner and sclera use
      // their own values. No lower-lid shadow painted into the skin.
      vec3 c=mix(base,vec3(1.,.846,.86),.14);
      float fall=1.-smoothstep(.11,.88,key);
      vec3 mult=mix(vec3(1.014,1.011,1.018),vec3(.959,.802,.826),fall*.63);
      c*=mult;
      float edge=pow(1.-beauty,2.4);
      float lightZone=smoothstep(.066,.268,p.z);
      float occl=max(shade*.9,cap*(.88+.1*fall));
      float warm=exp(-pow(abs((ax-.17)*11.),2.)-pow(abs((y+.244)*21.),2.))*lightZone;
      c+=warm*vec3(.025,-.024,-.008);
      c*=mix(vec3(1.),vec3(.874,.665,.77),occl);
      c*=1.-vec3(.036,.081,.069)*chin*fall;
      c+=vec3(.12,.091,.135)*edge*(1.-.51*cap);
      c+=vec3(.14,.087,.079)*bridge*facing*.33;
      finish=mix(ink,c,smoothstep(-.07,.074,p.z)*smoothstep(-.53,-.393,y));
   }
   else if(abs(part-11.)<.25)finish=base*mix(vec3(.91,.73,.81),vec3(1.05,.995,.98),smoothstep(.29,.68,key));
   else if(abs(part-4.)<.25){
      float lid=smoothstep(-.147,-.093,y);
      finish=base*mix(vec3(.998,.974,1.),vec3(.812,.748,.909),lid*.74+.22*cap);
   }
   else if(abs(part-5.)<.25){
      float pool=1.-smoothstep(-.166,-.101,y);
      finish=ink*mix(vec3(.885,.762,.923),vec3(1.108,1.066,1.12),pool)
           +vec3(.022,.02,.045)*pool;
   }
   else if(abs(part-7.)<.25||abs(part-8.)<.25)finish=ink*vec3(.91,.861,.921);
   return finish;
}
vec3 pearlLock16(vec3 base,vec3 N,vec3 V,vec3 pigment,float dyeWeight,float gloss){
   vec3 chart=vInk16.xyz;
   vec3 headP=(restSkull16*vec4(texPoint,1.)).xyz;
   float lam=dot(N,keyView16);
   float facing=clamp(dot(N,V),0.,1.);
   float isLock=step(.5,vInk16.w);
   float nearHead=smoothstep(5.56,6.24,texPoint.y);
   // Invert the screen-space derivatives of the circular rib chart.
   // The tangent changes when an individual simulated lock turns.
   vec2 ax=vec2(chart.y,-chart.x);
   vec2 slope=vec2(dot(ax,dFdx(chart.xy)),dot(ax,dFdy(chart.xy)));
   vec3 strand=dFdy(vViewPosition)*slope.x-dFdx(vViewPosition)*slope.y;
   vec3 up=vec3(0.,1.,0.)-N*N.y;
   vec3 tangent=normalize(mix(up,strand*inversesqrt(max(1.e-18,dot(strand,strand))),
       isLock*smoothstep(1.e-17,1.e-13,dot(strand,strand)))+vec3(.00001));
   vec3 H=normalize(V+keyView16);
   float u=chart.x,t=chart.z;
   float seed=vInk16.w*6.012;
   float across=u+.056*sin(5.*t+seed);
   float strandCoord=across*12.+seed+.16*sin(across*7.+seed);
   float strandWidth=fwidth(strandCoord);
   float lines=(.6*cos(strandCoord*1.98)+.4*cos(4.8*strandCoord+.82*t))*(1.-smoothstep(.27,1.34,strandWidth));
   float edge=pow(1.-facing,2.9);
   float sky=ramp16(lam-.297+.026*lines*isLock,.048);
   float under=1.-smoothstep(-.13,.17,lam);
   float painted=clamp(dot(base,vec3(.28,.55,.17)),0.,1.);
   float outer=clamp(dot(N,normalize(vec3(.87,.12,-.47))),0.,1.);
   float occ=pow(abs(u),4.)*isLock;
   // Preserve a lilac midtone below the ice-white accents.
   vec3 c=base*mix(vec3(.65,.586,.822),vec3(.985,.944,1.034),.82*sky+.18*facing);
   c*=mix(vec3(.748,.694,.944),vec3(1.),nearHead*.42+.58);
   c*=1.-vec3(.079,.093,.046)*under;
   c*=1.-.109*occ;
   c+=vec3(.022,.016,.039)*(.69+.31*sky)*painted;
   c*=mix(vec3(1.),pigment,dyeWeight*.87);
   float tint=max(max(pigment.r,pigment.g),pigment.b);
   float value=mix(1.,.37+.63*tint,dyeWeight);
   float th=dot(tangent,H);
   float hot=exp(-th*th*31.);
   float mask=clamp(1.43*painted-.545,0.,1.)*smoothstep(.07,.49,facing);
   float spec=hot*mask*isLock*(.18+.82*sky)*(.55+.45*smoothstep(-.54,.82,lines));
   float band=headP.y-.089-.25*headP.x*headP.x-.035*headP.z-.057*keyView16.y;
   band+=.023*sin(headP.x*14.+.72)+.006*sin(seed)-.022*u*u;
   // Broken cel strokes taper along and across each lock. Fade the fine
   // stroke before it becomes subpixel to avoid crawling during animation.
   float s=across+.102*sin(seed)+1.75*band;
   float ds=fwidth(s);
   vec4 spans=vec4(.149,.202,.071,.041);
   vec4 x=(s-vec4(-.52,-.098,.259,.514))/spans;
   vec4 h=(band-vec4(.005,-.002,.008,-.011))/vec4(.036,.049,.027,.019);
   vec4 rounded=x*x+abs(h)*sqrt(abs(h));
   vec4 aa=clamp(.86*fwidth(rounded),vec4(.126),vec4(1.));
   vec4 chips=(1.-smoothstep(1.-aa,1.+aa,rounded))*(1.-smoothstep(spans*.38,spans*1.94,vec4(ds)));
   float mark=dot(chips,vec4(.84,1.,.81,.68))*mask*nearHead*isLock;
   float lit=gloss*(spec*.121+.35*mark);
   c+=vec3(.94,.928,1.)*lit*value;
   c+=vec3(.017,.014,.022)*isLock*lines*painted*value;
   c+=vec3(.184,.223,.322)*outer*(.28+.72*wMode.x*wMode.z)*(.22+edge)*value;
   return c;
}
