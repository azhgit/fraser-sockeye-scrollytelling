import { curveCatmullRom, line } from "d3";

/**
 * A schematic route, not a map: from the ocean at the bottom left, up the river in three bends, then right to the
 * spawning grounds. The last two points share a y, so the fish ends swimming level, facing right like the hero fish.
 * The whole route is short enough to sit inside one screen, so the visitor sees the entire swim.
 */
const POINTS: [number, number][] = [
  [50, 470],
  [220, 420],
  [110, 340],
  [330, 290],
  [200, 200],
  [390, 150],
  [440, 70],
  [510, 70],
  [570, 70],
];

export const ROUTE_VIEWBOX = { width: 620, height: 520 };

/** SVG path data for the route. A centripetal Catmull-Rom curve passes through every point without loops. */
export const routePath = line<[number, number]>().curve(curveCatmullRom.alpha(0.5))(POINTS) ?? "";

/** Where the route ends, and the way the fish faces there (degrees; 0 is facing right). */
export const routeEnd = { x: POINTS[POINTS.length - 1][0], y: POINTS[POINTS.length - 1][1], angle: 0 };
