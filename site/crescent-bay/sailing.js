import * as T from "three";
// Sample an unobstructed strip of the same horizon behind the sailing course.
const baySample = `
vec3 bayColor(vec2 st){
 vec2 p=st*vec2(1672.,941.);
 vec3 original=texture2D(photo,st).rgb;
 float edge=1.-smoothstep(15.,21.,abs(p.x-1013.));
 edge*=smoothstep(624.,632.,p.y)*(1.-smoothstep(674.,680.,p.y));
 if(edge<.001)return original;
 vec2 nearby=st+vec2(42./1672.,.10/941.);
 return mix(original,texture2D(photo,nearby).rgb,edge);
}`;

// Coordinates in the boat frame: bow +X, up +Y, beam along Z.
function yacht(accent) {
  const points = [],
    colors = [];
  function face(a, b, c, color) {
    points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(...color);
  }
  function quad(a, b, c, d, color) {
    face(a, b, c, color);
    face(a, c, d, color);
  }
  const ivory = [0.99, 0.968, 0.892],
    shadow = [0.77, 0.808, 0.816],
    navy = [0.075, 0.15, 0.215];
  function section(i, side, level) {
    const u = i / 16;
    const beam =
      0.42 * Math.pow(Math.max(0, Math.sin(0.44 + u * (Math.PI - 0.44))), 0.7);
    return [
      (u - 0.5) * (2.96 + 0.26 * level),
      0.022 + 0.29 * level + 0.095 * u ** 4,
      beam * side * (0.8 + 0.2 * level),
    ];
  }
  for (let i = 0; i < 16; i++) {
    for (let s of [-1, 1]) {
      const a = (y) => section(i, s, y),
        b = (y) => section(i + 1, s, y);
      quad(a(0), b(0), b(0.51), a(0.51), navy);
      quad(a(0.51), b(0.51), b(1), a(1), s > 0 ? ivory : shadow);
    }
    quad(
      section(i, 1, 1),
      section(i, -1, 1),
      section(i + 1, -1, 1),
      section(i + 1, 1, 1),
      ivory,
    );
  }
  quad(
    section(0, -1, 0),
    section(0, 1, 0),
    section(0, 1, 1),
    section(0, -1, 1),
    navy,
  );
  for (let side of [-1, 1]) {
    quad(
      [-0.86, 0.3, 0.23 * side],
      [0.6, 0.3, 0.23 * side],
      [0.27, 0.53, 0.19 * side],
      [-0.62, 0.53, 0.19 * side],
      shadow,
    );
    quad(
      [-0.61, 0.35, 0.24 * side],
      [0.28, 0.35, 0.24 * side],
      [0.22, 0.45, 0.23 * side],
      [-0.56, 0.45, 0.23 * side],
      navy,
    );
  }
  quad(
    [-0.62, 0.53, -0.19],
    [0.27, 0.53, -0.19],
    [0.27, 0.53, 0.19],
    [-0.62, 0.53, 0.19],
    ivory,
  );
  for (let s of [-1, 1])
    quad(
      [0.09, 0.32, 0.021 * s],
      [0.136, 0.32, -0.021 * s],
      [0.136, 4.32, -0.021 * s],
      [0.09, 4.32, 0.021 * s],
      shadow,
    );
  // Tapered, cambered panels catch the light differently across the sail.
  for (let main of [true, false]) {
    function cloth(i, j) {
      const u = i / 10,
        v = j / 18;
      return [
        (main ? 0.055 : 0.17) + (main ? -1.45 : 1.32) * u * (1 - v),
        (main ? 0.69 : 0.52) + (main ? 3.52 : 3.03) * v + 0.12 * u * (1 - v),
        (1 - v) * (0.31 * Math.sin(Math.PI * u) + 0.27 * u),
      ];
    }
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 18; j++) {
        const tint = main && j === 3 ? accent : ivory;
        const shade =
          (main ? 0.98 : 0.94) +
          0.061 * Math.cos(i * 0.38) -
          0.025 * (j % 4 === 0);
        quad(
          cloth(i, j),
          cloth(i + 1, j),
          cloth(i + 1, j + 1),
          cloth(i, j + 1),
          tint.map((c) => c * shade),
        );
      }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("pigment", new T.Float32BufferAttribute(colors, 3));
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `attribute vec3 pigment;varying vec3 tint;
   void main(){vec4 eye=modelViewMatrix*vec4(position,1.);
    tint=mix(pigment,vec3(.62,.76,.85),smoothstep(42.,155.,-eye.z)*.33);
    gl_Position=projectionMatrix*eye;}`,
      fragmentShader: `varying vec3 tint;void main(){ gl_FragColor=vec4(tint,1.); }`,
    }),
  );
}

function sailing(world, focal, horizon) {
  const boats = [yacht([0.17, 0.36, 0.53]), yacht([0.91, 0.37, 0.14])];
  const wakes = boats.map(() => new T.Vector4());
  boats.forEach((boat, i) => {
    world.add(boat);
    boat.scale.setScalar(i ? 0.76 : 1);
  });
  function update(t) {
    boats.forEach((boat, i) => {
      const a = t * 0.022 + (i ? 2.32 : -0.56),
        s = Math.sin(a),
        c = Math.cos(a);
      const x = 49 + 56 * s,
        d = 97 - 27 * c;
      const phase = 1.67 * (d + 0.207 * x - 3.84) + 1.36 * t;
      const lift = 0.046 * Math.sin(phase) + 0.022 * Math.sin(2.1 * t + i);
      boat.position.set(x, -1 + lift, -d);
      boat.rotation.set(
        0.09 + 0.06 * Math.sin(phase + 0.8),
        Math.atan2(27 * s, 56 * c),
        0.025 * Math.cos(phase),
        "YXZ",
      );
      const zoom = (focal * 941) / d;
      wakes[i].set(
        836 + x * zoom,
        941 * horizon + (1 - lift) * zoom,
        zoom * boat.scale.x,
        (56 * c - (27 * s * x) / d) / 56,
      );
    });
  }
  return { wakes, update };
}
const trail = `
uniform vec4 tracks[2];
uniform float time;
vec3 wash(vec3 rgb,vec2 px,vec4 boat){
 vec2 delta=px-boat.xy;
 if(abs(delta.x)>9.*boat.z || abs(delta.y)>1.4*boat.z)return rgb;
 vec2 p=delta/boat.z;
 float along=-p.x*sign(boat.w);
 float width=abs(boat.w);
 float shimmer=sin(px.x*1.3+sin(px.y*3.)+time*2.)*sin(px.y*2.4-time*3.);
 float wake=smoothstep(-1.3,-.6,along)*(1.-smoothstep(.4,8.*width+.6,along));
 float streak=abs(p.y+.033*along-.038*shimmer);
 wake*=1.-smoothstep(.015,.105,streak);
 float reflection=(1.-smoothstep(.04,1.14,p.y))*smoothstep(-.05,.1,p.y);
 reflection*=1.-smoothstep(.1,1.16,abs(p.x+.48*shimmer));
 rgb+=vec3(.63,.78,.83)*wake*(.34+.28*shimmer);
 rgb+=vec3(.98,.92,.77)*reflection*(.13+.15*shimmer);
 return rgb;
}`;
export { baySample, trail, sailing };
