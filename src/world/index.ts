import * as THREE from 'three';
import type { LessonNode, Link, Status, World } from '../types';
import { BubblePlacer } from './bubbles';
import { buildCables, type Cable } from './cables';
import { PlaygroundCamera } from './camera';
import type { FaceName } from './faces';
import {
  addGlow,
  addMesh,
  flatMaterial,
  GLOW_LAYER,
  glowTexture,
  linear,
  voxelMaterial,
} from './kit';
import { addLights } from './lights';
import { AZIMUTH, BACK, DESK_Y, FRONT, LEFT, RIGHT, SHELF_Y, SOCKET_X } from './layout';
import { beamMaterial, type BeamMaterial } from './neon';
import { createPicture } from './post';
import { buildRobot, type RobotParts } from './robots';
import { buildRoom } from './room';
import { createUserScreen } from './screen';
import { STARTLE_TIME, startlePose, type StartlePose } from './startle';
import { TOOL_MODELS } from './tools';
import { cachedGeometry } from './voxels';

const STATUS_TEXT: Record<Status, string> = {
  off: 'off',
  wait: 'waiting',
  work: 'working',
  on: 'active',
};
const TOOL_YAW = AZIMUTH * 0.55;
const MAX_LINKS = 9;
const MAX_LABEL_LENGTH = 64;
const CONTEXT_COLORS = [
  '#ffc93c',
  '#2fcfa8',
  '#ff7a66',
  '#a08cff',
  '#3fb4ff',
  '#ff86c3',
  '#b6e36b',
];

const IDLE_RING = linear('#4a5670');
const AMBER = linear('#ffb01f');
const SLEEPING_GREY = linear('#7f8aa6');

/* Shared shapes: they stay in memory when another lesson loads. */
const beamGeometry = new THREE.ConeGeometry(1, 1, 40, 1, true);
const baseGeometry = new THREE.CylinderGeometry(5, 5.3, 0.7, 48);
const ringGeometry = new THREE.TorusGeometry(4.75, 0.26, 10, 64);
const poolGeometry = new THREE.PlaneGeometry(1, 1);
const plateGeometry = new THREE.BoxGeometry(11.4, 0.5, 6.4);

type Point = [x: number, y: number];

/** A robot or tool on stage, with its lights and labels. */
interface Actor {
  id: string;
  index: number;
  isTool: boolean;
  color: string;
  x: number;
  y: number;
  z: number;
  /** Where speech bubbles start, above y. */
  height: number;
  /** Top of the model in pixels. */
  top: Point;
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  /** Only robots have parts. */
  robot: RobotParts | null;
  /** Only the context window has blocks. */
  blocks: THREE.Mesh[];
  yaw: number;
  /** These go smoothly from 0 to 1. */
  dimmed: number;
  lit: number;
  /** From 1 down to 0 after waking up. */
  hop: number;
  /** Seconds since a click disturbed the sleep of a robot, or null. */
  startledFor: number | null;
  lastStatus: Status | null;
  ring: THREE.MeshBasicMaterial;
  /** Light on the floor or wall. */
  pool: THREE.MeshBasicMaterial | THREE.SpriteMaterial;
  beam: THREE.Mesh<THREE.BufferGeometry, BeamMaterial>;
  bulb: THREE.SpriteMaterial;
  bubble: HTMLElement;
  nameTag: HTMLElement;
  /** Width and height in pixels. */
  tagSize: Point;
  statusTag: HTMLElement;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/**
 * Inside the computer: a motherboard room behind the user's screen, on a desk. Agents stand on
 * the floor, tools sit on the wall shelf, neon cables connect them. Dragging turns the camera a little.
 * Throws when the browser has no WebGL.
 */
export function createWorld(stage: HTMLElement): World {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  stage.prepend(canvas);

  const scene = new THREE.Scene();
  const view = new PlaygroundCamera(calm);
  const { camera } = view;

  const lights = addLights(renderer, scene);
  const picture = createPicture(renderer, scene, camera);
  const room = buildRoom(scene);
  const screen = createUserScreen(stage);
  const bubbles = new BubblePlacer();

  let actors: Actor[] = [];
  let cables: Cable[] = [];
  let hitBoxes: THREE.Mesh[] = [];
  /** Holds everything that belongs to the current lesson. */
  let lessonGroup = new THREE.Group();
  scene.add(lessonGroup);
  /** The label of each message, and the cable it floats over. */
  const labels = new Map<Link, { tag: HTMLElement; cable?: Cable }>();
  let hovered: string | null = null;
  let flash = 0;
  let focus = 0;

  const findActor = (id: string) => actors.find((a) => a.id === id);
  const addTag = (className: string, text = '') => {
    const tag = document.createElement('div');
    tag.className = `tag ${className}`;
    tag.textContent = text;
    stage.append(tag);
    return tag;
  };

  /* ---------- Sharpness: lower on slow graphics cards, so that the motion stays smooth ---------- */

  let pixelRatio = Math.min(devicePixelRatio, 2);
  let lastFrame = 0;
  /** Average milliseconds per frame. */
  let frameTime = 16;
  let slowFrames = 0;
  function adaptSharpness() {
    const time = performance.now();
    const duration = time - lastFrame;
    lastFrame = time;
    // Long gaps come from a hidden tab, not from a slow card.
    if (duration > 250) return;
    frameTime += (duration - frameTime) * 0.05;
    slowFrames = frameTime > 20 ? slowFrames + 1 : 0;
    if (slowFrames < 90 || pixelRatio <= 0.75) return;
    slowFrames = 0;
    pixelRatio = Math.max(0.75, pixelRatio * 0.75);
    picture.setSize(width, height, pixelRatio);
  }

  /* ---------- From the scene to pixels: labels and the user's screen ---------- */

  let width = 1;
  let height = 1;
  const vector = new THREE.Vector3();
  const toPixels = (x: number, y: number, z: number): Point => {
    vector.set(x, y, z).project(camera);
    return [((vector.x + 1) / 2) * width, ((1 - vector.y) / 2) * height];
  };

  /** Evenly spread over the user's screen. */
  const screenPoints = () =>
    Array.from({ length: 85 }, (_, i) =>
      toPixels(
        THREE.MathUtils.lerp(LEFT + 2, RIGHT - 2, (i % 17) / 16),
        THREE.MathUtils.lerp(-2.2, DESK_Y + 3, Math.floor(i / 17) / 4),
        FRONT + 1.02,
      ),
    );
  // Bubbles stay off the lit cables, and off the screen and the dark cables if possible.
  bubbles.getAvoided = () => [
    { points: screenPoints(), cost: 14 },
    ...cables.map(({ curve, link }) => ({
      points: curve.getSpacedPoints(40).map((p) => toPixels(p.x, p.y, p.z)),
      cost: link && !link.done ? 60 : 5,
    })),
  ];

  /** `fit` also sets the size in pixels, which can change how the text wraps. */
  function placeScreen(fit: boolean) {
    screen.place(
      toPixels(LEFT + 2, -2.2, FRONT + 1.02),
      toPixels(RIGHT - 2, -2.2, FRONT + 1.02),
      toPixels(LEFT + 2, DESK_Y + 3, FRONT + 1.02),
      fit,
    );
  }

  /** Keeps everything drawn over the scene in place while the view turns. */
  function followView() {
    placeScreen(false);
    moveNameTags();
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    picture.setSize(width, height, pixelRatio);

    view.resize(width, height);
    placeScreen(view.isResting);
    stage.classList.toggle('small', width < 620);
    placeNameTags();
  }

  /** Measures the name tags again and lets the bubbles look for new places. */
  function placeNameTags() {
    for (const actor of actors)
      actor.tagSize = [actor.nameTag.offsetWidth, actor.nameTag.offsetHeight];
    moveNameTags();
    bubbles.invalidateAll();
  }

  /** Names float over the heads, so that they do not cover the cables. Bubbles go above them. */
  function moveNameTags() {
    bubbles.obstacles = [];
    for (const actor of actors) {
      const { nameTag, x, y, z, isTool } = actor;
      const [tagWidth, tagHeight] = actor.tagSize;
      const head = toPixels(x, y + actor.height, z);
      const feet = toPixels(x, y, z);
      const left = clamp(head[0] - tagWidth / 2, 2, width - tagWidth - 2);
      const top = Math.max(2, head[1] - tagHeight);
      nameTag.style.transform = `translate(${left}px,${top}px)`;
      actor.top = [head[0], top];

      const half = (feet[1] - head[1]) * (isTool ? 0.6 : 0.42);
      bubbles.obstacles.push(
        [left, top, left + tagWidth, top + tagHeight],
        [head[0] - half, head[1], head[0] + half, feet[1]],
      );
    }
  }

  /* ---------- Pointer: hover, click, and drag to look around ---------- */

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const actorAt = (e: MouseEvent): string | null => {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - box.left) / box.width) * 2 - 1,
      1 - ((e.clientY - box.top) / box.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(hitBoxes)[0]?.object.userData.id ?? null;
  };
  /** A click wakes a sleeping robot for a moment. More clicks do not restart the jump. */
  const disturb = (id: string) => {
    const actor = findActor(id);
    if (actor?.robot && world.state[id].status === 'off') actor.startledFor ??= 0;
  };
  /** A press becomes a drag after a few pixels. Until then it can still be a click. */
  let press: { id: number; x: number; y: number; isDrag: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (press || e.button !== 0) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, isDrag: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (press?.id === e.pointerId) {
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.isDrag) {
        if (Math.hypot(dx, dy) < 5) return;
        press.isDrag = true;
        hovered = null;
        stage.classList.add('dragging');
        view.startDrag();
      }
      view.drag(dx, dy);
      press.x = e.clientX;
      press.y = e.clientY;
    } else if (!press && e.pointerType === 'mouse') {
      hovered = actorAt(e);
      stage.classList.toggle('hot', !!hovered);
    }
  });
  const endPress = (e: PointerEvent) => {
    if (press?.id !== e.pointerId) return;
    const wasClick = !press.isDrag && e.type === 'pointerup';
    if (press.isDrag) view.endDrag();
    press = null;
    stage.classList.remove('dragging');
    if (!wasClick) return;
    const id = actorAt(e);
    if (id) disturb(id);
    world.onPick(id);
  };
  canvas.addEventListener('pointerup', endPress);
  canvas.addEventListener('pointercancel', endPress);
  canvas.addEventListener('lostpointercapture', endPress);
  canvas.addEventListener('pointerleave', () => (hovered = null));

  /* ---------- Loading a lesson ---------- */

  function addActor(node: LessonNode, index: number): Actor {
    const isTool = node.kind === 'tool';
    const { id, color, x } = node;
    const y = isTool ? SHELF_Y + 0.6 : 0.8;
    const z = isTool ? BACK + 3.4 : clamp(2.4 + node.z * 0.55, 0, 5);
    const yaw = isTool ? TOOL_YAW : AZIMUTH;
    const material = voxelMaterial();
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = yaw;
    lessonGroup.add(group);

    const ring = new THREE.MeshBasicMaterial();
    let pool: Actor['pool'];
    let robot: RobotParts | null = null;
    let blocks: THREE.Mesh[] = [];
    if (node.kind === 'tool') {
      const model = TOOL_MODELS[node.model](color);
      addMesh(group, cachedGeometry(`tool ${node.model} ${color}`, model, 0.74), material);
      if (node.model === 'ctx') blocks = addContextBlocks(group, material);
      const plate = new THREE.Mesh(plateGeometry, ring);
      plate.position.set(x, SHELF_Y + 0.35, z);
      lessonGroup.add(plate);
      const wallGlow = addGlow(lessonGroup, color, 1, x, y + 4.5, BACK + 0.4);
      wallGlow.scale.set(22, 20, 1);
      pool = wallGlow.material;
    } else {
      robot = buildRobot(node, group, material);
      addMesh(lessonGroup, baseGeometry, flatMaterial('#1b2740'), x, 0.35, z);
      const circle = new THREE.Mesh(ringGeometry, ring);
      circle.rotation.x = Math.PI / 2;
      circle.position.set(x, 0.75, z);
      lessonGroup.add(circle);
      pool = new THREE.MeshBasicMaterial({
        map: glowTexture,
        color: linear(color),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const floorGlow = new THREE.Mesh(poolGeometry, pool);
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.set(x, 0.82, z);
      floorGlow.scale.set(19, 19, 1);
      floorGlow.layers.set(GLOW_LAYER);
      lessonGroup.add(floorGlow);
    }

    const { beam, bulb } = addSpotlight(new THREE.Vector3(x, y, z), isTool ? 5.4 : 5.6);

    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(9, isTool ? 10 : 14, 7));
    hitBox.position.y = isTool ? 4.5 : 7;
    hitBox.visible = false;
    hitBox.userData.id = id;
    group.add(hitBox);
    hitBoxes.push(hitBox);

    const bubble = addTag('say');
    bubble.hidden = true;
    bubble.style.setProperty('--c', color);
    const nameTag = addTag(`name ${isTool ? 'tool' : 'agent'}`, node.name);
    const statusTag = document.createElement('i');
    nameTag.append(statusTag);

    return {
      id,
      index,
      isTool,
      color,
      x,
      y,
      z,
      height: robot?.height ?? 9.6,
      top: [0, 0],
      group,
      material,
      robot,
      blocks,
      yaw,
      dimmed: 1,
      lit: 0,
      hop: 0,
      startledFor: null,
      lastStatus: null,
      ring,
      pool,
      beam,
      bulb,
      bubble,
      nameTag,
      tagSize: [0, 0],
      statusTag,
    };
  }

  /** One block per message that the context window holds. */
  function addContextBlocks(group: THREE.Group, material: THREE.Material) {
    return CONTEXT_COLORS.map((color, i) =>
      addMesh(
        group,
        cachedGeometry(`block ${color}`, (brush) => brush(-4, 0, -2, 9, 2, 4, color), 0.68),
        material,
        0,
        1 + i * 1.55,
        0,
      ),
    );
  }

  /** Points the nearest lamp on the wall at a target. */
  function addSpotlight(target: THREE.Vector3, radius: number) {
    const lamp = room.lamps.reduce((best, l) =>
      Math.abs(l.x - target.x) < Math.abs(best.x - target.x) ? l : best,
    );
    const direction = lamp.clone().sub(target);
    const beam = new THREE.Mesh<THREE.BufferGeometry, BeamMaterial>(beamGeometry, beamMaterial());
    beam.position.copy(target).addScaledVector(direction, 0.5);
    beam.scale.set(radius, direction.length(), radius);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    beam.renderOrder = 6;
    beam.layers.set(GLOW_LAYER);
    lessonGroup.add(beam);
    const bulb = addGlow(lessonGroup, '#ffe9a8', 7, lamp.x, lamp.y - 0.6, lamp.z).material;
    return { beam, bulb };
  }

  function removeLabel(link: Link) {
    const label = labels.get(link);
    if (label) bubbles.remove(label.tag);
    labels.delete(link);
  }

  function removeLinks() {
    world.links.forEach(removeLabel);
    world.links = [];
  }

  function unloadLesson() {
    for (const actor of actors) {
      bubbles.remove(actor.bubble);
      actor.nameTag.remove();
    }
    removeLinks();
    cables.forEach((cable) => cable.geometries.forEach((g) => g.dispose()));
    scene.remove(lessonGroup);
    lessonGroup = new THREE.Group();
    scene.add(lessonGroup);
    hitBoxes = [];
  }

  /* ---------- Animation ---------- */

  const scratch = new THREE.Color();

  /** The angle that turns a robot toward someone, at most 0.8 away from the camera. */
  function yawToward(actor: Actor, targetId: string): number {
    const target = findActor(targetId) ?? { x: SOCKET_X.out, z: FRONT };
    const turn = Math.PI * 2;
    let angle = (Math.atan2(target.x - actor.x, target.z - actor.z) - AZIMUTH) % turn;
    if (angle > Math.PI) angle -= turn;
    if (angle < -Math.PI) angle += turn;
    return AZIMUTH + clamp(angle, -0.8, 0.8);
  }

  function faceOf(actor: Actor, now: number): FaceName {
    const { status } = world.state[actor.id];
    if (status === 'off') return 'asleep';
    if (status === 'wait') return 'waiting';
    if (status === 'work') return 'working';
    const isTalking = world.links.some((link) => link.from === actor.id && !link.done);
    if (isTalking) return calm || Math.sin(now * 14) > -0.2 ? 'talking' : 'awake';
    return !calm && (now + actor.index * 0.9) % 2.8 < 0.14 ? 'blink' : 'awake';
  }

  /** The reaction to a click, while it lasts. A real message ends it at once. */
  function startleOf(actor: Actor, dt: number): StartlePose | null {
    if (actor.startledFor === null) return null;
    actor.startledFor += dt;
    if (actor.startledFor >= STARTLE_TIME || world.state[actor.id].status !== 'off')
      actor.startledFor = null;
    return actor.startledFor === null ? null : startlePose(actor.startledFor);
  }

  function animateRobot(
    actor: Actor,
    robot: RobotParts,
    startle: StartlePose | null,
    now: number,
    ease: number,
  ) {
    const { status, to } = world.state[actor.id];
    const isWorking = status === 'work';
    const isAwake = status === 'work' || status === 'on';

    const yaw = to && status !== 'off' ? yawToward(actor, to) : AZIMUTH;
    actor.yaw += (yaw - actor.yaw) * ease;
    actor.group.rotation.y = actor.yaw;

    const nod = calm ? 0 : Math.sin(now * 9 + actor.index);
    const typing = isWorking && !calm ? Math.sin(now * 18) * 0.25 : 0;
    robot.head.position.y = robot.headY + (isWorking ? nod * 0.16 : 0);
    robot.head.rotation.x = isWorking ? 0.1 : 0;
    robot.armLeft.rotation.x = isWorking ? -1.2 + typing : to && isAwake ? -0.9 : 0;
    robot.armRight.rotation.x = isWorking ? -1.2 - typing : 0;
    robot.head.rotation.y = 0;
    if (startle && !calm) {
      robot.head.rotation.x = startle.nod;
      robot.head.rotation.y = startle.look;
      robot.armLeft.rotation.x = robot.armRight.rotation.x = startle.arms * -2.4;
    }
    robot.showFace(startle?.face ?? faceOf(actor, now));
  }

  function animateActor(actor: Actor, now: number, dt: number, ease: number) {
    const { status } = world.state[actor.id];
    const startle = startleOf(actor, dt);
    const say = startle?.say ?? world.state[actor.id].say;
    const isOff = status === 'off';
    const isWaiting = status === 'wait';
    const isAwake = !isOff && !isWaiting;

    if (actor.lastStatus !== status) {
      if (actor.lastStatus === 'off') {
        actor.hop = 1;
        flash = 1;
      }
      actor.lastStatus = status;
      actor.statusTag.textContent = STATUS_TEXT[status];
      actor.nameTag.dataset.s = status;
      placeNameTags();
    }
    actor.hop = Math.max(0, actor.hop - dt * 2.4);
    actor.lit += (Number(isAwake) - actor.lit) * ease;
    actor.dimmed += (Number(isOff) - (startle?.awake ?? 0) - actor.dimmed) * ease;
    const hop = Math.sin(actor.hop * Math.PI) * (actor.isTool ? 1 : 1.8);
    const jump = calm ? 0 : hop + (startle?.jump ?? 0) * 2.2;
    actor.group.position.y =
      actor.y + jump + (actor.robot && !calm ? Math.sin(now * 2 + actor.index) * 0.35 : 0);

    if (actor.robot) animateRobot(actor, actor.robot, startle, now, ease);
    else {
      const shake = status === 'work' && !calm ? Math.sin(now * 16) * 0.05 : 0;
      actor.group.rotation.y = TOOL_YAW + shake;
      actor.blocks.forEach((block, i) => (block.visible = i < world.contextBlocks));
    }

    const color = linear(actor.color);
    const pulse = calm ? 1 : 0.86 + 0.14 * Math.sin(now * 7);
    actor.material.color
      .setScalar(1)
      .lerp(SLEEPING_GREY, actor.dimmed * 0.5)
      .multiplyScalar((1 + actor.lit * 0.12) * (hovered === actor.id ? 1.3 : 1));
    actor.ring.color
      .copy(IDLE_RING)
      .lerp(isWaiting ? AMBER : scratch.copy(color).multiplyScalar(2.4), isWaiting ? 1 : actor.lit);
    actor.pool.opacity = actor.lit * 0.38 * pulse + (isWaiting ? 0.14 : 0);
    actor.pool.color.copy(isWaiting ? AMBER : color);
    actor.beam.material.uniforms.alpha.value = actor.lit;
    actor.beam.visible = actor.lit > 0.01;
    actor.bulb.opacity = actor.lit * 0.6;

    const { bubble } = actor;
    const isTalking = !!say && (!isOff || !!startle);
    if (bubble.hidden === isTalking) {
      bubble.hidden = !isTalking;
      bubbles.invalidate(bubble);
    }
    if (isTalking) {
      if (bubble.textContent !== say) bubble.textContent = say;
      bubbles.place(bubble, ...actor.top, width, height);
    }
  }

  /** A cable lights up from sender to receiver, then keeps a weak afterglow. */
  function animateCable(cable: Cable, recent: Link[], clock: number, ease: number) {
    const { link, ball } = cable;
    const isLive = !!link && !link.done;
    const target = isLive ? 1 : link && recent.includes(link) ? 0.34 : 0;
    cable.brightness += (target - cable.brightness) * (isLive ? 1 : ease * 0.5);
    for (const { uniforms } of [cable.halo, cable.core]) {
      uniforms.alpha.value = cable.brightness;
      uniforms.progress.value = link ? Math.max(0.001, link.progress) : 0;
      uniforms.time.value = isLive && !calm ? clock : 0;
    }
    ball.visible = isLive;
    if (isLive) {
      const at = cable.reversed ? 1 - link.progress : link.progress;
      ball.position.copy(cable.curve.getPointAt(at));
    }
  }

  function animateLabels() {
    for (const [link, { tag, cable }] of labels) {
      tag.hidden = link.done;
      if (link.done || !cable) continue;
      const middle = cable.curve.getPointAt(0.5);
      bubbles.place(tag, ...toPixels(middle.x, middle.y + 1.5, middle.z), width, height);
    }
  }

  const world: World = {
    state: {},
    links: [],
    contextBlocks: 0,
    onPick: () => {},

    load(nodes, wires) {
      unloadLesson();
      world.state = Object.fromEntries(nodes.map((n) => [n.id, { status: 'off', say: '' }]));
      actors = nodes.map(addActor);
      cables = buildCables(lessonGroup, wires, actors);
      placeNameTags();
    },

    link(from, to, text, kind) {
      const start = from === 'you' ? 'in' : from;
      const end = to === 'you' ? 'out' : to;
      const cable = cables.find(
        (c) => (c.from === start && c.to === end) || (c.from === end && c.to === start),
      );
      const color =
        kind === 'bad'
          ? '#ff3355'
          : from === 'you'
            ? '#4d8dff'
            : (findActor(from)?.color ?? '#ffffff');

      const link: Link = { from, to, progress: 0, done: false, startedAt: 0, duration: 0 };
      const tag = addTag(
        `cargo ${kind}`,
        text.length > MAX_LABEL_LENGTH ? `${text.slice(0, MAX_LABEL_LENGTH - 2)}...` : text,
      );
      tag.style.setProperty('--c', color);
      labels.set(link, { tag, cable });

      if (cable) {
        cable.link = link;
        cable.reversed = cable.from !== start;
        cable.brightness = 1;
        for (const { uniforms } of [cable.halo, cable.core]) {
          uniforms.color.value.copy(linear(color));
          uniforms.reversed.value = cable.reversed ? 1 : 0;
          uniforms.progress.value = 0;
        }
        cable.ball.material.color.copy(linear(color)).lerp(new THREE.Color('#fff'), 0.3);
      } else console.warn(`No cable between ${from} and ${to}`);

      world.links.push(link);
      while (world.links.length > MAX_LINKS) removeLabel(world.links.shift()!);
      return link;
    },

    clearLinks() {
      removeLinks();
      for (const cable of cables) {
        cable.link = null;
        cable.brightness = 0;
      }
    },

    type: screen.type,
    receive: screen.receive,
    resetScreen: screen.reset,

    frame(now, dt, clock) {
      const ease = calm ? 1 : Math.min(1, dt * 8);
      if (view.update(dt)) followView();
      flash = Math.max(0, flash - dt * 1.4);
      actors.forEach((actor) => animateActor(actor, now, dt, ease));

      const recent = world.links.slice(-3);
      cables.forEach((cable) => animateCable(cable, recent, clock, ease));
      animateLabels();

      // The room gets darker while somebody has the attention.
      const isBusy = actors.some((a) => ['on', 'work'].includes(world.state[a.id].status));
      focus += (Number(isBusy) - focus) * ease * 0.6;
      lights.update(focus);
      room.animate({ now, focus, flash, typing: screen.isTyping(), calm });

      picture.render(calm ? 0 : now);
      adaptSharpness();
    },
  };

  resize();
  new ResizeObserver(resize).observe(stage);
  return world;
}
