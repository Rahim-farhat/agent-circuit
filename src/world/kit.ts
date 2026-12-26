import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Small building blocks that every part of the scene uses. */

export const linear = (color: string) => new THREE.Color(color).convertSRGBToLinear();
export const shade = (color: string, factor: number) =>
  '#' + new THREE.Color(color).multiplyScalar(factor).getHexString();

/** Glowing, see-through things. They cast no contact shadows. */
export const GLOW_LAYER = 1;

/** For models that carry their colors in the mesh. */
export const voxelMaterial = () =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.45 });
export const sharedVoxelMaterial = voxelMaterial();

const flatMaterials = new Map<string, THREE.MeshStandardMaterial>();
/** One color. With `tile`, the surface is made of small tiles of that size. */
export function flatMaterial(color: string, tile = 0): THREE.MeshStandardMaterial {
  const key = `${color} ${tile}`;
  let material = flatMaterials.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({
      // Deeper than on paper: the lights bring the color back.
      color: linear(color).multiplyScalar(0.6),
      roughness: 0.5,
      envMapIntensity: 0.4,
    });
    if (tile) addTiles(material, tile);
    flatMaterials.set(key, material);
  }
  return material;
}

/**
 * Splits big surfaces into tiles with round edges and slightly different tones. Works in world
 * space, so it only suits things that never move.
 */
function addTiles(material: THREE.MeshStandardMaterial, size: number): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tileSize = { value: size };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTilePosition, vTileNormal;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTilePosition = (modelMatrix * vec4(position, 1.)).xyz;
        vTileNormal = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float tileSize;
        varying vec3 vTilePosition, vTileNormal;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 tileAxis = abs(vTileNormal);
        bool tileX = tileAxis.x > .5, tileY = tileAxis.y > .5;
        vec2 tileUv = (tileX ? vTilePosition.zy : tileY ? vTilePosition.xz : vTilePosition.xy) / tileSize;
        vec2 tileCell = floor(tileUv);
        vec2 tileAt = fract(tileUv) - .5;
        float tileTone = fract(sin(dot(tileCell, vec2(127.1, 311.7))) * 43758.5453);
        vec2 tileEdge = smoothstep(vec2(.38), vec2(.5), abs(tileAt));
        // Fades out when the tiles get too small to see.
        float tileFade = 1. - smoothstep(.15, .5, max(fwidth(tileUv.x), fwidth(tileUv.y)));
        diffuseColor.rgb *= 1. + ((tileTone - .5) * .3 - max(tileEdge.x, tileEdge.y) * .4) * tileFade;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (tileTone - .5) * .35 * tileFade, .15, 1.);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec2 tileBend = sign(tileAt) * tileEdge * .45 * tileFade;
        vec3 tileTilt = tileX ? vec3(0., tileBend.y, tileBend.x) : tileY ? vec3(tileBend.x, 0., tileBend.y) : vec3(tileBend, 0.);
        normal = normalize(normal + (viewMatrix * vec4(tileTilt, 0.)).xyz);`,
      );
  };
}

/**
 * Joins the meshes that share a material and a parent, because many small meshes are slow to
 * draw. Only for things that never move.
 */
export function mergeStatic(parent: THREE.Object3D, meshes: THREE.Mesh[]): void {
  const groups = new Map<string, THREE.Mesh[]>();
  for (const mesh of meshes) {
    const key = `${(mesh.material as THREE.Material).uuid} ${mesh.castShadow}`;
    groups.set(key, [...(groups.get(key) ?? []), mesh]);
  }
  for (const group of groups.values()) {
    const parts = group.map((mesh) => {
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const [{ material, castShadow }] = group;
    parent.remove(...group);
    addMesh(
      parent,
      BufferGeometryUtils.mergeBufferGeometries(parts),
      material as THREE.Material,
      0,
      0,
      0,
      castShadow,
    );
  }
}

export const unitCube = new THREE.BoxGeometry(1, 1, 1);

export function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material = sharedVoxelMaterial,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A soft round spot, drawn once and tinted by each material. */
export const glowTexture = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
})();

export function addGlow(
  parent: THREE.Object3D,
  color: string,
  size: number,
  x: number,
  y: number,
  z: number,
): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: linear(color),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  sprite.layers.set(GLOW_LAYER);
  parent.add(sprite);
  return sprite;
}
