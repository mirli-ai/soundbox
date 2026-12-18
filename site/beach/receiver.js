import * as T from "three";
// Model coordinates are millimetres from the upper left of the front bezel.
const frequencies = [0, 90.5, 95.5, 100.5, 105.5];
const dialX = (mhz) => 78 + (mhz - 88) * 10.2;
function receiver(world, cam, daylight, sight, $) {
  const root = new T.Group();
  world.add(root);
  // Match the front plane's vanishing point and the depth of the original case.
  const origin = sight(1162 / 1672, 491 / 941);
  const dx = sight(1517 / 1672, 530 / 941)
    .multiplyScalar(0.84)
    .sub(origin)
    .divideScalar(360);
  const dy = sight(1141 / 1672, 679 / 941)
    .multiplyScalar(1.01)
    .sub(origin)
    .divideScalar(208);
  const dz = new T.Vector3(-0.00099, 0.00022, 0.0011);
  root.matrixAutoUpdate = false;
  root.matrix.makeBasis(dx, dy, dz).setPosition(origin);
  const lamp = { value: 0 },
    angle = { value: 0 },
    volume = { value: 0 };
  function component(geo, x, y, z, source, params = {}) {
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { daylight, lamp, ...params },
      vertexShader: `varying vec2 st;varying vec3 local;
    void main(){local=position;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        `varying vec2 st;varying vec3 local;uniform float daylight; uniform float lamp;` +
        source,
    });
    const mesh = new T.Mesh(geo, material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  function artwork(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w * 6;
    canvas.height = h * 6;
    const c = canvas.getContext("2d");
    c.scale(6, 6);
    const rect = (x, y, width, height, r, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x, y, width, height, r);
      c.fill();
    };
    const grad = (x, y, u, v, ...colors) => {
      const g = c.createLinearGradient(x, y, u, v);
      colors.forEach((color, i) =>
        g.addColorStop(i / (colors.length - 1), color),
      );
      return g;
    };
    draw(c, rect, grad);
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    map.anisotropy = 4;
    return { value: map };
  }
  const panel = artwork(360, 208, (c, rect, grad) => {
    rect(0, 0, 360, 208, 17, "#4c1d0c");
    rect(
      1,
      1,
      358,
      206,
      16,
      grad(
        0,
        0,
        50,
        208,
        "#fff6d2",
        "#bc8654",
        "#fff4cf",
        "#b16625",
        "#4d2613",
        "#ffda92",
      ),
    );
    rect(
      3,
      3,
      354,
      202,
      14,
      grad(0, 0, 345, 80, "#483021", "#241d19", "#37261a", "#201a18"),
    );
    rect(6, 74, 348, 128, 10, "#754323");
    rect(
      7,
      75,
      346,
      126,
      9,
      grad(
        0,
        75,
        0,
        201,
        "#b78452",
        "#ffedc0",
        "#e4bc82",
        "#ffdaa1",
        "#cc9256",
      ),
    );
    const holes = grad(0, 77, 0, 200, "#442912", "#2d1c12", "#55331c");
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 48; j++) {
        let x = 15.5 + j * 7,
          y = 85 + i * 7;
        rect(x - 2.46, y - 2.6, 4.92, 6, 2.45, "#ffefd0");
        rect(x - 2.4, y - 2.7, 4.8, 5.6, 2.4, "#aa7443");
        rect(x - 2.1, y - 1.8, 4.2, 4.7, 2.1, holes);
      }
    c.shadowColor = "#35190daa";
    c.shadowBlur = 16;
    c.shadowOffsetY = 10;
    rect(141, 123, 78, 29, 6, "#87502c");
    c.shadowColor = "transparent";
    rect(
      141,
      122,
      78,
      29,
      6,
      grad(145, 122, 149, 151, "#fff9dd", "#ac6a34", "#fff2bc"),
    );
    rect(143, 124, 74, 25, 4, "#41281e");
    c.textAlign = "center";
    c.fillStyle = "#ffe8ac";
    c.font = "800 21px Display";
    c.drawImage($("mark"), 147, 128, 17, 17);
    c.fillText("MIRLI", 187, 145);
    rect(209, 142, 3, 3, 1.5, "#f2a40c");
    rect(
      61,
      9,
      238,
      56,
      6,
      grad(65, 10, 68, 65, "#855737", "#e0af72", "#fff3c7"),
    );
    rect(
      62,
      10,
      236,
      54,
      5,
      grad(69, 10, 71, 65, "#0d1010", "#28211b", "#151616"),
    );
    c.font = "bold 11px Arial";
    c.fillStyle = "#fce1af";
    for (let i = 0; i <= 100; i++) {
      let x = 78 + i * 2.04;
      if (i % 10 === 0) c.fillText(88 + i / 5, x, 26);
      c.fillRect(
        x - 0.4,
        31,
        i % 5 === 0 ? 1.1 : 0.65,
        i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 4,
      );
    }
    c.fillRect(73, 30, 215, 0.65);
    c.font = "bold 7.5px Arial";
    for (let i = 1; i < frequencies.length; i++) {
      const x = dialX(frequencies[i]);
      c.fillText(["", "MUSIC", "TALK", "NEWS", "ABOUT"][i], x, 56);
      rect(x - 1.4, 42, 2.8, 2.8, 1.4, "#ffb053");
    }
    rect(63, 11, 234, 21, 4, grad(63, 11, 63, 32, "#ffffff22", "#ffffff04"));
    for (let x of [34, 326]) {
      const shade = c.createRadialGradient(x + 4, 40, 13, x + 4, 40, 31);
      shade.addColorStop(0, "#000");
      shade.addColorStop(1, "#0000");
      rect(x - 30, 10, 62, 62, 30, shade);
    }
  });
  component(
    new T.PlaneGeometry(360, 208),
    180,
    104,
    0,
    `
  uniform sampler2D panel;
  void main(){
   vec4 color=texture2D(panel,st);
   if(color.a<.5)discard;
   vec2 p=local.xy+vec2(180.,104.);
   float glass=(1.-smoothstep(113.,118.,abs(p.x-180.)))*(1.-smoothstep(23.,27.,abs(p.y-37.)));
   color.rgb*=1.07-.18*st.x+.045*sin(st.x*13.+st.y*5.);
   color.rgb*=.49+.51*daylight;
   color.rgb+=lamp*glass*vec3(.29,.129,.019)*(.65+color.r);
   gl_FragColor=vec4(color.rgb,1.);
  }`,
    { panel },
  );
  const needle = component(
    new T.BoxGeometry(2.1, 33, 1.1),
    dialX(frequencies[1]),
    28,
    1.3,
    `
  void main(){gl_FragColor=vec4(1.,.18+.22*lamp,.025,1.);}`,
  );
  function knob(x, turn) {
    // Turned brass, polished rim, knurled grip and an inset pointer.
    const profile = [
      [0, 0],
      [24, 0],
      [25, 1],
      [25, 3],
      [22, 4],
      [21, 5],
      [21, 15],
      [20, 16],
      [18, 17],
      [17, 16.7],
      [16, 17.2],
      [0, 17.2],
    ];
    const geo = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      96,
    );
    geo.rotateX(Math.PI / 2);
    component(
      geo,
      x,
      36,
      1,
      `
   uniform float turn;
   void main(){
    float a=atan(local.y,local.x),r=length(local.xy),z=local.z;
    float sun=cos(a+2.15);
    float shine=pow(abs(cos(3.*a+.55)),10.);
    float brush=.032*cos(r*10.);
    vec3 metal=vec3(1.,.81,.57)*(.72+.23*cos(a*2.+.85)+brush)+.14*shine;
    if(z<16.85 || r>16.6){
     float ridge=z>5.&&z<15.?.14*sin((a-turn)*64.):0.;
     metal=vec3(.94,.84,.72)*(.34+.24*sun+shine*.55+ridge+.11*sin(10.*a));
     if(z>15. || z<3.)metal+=.26+.35*shine;
     if(z>3.&&z<5.)metal*=.36;
    }
    float mark=1.-smoothstep(.055,.11,abs(sin(a-turn)));
    mark*=step(0.,cos(a-turn))*smoothstep(8.,10.,r)*(1.-smoothstep(15.,16.,r));
    gl_FragColor=vec4(mix(metal*daylight,vec3(.16,.09,.035),mark),1.);
   }`,
      { turn },
    );
  }
  knob(34, volume);
  knob(326, angle);
  let last = 0;
  function pixel(x, y, z) {
    const p = new T.Vector3(x, y, z).applyMatrix4(root.matrix).project(cam);
    return [(1 + p.x) * innerWidth * 0.5, (1 - p.y) * innerHeight * 0.5];
  }
  function target(id, x, y, z, width, height) {
    const b = $(id),
      [u, v] = pixel(x, y, z);
    const a = pixel(x - width / 2, y - height / 2, z),
      d = pixel(x + width / 2, y + height / 2, z);
    Object.assign(b.style, {
      left: u + "px",
      top: v + "px",
      width: Math.max(38, d[0] - a[0]) + "px",
      height: Math.max(38, d[1] - a[1]) + "px",
    });
  }
  document.body.classList.add("modeled");
  return (ms, station, lastStation) => {
    const k = 1 - Math.exp(-Math.min(80, ms - last) / 145);
    last = ms;
    const mhz = frequencies[station || lastStation];
    needle.position.x += (dialX(mhz) - needle.position.x) * k;
    lamp.value += ((station ? 1 : 0) - lamp.value) * k;
    angle.value += (-3.94 + (4.72 * (mhz - 88)) / 20 - angle.value) * k;
    volume.value +=
      (-3.94 + (station ? 4.72 * $("dial").value : 0) - volume.value) * k;
    target("power", 34, 36, 18, 54, 50);
    target("tuner", 326, 36, 18, 54, 50);
    target("scale", 180, 36, 1, 208, 36);
    $("scale").breaks = frequencies
      .slice(1, -1)
      .map((mhz, i) => pixel(dialX((mhz + frequencies[i + 2]) / 2), 36, 1)[0]);
    target("speaker", 180, 137, 0, 338, 65);
  };
}
export { receiver, frequencies };
