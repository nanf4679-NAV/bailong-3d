attribute vec4 inkChart16;
varying vec4 vInk16;
attribute float dye;
varying float vRobe;
varying vec3 vPanel;
varying vec2 vCylinder;
varying float vLoad;
varying float aDye;
varying vec3 texPoint;
varying vec3 vViewPosition;
varying vec3 vNormal,vTissue;
varying vec3 vTone;
void main(){
 vInk16=inkChart16;vRobe=couture;
 if(hiddenRobe(PART)){gl_Position=vec4(3.,3.,3.,1.);return;}
 vPanel=fabricUV;vCylinder=vec2(sin(fabricUV.x*6.2831853),cos(fabricUV.x*6.2831853));
 vLoad=0.;
 if(fabricUV.z>.5)vLoad=(PART==3||PART==4)?silkSample(0).w:patternFlow(0).w;
 aDye=dye;texPoint=position;vTone=color;
 vec3 nn=normalize(normal+vec3(.000001));
 vec3 tu=normalize(cross(nn,abs(nn.z)<.94?vec3(0.,0.,1.):vec3(0.,1.,0.)));
 vec3 tv=cross(nn,tu);
 vec3 src=posePoint(position);
 vec3 vn=cross(posePoint(position+tu*.002)-src,posePoint(position+tv*.002)-src);
 vNormal=normalize(normalMatrix*(vn+nn*.000000006));
 if(couture==-5.&&fabricUV.z< -1.5){
   vec3 radial;float t;vec3 pos=armSurface(radial,t);
   src=mix(src,pos,t);vNormal=normalize(mix(vNormal,normalize(normalMatrix*radial),t));
 }
 if(fabricUV.z< -9.5){
   vec3 outward;src=sleeveSurface(outward);vNormal=normalize(normalMatrix*outward);
 }
 vec3 before=src;
 vec3 soft=tissue(src);src=fitLayer(soft);
 // Resolve the surface at full strength. Limit crease normals from
 // abrupt changes of the coarse contact proxy on soft fabric.
 vTissue=mat3(modelViewMatrix)*(soft-before+.39*(src-soft));
 if(couture==-4.&&fabricUV.z<-.25&&fabricUV.y<.066){
    int i=fabricUV.x>0.?1:0;
    vec3 w=wArm[4*i+2],axis=normalize(mix(normalize(w-wArm[4*i+1]),wHand[i],.33));
    vec3 d=src-w,radial=d-axis*dot(d,axis);
    float t=1.-smoothstep(.001,.066,fabricUV.y);
    vNormal=normalize(mix(vNormal,normalMatrix*normalize(radial+vec3(.000001)),t));
    vTissue*=1.-t;
 }
 if(dangling()){
    vec3 n;src=jewelPoint(position,n);
    vNormal=normalize(normalMatrix*n);vTissue=vec3(0.);
 }
 vec4 mv=modelViewMatrix*vec4(src,1.);
 vViewPosition=-mv.xyz;
 gl_Position=projectionMatrix*mv;
}
