import { palm, canopyMask } from "./palm.js";
import * as T from "three";
import { baySample, trail, sailing } from "./sailing.js";
import { skyPass, skyLight } from "./daylight.js";
import { water } from "./water.js";
import { receiver } from "./receiver.js";
import { seatLayer } from "./seats.js";
// Calibrated to the seated eye in the six beach views. World units are eye heights.
const aspect = 1672 / 941,
  focal = 0.82,
  horizon = 0.318;
const sight = (u, v) =>
  new T.Vector3(((u - 0.5) * aspect) / focal, (horizon - v) / focal, -1);
export function createRenderer(canvas, img, selectedSeat, $, context, modest) {
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: !modest,
    alpha: false,
  });
  renderer.debug.onShaderError = () => {
    throw new Error("Shader unavailable");
  };
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera();
  const photo = new T.Texture(img);
  photo.needsUpdate = true;
  const mask = seatLayer(selectedSeat);
  const plate = new T.PlaneGeometry(aspect / focal, 1 / focal);
  plate.translate(0, (horizon - 0.5) / focal, -1);
  const fleet = sailing(world, focal, horizon),
    time = { value: 0 };
  const sky = skyPass(renderer, modest);
  const lighting = { daylight: sky.light, clouds: sky.clouds };
  const updateRadio = receiver(world, cam, sky.light, sight, $);
  const breeze = { value: 0 };
  palm(world, photo, breeze, sky.light, sight);
  const background = new T.Mesh(
    plate,
    new T.ShaderMaterial({
      uniforms: {
        ...lighting,
        photo: { value: photo },
        time,
        tracks: { value: fleet.wakes },
      },
      depthWrite: false,
      vertexShader: `varying vec2 st;
  void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D photo;varying vec2 st;
  ${baySample}
  ${trail}

  ${skyLight}
  ${canopyMask}
  void main(){
   vec3 rgb=bayColor(st);
   if(st.y>.78 && canopy(st)>.001)rgb=vec3(.52,.71,.91);
   vec2 px=vec2(st.x,1.-st.y)*vec2(1672.,941.);
   rgb=wash(wash(rgb,px,tracks[0]),px,tracks[1]);
   gl_FragColor=vec4(illuminate(rgb,st),1.);}`,
    }),
  );
  background.renderOrder = -1;
  world.add(background);
  let seed = 1729;
  const pixels = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const noise = new T.DataTexture(pixels, 256, 256);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = T.LinearFilter;
  noise.generateMipmaps = true;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.needsUpdate = true;
  const uniforms = {
    ...lighting,
    clock: { value: 0 },
    photo: { value: photo },
    mask,
    grain: { value: noise },
  };
  // Inverse-distance grid concentrates vertices close to the shore.
  const grid = new T.PlaneGeometry(2, 2, modest ? 170 : 300, modest ? 98 : 156);
  const positions = grid.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const distance = 2.27 / (1 - 0.977 * (positions.getY(i) + 1) * 0.5);
    positions.setXYZ(i, positions.getX(i) * distance * 1.13, -1, -distance);
  }
  const ocean = new T.Mesh(
    grid,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: swells,
      fragmentShader: water,
      side: T.DoubleSide,
    }),
  );
  ocean.frustumCulled = false;
  world.add(ocean);
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map((p) => sight(...p));
  function screen(u, v) {
    const p = sight(u, v).project(cam);
    return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
  }
  return (ms, { w, h, left, top, ready, station, lastStation, quality }) => {
    const t = ms * 0.001,
      W = innerWidth,
      H = innerHeight;
    const u = (W / 2 - left) / w,
      v = (H / 2 - top) / h;
    const breath =
      ready && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0;
    cam.rotation.set(
      (0.5 - v) * 0.68 + 0.0019 * Math.sin(t * 1.38) * breath,
      (0.5 - u) * 0.84 + 0.0017 * Math.sin(t * 0.72) * breath,
      0.0011 * Math.sin(t * 0.61) * breath,
      "YXZ",
    );
    cam.updateMatrixWorld();
    function project(ray) {
      const p = ray.clone().applyMatrix4(cam.matrixWorldInverse);
      return new T.Vector2(p.x / -p.z, p.y / -p.z);
    }
    const center = project(sight(u, v)),
      quad = corners.map(project);
    // Inscribe the rotated viewport inside the photographic coverage.
    let half = H / (2 * h * focal),
      ratio = W / H;
    for (let i = 0; i < 4; i++) {
      let a = quad[i],
        b = quad[(i + 1) % 4],
        dx = b.x - a.x,
        dy = b.y - a.y;
      half = Math.min(
        half,
        Math.abs(dx * (center.y - a.y) - dy * (center.x - a.x)) /
          (Math.abs(dx) + ratio * Math.abs(dy)),
      );
    }
    const n = 0.1;
    cam.projectionMatrix.makePerspective(
      (center.x - half * ratio) * n,
      (center.x + half * ratio) * n,
      (center.y + half) * n,
      (center.y - half) * n,
      n,
      160,
    );
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    sky.update(t, quality);
    fleet.update(t);
    breeze.value = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : t;
    time.value = t;
    uniforms.clock.value = t;
    updateRadio(ms, station, lastStation);
    renderer.setViewport(0, 0, canvas.width, canvas.height);
    renderer.render(world, cam);
    return screen(0.802, 0.62);
  };
}
const swells = `
uniform float clock;
varying vec3 P;
varying vec3 surf;
varying vec4 swell;
varying vec2 slope;
// Superpose oblique wave trains. Accumulate slopes before projection so even
// low-angle highlights stay smooth across the inverse-distance grid.
void train(vec2 k,float speed,float amplitude,vec2 p,float t,inout float h){
 float phase=dot(p,k)+speed*t;
 h+=amplitude*sin(phase);
 slope+=amplitude*k*cos(phase);
}
void main(){
 float x=position.x,d=-position.z,t=clock;
 vec2 p=vec2(x,d);
 float q=d+.207*x-3.84;
 float groups=.84+.16*sin(.46*x+q*.42+.29*t)+.105*cos(1.27*x-.33*t+.61*q);
 float bend=.32*sin(1.07*x+.43*t)+.13*sin(2.95*x-.47*t);
 float coast=1.40*t+.19*x+bend;
 // Compress the wavelength and steepen the leading face in the shallows.
 float phase=coast+1.36*q+1.22*(1.-exp(-.73*max(q,0.)));
 float crest=sin(phase),face=cos(phase);
 float breaking=smoothstep(.06,.82,q)*(1.-smoothstep(1.65,3.15,q));
 float height=groups*(.086+.037*breaking);
 float sharp=.17+.16*breaking;
 float lift=height*(crest-sharp*cos(2.*phase)+.085*breaking*sin(2.*phase));
 vec2 grad=vec2(.19+.342*cos(1.07*x+.43*t)+.3835*cos(2.95*x-.47*t),1.36+.89*exp(-.73*max(q,0.)));
 slope=height*(face+2.*sharp*sin(2.*phase)+.17*breaking*cos(2.*phase))*(grad+vec2(.207*grad.y,0.));
 train(vec2(-.68,2.12),1.91,.037,p,t,lift);
 train(vec2(1.36,3.32),2.63,.019,p,t,lift);
 train(vec2(-2.78,4.97),3.43,.012,p,t,lift);
 train(vec2(4.7,7.8),4.81,.006,p,t,lift);
 train(vec2(-7.1,10.4),5.72,.004,p,t,lift);
 float amp=smoothstep(-.12,1.03,q);
 slope*=amp;
 P=position;
 P.y+=lift*amp;
 P.z-=(.065+.095*breaking)*face*amp*groups;
 float run=sin(coast-.73)+.16*sin(2.*coast-.78);
 swell=vec4(face,groups,breaking,.37*groups*run+.083*sin(2.12*x+.96*t)+.06*sin(.51*x+.31*t));
 surf=vec3(q,crest,lift*amp);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}
`;
