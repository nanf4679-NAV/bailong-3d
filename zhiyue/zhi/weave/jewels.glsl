uniform highp sampler2D wJewels;
bool dangling(){return abs(fabricUV.z+6.75)<.1;}
vec3 orientJewel(vec4 q,vec3 x){
   return x+2.*cross(q.xyz,cross(q.xyz,x)+q.w*x);
}
vec3 jewelPoint(vec3 p,out vec3 n){
   int row=int(fabricUV.x+.5);
   float total=texelFetch(wJewels,ivec2(0,row),0).w;
   int k=min(int(fabricUV.y),max(0,int(total)-1));
   float t=clamp(fabricUV.y-float(k),0.,1.);
   int j=k*3;
   vec3 a=texelFetch(wJewels,ivec2(j,row),0).xyz;
   vec3 b=texelFetch(wJewels,ivec2(j+3,row),0).xyz;
   vec3 x=texelFetch(wJewels,ivec2(j+1,row),0).xyz;
   vec3 y=texelFetch(wJewels,ivec2(j+4,row),0).xyz;
   vec4 q=texelFetch(wJewels,ivec2(j+2,row),0);
   n=orientJewel(q,normal);
   return mix(x,y,t)+orientJewel(q,p-mix(a,b,t));
}
