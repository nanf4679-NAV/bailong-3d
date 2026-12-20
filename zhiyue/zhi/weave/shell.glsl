uniform highp sampler2D wHull;
vec4 sectionAt(vec3 p){
   float row=clamp((p.y-3.02)/.039,0.,72.9999);
   int i=int(row);
   vec4 s=mix(texelFetch(wHull,ivec2(0,i),0),texelFetch(wHull,ivec2(0,i+1),0),fract(row));
   vec2 v=p.xz-s.xy;
   float u=fract(atan(v.x,v.y)*.159154943+1.)*24.;
   ivec2 pair=ivec2(int(u)%24,(int(u)+1)%24);
   float l=mix(texelFetch(wHull,ivec2(pair.x,i),0).z,texelFetch(wHull,ivec2(pair.x,i+1),0).z,fract(row));
   float r=mix(texelFetch(wHull,ivec2(pair.y,i),0).z,texelFetch(wHull,ivec2(pair.y,i+1),0).z,fract(row));
   return vec4(v,mix(l,r,fract(u)),s.w);
}
vec3 clearBody(vec3 p,float ease,float gain){
   if(p.y<3.02||p.y>5.86)return p;
   vec4 ring=sectionAt(p);
   float radius=length(ring.xy);
   float f=smoothstep(3.05,3.48,p.y)*(1.-smoothstep(5.53,5.785,p.y));
   float d=ring.z+ease-radius;
   float lift=.5*(d+sqrt(d*d+.00032));
   p.xz+=ring.xy*(lift*gain*f*ring.w/max(.06,radius));
   return p;
}
vec3 avoidBone(vec3 p,vec3 a,vec3 b,float r,float s,float mid,float bias){
    vec3 axis=b-a;
    float t=clamp(dot(p-a,axis)/max(.00001,dot(axis,axis)),0.,1.);
    vec3 d=p-a-t*axis;
    float bound=mix(r,s,t)+mid*(4.*t*(1.-t));
    float dist=length(d);
    if(dist<bound+.015){
       float h=bound-dist;
       p+=.5*(h+sqrt(h*h+.00012))*bias*d/max(dist,.002);
    }
    return p;
}
vec3 fitLayer(vec3 p){
   if(clay>.5||fabricUV.z==-8.)return p;
   if(PART==3||PART==4){
      int i=PART==3?0:4;
      float clear=smoothstep(.006,.081,fabricUV.y);
      p=avoidBone(p,wArm[i],wArm[i+1],.175,.145,.002,clear);
      p=avoidBone(p,wArm[i+1],wArm[i+2],.143,.106,.016,clear);
      return p;
   }
   if(PART==5||PART==10){
      if(position.y>2.08){
        for(int g=0;g<2;g++){
          int i=g*3;
          p=avoidBone(p,legs[i],legs[i+1],.332,.192,.015,smoothstep(2.08,2.42,position.y));
        }
      }
      return clearBody(p,.041,1.);
   }
   if(PART==6&&couture>49.9&&couture<78.9&&fabricUV.z> -9.5){
      // Give the different panels their own radial stops. In the raised
      // arm pose a shared stop makes the shirt and blazer coplanar.
      float y=position.y;
      float chest=smoothstep(4.54,4.92,y)*(1.-smoothstep(5.46,5.68,y));
      float gap=.025;
      if(couture==52.||couture==72.)gap=.017;
      if(couture==51.||couture==71.)gap=.046;
      if(couture==53.||couture==73.)gap=.059;
      if(couture==54.||couture==78.)gap=.065;
      if(couture>72.9&&couture!=73.&&couture!=78.)return p;
      float f=couture>72.9?chest:1.-smoothstep(5.65,5.72,y);
      if(f>0.)return clearBody(p,mix(.025,gap,chest),f);
   }
   if(PART==6&&couture>.49&&couture<49.9){
      float relief=couture==1.?.019:couture==2.?.037:.058;
      float allowance=.024*exp(-pow(abs(p.y-5.198)*5.6,2.));
      return clearBody(p,relief+allowance+.021*smoothstep(5.28,5.54,p.y),1.);
   }
   return p;
}
