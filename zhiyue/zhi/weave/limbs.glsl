// Frame transported from the humerus into the radius/ulna. The cross
// section rotates through the bend instead of being linearly collapsed.
uniform vec3 wArm[8],wHand[2],wLateral17[2],wPalm19[2];
uniform mat4 wSwing17[2];
// A continuous sleeve follows a rounded elbow arc. Inside the bend the
// cloth concertinas, outer fibres travel farther and tauten.
vec3 sleeveSurface(out vec3 normalOut){
   int k=fabricUV.x>0.?4:0;
   float angle=(abs(fabricUV.x)-1.)*6.283185307;
   float h=fabricUV.y,t=h-1.,r=-fabricUV.z-10.;
   vec3 start=wArm[k],elbow=wArm[k+1],wrist=wArm[k+2];
   vec3 u=normalize(elbow-start),l=normalize(wrist-elbow);
   float bend=.5*(1.-dot(u,l));
   float smoothing=.173+.162*bend;
   float f=clamp(.5+.5*t/smoothing,0.,1.);
   vec3 axis=normalize(mix(u,l,f));
   vec3 a=wArm[k+3],rot=cross(u,axis);
   a=normalize(a+cross(rot,a)+cross(rot,cross(rot,a))/max(.01,1.+dot(u,axis)));
   vec3 b=normalize(cross(axis,a));
   vec3 radial=cos(angle)*a+sin(angle)*b;
   vec3 center=elbow+(h<1.?elbow-start:wrist-elbow)*t;
   float s=max(0.,smoothing-abs(t));
   center+=(wrist+start-2.*elbow)*(.232*s*s/smoothing);
   float inside=dot(radial,normalize(l-u+vec3(.00001)));
   float fold=exp(-19.*t*t)*(.24+.76*bend)*smoothstep(-.55,.95,inside);
   float phase=51.*t+2.7*sin(angle+.62)+1.21*sin(19.*t-angle);
   float ripple=.016*fold*(sin(phase)+.26*sin(2.*phase-.3));
   float loose=smoothstep(.15,.61,h);
   float stripe=4.*angle+4.4*h;
   float radius=r*(1.+loose*(.024*cos(stripe)+.013*sin(7.*angle-8.*h)))+ripple;
   // Restore the outer radius lost when rounding the centre line.
   // Otherwise the point of a tightly flexed elbow can break the silk.
   float recess=length(wrist+start-2.*elbow)*(.232*s*s/smoothing);
   radius+=max(.046*bend*exp(-40.*t*t),.875*recess)*max(0.,-inside);
   float slope=.64*fold*(cos(phase)+.46*cos(2.*phase-.3));
   slope+=1.91*(1.-smoothstep(-.197,-.055,h));
   normalOut=normalize(radial-axis*slope+(b*cos(angle)-a*sin(angle))*.085*sin(stripe));
   return center+radius*radial;
}
vec3 armSurface(out vec3 radial,out float blend){
   int k=fabricUV.x>0.?4:0;
   vec3 shoulder=wArm[k],elbow=wArm[k+1],wrist=wArm[k+2];
   vec3 u=normalize(elbow-shoulder),l=normalize(wrist-elbow);
   float s=sign(fabricUV.x),x=abs(fabricUV.x)-.525,y=fabricUV.y-5.548;
   float h=x*.407-y*.9134;
   float v=x*.9134+y*.407+.01*smoothstep(.93,1.78,h);
   float z=-fabricUV.z-2.;
   float e=smoothstep(.793,1.067,h);
   vec3 axis=normalize(mix(u,l,e));
   vec3 a=wLateral17[k/4],r=cross(u,axis);
   a=normalize(a+cross(r,a)+cross(r,cross(r,a))/max(.01,1.+dot(u,axis)));
   vec3 b=normalize(cross(axis,a))*s;
   float bend=.5*(1.-dot(u,l));
   vec3 off=(a*v+b*z)*(1.+.12*smoothstep(1.23,1.71,h));
   // Roll the last rings into the wrist instead of leaving a round cap.
   float join=smoothstep(1.576,1.762,h);
   off=mix(off,normalize(off+vec3(.000001))*(.0686-.014*smoothstep(1.78,1.82,h)),join);
   off*=1.-.98*smoothstep(1.8,1.875,h);
   vec3 center=elbow+(h<.93?(elbow-shoulder)*((h-.93)/.93):(wrist-elbow)*((h-.93)/.848));
   float k0=exp(-pow(abs(h-.93)/.093,2.));
   center+=(l-u)*.012*k0;
   center-=l*.085*smoothstep(1.79,1.88,h);
   vec3 hand=wHand[k/4];
   float flex=smoothstep(1.65,1.807,h);
   vec3 shiftAxis=normalize(mix(l,hand,.33*flex));
   center=mix(center,wrist+shiftAxis*min(.021,h-1.778),join);
   vec3 turn=cross(l,shiftAxis);
   off+=cross(turn,off)+cross(turn,cross(turn,off))/max(.04,1.+dot(l,shiftAxis));
   vec3 fold=normalize(l-u+vec3(.00001));
   float inner=max(0.,dot(off,fold));
   off-=fold*inner*bend*k0*.60;
   vec3 plane=wPalm19[k/4];
   off-=plane*(dot(off,plane)*.166*join);
   radial=normalize(off+axis*(.009*smoothstep(1.24,1.55,h)));
   blend=smoothstep(.32,.577,h);
   return center+off;
}
