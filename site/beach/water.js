import { skyLight } from "./daylight.js";
import { baySample } from "./sailing.js";

const water = `
uniform sampler2D photo,mask,grain;
uniform float clock;
${baySample}

${skyLight}
varying vec3 P;
varying vec3 surf;
varying vec4 swell;
varying vec2 slope;
vec4 noiseAt(vec2 p){return texture2D(grain,(p+.5)/256.,-.72)-.5;}
void main(){
 float t=clock,d=-P.z,q=surf.x;
 vec2 uv=vec2(.5+.4615*P.x/d,.682+.82*P.y/d);
 float cover=texture2D(mask,uv).a*smoothstep(.0,.009,.682-uv.y);
 if(d>=36.||cover<.005||q<-.99)discard;
 vec3 base=bayColor(uv);
 vec2 p=vec2(P.x,d);
 vec4 large=noiseAt(p*vec2(1.8,2.7)+vec2(.14*t,t*.92));
 vec4 mid=noiseAt(p*vec2(6.,12.)+vec2(-t*.48,t*2.7)+large.xy);
 vec4 small=noiseAt(p*vec2(21.,43.)+vec2(t*1.35,t*5.)+mid.xy*.65);
 vec4 fine=noiseAt(p*vec2(83.,109.)+vec2(-t*3.,t*5.)+small.xy);
 vec4 chop=noiseAt(p*vec2(46.,26.)+vec2(1.8*t,3.4*t)+small.xy*.6);
 float ripple=large.z*.06+mid.z*.075+small.z*.078+fine.z*.062;
 float shore=q+.104+swell.w+.75*ripple+.017*sin(P.x*9.+t);
 float depth=smoothstep(-.18,1.9,q+.22*large.y+.15*mid.y);
 float sheet=smoothstep(-.012,.035,shore);
 vec2 r=.071*large.xy+.116*mid.xy+.154*small.xy+.117*fine.xy+.084*chop.xy;
 vec2 n=slope+r*mix(.23,1.,smoothstep(-.16,.69,q));
 vec3 normal=normalize(vec3(-n.x,1.,n.y));
 vec3 eye=normalize(-P),refl=reflect(-eye,normal);
 float fres=.021+.979*pow(1.-clamp(dot(eye,normal),0.,1.),5.);
 vec3 sky=mix(vec3(.82,.90,.94),vec3(.23,.52,.80),smoothstep(.0,.72,refl.y));
 sky=mix(sky,vec3(.15,.26,.18),smoothstep(.29,.9,-refl.x)*.88);
 vec4 cloud=texture2D(clouds,vec2(.5+.43*refl.x,clamp(refl.y*1.6,0.,1.)));
 sky+=.42*(cloud.rgb-sky*cloud.a);
 float light=clamp(dot(refl,normalize(vec3(-.44,.29,-1.))),0.,1.);
 float sun=pow(light,68.)*.071+pow(light,2050.)*2.8;
 vec3 glitter=sun*daylight*daylight*vec3(1.,.94,.78);
 // A wet strip retains a reflection after the run-up has drained away.
 vec4 bed=noiseAt(p*vec2(168.,55.));
 float damp=smoothstep(-.77,-.32,q+.05*bed.x+.09*large.x);
 vec3 sand=vec3(.90,.716,.533)+.13*bed.y+.05*noiseAt(p*32.).x+.032*noiseAt(p*4.).w;
 sand*=1.-.15*damp;
 float film=exp(-max(-shore,0.)*6.)*damp;
 sand=mix(sand,sky,.11*damp+.3*film)+glitter*.43*film;
 vec3 sea=mix(vec3(.028,.615,.549),vec3(.008,.30,.51),smoothstep(1.6,16.,q));
 float face=swell.x,crest=surf.y;
 float lip=smoothstep(.25,.97,crest)*swell.z;
 float transmission=clamp(.45+surf.z*4.+.6*face,0.,1.);
 sea+=vec3(.035,.177,.106)*lip*transmission;
 sea*=1.-.20*max(face,0.)*swell.z;
 sea=mix(sand,sea,depth);
 sea+=vec3(.23,.33,.22)*surf.z+vec3(.61,.86,.79)*ripple;
 sea=mix(sea,sky,min(.72,.055+.63*fres));
 sea+=glitter;
 // Broken rollers travel with the crest. Advect a second, slower bubble
 // field behind the spill so its gaps stretch out as the wash drains.
 vec2 drift=vec2(P.x+.034*sin(t+q*6.),q+.56*t+.085*face);
 vec4 eddy=noiseAt(drift*vec2(4.8,7.1)+.61*large.xy);
 vec4 holes=noiseAt(drift*vec2(15.,22.)+.88*eddy.xy+.48*mid.xy);
 float fleck=noiseAt(drift*vec2(118.,76.)+chop.xy).z;
 float froth=.26*eddy.w+.41*holes.w+.39*small.w+.41*fine.w+.31*fleck;
 float spill=smoothstep(.57,1.05,crest+.32*face+.18*eddy.x+.24*froth);
 float power=smoothstep(.52,.99,swell.y+.25*large.w+.19*eddy.z);
 float roller=spill*power*swell.z;
 float trail=smoothstep(-.5,.48,crest)*smoothstep(.0,.63,-face)*swell.z*power;
 float edge=1.-smoothstep(.005,.079,abs(shore));
 float wash=exp(-max(.0,shore)*2.85)*smoothstep(-.024,.055,shore);
 float lace=1.-smoothstep(.055,.23,abs(holes.x+.34*eddy.y+.23*small.z));
 float foam=max(edge*.84+wash*(.49+.41*lace),roller*1.13+trail*(.28+.46*lace));
 foam=smoothstep(.22,.88,foam+froth*.71+.14*eddy.x)*smoothstep(-.033,.009,shore);
 vec3 bubbles=vec3(.99,.993,.966)*(.94+.11*large.z+.16*small.x+.19*fine.z+.11*fleck);
 bubbles*=1.-.16*roller*smoothstep(.34,.79,face);
 sea=mix(sand,sea,sheet);
 sea*=1.-.182*exp(-abs(shore+.023)*69.)-.14*roller*max(face,0.);
 sea=mix(sea,bubbles,foam);
 sea+=sheet*(.039*fleck+.029*chop.y);
 float blend=cover*smoothstep(-.97,-.64,q)*(1.-smoothstep(10.,36.,d));
 gl_FragColor=vec4(illuminate(mix(base,sea,blend),uv),1.);
}
`;
export { water };
