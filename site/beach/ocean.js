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
export function createRenderer(canvas, img, selectedSeat, $) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
  });
  if (!context) {
    canvas.style.background = "url(" + img.src + ") no-repeat";
    return (ms, { w, h, left, top }) => {
      canvas.style.backgroundSize = w + "px " + h + "px";
      canvas.style.backgroundPosition = left + "px " + top + "px";
      return [left + 0.802 * w, top + 0.62 * h, w, h];
    };
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: false,
  });
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera();
  const photo = new T.Texture(img);
  photo.needsUpdate = true;
  const mask = seatLayer(selectedSeat);
  const plate = new T.PlaneGeometry(aspect / focal, 1 / focal);
  plate.translate(0, (horizon - 0.5) / focal, -1);
  const fleet = sailing(world, focal, horizon),
    time = { value: 0 };
  const sky = skyPass(renderer);
  const lighting = { daylight: sky.light, clouds: sky.clouds };
  const updateRadio = receiver(world, cam, sky.light, sight, $);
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
  void main(){
   vec3 rgb=bayColor(st);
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
  const grid = new T.PlaneGeometry(2, 2, 300, 156);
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
  return (ms, { w, h, left, top, ready, station, lastStation }) => {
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
    sky.update(t);
    fleet.update(t);
    time.value = t;
    uniforms.clock.value = t;
    updateRadio(ms, station, lastStation);
    renderer.setViewport(0, 0, canvas.width, canvas.height);
    renderer.render(world, cam);
    const [rx, ry] = screen(0.802, 0.62);
    return [
      rx,
      ry,
      (screen(0.91, 0.62)[0] - screen(0.69, 0.62)[0]) / 0.22,
      (screen(0.8, 0.73)[1] - screen(0.8, 0.51)[1]) / 0.22,
    ];
  };
}
const swells = `
uniform float clock;
varying vec3 P;
varying vec3 surf;
void main(){
 float x=position.x,d=-position.z,t=clock;
 float q=d+.207*x-3.84;
 float a=1.67*q+1.36*t+.41*sin(x*1.4+t*.51)+.22*sin(x*3.4-t*.48)+.07*sin(11.*x+t*.83);
 float b=2.57*d-.54*x+2.03*t;
 float c=4.54*d+1.15*x+2.68*t;
 float crest=sin(a);
 float lift=.089*(crest-.23*cos(2.*a))+.039*sin(b)+.019*sin(c)+.012*sin(d*8.-x*2.+t*4.)+.007*sin(d*11.+x*7.+t*4.5)+.005*cos(13.*x-9.*d-4.8*t);
 float amp=smoothstep(-.18,1.65,q);
 P=position;
 P.y+=lift*amp;
 P.z-=.067*cos(a)*amp;
 surf=vec3(q,crest,lift);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`;
