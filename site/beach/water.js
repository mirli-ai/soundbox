import { skyLight } from "./daylight.js";
import { baySample } from "./sailing.js";

const water = `
uniform sampler2D photo,mask,grain;
uniform float clock;
${baySample}

${skyLight}
varying vec3 P;
varying vec3 surf;
vec4 noiseAt(vec2 p){return texture2D(grain,(p+.5)/256.,-1.55)-.5;}
void main(){
 float t=clock,d=-P.z,q=surf.x;
 vec2 uv=vec2(.5+.4615*P.x/d,.682+.82*P.y/d);
 float cover=texture2D(mask,uv).a*smoothstep(.0,.009,.682-uv.y);
 if(d>=36.||cover<.005)discard;
 vec3 base=bayColor(uv);
 vec2 p=vec2(P.x,d);
 vec4 large=noiseAt(p*2.2+vec2(.2,t*.65));
 vec4 mid=noiseAt(p*vec2(7.,12.)+vec2(-t*.46,t*2.1)+large.xy);
 vec4 small=noiseAt(p*vec2(25.,39.)+vec2(t*1.2,t*3.4)+mid.xy*.7);
 vec4 fine=noiseAt(p*vec2(77.,106.)+vec2(-t*3.,t*4.)+small.xy);
 vec4 chop=noiseAt(p*vec2(44.,31.)+vec2(1.5*t,4.1*t)+small.xy*.5);
 vec2 r=.085*large.xy+.12*mid.xy+.17*small.xy+.14*fine.xy+.10*chop.xy;
 vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
 if(normal.y<0.)normal=-normal;
 normal=normalize(normal+vec3(r.x,0.,r.y));
 vec3 eye=normalize(-P),refl=reflect(-eye,normal);
 float fres=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
 float ripple=large.z*.07+mid.z*.08+small.z*.1+fine.z*.09;
 float shore=q+.18+.29*sin(1.36*t+.33*P.x+.37*sin(P.x*1.9))+.08*sin(2.03*t+P.x*2.8)+ripple;
 float wet=1.-smoothstep(-.93,-.57,q);
 if(wet>.999)discard;
 vec4 bed=noiseAt(p*vec2(168.,55.));
 vec3 sand=vec3(.91,.715,.511)+.123*bed.y+.043*noiseAt(p*32.).x+.029*noiseAt(p*4.).w;
 sand=mix(sand,vec3(.81,.806,.77),.21+.05*bed.z);
 vec3 sea=mix(vec3(.055,.59,.528),vec3(.012,.342,.545),smoothstep(1.,17.,q));
 sea=mix(sand,sea,smoothstep(-.28,1.95,q+.23*large.y+.18*mid.y));
 sea+=vec3(.18,.34,.24)*surf.z+vec3(.78,1.,.89)*ripple;
 vec3 sky=mix(vec3(.80,.87,.91),vec3(.24,.55,.82),smoothstep(.0,.68,refl.y));
 sky=mix(sky,vec3(.18,.26,.22),smoothstep(.32,.94,-refl.x)*.8);
 sea=mix(sea,sky,.063+.64*fres);
 float light=clamp(dot(refl,normalize(vec3(-.44,.29,-1.))),0.,1.);
 float sun=pow(light,48.)*.08+pow(light,1850.)*2.7;
 vec4 cloud=texture2D(clouds,vec2(.5+.43*refl.x,clamp(refl.y*1.6,0.,1.)));
 sea+=fres*(cloud.rgb-sky*cloud.a)*.22;
 sea+=sun*daylight*daylight*vec3(1.,.94,.78);
 // A turbulent lip and broken patches of trailing bubbles.
 float fleck=noiseAt(p*vec2(134.,88.)+vec2(t,t*3.4)+chop.xy).z;
 float froth=.29*large.w+.46*mid.w+.49*small.w+.51*fine.w+.31*fleck;
 float front=1.-smoothstep(.008,.085,abs(shore));
 float lace=(1.-smoothstep(.04,.58,shore))*smoothstep(-.03,.02,shore);
 float breaker=smoothstep(.67,1.16,surf.y+.62*froth+.11*sin(P.x*3.7+t)+.11*sin(t*.68+P.x))*smoothstep(.09,.56,q)*(1.-smoothstep(1.45,3.8,q));
 float foam=max(front,max(lace*(.64+froth),breaker));
 foam=smoothstep(.20,.94,foam+froth*.66)*(.9+.32*fine.z+.28*small.x+.15*fleck);
 vec3 bubbles=vec3(1.,.981,.93)+ripple*.46;
 sea=mix(sand,sea,smoothstep(-.035,.018,shore));
 sea=mix(sea,bubbles,clamp(foam,0.,1.));
 sea+=smoothstep(-.03,.24,shore)*(.048*fleck+.035*chop.y);
 float farMix=smoothstep(9.,36.,d);
 gl_FragColor=vec4(illuminate(mix(base,sea,cover*(1.-wet)*(1.-farMix)),uv),1.);
}`;
export { water };
