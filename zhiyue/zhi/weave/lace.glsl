// Scallops roll continuously around to the back. The lining underneath
// the open embroidery is opaque. No transparency sorting against hosiery.
vec3 cutLace(vec3 p){
    float x=abs(p.x);
    float top=4.129+.047*smoothstep(.01,.54,x)-.016*p.z;
    float low=3.26+.219*smoothstep(.047,.572,x)+.069*smoothstep(-.21,.19,p.z);
    float angle=atan(p.x*.626,p.z);
    float band=top-p.y-.006*(1.-cos(32.*angle));
    float trim=p.y-low+.012*cos(32.*angle);
    return vec3(band,trim,angle);
}
