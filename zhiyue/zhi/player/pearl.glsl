// Moonlight falls across the figure. Only materials on the actor receive this light.
        vec3 Vp = normalize(vViewPosition);
        vec3 Np = normalize(normal);
        float flick=actorParams.x;
        float now=actorParams.y;
        float veil=actorParams.z;
        float voice=actorParams.w;
        float fresnel=pow(1.-clamp(dot(Np,Vp),0.,1.), 3.15);
        float cold=smoothstep(-.35,.38,Np.x+.26*Np.y);
        vec3 mb=mix(vec3(1.,.591,.67),actorPalette,cold);
        float cool=clamp(.52+.44*sin(texPoint.y*1.29+texPoint.x*1.7+.09*now),0.,1.);
        float ndl=dot(Np,normalize(vec3(.64,.6,.24)));
        float contour=smoothstep(.21,.92,ndl)*fresnel;
        float shine=.70+.30*cos(now*2.44+texPoint.y*7.6);
        float contact=1.-smoothstep(.046,.61,texPoint.y);
        float sparkleLight=.5+.5*flick;
        vec3 colorA=painted;
        if (aDye>.5&&aDye<1.5) {
          // Keep the ink and upper-lid shadow readable in bright scenes.
          colorA*=vec3(.99,.978,1.005);
          colorA+=vec3(.012,.008,.021)*(flick*.18+shine*.11);
        } else if(aDye>1.5&&aDye<2.5) {
          colorA=painted*vec3(1.08,1.06,1.08)*(.92+.1*shine+.08*flick);
        } else if(aDye>2.5&&aDye<3.5){
          colorA=painted*(.73+voice*.58);
        } else if(aDye>3.5&&aDye<4.5) {
          colorA=mix(colorA,vec3(1.,.21,.205),veil*max(0.,colorA.r-colorA.g-.083)*1.18);
          colorA+=vec3(.108,.056,.086)*fresnel;
        } else if(aDye>4.5&&aDye<5.5) {
          float glint=pow(max(0.,dot(Np,normalize(vec3(-.26*sin(.72*now),.575,.968)))),38.);
          colorA*=mix(vec3(.877,.897,.997),vec3(1.063,.99,.903),cold);
          colorA+=glint*(vec3(.664,.742,.914)+flick*mb)+fresnel*.14*mb;
        } else if(aDye<.5) {
          #if PART==1 || PART==2 || PART==11
            float h=texPoint.y+.074*sin(texPoint.x*8.4+1.33*texPoint.z)+.222*texPoint.z;
            float ribbon=exp(-pow(abs(h-6.76-.08*sin(now*.64)-.125*Np.y)*12.8,2.));
            ribbon+=.52*exp(-pow(abs(h-6.653-.065*sin(now*.64))*53.,2.));
            float cord=.49+.27*sin(139.*texPoint.x+9.6*texPoint.y)+.22*cos(44.*texPoint.x-3.*texPoint.y);
            colorA*=mix(vec3(.851,.786,1.),vec3(1.02,.996,1.),smoothstep(.76,5.87,texPoint.y));
            colorA+=ribbon*(.36+.46*cord)*vec3(.254,.215,.29)*smoothstep(.05,.64,painted.r);
            colorA+=mb*(.18*fresnel+.25*contour+.04*cool)*(.7+.24*flick);
          #elif PART==8 || PART==7
            float lobe=pow(max(0.,dot(Np,normalize(vec3(.19,.74,.75)))),21.);
            colorA*=mix(vec3(.776,.726,1.04),vec3(1.09,1.084,1.04),smoothstep(.04,.93,lambert));
            colorA+=mb*(.26*contour+.099*lobe+.08*fresnel);
            float scan=fract(.29*now+.083*length(texPoint.xy-vec2(0.,4.8)));
            colorA+=mb*flick*exp(-abs(scan-.5)*25.)*.32;
          #elif PART==9
            colorA*=vec3(.936,.982,1.16);
            colorA+=mb*(.16*fresnel+.24*contour);
          #else
            float spec=pow(max(0.,dot(Np,normalize(vec3(-.37,.709,.925)))),34.);
            colorA+=mb*(.14*contour+.06*fresnel)+spec*.069;
          #endif
        }
        colorA*=mix(vec3(1.),vec3(.81,.834,1.042),.69*contact);
        outgoingLight=colorA;
