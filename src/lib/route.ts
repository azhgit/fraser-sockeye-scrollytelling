import { curveMonotoneY, line } from "d3";

/**
 * A schematic route, not a map: from the ocean at the bottom to the spawning grounds at the top.
 * Points go up the page. The last two share an x, so the fish ends facing straight up.
 * The whole route is short enough to sit inside one screen, so the visitor sees the entire swim.
 */
const POINTS: [number, number][] = [
  [300, 470],
  [150, 385],
  [430, 295],
  [170, 205],
  [400, 115],
  [400, 50],
];

export const ROUTE_VIEWBOX = { width: 560, height: 520 };

/** SVG path data for the route. Smooth in y, so every bend is a clean S curve. */
export const routePath =
  line<[number, number]>().x((p) => p[0]).y((p) => p[1]).curve(curveMonotoneY)(POINTS) ?? "";

export const routeEnd = { x: POINTS[POINTS.length - 1][0], y: POINTS[POINTS.length - 1][1] };
