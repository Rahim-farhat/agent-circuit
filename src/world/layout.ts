/** Fixed measures of the scene, in world units. */

/** Height of the desk. The board's floor is at 0. */
export const DESK_Y = -24;
/** Left and right edge of the computer. */
export const LEFT = -32;
export const RIGHT = 32;
/** Back wall and front edge of the board. */
export const BACK = -14;
export const FRONT = 20;
/** Height of the tool shelf. */
export const SHELF_Y = 10;
/** Camera direction: azimuth and elevation. */
export const AZIMUTH = 0.4;
export const ELEVATION = 0.76;
/** Where the user's screen plugs into the board. */
export const SOCKET_X: Record<string, number> = { in: -18, out: 18 };
