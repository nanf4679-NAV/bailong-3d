uniform highp sampler2D wAnatomy;
uniform vec2 wRollTop;
uniform vec4 wCompliance,wContact,wShear,wWelt[6];
vec3 belly(int i,vec3 p){
   vec4 a=texelFetch(wAnatomy,ivec2(0,i),0);
   vec4 b=texelFetch(wAnatomy,ivec2(1,i),0);
   vec3 d=b.xyz-a.xyz;
   float t=dot(p-a.xyz,d)/max(.0001,dot(d,d));
   vec3 radial=p-mix(a.xyz,b.xyz,clamp(t,0.,1.));
   float len=length(radial)/a.w;
   if(len>1.84||t<-.42||t>1.42)return vec3(0.);
   vec3 unit=radial/max(.008,length(radial));
   vec4 front=texelFetch(wAnatomy,ivec2(2,i),0);
   vec3 lag=texelFetch(wAnatomy,ivec2(3,i),0).xyz;
   float side=smoothstep(-.69,.93,dot(front.xyz,unit));
   float shape=(1.-smoothstep(1.13,1.84,len))*smoothstep(-.23,.35,t)*(1.-smoothstep(.62,1.25,t));
   float belly=shape*side;
   float volume=b.w*a.w*smoothstep(.21,.79,len);
   return belly*(lag+unit*volume);
}
float maskRange(float lo,float hi){
   return dot(bodyW,step(vec4(lo-.25),bodyID)*step(bodyID,vec4(hi+.25)));
}
vec3 tissue(vec3 p){
   if(PART!=6&&PART!=12&&PART!=13&&PART!=14&&PART!=5&&PART!=10)return p;
   if(PART==6&&couture==-4.&&fabricUV.z<-.25&&fabricUV.y<.081){
      int n=fabricUV.x>0.?1:0;
      vec3 joint=wArm[n*4+2],up=normalize(joint-wArm[n*4+1]),axis=wHand[n];
      float h=fabricUV.y;
      vec3 crossSection=p-joint-axis*(h*1.235);
      float bend=1.-smoothstep(-.024,.081,h);
      vec3 curve=normalize(mix(axis,up,.68*bend)),r=cross(axis,curve);
      vec3 turned=crossSection+cross(r,crossSection)+cross(r,cross(r,crossSection))/max(.01,1.+dot(axis,curve));
      float blend=smoothstep(.016,.079,h);
      float width=.0686+.004*smoothstep(.006,.065,h);
      vec3 section=turned*(width/max(.001,length(turned)));
      section-=wPalm19[n]*(dot(section,wPalm19[n])*.166);
      p=joint+mix(section,turned,blend)+curve*(h*1.235);
   }
   // A stocking welt presses inward below its edge. Redistribute the
   // volume into two softer shoulders and transform it with the leg.
   if(clay<.5&&wMode.y>.5&&wMode.y<1.5&&wLook<6.5&&abs(position.y-(position.x>0.?wRollTop.y:wRollTop.x))<.46&&
      ((PART==6&&couture==-5.)||PART==12||PART==13)){
       float h=position.y-(position.x>0.?wRollTop.y:wRollTop.x);
       vec3 t=vec3((h+.024)/.049,(h-.044)/.044,(h+.114)/.042);
       float ridge=dot(exp(-t*t),vec3(-.015,.0072,.003))*smoothstep(.34,1.37,position.y);
       ivec4 b=ivec4(bodyID);
       mat3 bone=mat3(posture[b.x]*bodyW.x+posture[b.y]*bodyW.y+posture[b.z]*bodyW.z+posture[b.w]*bodyW.w);
       vec3 axis=vec3(normal.x,0.,normal.z);
       p+=bone*axis*(ridge/max(.25,length(axis)));
       int k=position.x>0.?3:0;
       vec4 origin=wWelt[k],dir=wWelt[k+1],contact=wWelt[k+2];
       vec3 delta=p-origin.xyz;
       vec3 radial=delta-dir.xyz*dot(delta,dir.xyz);
       vec3 unit=radial/max(.001,length(radial));
       float close=smoothstep(-.12,.95,dot(unit,contact.xyz));
       float wrap=exp(-h*h*(h<0.?23.:41.))*(1.-smoothstep(.34,.45,abs(h)));
       float angle=origin.w*wrap*(.47+.53*close);
       vec3 sweep=radial*(cos(angle)-1.)+cross(dir.xyz,radial)*sin(angle);
       float push=contact.w*close*wrap;
       float pressure=-.013*exp(-t.x*t.x)+.008*exp(-t.y*t.y)+.003*exp(-t.z*t.z);
       p+=sweep+dir.xyz*dir.w*wrap*(.26+.74*close)+unit*pressure*push;
   }
   if(wCompliance.x<=0.)return p;
   float armR=maskRange(43.,45.),armL=maskRange(51.,53.);
   float legR=maskRange(39.,40.),legL=maskRange(47.,48.);
   float core=maskRange(33.,36.);
   vec3 off=vec3(0.);
   if(armR+armL>.001){
      int i=armR>armL?0:10;
      off+=(armR+armL)*(belly(i,p)+belly(i+1,p)+belly(i+2,p)+belly(i+3,p));
   }
   if(legR>.001)off+=legR*(belly(4,p)+belly(5,p)+belly(6,p)+belly(7,p));
   if(legL>.001)off+=legL*(belly(14,p)+belly(15,p)+belly(16,p)+belly(17,p));
   if(core>.001){
      off+=core*(belly(7,p)+belly(17,p)+belly(8,p)+belly(18,p)+belly(9,p)+belly(19,p))*.78;
   }
   if(wContact.w>0.){
      float t=distance(p,wContact.xyz)/wContact.w;
      if(t<1.42){
         float k=wShear.w-1.;
         float joint=maskRange(k,k);
         bool same=(k>=33.&&k<=36.&&core>.0)||(k>=39.&&k<=40.&&legR>.0)||(k>=47.&&k<=48.&&legL>.0)||(k>=43.&&k<=45.&&armR>.0)||(k>=51.&&k<=53.&&armL>.0);
         float weight=same?1.:smoothstep(.0,.19,joint);
         float well=exp(-4.7*t*t),ridge=exp(-18.*(t-.7)*(t-.7));
         off+=weight*(wShear.xyz*(well-.123*ridge)+.18*ridge*length(wShear.xyz)*(p-wContact.xyz)/wContact.w)*(1.-smoothstep(1.,1.42,t));
      }
   }
   return p+off*wCompliance.x;

}
