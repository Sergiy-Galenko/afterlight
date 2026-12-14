import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DepthTexture,
  DodecahedronGeometry,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  OctahedronGeometry,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type Texture,
} from "three";
import type { Point } from "@afterlight/core";

export const turn = Math.PI * 2;
export const { sin, cos } = Math;
export const unit = (v: number) => Math.max(0, Math.min(1, v));
export const hex = (s: string) => parseInt(s.slice(1), 16);
export const steel = 0x576675,
  dark = 0x202739,
  light = 0x92b7c0,
  wood = 0x965744,
  cyan = 0x68fff4,
  gold = 0xffbf58;

// Work directly in the palette's display RGB. The material is shared by all solid instances.
const vertexShader = `
varying vec3 world, n, paint;
varying float lit;
varying vec2 st;
#ifdef USE_INSTANCING
attribute float emission;
#endif
void main() {
  mat4 model=modelMatrix;
  #ifdef USE_INSTANCING
    model*=instanceMatrix;
    paint=instanceColor;
    lit=emission;
  #else
    paint=vec3(1.);
    lit=-1.;
  #endif
  world=(model*vec4(position,1.)).xyz;
  n=normalize(mat3(model)*(normal/vec3(dot(model[0].xyz,model[0].xyz),dot(model[1].xyz,model[1].xyz),dot(model[2].xyz,model[2].xyz))));
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const fragmentShader = `
varying vec3 world, n, paint;
varying float lit;
varying vec2 st;
uniform sampler2D ground, depths, beamDepth;
uniform mat4 beamVP;
uniform mat4 lightVP;
uniform vec4 lamps[6];
uniform vec3 tint[6], torch, air;
uniform vec4 player;
uniform vec2 dir;
uniform float day, red, shadowing;
float visibility(){
  if(shadowing<.5) return 1.;
  vec3 p=(lightVP*vec4(world,1.)).xyz*.5+.5;
  if(max(abs(p.x-.5),abs(p.y-.5))>.495) return 1.;
  float sum=0.;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++)
    sum+=step(p.z-.0016,textureLod(depths,p.xy+vec2(i,j)/1024.,0.).r);
  return .49+.51*sum/9.;
}
float beamVisibility(){
  if(shadowing<.5) return 1.;
  vec4 clip=beamVP*vec4(world,1.);
  vec3 p=clip.xyz/clip.w*.5+.5;
  if(clip.w<17. || max(abs(p.x-.5),abs(p.y-.5))>.495) return 1.;
  float bias=.0006+.002*max(0.,1.-p.z);
  float sum=0.;
  for(int i=0;i<2;i++)for(int j=0;j<2;j++)
    sum+=step(p.z-bias,textureLod(beamDepth,p.xy+(vec2(i,j)-.5)/512.,0.).r);
  return .12+.22*sum;
}
void main(){
  vec3 base=paint;
  if(lit<0.) base=texture2D(ground,st).rgb;
  // Cut a soft-edged window through scenery between the camera and the hero.
  bool cover=lit>=2.;
  float emissive=cover?lit-2.:max(0.,lit);
  if(cover){
    vec3 center=vec3(player.x,15.,player.y);
    vec3 axis=normalize(cameraPosition-center);
    float radius=length(cross(world-center,axis));
    float pattern=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(radius<22.+pattern*12. && dot(world-center,axis)>1.)discard;
  }
  vec2 delta=world.xz-player.xy;
  float d=length(delta);
  float fog=smoothstep(player.z*.56, player.z*1.34+84.,d);
  vec3 normal=normalize(n);
  float sun=max(0.,dot(normal,normalize(vec3(-.6,1.,-.46))));
  float pale=visibility();
  vec3 diffuse=mix(vec3(.34,.45,.62),vec3(.68,.61,.56),day)*(.84+.16*normal.y);
  diffuse+=mix(vec3(.4,.58,.65),vec3(.78,.69,.46),day)*sun*pale;
  vec3 v=normalize(cameraPosition-world);
  diffuse+=vec3(.12,.25,.32)*pow(1.-max(0.,dot(normal,v)),3.)*pale;
  float cone=smoothstep(.756,.84,dot(dir,delta/max(1.,d)))*(1.-smoothstep(.15,1.,d/player.z));
  cone*=smoothstep(9.,32.,d)*(1.-smoothstep(.42,.76,abs(world.y-20.)/max(24.,d)));
  if(cone>0. && dot(torch,torch)>0.) cone*=beamVisibility();
  float lantern=1.-smoothstep(0.,65.,d);
  vec3 illumination=vec3(1.,.78,.46)*.38*lantern+torch*cone*(.8+.38*max(0.,dot(normal,normalize(vec3(-delta.x,21.-world.y,-delta.y)))));
  float local=0.;
  for(int i=0;i<6;i++){
    if(lamps[i].w<=0.) break;
    vec3 ray=lamps[i].xyz-world;
    float fall=max(0.,1.-length(ray)/lamps[i].w);
    float amount=fall*fall*(.72+1.6*max(0.,dot(normal,normalize(ray))));
    illumination+=tint[i]*amount;
    local=max(local,fall);
  }
  vec3 rgb=base*(diffuse+illumination)+illumination*.08;
  // Compress only the brightest highlights so nearby characters keep their colours.
  vec3 excess=max(rgb-.74,0.);
  rgb=min(rgb,vec3(.74))+excess/(1.+excess*3.3);
  rgb=mix(rgb,base,emissive);
  rgb=mix(rgb,air, fog*(1.-day*.58)*(1.-.76*local)*(1.-emissive*.23));
  rgb+=vec3(.13,.005,.024)*red;
  gl_FragColor=vec4(rgb,1.);
}`;

class Batch extends InstancedMesh<BufferGeometry, ShaderMaterial> {
  beamCount = 0;
  emission: InstancedBufferAttribute;
  constructor(geo: BufferGeometry, material: ShaderMaterial, capacity: number) {
    super(geo, material, capacity);
    this.frustumCulled = false;
    this.count = 0;
    this.emission = new InstancedBufferAttribute(new Float32Array(capacity), 1);
    this.geometry.setAttribute("emission", this.emission);
    this.setColorAt(0, new Color());
  }
  insert(m: Matrix4, c: number, emission: number) {
    const i = this.count;
    if (i >= this.instanceMatrix.count) return;
    this.setMatrixAt(i, m);
    this.instanceColor!.setXYZ(
      i,
      (c >> 16) / 255,
      ((c >> 8) & 255) / 255,
      (c & 255) / 255,
    );
    this.emission.setX(i, emission);
    this.count++;
  }
  upload() {
    this.visible = this.count > 0;
    if (!this.visible) return;
    for (const a of [this.instanceMatrix, this.instanceColor!, this.emission]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }
}

function soft(add: boolean) {
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    ...(add ? { blending: AdditiveBlending } : {}),
    vertexShader: `
      attribute float emission;
      varying vec2 p;
      varying vec4 shade;
      void main(){
        p=uv*2.-1.;
        shade=vec4(instanceColor,emission);
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      varying vec4 shade;
      void main(){
        float a=max(0.,1.-length(p));
        gl_FragColor=vec4(shade.rgb,shade.a*a*a);
      }`,
  });
  const mesh = new Batch(new PlaneGeometry(), mat, 1024);
  mesh.renderOrder = add ? 2 : 1;
  return mesh;
}

// Reuse matrices and GPU buffers across frames. X/Z correspond to the campaign map.
export class Volume {
  scene = new Scene();
  camera = new PerspectiveCamera(41, 1, 2, 2600);
  renderer: WebGLRenderer;
  private sun = new OrthographicCamera(-448, 448, 448, -448, 1, 1500);
  private depth = new WebGLRenderTarget(1024, 1024, {
    depthTexture: new DepthTexture(1024, 1024),
  });
  private beam = new PerspectiveCamera(98, 1, 16, 920);
  private beamMap = new WebGLRenderTarget(512, 512, {
    depthTexture: new DepthTexture(512, 512),
  });
  private depthMaterial = new MeshDepthMaterial();
  private lightIndex = 0;
  u = {
    lamps: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, 0, 0)) },
    tint: { value: Array.from({ length: 6 }, () => new Vector3()) },
    player: { value: new Vector4() },
    dir: { value: new Vector2(1, 0) },
    red: { value: 0 },
    day: { value: 0 },
    shadowing: { value: 0 },
    torch: { value: new Vector3() },
    air: { value: new Vector3(0.026, 0.063, 0.115) },
    beamVP: { value: new Matrix4() },
    beamDepth: { value: this.beamMap.depthTexture },
    lightVP: { value: new Matrix4() },
    depths: { value: this.depth.depthTexture },
    ground: { value: null as Texture | null },
  };
  private material = new ShaderMaterial({
    uniforms: this.u,
    vertexShader,
    fragmentShader,
  });
  private cube = new Batch(new BoxGeometry(), this.material, 8000);
  private barrel = new Batch(
    new CylinderGeometry(0.5, 0.5, 1, 10),
    this.material,
    1800,
  );
  private coneMesh = new Batch(
    new CylinderGeometry(0, 0.5, 1, 8),
    this.material,
    2500,
  );
  private gem = new Batch(new OctahedronGeometry(0.5), this.material, 1300);
  private stone = new Batch(new DodecahedronGeometry(0.5), this.material, 1700);
  private hoop = new Batch(
    new TorusGeometry(0.49, 0.013, 4, 36),
    this.material,
    180,
  );
  private glowMesh = soft(true);
  private shadowMesh = soft(false);
  private batches = [
    this.cube,
    this.barrel,
    this.coneMesh,
    this.gem,
    this.stone,
    this.hoop,
    this.shadowMesh,
    this.glowMesh,
  ];
  private floor = new Mesh(new PlaneGeometry(1600, 1200), this.material);
  private stack = Array.from({ length: 10 }, () => new Matrix4());
  private index = 0;
  private matrix = new Matrix4();
  private pos = new Vector3();
  private size = new Vector3();
  private euler = new Euler();
  private quat = new Quaternion();
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.floor.position.set(800, 0, 600);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.visible = false;
    this.scene.add(...this.batches, this.floor);
  }
  terrain(texture: Texture) {
    this.u.ground.value?.dispose();
    this.u.ground.value = texture;
    this.floor.visible = true;
  }
  resize(width: number, height: number) {
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(2300000 / (width * height))),
    );
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
  begin(p: Point, radius: number) {
    for (const mesh of this.batches) mesh.count = 0;
    this.u.player.value.set(p.x, p.y, radius, 0);
    this.lightIndex = 0;
    for (const lamp of this.u.lamps.value) lamp.w = 0;
  }
  lamp(
    x: number,
    y: number,
    z: number,
    r: number,
    color: number,
    strength = 1,
  ) {
    // Keep the nearest emitters active even if a large settlement was built in reverse order.
    const lamps = this.u.lamps.value,
      player = this.u.player.value;
    const range = (x: number, z: number, r: number) =>
      ((x - player.x) ** 2 + (z - player.y) ** 2) / (r * r);
    let i = this.lightIndex;
    if (i === lamps.length) {
      let farthest = range(x, z, r);
      for (let j = 0; j < lamps.length; j++) {
        const q = lamps[j],
          d = range(q.x, q.z, q.w);
        if (d > farthest) {
          farthest = d;
          i = j;
        }
      }
      if (i === lamps.length) return;
    } else this.lightIndex++;
    this.u.lamps.value[i].set(x, y, z, r);
    this.u.tint.value[i]
      .set(color >> 16, (color >> 8) & 255, color & 255)
      .multiplyScalar(strength / 255);
  }
  group(
    x: number,
    y: number,
    z: number,
    yaw: number,
    fn: () => void,
    scale = 1,
    pitch = 0,
    roll = 0,
  ) {
    this.stack[this.index + 1]
      .compose(
        this.pos.set(x, y, z),
        this.quat.setFromEuler(this.euler.set(pitch, yaw, roll, "YXZ")),
        this.size.setScalar(scale),
      )
      .premultiply(this.stack[this.index]);
    this.index++;
    fn();
    this.index--;
  }
  behindHero = false;
  private shape(batch: Batch) {
    return (
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      yaw = 0,
      pitch = 0,
      roll = 0,
      lit = 0,
    ) => {
      this.matrix
        .compose(
          this.pos.set(x, y, z),
          this.quat.setFromEuler(this.euler.set(pitch, yaw, roll, "YXZ")),
          this.size.set(w, h, d),
        )
        .premultiply(this.stack[this.index]);
      batch.insert(
        this.matrix,
        c,
        lit + (this.behindHero && batch !== this.shadowMesh ? 2 : 0),
      );
    };
  }
  box = this.shape(this.cube);
  cyl = this.shape(this.barrel);
  cone = this.shape(this.coneMesh);
  crystal = this.shape(this.gem);
  rock = this.shape(this.stone);
  ring(c: number, x: number, y: number, z: number, diameter: number, lit = 1) {
    this.shape(this.hoop)(
      c,
      x,
      y,
      z,
      diameter,
      diameter,
      diameter,
      0,
      Math.PI / 2,
      0,
      lit,
    );
  }
  glow(c: number, x: number, y: number, z: number, r: number, opacity = 0.5) {
    this.pos.set(x, y, z).applyMatrix4(this.stack[this.index]);
    this.matrix.compose(
      this.pos,
      this.camera.quaternion,
      this.size.set(r * 2, r * 2, 1),
    );
    this.glowMesh.insert(this.matrix, c, opacity);
  }
  shadow(w: number, d: number, x = 0, z = 0) {
    this.shape(this.shadowMesh)(
      0x010519,
      x,
      0.52,
      z,
      w * 1.9,
      d * 1.9,
      1,
      0,
      -Math.PI / 2,
      0,
      1.5,
    );
  }
  // Everything submitted after this point (hero, held gear, rain) stays out of the flashlight depth pass.
  finishBeamCasters() {
    for (const batch of this.batches) batch.beamCount = batch.count;
  }
  draw(shadows: boolean) {
    for (const mesh of this.batches) mesh.upload();
    const u = this.u,
      p = u.player.value;
    u.shadowing.value = shadows ? 1 : 0;
    this.renderer.setClearColor(
      new Color().setRGB(u.air.value.x, u.air.value.y, u.air.value.z, "srgb"),
    );
    if (shadows) {
      const x = Math.round(p.x / 8) * 8,
        z = Math.round(p.y / 8) * 8;
      this.sun.position.set(x - 360, 600, z - 276);
      this.sun.lookAt(x, 0, z);
      this.sun.updateMatrixWorld();
      u.lightVP.value.multiplyMatrices(
        this.sun.projectionMatrix,
        this.sun.matrixWorldInverse,
      );
      this.shadowMesh.visible =
        this.glowMesh.visible =
        this.floor.visible =
          false;
      this.scene.overrideMaterial = this.depthMaterial;
      this.renderer.setRenderTarget(this.depth);
      this.renderer.render(this.scene, this.sun);
      if (u.torch.value.lengthSq() > 0) {
        this.beam.position.set(p.x, 23, p.y);
        this.beam.lookAt(
          p.x + 100 * u.dir.value.x,
          6,
          p.y + 100 * u.dir.value.y,
        );
        this.beam.updateMatrixWorld();
        u.beamVP.value.multiplyMatrices(
          this.beam.projectionMatrix,
          this.beam.matrixWorldInverse,
        );
        this.renderer.setRenderTarget(this.beamMap);
        const counts = this.batches.map((batch) => batch.count);
        for (const batch of this.batches) batch.count = batch.beamCount;
        this.renderer.render(this.scene, this.beam);
        this.batches.forEach((batch, i) => (batch.count = counts[i]));
      }
      this.renderer.setRenderTarget(null);
      this.scene.overrideMaterial = null;
      this.floor.visible = !!u.ground.value;
      this.shadowMesh.visible = true;
      this.glowMesh.visible = true;
    }
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    for (const b of this.batches) {
      b.geometry.dispose();
      b.dispose();
    }
    this.floor.geometry.dispose();
    this.u.ground.value?.dispose();
    this.glowMesh.material.dispose();
    this.shadowMesh.material.dispose();
    this.depth.dispose();
    this.beamMap.dispose();
    this.depthMaterial.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
