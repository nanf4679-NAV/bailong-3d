// Correct the missing proximal volume as a function of hip flexion in the
// moving pelvis frame. The two legs have separate rest offsets on this stage.
// Sample this field for both skin and cloth, before the shell constraints.
vec3 hipLift13(vec3 p){
 if((PART!=5 && PART!=6 && PART!=10 && PART!=14)||p.y<2.51||p.y>4.28)return vec3(0.);
 bool left=p.x>.045;
 float s=left?1.:-1.;
 mat3 pel=mat3(posture[33]);
 mat3 thigh=left?mat3(posture[47]):mat3(posture[39]);
 vec3 shaft=left?vec3(-.055,-.978,-.197):vec3(-.070,-.964,.257);
 vec3 rel=transpose(pel)*(thigh*shaft);
 float phi=atan(rel.z,-rel.y)-(left?-.199:.261);
 float amount=smoothstep(.18,1.78,phi)*smoothstep(.16,.72,-rel.y+.87);
 vec3 ctr=left?vec3(.278,3.665,-.056):vec3(-.173,3.665,.089);
 float y=(p.y-ctr.y)*.98, x=(p.x-.045)*s;
 float z=p.z-ctr.z+y*(left?-.202:.265);
 float front=smoothstep(-.047,.289,z);
 float back=smoothstep(.009,.253,-z);
 float mask=smoothstep(.003,.18,x)*(1.-smoothstep(.51,.72,x))*smoothstep(2.51,2.88,p.y)*(1.-smoothstep(4.03,4.28,p.y));
 float h=(y+.145)/.311,low=(y+.561)/.239;
 float lift=exp(-h*h),fold=exp(-low*low);
 return pel*(vec3(s*.022*lift*smoothstep(.23,.48,x),(.143*lift-.012*fold)*front+(.039*fold-.009*lift)*back,(-.023*lift+.012*fold)*front-.019*lift*back)*amount*mask);
}
