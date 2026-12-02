"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import type { ExpressionSpecification } from "mapbox-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import Map, { Layer, Source, type MapMouseEvent, type MapRef } from "react-map-gl/mapbox";
import type { CuDataset } from "@/lib/cuData";
import { MAP_SURFACE, STATUS } from "./status";

type Unit = CuDataset["units"][number];

type Props = {
  token: string;
  units: Unit[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onFail: (message: string) => void;
};

/** A marker's radius grows with the square root of the stream count, so its area follows the count. */
const RADIUS: ExpressionSpecification = ["interpolate", ["linear"], ["sqrt", ["get", "streamCount"]], 1, 7.5, 4.7, 16.5];

const COLOR: ExpressionSpecification = [
  "match",
  ["get", "status"],
  "low", STATUS.low.color,
  "mid", STATUS.mid.color,
  "high", STATUS.high.color,
  "rgba(0,0,0,0)", // unknown: drawn as a ring only
];

const RING: ExpressionSpecification = ["match", ["get", "status"], "unknown", STATUS.unknown.color, MAP_SURFACE];

/** What a test can read from the map element. Not used by the page itself. */
type MapHost = HTMLDivElement & { __map?: unknown };

/**
 * The map: the CU boundaries as pale shapes, and one circle per CU. A circle's size is its stream count and its
 * color is its status. Loaded on demand (see CuMapLoader), because mapbox-gl is about 500 KB compressed.
 */
export default function CuMap({ token, units, selectedId, onSelect, onFail }: Props) {
  const mapRef = useRef<MapRef>(null);
  const boxRef = useRef<MapHost>(null);
  const [cursor, setCursor] = useState("");

  const points = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: units
        .filter((u) => u.center !== null)
        .map((u) => ({
          type: "Feature" as const,
          properties: { cuId: u.cuId, cuName: u.cuName, status: u.status, streamCount: u.streamCount },
          geometry: { type: "Point" as const, coordinates: u.center as [number, number] },
        })),
    }),
    [units],
  );

  const bounds = useMemo(() => {
    const centers = units.flatMap((u) => (u.center ? [u.center] : []));
    const lons = centers.map((c) => c[0]);
    const lats = centers.map((c) => c[1]);
    return [
      [Math.min(...lons), Math.min(...lats)],
      [Math.max(...lons), Math.max(...lats)],
    ] as [[number, number], [number, number]];
  }, [units]);

  // Mapbox reads the container size when the window changes, but a pinned or resized parent can change it later.
  // Watching the container itself keeps the canvas the same size as it. (Without this, a map inside a pinned section kept its old size after a window resize.)
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => mapRef.current?.resize());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleClick = (e: MapMouseEvent) => {
    const id = e.features?.[0]?.properties?.cuId as string | undefined;
    onSelect(id ?? null);
  };

  return (
    <div ref={boxRef} data-cu-map="" className="absolute inset-0">
      <Map
        ref={mapRef}
        mapboxAccessToken={token}
        mapStyle="mapbox://styles/mapbox/dark-v11"
        initialViewState={{ bounds, fitBoundsOptions: { padding: 56 } }}
        // Scrolling the page must not be captured by the map. A mouse wheel zooms only with Ctrl held.
        cooperativeGestures
        dragRotate={false}
        touchPitch={false}
        interactiveLayerIds={["cu-hit"]}
        cursor={cursor}
        onMouseEnter={() => setCursor("pointer")}
        onMouseLeave={() => setCursor("")}
        onClick={handleClick}
        onLoad={(e) => {
          if (boxRef.current) boxRef.current.__map = e.target;
          boxRef.current?.setAttribute("data-ready", "true");
        }}
        onError={(e) => {
          // A missing tile or font is not worth stopping for. A bad token or style means the map cannot work.
          const message = String(e.error?.message ?? "");
          if (/401|403|token|access|style/i.test(message)) onFail(message);
        }}
        style={{ position: "absolute", inset: 0 }}
      >
        <Source id="cu-shapes" type="geojson" data="/data/cu.geojson">
          <Layer id="cu-shapes-fill" type="fill" paint={{ "fill-color": "#cfd8dc", "fill-opacity": 0.12 }} />
          <Layer id="cu-shapes-line" type="line" paint={{ "line-color": "#cfd8dc", "line-opacity": 0.45, "line-width": 1 }} />
        </Source>

        <Source id="cu-points" type="geojson" data={points}>
          <Layer
            id="cu-circles"
            type="circle"
            paint={{
              "circle-radius": RADIUS,
              "circle-color": COLOR,
              "circle-stroke-color": RING,
              "circle-stroke-width": 2,
            }}
          />
          {/* A ring around the selected circle. */}
          <Layer
            id="cu-selected"
            type="circle"
            filter={["==", ["get", "cuId"], selectedId ?? ""]}
            paint={{
              "circle-radius": ["+", RADIUS, 5] as ExpressionSpecification,
              "circle-color": "rgba(0,0,0,0)",
              "circle-stroke-color": "#e4ecef",
              "circle-stroke-width": 2,
            }}
          />
          {/* Invisible and larger than the circle, so a small circle is easy to hit. */}
          <Layer
            id="cu-hit"
            type="circle"
            paint={{
              "circle-radius": ["max", ["+", RADIUS, 6], 14] as ExpressionSpecification,
              "circle-color": "rgba(0,0,0,0)",
              "circle-opacity": 0,
            }}
          />
        </Source>
      </Map>
    </div>
  );
}
