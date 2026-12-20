  attribute vec3 fabricUV;
  uniform vec4 wMode;
  uniform float wLook,wForm,wScope,clay;
  attribute float couture;
  bool hiddenRobe(int region){
    if(couture==-11.)return wScope>7.5||(wLook==8.&&clay<.5);
    if(clay>.5)return region!=6||(couture!=0.&&couture!=-4.&&couture!=-5.);
    if(wScope>7.5){
       if(region==6)return couture!=-5.||fabricUV.y>2.986||(fabricUV.x<0.)!=(wScope<8.5);
       if(region<12||abs(fabricUV.z-wScope)>.49)return true;
    }

    if(wForm>.5&&(region==2||region==7||region==8||region==9||region==11))return true;
    if(wForm>1.5&&(region==1||couture==-8.))return true;
    if(couture==-9.||couture==-10.)return wLook>4.5;
    if(couture==-6.)return wLook<4.5||wLook>7.5;
    if(couture>9.)return abs(floor(couture*.1)-wLook)>.3;
    if(wLook<4.5)return false;
    if(couture==-1.||couture==1.||couture==2.||region==3||region==4||region==5||region==10)return true;
    return wLook>6.5&&region>=12;
  }
  uniform highp sampler2D weaveField;
  // A tensioned cubic spline smooths the change of slope at cell
  // boundaries. Use periodic samples at the seam of a stocking.
  vec4 weaveBlend(float t){
    float s=1.-t;
    vec4 hermite=vec4(-.5*t*s*s,1.-2.5*t*t+1.5*t*t*t,1.-2.5*s*s+1.5*s*s*s,-.5*t*t*s);
    vec4 cubic=vec4(s*s*s,4.-6.*t*t+3.*t*t*t,4.-6.*s*s+3.*s*s*s,t*t*t)/6.;
    return mix(hermite,cubic,.63);
  }
  vec4 patternFlow(int plane){
      bool lower=fabricUV.z>7.5;
      ivec2 extent=lower?ivec2(20,36):ivec2(67,37);
      vec2 coords=clamp(fabricUV.xy,0.,1.)*vec2(extent);
      ivec2 p=ivec2(coords);
      int top=plane+(lower?(fabricUV.z>8.5?80:40):0);
      vec2 f=fract(coords);
      vec4 x=weaveBlend(f.x),y=weaveBlend(f.y);
      ivec4 col=ivec4(p.x)+ivec4(-1,0,1,2);
      col=lower?(col+20)%20:clamp(col,0,67);
      vec4 total=vec4(0.);
      for(int j=0;j<4;j++){
         int row=top+clamp(p.y+j-1,0,extent.y);
         total+=y[j]*(texelFetch(weaveField,ivec2(col.x,row),0)*x.x+
                texelFetch(weaveField,ivec2(col.y,row),0)*x.y+
                texelFetch(weaveField,ivec2(col.z,row),0)*x.z+
                texelFetch(weaveField,ivec2(col.w,row),0)*x.w);
      }
      return total;
  }
