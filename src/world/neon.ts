import * as THREE from 'three';

type Uniforms<K extends string> = Record<K, THREE.IUniform>;
export type NeonMaterial = THREE.ShaderMaterial & {
  uniforms: Uniforms<
    'radius' | 'progress' | 'time' | 'length' | 'alpha' | 'core' | 'reversed' | 'color'
  >;
};
export type BeamMaterial = THREE.ShaderMaterial & { uniforms: Uniforms<'alpha' | 'color'> };

const NEON_VERTEX = /* glsl */ `
uniform float radius;
varying float along;
varying vec3 vNormal, toCamera;
void main() {
  along = uv.x;
  vNormal = normalize(normalMatrix * normal);
  toCamera = vec3(0., 0., 1.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * radius, 1.);
}`;

const NEON_FRAGMENT = /* glsl */ `
uniform float progress, time, length, alpha, core, reversed;
uniform vec3 color;
varying float along;
varying vec3 vNormal, toCamera;
void main() {
  float at = reversed > .5 ? 1. - along : along;
  if (at > progress) discard;
  float facing = max(0., dot(normalize(vNormal), toCamera));
  if (core > .5) {
    float stripe = smoothstep(.25, 1., fract(at * length / 9. - time * 1.5));
    gl_FragColor = vec4(mix(color * 1.6, vec3(2.4), .1 + .7 * stripe), alpha);
  } else {
    gl_FragColor = vec4(color * alpha * pow(facing, 2.6) * .3, 1.);
  }
}`;

/** The light in a cable: `core` is the bright tube, `halo` the glow around it. */
export const neonMaterial = (part: 'core' | 'halo', radius: number, length: number) =>
  new THREE.ShaderMaterial({
    vertexShader: NEON_VERTEX,
    fragmentShader: NEON_FRAGMENT,
    transparent: true,
    depthWrite: part === 'core',
    blending: part === 'core' ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {
      radius: { value: radius },
      progress: { value: 0 },
      time: { value: 0 },
      length: { value: length },
      alpha: { value: 0 },
      core: { value: part === 'core' ? 1 : 0 },
      reversed: { value: 0 },
      color: { value: new THREE.Color() },
    },
  }) as NeonMaterial;

/** The visible cone of a spotlight. */
export const beamMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { alpha: { value: 0 }, color: { value: new THREE.Color('#fff2c4') } },
    vertexShader: /* glsl */ `
varying float height;
varying vec3 vNormal;
void main() {
  height = uv.y;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
    fragmentShader: /* glsl */ `
uniform float alpha;
uniform vec3 color;
varying float height;
varying vec3 vNormal;
void main() {
  float edge = pow(abs(vNormal.z), 1.4);
  gl_FragColor = vec4(color * alpha * edge * mix(.0, .16, height * height * height), 1.);
}`,
  }) as BeamMaterial;
