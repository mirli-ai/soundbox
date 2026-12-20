import * as T from "three";

// Clear sky separates these hanging fronds from the distant treeline.
// Fade the attachment seam behind the crown at the left edge.
export const canopyMask = `
float canopy(vec2 st){
 float reach=.126+.083*smoothstep(.23,.316,st.x);
 return smoothstep(.012,.068,st.x)*(1.-smoothstep(.404,.419,st.x))
 *smoothstep(1.-reach,1.-reach+.026,st.y);
}
`;
export function palm(world, photo, time, daylight, sight) {
  const geometry = new T.PlaneGeometry(1, 1, 104, 26);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 0.422,
      v = (1 - uv.getY(i)) * 0.216;
    const ray = sight(u, v);
    // Bow toward the camera, with the longest tips hanging closest.
    ray.multiplyScalar(1.82 - 0.9 * v + 0.13 * Math.cos(u * 22));
    position.setXYZ(i, ray.x, ray.y, ray.z);
    uv.setXY(i, u, 1 - v);
  }
  const leaves = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { photo: { value: photo }, time, daylight },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
 uniform float time;
 varying vec2 st;varying float glint;
 ${canopyMask}
 void main(){
 st=uv;
 vec3 p=position;
 float drop=1.-uv.y;
 float reach=clamp(drop*5.7,0.,1.);
 float blade=uv.x-.19*drop;
 float wind=time*1.46-uv.x*6.-reach*.65;
 float gust=.68+.26*sin(time*.57)+.14*sin(time*.94+1.);
 float bend=canopy(uv)*reach*reach;
 float twist=sin(wind*2.39+blade*78.);
 float angle=bend*gust*(.095*sin(wind)+.049*sin(wind*1.63)+.019*twist);
 vec3 pivot=vec3(p.x-.085,p.y+.29,p.z+.19);
 vec3 axis=normalize(vec3(.24,.47,.90));
 vec3 arm=p-pivot;
 p=pivot+arm*cos(angle)+cross(axis,arm)*sin(angle)+axis*dot(axis,arm)*(1.-cos(angle));
 glint=1.+angle*.78+.034*bend*twist;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 uniform sampler2D photo;uniform float daylight;
 varying vec2 st;varying float glint;
 ${canopyMask}
 void main(){
 vec3 c=texture2D(photo,st).rgb;
 float alpha=step(.001,canopy(st))*(1.-smoothstep(.30,.53,c.b)*smoothstep(-.21,-.075,c.b-c.r));
 if(alpha<.008)discard;
 gl_FragColor=vec4(c*glint*(.48+.52*daylight),alpha);
 }`,
    }),
  );
  leaves.material.forceSinglePass = true;
  world.add(leaves);
}
