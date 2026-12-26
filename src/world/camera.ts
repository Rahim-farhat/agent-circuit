import * as THREE from 'three';
import { AZIMUTH, BACK, DESK_Y, ELEVATION, FRONT, LEFT, RIGHT } from './layout';

/** How far the view can turn away from its default angle, in radians. */
const MAX_TURN_RIGHT = 0.6;
/** Less, because the side wall would hide the agents. */
const MAX_TURN_LEFT = 0.38;
const MAX_TILT = 0.3;
/** Radians per pixel of dragging. */
const DRAG_SPEED = 0.005;
/** How fast the view follows the pointer, and how slowly it returns after that. */
const FOLLOW_RATE = 14;
const RETURN_RATE = 1.1;

/** Points that must stay visible: the corners of the computer. */
const CORNERS = [LEFT - 1, RIGHT + 1].flatMap((x) =>
  [
    [DESK_Y, FRONT + 2],
    [-1, FRONT],
    [23, BACK],
  ].map(([y, z]) => new THREE.Vector3(x, y, z)),
);

/** Moves almost freely at first, then slows down toward the limit. */
const soften = (value: number, limit: number) => limit * Math.tanh(value / limit);

/** Looks at the computer. Dragging turns the view a little, then it slowly goes back. */
export class PlaygroundCamera {
  readonly camera = new THREE.OrthographicCamera(-50, 50, 40, -40, 1, 700);
  private width = 1;
  private height = 1;
  private turn = 0;
  private tilt = 0;
  private targetTurn = 0;
  private targetTilt = 0;
  private isDragging = false;
  /** Zoom of the default view. Other angles may zoom out, but never in. */
  private restingScale = 0;

  constructor(private readonly snapBack: boolean) {}

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.restingScale = 0;
    this.aim(0, 0);
    this.restingScale = (this.camera.right - this.camera.left) / width;
    this.aim(this.turn, this.tilt);
  }

  get isResting(): boolean {
    return this.turn === 0 && this.tilt === 0;
  }

  startDrag(): void {
    this.isDragging = true;
    this.targetTurn = this.turn;
    this.targetTilt = this.tilt;
  }

  drag(dx: number, dy: number): void {
    // Not far past the limits, so that dragging back reacts at once.
    const { clamp } = THREE.MathUtils;
    const turn = this.targetTurn - dx * DRAG_SPEED;
    const tilt = this.targetTilt + dy * DRAG_SPEED;
    this.targetTurn = clamp(turn, -MAX_TURN_LEFT * 2, MAX_TURN_RIGHT * 2);
    this.targetTilt = clamp(tilt, -MAX_TILT * 2, MAX_TILT * 2);
  }

  endDrag(): void {
    this.isDragging = false;
    this.targetTurn = this.targetTilt = 0;
  }

  /** Returns true when the view changed. */
  update(dt: number): boolean {
    if (this.turn === this.targetTurn && this.tilt === this.targetTilt) return false;
    const rate = this.isDragging ? FOLLOW_RATE : RETURN_RATE;
    const step = !this.isDragging && this.snapBack ? 1 : 1 - Math.exp(-dt * rate);
    this.turn += (this.targetTurn - this.turn) * step;
    this.tilt += (this.targetTilt - this.tilt) * step;
    if (Math.hypot(this.targetTurn - this.turn, this.targetTilt - this.tilt) < 0.0005) {
      this.turn = this.targetTurn;
      this.tilt = this.targetTilt;
    }
    this.aim(this.turn, this.tilt);
    return true;
  }

  /** Points the camera and fits the computer into the picture. */
  private aim(turn: number, tilt: number): void {
    const { camera, width, height } = this;
    const azimuth = AZIMUTH + soften(turn, turn > 0 ? MAX_TURN_RIGHT : MAX_TURN_LEFT);
    const elevation = ELEVATION + soften(tilt, MAX_TILT);
    camera.position
      .set(
        Math.sin(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(azimuth) * Math.cos(elevation),
      )
      .multiplyScalar(320);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const bounds = new THREE.Box2();
    for (const corner of CORNERS) {
      const { x, y } = corner.clone().applyMatrix4(camera.matrixWorldInverse);
      bounds.expandByPoint(new THREE.Vector2(x, y));
    }
    const isNarrow = width < 500;
    const size = bounds.getSize(new THREE.Vector2());
    const center = bounds.getCenter(new THREE.Vector2());
    const unitsPerPixel = Math.max(
      (size.x + (isNarrow ? 2 : 6)) / width,
      (size.y + (isNarrow ? 2 : 3.5)) / height,
      this.restingScale,
    );
    camera.left = center.x - (width * unitsPerPixel) / 2;
    camera.right = center.x + (width * unitsPerPixel) / 2;
    camera.top = center.y + (height * unitsPerPixel) / 2;
    camera.bottom = center.y - (height * unitsPerPixel) / 2;
    camera.updateProjectionMatrix();
  }
}
