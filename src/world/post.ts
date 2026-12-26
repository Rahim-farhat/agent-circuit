import * as THREE from 'three';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GLOW_LAYER } from './kit';

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

/** Soft shadows in corners and where things touch, from the depth of the scene. */
const OCCLUSION = /* glsl */ `
uniform sampler2D depth;
uniform vec2 viewSize;
uniform float range;
varying vec2 vUv;
const float RADIUS = 3.2;
const int SAMPLES = 14;
vec3 positionAt(vec2 uv) {
  return vec3((uv - .5) * viewSize, -texture2D(depth, uv).x * range);
}
void main() {
  vec3 p = positionAt(vUv);
  vec3 normal = normalize(cross(dFdx(p), dFdy(p)));
  float noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
  float occlusion = 0.;
  for (int i = 0; i < SAMPLES; i++) {
    float t = (float(i) + .5) / float(SAMPLES);
    float angle = (t * 5. + noise) * 6.2831853;
    vec3 toSample =
      positionAt(vUv + vec2(cos(angle), sin(angle)) * RADIUS * t / viewSize) - p;
    float distance = length(toSample) + .001;
    float facing = max(0., dot(normal, toSample) / distance - .12);
    occlusion += facing * (1. - smoothstep(RADIUS * .6, RADIUS * 1.6, distance));
  }
  gl_FragColor = vec4(vec3(clamp(1. - occlusion / float(SAMPLES) * 2.4, 0., 1.)), 1.);
}`;

const SHADE = /* glsl */ `
uniform sampler2D color, occlusion;
uniform vec2 occlusionPixel;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(color, vUv).rgb;
  float ao = 0.;
  for (int x = 0; x < 4; x++)
    for (int y = 0; y < 4; y++)
      ao += texture2D(occlusion, vUv + (vec2(x, y) - 1.5) * occlusionPixel).r;
  ao /= 16.;
  // Light sources stay bright.
  float brightness = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * mix(ao, 1., smoothstep(.5, 1.2, brightness)), 1.);
}`;

/** Film-like colors: tone mapping, a dark edge and fine grain. */
const FINISH = /* glsl */ `
uniform sampler2D color;
uniform float exposure, time;
varying vec2 vUv;
vec3 aces(vec3 x) {
  return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
}
void main() {
  vec3 c = texture2D(color, vUv).rgb * exposure;
  vec2 fromCenter = vUv - .5;
  c *= mix(1., .3, smoothstep(.12, .62, dot(fromCenter, fromCenter) * 1.5));
  c = aces(c);
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.12);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float grain = fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(c + (grain - .5) * .022, 1.);
}`;

/** A shader that fills the whole picture. */
function createPass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    extensions: { derivatives: true },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad);
  const camera = new THREE.Camera();
  return {
    uniforms,
    render(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    },
  };
}

export interface Picture {
  setSize(width: number, height: number, pixelRatio: number): void;
  render(time: number): void;
}

/** Draws the scene straight to the canvas, for graphics cards without the needed features. */
function plainPicture(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
): Picture {
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  return {
    setSize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height);
    },
    render: () => renderer.render(scene, camera),
  };
}

/** Draws the scene like a rendered image: soft shadows, glowing lights and film-like colors. */
export function createPicture(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.OrthographicCamera,
): Picture {
  camera.layers.enable(GLOW_LAYER);
  if (!renderer.capabilities.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float'))
    return plainPicture(renderer, scene, camera);

  const hdr = { type: THREE.HalfFloatType, format: THREE.RGBAFormat };
  const sceneTarget = new THREE.WebGLMultisampleRenderTarget(1, 1, hdr);
  const shadedTarget = new THREE.WebGLRenderTarget(1, 1, { ...hdr, depthBuffer: false });
  const occlusionTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const depthTarget = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  depthTarget.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const depthMaterial = new THREE.MeshBasicMaterial();

  const occlusion = createPass(OCCLUSION, {
    depth: { value: depthTarget.depthTexture },
    viewSize: { value: new THREE.Vector2() },
    range: { value: camera.far - camera.near },
  });
  const occlusionPixel = new THREE.Vector2();
  const shade = createPass(SHADE, {
    color: { value: sceneTarget.texture },
    occlusion: { value: occlusionTarget.texture },
    occlusionPixel: { value: occlusionPixel },
  });
  const finish = createPass(FINISH, {
    color: { value: shadedTarget.texture },
    exposure: { value: 1.1 },
    time: { value: 0 },
  });

  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.5, 1);
  for (const target of [
    bloom.renderTargetBright,
    ...bloom.renderTargetsHorizontal,
    ...bloom.renderTargetsVertical,
  ])
    target.texture.type = THREE.HalfFloatType;

  renderer.shadowMap.autoUpdate = false;
  let frame = 0;

  return {
    setSize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height);
      const w = Math.floor(width * pixelRatio);
      const h = Math.floor(height * pixelRatio);
      const [halfW, halfH] = [Math.ceil(w / 2), Math.ceil(h / 2)];
      sceneTarget.setSize(w, h);
      shadedTarget.setSize(w, h);
      depthTarget.setSize(halfW, halfH);
      occlusionTarget.setSize(halfW, halfH);
      occlusionPixel.set(1 / halfW, 1 / halfH);
      // The glow is blurry anyway, so half the size is enough.
      bloom.setSize(halfW, halfH);
    },

    render(time) {
      // Depth of the solid things only. The shadow map is not needed for that.
      camera.layers.set(0);
      scene.overrideMaterial = depthMaterial;
      renderer.setRenderTarget(depthTarget);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      // Shadows move slowly, so every second frame is enough.
      renderer.shadowMap.needsUpdate = frame++ % 2 === 0;
      camera.layers.enable(GLOW_LAYER);

      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);

      occlusion.uniforms.viewSize.value.set(camera.right - camera.left, camera.top - camera.bottom);
      occlusion.render(renderer, occlusionTarget);
      shade.render(renderer, shadedTarget);

      bloom.render(renderer, sceneTarget, shadedTarget, 0, false);

      finish.uniforms.time.value = time % 10;
      finish.render(renderer, null);
    },
  };
}
