// Additional anterior projection in rest space. Use the same profile
// for the sculpt, the stretch panel, and the outer layers and their trim.
// Offset in the bodice pattern compensates for the higher dress stations.
function profile20(x,y,z){
 if(y<=4.79||y>=5.62||z<=.022||abs(x)>=.45)return 0;
 const h=y-5.18,w=.197+.082*ramp3(-.089,.138,h);
 const center=1-.284*Math.exp(-((x/.126)**2));
 const across=1-ramp3(.224,.45,abs(x));
 const up=ramp3(4.79,4.977,y)*(1-ramp3(5.42,5.62,y));
 return .060*center*across*up*ramp3(.022,.212,z)*Math.exp(-((h/w)**2));
}
