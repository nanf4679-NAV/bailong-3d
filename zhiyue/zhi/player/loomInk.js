// The fabric samples on the palette are painted at runtime, so even the
// thumbnails share the pigment of the selected layer. No web fonts or assets.
const Shuttle=(()=>{
 const paths={
    crest:'M12 2Q22 12 12 22Q2 12 12 2ZM2 12Q12 2 22 12Q12 22 2 12ZM5 5Q15 6 19 19Q9 18 5 5ZM19 5Q18 16 5 19Q6 8 19 5Z',
    dress:'M8.5 3H15.5L16 6.5C16.7 10 18 14 21.5 18.5Q12 23 2.5 18.5C6 14 7.3 10 8 6.5ZM8 6.5Q12 7.5 16 6.5M10.9 7Q10 15 8.6 20M14 7Q14 15 16 19.9M12 6.8V10.4L13 12L12 13L11 12L12 10.4',
    sleeve:'M3 3L10 4C10.2 10 15 11.4 21.1 12C18 16 18 18 17 21C10.8 18.8 7 14.6 5.1 9.1L3 3ZM4 6.2L10.4 7.3M18.5 11.7L15 20M7.7 10.2Q11.7 15.6 17 15.6',
    sock:'M7 2H16L14.3 9.5Q13 14 14 16.5C15.8 21 13.7 20.3 11.3 20.2L5.1 22C1.8 22.7 1.3 20 3.2 19L8.5 15.8C8.5 10.6 7.4 7 7 2ZM7.5 5.2Q11 6.4 15.3 5.2M9 15.8L13.65 15.7M16 11L18 10L19 7L20 10L22 11L20 12L19 15L18 12Z',
    hair:'M17 2C9 1 5 6 6.4 12C6.9 15 5 19 3 20C8 20 11 16 10 12Q9.1 5.7 17 2ZM17 4C11 9 11 21 21 20C14 16 14 10 17 4ZM3.6 13C2.7 9 3 5 7 3',
    pin:'M9 4L13 1L22 10L19 14L16 12L12 16L12 21L3 12L8 12L12 8ZM7 17L2 22',
    gust:'M2 8H13C18 8 17 2 14 2.5Q11 2.7 11 5M1 12H19A3.5 3.5 0 1 0 16.5 6.4M4 16H14C19 16 16 24 12 20.6L11.4 19.5',
    tear:'M8 2L4 11L9 10L6 22L19 8L13 9L16 2L8 2Z',
    sew:'M3 20L15 4Q19 0 21 2Q23 4 18 8ZM16 7L18.4 4.6M6 6C13 4 16 18 21 17C23 17 23 13 19 14C13 15 16 20 11 21',
    light:'M20 5C17 3 12 2 8 4C2 7 1.5 15 7 19Q12 23 18 19M13 4C7 9 7 16 13 21M19 9L20 12L23 13L20 14L19 17L18 14L15 13L18 12Z',
    undo:'M3.5 4V11H10.5M4 10C8.5 1 21 5.2 21 13A8 8 0 0 1 6.3 18',
    redo:'M20.5 4V11H13.5M20 10C15.5 1 3 5.2 3 13A8 8 0 0 0 17.7 18',
    fold:'M5 7L10 12L5 17M12 7L17 12L12 17',
    more:'M5 9L12 16L19 9',
    sound:'M3 8H7L13 3V21L7 16H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
    orbit:'M3 8V14L8 12M21 16V10L16 12M3 13C1 8 12 4 19 8M21 11C23 16 11 20 5 16M12 3V6M12 18V21',
    res:'M8 3H3V8M16 3H21V8M16 21H21V16M8 21H3V16M12 6V18M6 12H18M12 7A5 5 0 1 0 12.01 7',
    open:'M3 8V3H8M21 8V3H16M3 16V21H8M21 16V21H16M10.8 6L13.6 6L14 9L17 11.5M7 11.5L10 9L10.8 6M10.7 9L10 13L8.4 18M13 9L14 13L15.6 18',
    plus:'M12 5V19M5 12H19',
    minus:'M5 12H19',
    side:'M7 3Q1 12 7 21M17 3Q23 12 17 21M12 2V22M6 12H18M15 9L18 12L15 15',
    play:'M6 3L20 12L6 21Z',
    load:'M3 14V20H21V14M12 16V2M6.8 10.6L12 16L17.2 10.6',
    send:'M3 14V20H21V14M12 16V2M6.8 7.4L12 2L17.2 7.4',
    check:'M4.6 12.7L9.6 17.8L19.7 7',
    refresh:'M4 4V10H10M4 10A8.4 8.4 0 1 1 4.5 16',
    back:'M19 12H4L10 6M4 12L10 18',
    settings:'M4 6H10M14 6H20M4 12H14M18 12H20M4 18H7M11 18H20M10 4H14V8H10ZM14 10H18V14H14ZM7 16H11V20H7Z',
    hand:'M8 11V5C8 3 11.2 3 11.2 5V10V3C11.2 1 14.3 1 14.3 3V10V4C14.3 2 17.4 2 17.4 4V11V7C17.4 5 20.5 5 20.5 7V13C20.5 24 11.8 24 8.6 20L3.5 13C1.8 10 4 9 6 10L8 12Z',
    flash:'M9 2Q9 10 2 11Q9 11 9 20Q9 11 16 11Q9 10 9 2ZM19 12Q19 17 15 18Q19 18 19 22Q19 18 23 18Q19 17 19 12Z'
 };
 const mark=(name,cls='')=>'<svg class="zIcon '+cls+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
 const cache=new Map();
 function swatch(canvas,id,color,hair){
    const key=id+color+hair;
    if(canvas.dataset.ink===key)return;
    canvas.dataset.ink=key;
    const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{alpha:false});
    if(cache.has(key)){ctx.putImageData(cache.get(key),0,0);return}
    const img=ctx.createImageData(w,h),pix=img.data;
    const rgb=[1,3,5].map(k=>parseInt(color.slice(k,k+2),16));
    const lum=(rgb[0]+rgb[1]*2+rgb[2])/1020;
    const base=[.87,.89,1],t=(i)=>.26*sin(i*153.12)+.31*cos(i*32.8213)+.36*sin(12.3061*i+.38);
    for(let j=0;j<h;j++){
       const y=j/h;
       for(let i=0;i<w;i++){
         const x=i/w,ix=4*(i+j*w);
         let u=x+.283*y+.13*sin(y*2+x*3+.44*id)+.036*cos(8.*y+5.*x);
         const v=y+.151*sin(4.*x+.9*y+id*.76);
         const phi=14*u+.71*cos(25*u+2*y);
         const light=.53+.31*sin(phi)+.089*cos(27*u)+.11*sin(24*u+13*y);
         const shine=Math.pow(Math.max(0,sin(phi+.81)),4)*.47+.24*Math.pow(.5+.5*cos(6.*u+7.*v),3);
         const grain=(t(ix)+.55*t(i*j))*.04;
         const weft=.57*cos(u*252)+.43*sin(v*192);
         let a=1,r=.93,g=grain+.039*weft,s=.92;
         if(id===1){
            const mesh=.5+.5*cos(158*u)*cos(83*v);
            g+=mesh*.137;r=.72;s=.53;
            a=.31+.40*mesh+.21*light
         }
         if(id===2){
            const thread=sin(25*u+2*sin(13*v));
            const cord=Math.abs(thread-cos(15*v));
            g+=.14*Math.exp(-cord*cord*60);r=.84;s=.31;
            if(cord<.112)g+=.154
         }
         if(id===3){
            const rib=112*u+2.1*sin(y*1.8);
            g+=.104*cos(rib)+.056*cos(rib*2+.61)+.048*sin(v*228+.74*sin(rib));s=.36;
            r=.89
         }
         if(hair){
            g=grain+.052*cos(367*u)+.033*t(Math.floor(u*177));r=1;s=1.1-.23*id;
            a=1
         }
         for(let k=0;k<3;k++){
            const baseInk=rgb[k]*.793+[28,24,71][k]*.46;
            const glimmer=[1,.983,.946][k]*s*shine*(.83-.39*lum);
            const b=baseInk*(.378+.89*r*light+g)*base[k]+255*glimmer+base[k]*6;
            const back=[32,44,96][k]+[63,82,116][k]*light;
            pix[ix+k]=mix(back,b,a)
         }
         pix[ix+3]=255
       }
    }
    ctx.putImageData(img,0,0);cache.set(key,img)
 }
 let lastPulse=-1;
 function pulse(ms){
   if(!Loom.conf.vibrate||!navigator.vibrate||!isTouch()||wallTime()-lastPulse<.22)return;
   try{navigator.vibrate(ms);lastPulse=wallTime()}catch(_){}
 }
 /*FOLEY*/
 return {mark,swatch,pulse,sound,hush}
})();
