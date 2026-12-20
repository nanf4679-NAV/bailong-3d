// The skin point follows the skeleton. Then add the local displacement
// field from the cloth solve, including its rotated normal at the fragment.
#if PART==5 || PART==10 || PART==12 || PART==13 || PART==14
   vec4 coset=patternFlow(128);
   vec4 shift=patternFlow(0);
   vec4 q=normalize(coset);
   if(couture>=50.&&PART==5){
      float swing=smoothstep(.02,.86,fabricUV.y);
      shift.xyz*=mix(vec3(.0),vec3(.55,.54,.52),swing);
      q=normalize(mix(vec4(0.,0.,0.,1.),q,swing*.6));
   }
   if(PART==14)shift.xyz*=smoothstep(-.015,.021,fabricUV.y)*(1.-smoothstep(.985,1.012,fabricUV.y));
   if(fabricUV.z==8.&&wLook<4.5){
      // Clamp spline overshoot between fixed simulation rows at the scallops.
      float a=fabricUV.x*6.2831853;
      float gap=2.86-2.5*fabricUV.y-(2.059+.066*cos(a)+.034*cos(4.*a));
      float pendant=1.-smoothstep(.028,.088,abs(fract(fabricUV.x+.07687+.5)-.5));
      float freeY=abs(gap)-pendant*.084*(1.-smoothstep(-.048,0.,gap));
      // The anklet is a separate, lower restraint. Account for both
      // the ruffled edge and projecting centre jewel before interpolation.
      float ankle=position.y-(.621-.033*cos(a)+.012*sin(5.*a));
      float allowed=max(.0,ankle-.047);
      float allow=smoothstep(.083,.203,freeY)*smoothstep(.008,.176,allowed);
      float travel=length(shift.xyz);
      if(travel>0.)allow*=min(1.,.84*allowed/travel);
      shift.xyz*=allow;
      q=normalize(mix(vec4(0.,0.,0.,1.),q,allow));
   }
   if(PART>=12&&fabricUV.y>.002&&fabricUV.y<.999){
      // The taper of the calf matters when yarn slides axially.
      // Constrain the interpolated result in the triangle's tangent plane.
      vec3 skinN=normalize(mat3(m)*normal);
      float normalShift=dot(shift.xyz,skinN);
      float tangential=length(shift.xyz-skinN*normalShift);
      float cushion=min(.045,.13*tangential)*smoothstep(.008,.06,tangential);
      shift.xyz+=skinN*max(.0,cushion-normalShift);
   }
   vec3 dn=mat3(m)*(p-position);
   point+=shift.xyz+2.*cross(q.xyz,cross(q.xyz,dn)+q.w*dn);
   if(PART==5||PART==10){
     if((point.y<3.07 && p.y<3.36)||(couture>=50.&&point.y<3.85&&p.y<3.92)){
        for(int g=0;g<2;g++){
           vec3 hip=legs[g*3],knee=legs[g*3+1],foot=legs[g*3+2];
           for(int n=0;n<2;n++){
              vec3 A=n==0?hip:knee;
              vec3 B=n==0?knee:foot;
              float t=clamp(dot(point-A,B-A)/max(.0001,dot(B-A,B-A)),0.,1.);
              float r=n==0?mix(.238,.185,t):mix(.196,.122,t)+.029*sin(t*3.14159265);
              if(couture>=50.&&n==0)r=mix(.332,.231,t);
              vec3 gap=point-mix(A,B,t);
              float d=length(gap);
              point+=gap*(max(0.,r+.006-d)/max(d,.025))*(couture>=50.?1.-smoothstep(3.48,3.85,point.y):1.-smoothstep(2.71,3.07,point.y));
           }
        }
     }
     float floorY=.047-silkLift.w,low=point.y-floorY;
     point.y=floorY+.5*(low+sqrt(low*low+.00027));
   }
#elif PART==3 || PART==4 || PART==8
   point.y=max(point.y,.024-silkLift.w);
#endif
