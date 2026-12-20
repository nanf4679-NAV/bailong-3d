// Depth only. The zero-alpha opening keeps the toon contour continuous,
// but the nearest visible sheet blocks any farther knit from blending.
varying vec3 texPoint,vPanel;
varying vec2 vCylinder;
uniform int PART;
uniform vec4 wMode;
uniform float wLook,wKnitSide;
/*KNIT_BOUNDARY*/
void main(){
   if(hiddenKnit(floor(vPanel.z+.5)))discard;
   float h=texPoint.y;
   if((wLook==5.&&h>2.36&&h<4.22)||(wLook==6.&&h>2.92&&h<4.18))discard;
   gl_FragColor=vec4(0.);
}
