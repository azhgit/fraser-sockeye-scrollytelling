"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { CuDataset } from "@/lib/cuData";

// mapbox-gl is about 500 KB compressed, so it is only downloaded when the visitor scrolls near the map.
// Until then, and for everyone who never scrolls that far, the page does not pay for it, and Mapbox does not count a load.
const CuMap = dynamic(() => import("./CuMap"), { ssr: false });

type Props = {
  units: CuDataset["units"];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

const webglWorks = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

export function CuMapLoader({ units, selectedId, onSelect }: Props) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const hostRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        setWebgl(webglWorks());
        io.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const problem = !token
    ? "The map is not set up in this build (no Mapbox token)."
    : webgl === false
      ? "This browser cannot draw the map (WebGL is not available)."
      : failure
        ? "The map could not be loaded."
        : null;

  return (
    <div
      ref={hostRef}
      role="group"
      aria-label="Map of the conservation units. The list below does the same as the circles."
      className="relative h-[clamp(22rem,58svh,34rem)] overflow-hidden rounded-lg border border-rule bg-water-3"
    >
      {problem ? (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-small text-ink-muted">
          {problem} Use the list below instead.
        </p>
      ) : near && webgl && token ? (
        <CuMap token={token} units={units} selectedId={selectedId} onSelect={onSelect} onFail={setFailure} />
      ) : (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-small text-ink-faint">
          The map loads as you scroll. The list below works without it.
        </p>
      )}
    </div>
  );
}
