import * as THREE from 'three';
import { linear } from './kit';
import { BACK, DESK_Y, FRONT, LEFT } from './layout';

/** What shiny surfaces reflect: a dark studio with a few colored light panels. */
function createReflections(renderer: THREE.WebGLRenderer): THREE.Texture {
  const studio = new THREE.Scene();
  studio.background = linear('#0b0d18');
  const addPanel = (
    color: string,
    strength: number,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const material = new THREE.MeshBasicMaterial({
      color: linear(color).multiplyScalar(strength),
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  };
  addPanel('#cfd8ff', 5, 6, 4, -3, 9, 4);
  addPanel('#1fd0a0', 4, 3, 6, 9, 2, -3);
  addPanel('#ff7a3c', 4, 3, 5, -9, 1, 2);
  addPanel('#5a6cff', 3, 7, 2, 2, 1, 10);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.03);
  generator.dispose();
  return texture;
}

/** A dim room, so that the neon and the spotlights do the talking. */
export function addLights(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  scene.background = linear('#07080f');
  scene.environment = createReflections(renderer);

  const sky = new THREE.HemisphereLight(linear('#a9b4ff'), linear('#3a2c5c'), 1);

  // The main light only reaches the computer. The desk around it fades to black.
  const key = new THREE.SpotLight(linear('#ffe3c4'), 1, 0, 0.36, 0.95, 0);
  key.position.set(-95, 190, 125);
  key.target.position.set(0, 0, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 120;
  key.shadow.camera.far = 420;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.3;
  key.shadow.radius = 3;
  scene.add(sky, key, key.target);

  // Light that the neon parts throw on what is around them.
  const addNeonLight = (
    color: string,
    power: number,
    x: number,
    y: number,
    z: number,
    reach: number,
  ) =>
    scene.add(
      new THREE.PointLight(linear(color), power, reach, 1.6)
        .translateX(x)
        .translateY(y)
        .translateZ(z),
    );
  addNeonLight('#2dffb0', 0.9, 2, 24, BACK + 6, 46);
  addNeonLight('#2dffb0', 0.6, 0, 28, BACK - 12, 60);
  addNeonLight('#35c8ff', 0.7, -22, 12, BACK + 7, 22);
  addNeonLight('#ff9a3c', 1.3, LEFT + 6, 17, 12, 30);
  addNeonLight('#ff6a2c', 1.1, -14, DESK_Y + 5, FRONT + 9, 46);
  addNeonLight('#ff4fa0', 0.9, 24, DESK_Y + 7, FRONT + 10, 42);

  return {
    /** `focus` goes from 0 to 1 while an agent has the attention. */
    update(focus: number) {
      sky.intensity = 0.2 * (1 - focus * 0.25);
      key.intensity = 0.62 * (1 - focus * 0.3);
    },
  };
}
