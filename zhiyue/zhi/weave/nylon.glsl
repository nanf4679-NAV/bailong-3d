varying float vRobe;
uniform float wLook,wScope;
// Each repeat is a pair of intermeshing loops. The head is wrapped
// through the legs of the neighbouring course. Yarn diameter survives
// magnification; unresolved cells are replaced by mean coverage.
vec3 jersey(vec2 uv,float den,float load,float kind,vec2 du,vec2 dv){
   float n=kind==3.?115.:kind==2.?136.:kind==1.?187.:174.+22.*smoothstep(.22,.62,den);
   vec2 count=vec2(n,n*2.64);
   vec2 k=uv*count;
   float footprint=max(length(du*count),length(dv*count));
   float vis=1.-smoothstep(.21,.82,footprint);
   float thin=.041+.076*den-.014*load;
   float total=0.,spec=0.,shade=0.;
   // Rounded bent legs and the tucked head of each course.
   for(int i=0;i<2;i++){
      float t=k.y+float(i)*.5;
      float y=fract(t);
      float a=6.2831853*y;
      float w=.227-.169*cos(a)-.064*cos(2.*a);
      float lane=k.x+.5*float(i)+.037*sin(a+.64);
      float x=fract(lane+.5)-.5;
      float slope=(1.062*sin(a)+.804*sin(2.*a));
      float sd=(abs(x)-w)*inversesqrt(1.+slope*slope);
      float aa=max(.013,.49*footprint);
      float coverage=(1.-smoothstep(max(0.,thin-aa),thin+aa,abs(sd)))*min(1.,thin/aa);
      float side=sign(x);
      float front=.5+.5*cos(a+side*.52);
      total+=coverage*(.79+.21*front);
      spec+=coverage*pow(max(0.,.5+.44*front-.29*side*slope),4.)*.56;
      shade+=coverage*(.6-.35*front);
   }
   return vec3(total-.34,spec-.039,shade-.18)*vis;
}
float nylonHash(vec2 uv){
   vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.1079,.0973));
   p+=dot(p,p.yzx+31.32);
   return fract((p.x+p.y)*p.z);
}
float fleckNoise(vec2 p){
   vec2 cell=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   return mix(mix(nylonHash(cell),nylonHash(cell+vec2(1.,0.)),t.x),mix(nylonHash(cell+vec2(0.,1.)),nylonHash(cell+1.),t.x),t.y);
}
float fleshBell(float t){return exp(-t*t);}
vec3 exposedSkin(vec3 c,vec3 n,vec3 v){
   // Broad diffuse falloff below the cel key. Keep the contact shadows,
   // use a warm terminator, a cooler grazing bounce and a satin highlight.
   vec3 key=normalize(vec3(-.46,.61,.72));
   float wrap=smoothstep(-.51,1.,dot(n,key));
   float edge=1.-clamp(dot(n,v),0.,1.);
   float spec=pow(max(0.,dot(n,normalize(key+v))),24.);
   float hue=0.,cavity=0.,glow=0.;
   float x=abs(vPanel.x),y=vPanel.y;
   if(vRobe< -4.5){
      if(y<3.09){
         hue=.86*fleshBell((y-1.948)/.154)+.6*fleshBell((y-.445)/.091);
         float dx=x-.208;
         // Broad reflected light above the patella and a shallow hollow
         // underneath it. Keep the tibia light, with shade at the sides.
         float cap=fleshBell(dx/.099);
         cavity=.068*cap*fleshBell((y-1.836-.06*abs(dx/.12))/.048)
               +.044*(1.-cap)*fleshBell((y-1.956)/.147)
               +.032*fleshBell((dx+.105)/.067)*fleshBell((y-2.29)/.358);
         glow=.056*cap*fleshBell((y-1.999)/.077)+.034*fleshBell((dx-.007)/.059)*fleshBell((y-1.372)/.384);
      }else{
         float h=(x-.525)*.407-(y-5.548)*.9134;
         float arc=5.583+.095*smoothstep(.025,.39,x);
         float cap=smoothstep(.333,.543,x);
         float socket=fleshBell((x-.482)/.094)*fleshBell((y-5.419)/.117);
         float groove=.085*fleshBell((y-arc+.052)/.057)+.059*fleshBell(x/.067)*fleshBell((y-5.61)/.042);
         float armHue=.94*fleshBell((h-.923)/.124)+.48*fleshBell((h-1.72)/.088)+.54*fleshBell((h-.089)/.141);
         hue=mix(.38*fleshBell((y-5.64)/.15),armHue,cap);
         cavity=.13*socket+mix(groove,.061*fleshBell((h-.253)/.047)+.051*fleshBell((h-.941)/.051),cap);
         glow=mix(.048*fleshBell((y-arc)/.032),.072*fleshBell((h+.046)/.069),cap);

      }
      vec2 uv=vPanel.xy*254.;
      float nearGrain=1.-smoothstep(.32,1.29,max(fwidth(uv.x),fwidth(uv.y)));
      c+=.018*nearGrain*(fleckNoise(uv)-.5)+vec3(.013,-.006,-.008)*(fleckNoise(uv*.072)-.5);
   }else{
      hue=.36+.46*fleshBell((y-.214)/.064);
   }
   vec3 base=c*mix(vec3(.821,.661,.729),vec3(1.021,1.009,.99),wrap);
   base*=vec3(1.)-hue*vec3(.008,.084,.073)-cavity*vec3(.47,1.,.91);
   return base+vec3(.09,.079,.078)*(spec+glow*11.*wrap)+vec3(.013,.027,.058)*edge*edge;
}
uniform vec2 wRollTop;
vec3 skinSurface(vec3 c,vec3 n,vec3 v){
   // Grain is locked to the neutral surface, including skin visible
   // through runs. At full figure scale it integrates to a flat color.
   vec2 p=vec2(vPanel.x,vPanel.y)*319.;
   float visible=1.-smoothstep(.48,1.54,max(fwidth(p.x),fwidth(p.y)));
   float roll=clamp(dot(n,v),0.,1.);
   float key=clamp(dot(n,normalize(vec3(-.58,.37,.67))),0.,1.);
   float warmth=.73+.16*key+.108*roll;
   float tone=fleckNoise(p)*.64+fleckNoise(p*2.38)*.36;
   float pores=smoothstep(.68,.944,tone);
   vec3 lit=mix(c,vec3(.996,.662,.555),.57);
   float undertone=fleckNoise(p*.083+.17*fleckNoise(p*.014))-.5;
   lit+=vec3(.017,-.009,-.013)*undertone+vec3(.016,.009,.007)*pow(1.-roll,2.);
   if(wMode.y>.5&&wMode.y<1.5){
      // The sculpt chart is in a neutral stance. Use the same bind
      // height as the sampled stocking rim, even on the forward thigh.
      float height=abs(texPoint.y-(texPoint.x>0.?wRollTop.y:wRollTop.x));
      float contact=exp(-height*119.);
      float blush=exp(-height*33.);
      lit*=1.-vec3(.167,.205,.166)*contact-vec3(.012,.062,.057)*blush;
   }
   lit*=warmth+visible*(.092*(tone-.5)-.095*pores);
   return mix(c,lit,1.-smoothstep(2.968,3.44,vPanel.y));
}
