import * as T from "three";
// Integrate a drifting volume above the horizon. Cache radiance and
// transmittance in a sky strip independent of camera zoom.
function skyPass(renderer, modest) {
  const target = new T.WebGLRenderTarget(
    modest ? 488 : 976,
    modest ? 90 : 180,
    { depthBuffer: false },
  );
  const data = new Uint8Array(64 ** 3);
  let state = 4591;
  for (let i = 0; i < data.length; i++) {
    state = (1664525 * state + 1013904223) >>> 0;
    data[i] = state >>> 24;
  }
  const field = new T.Data3DTexture(data, 64, 64, 64);
  field.format = T.RedFormat;
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping;
  field.magFilter = field.minFilter = T.LinearFilter;
  field.needsUpdate = true;
  const sky = new T.Scene(),
    camera = new T.Camera();
  const tick = { value: 0 },
    light = { value: 1 };
  const volume = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { field: { value: field }, tick },
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `precision highp sampler3D;
  uniform sampler3D field;uniform float tick;varying vec2 st;
  float n(vec3 p){return texture(field,p/64.).r;}
  float vapor(vec3 p){
   float height=smoothstep(.85,1.15,p.y)*(1.-smoothstep(1.22,2.45,p.y));
   vec3 q=p*vec3(.83,1.63,.47);
   q.x-=tick*.046;
   q.z+=tick*.003;
   float f=.54*n(q)+.245*n(q*2.27)+.13*n(q*5.69)+.06*n(q*15.)+.025*n(q*36.);
   return max(0.,f-.53-(1.-height)*.28);
  }
  void main(){
   vec3 ray=vec3((st.x-.5)*2.166,st.y*.388,-1.);
   float a=0.;vec3 rgb=vec3(0.);
   vec3 sun=vec3(-.76,.63,.16);
   for(int i=0;i<30;i++){
    vec3 p=ray*(2.43+(float(i)+.5)*.44);
    float density=vapor(p);
    if(density>0.){
     float lit=exp(-5.*vapor(p+sun*.27)-2.*vapor(p+sun*.64));
     vec3 color=mix(vec3(.57,.65,.77),vec3(1.07,1.,.925),lit);
     float opacity=(1.-a)*(1.-exp(-density*3.9));
     rgb+=opacity*color;a+=opacity;
     if(a>.992)break;
    }
   }
   gl_FragColor=vec4(rgb,a)*smoothstep(.09,.33,st.y);
  }`,
    }),
  );
  volume.frustumCulled = false;
  sky.add(volume);
  const clouds = { value: target.texture };
  function update(t, quality) {
    light.value =
      0.945 + 0.045 * Math.cos(0.32 * t) + 0.034 * Math.sin(0.133 * t + 0.6);
    if (
      tick.value &&
      t - tick.value < (quality < 0.75 ? 0.36 : modest ? 0.24 : 0.13)
    )
      return;
    tick.value = t;
    renderer.setRenderTarget(target);
    renderer.render(sky, camera);
    renderer.setRenderTarget(null);
  }
  return { clouds, light, update };
}
const skyLight = `
uniform sampler2D clouds;
uniform float daylight;
vec3 illuminate(vec3 rgb,vec2 st){
 float horizon=.680+.004*st.x;
 if(st.y>horizon){
  vec4 cloud=texture2D(clouds,vec2(st.x,(st.y-.682)/.318));
  float altitude=clamp((st.y-horizon)/.318,0.,1.);
  // Preserve only the palm silhouettes and rocky headland from the plate.
  float visible=smoothstep(.30,.53,rgb.b)*smoothstep(-.21,-.075,rgb.b-rgb.r);
  visible=max(visible,smoothstep(.412,.42,st.x));
  visible*=smoothstep(.0,.004,st.y-horizon);
  vec3 sky=mix(vec3(.79,.842,.891),vec3(.178,.477,.78),pow(altitude,.68));
  sky+=vec3(.06,.033,.012)*(1.-st.x);
  rgb=mix(rgb,sky*(1.-cloud.a)+cloud.rgb,visible);
 }else{
  float shade=texture2D(clouds,vec2(.18+st.x*.58,.27+st.y*.56)).a;
  rgb*=mix(vec3(.71,.81,.93),vec3(1.02,1.01,1.),daylight-.29*shade);
 }
 return rgb;
}`;
export { skyPass, skyLight };
