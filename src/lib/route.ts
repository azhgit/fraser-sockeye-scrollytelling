import { curveMonotoneY, line } from "d3";

/**
 * A schematic route, not a map: from the ocean at the bottom to the spawning grounds at the top.
 * Points go up the page. The last two share an x, so the fish ends facing straight up.
 */
const POINTS: [number, number][] = [
  [240, 1040],
  [130, 910],
  [350, 770],
  [150, 630],
  [350, 490],
  [170, 350],
  [320, 210],
  [300, 120],
  [300, 60],
];

export const ROUTE_VIEWBOX = { width: 480, height: 1120 };

/** SVG path data for the route. Smooth in y, so every bend is a clean S curve. */
export const routePath =
  line<[number, number]>().x((p) => p[0]).y((p) => p[1]).curve(curveMonotoneY)(POINTS) ?? "";

export const routeEnd = { x: POINTS[POINTS.length - 1][0], y: POINTS[POINTS.length - 1][1] };
