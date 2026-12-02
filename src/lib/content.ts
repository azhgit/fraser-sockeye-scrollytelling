import type { ComponentType } from "react";
import * as about from "../../content/about.mdx";
import * as hero from "../../content/hero.mdx";
import * as journey from "../../content/chapters/journey.mdx";
import * as low from "../../content/chapters/low.mdx";
import * as map from "../../content/chapters/map.mdx";
import * as trend from "../../content/chapters/trend.mdx";
import { checkClaims } from "./facts";

/** Anything with a `claims` table. The site facts and the test facts both fit. */
type Facts = { claims: Record<string, boolean> };

/** Which visual a chapter shows. The visuals are React components; the content only names one. */
export type VisualKey = "route" | "trend" | "peaks" | "cu";

export type ChapterMeta = {
  id: string;
  order: number;
  title: string;
  visual?: VisualKey;
  layout?: "split" | "full";
  /** Where the words sit beside the visual on a wide screen. */
  align?: "center" | "start";
  /** Play once by itself when the chapter comes into view. */
  autoplay?: boolean;
  /** Follow the scroll position as the chapter passes through the viewport. */
  scrub?: boolean;
  /** Claims in the copy that the data must support. See ClaimId in facts.ts. */
  claims?: string[];
};

export type SectionMeta = { title: string; claims?: string[] };

export type ChapterContent = { meta: ChapterMeta; Body: ComponentType };
export type SectionContent = { meta: SectionMeta; Body: ComponentType };

type MdxModule = { default: ComponentType; meta?: unknown };

const VISUALS: VisualKey[] = ["route", "trend", "peaks", "cu"];

function fail(file: string, problem: string): never {
  throw new Error(`content/${file}: ${problem}`);
}

function parseClaims(raw: Record<string, unknown>, file: string): string[] | undefined {
  if (raw.claims === undefined) return undefined;
  if (!Array.isArray(raw.claims) || raw.claims.some((c) => typeof c !== "string")) {
    fail(file, "meta.claims must be a list of strings.");
  }
  return raw.claims as string[];
}

function parseSectionMeta(raw: unknown, file: string): SectionMeta {
  if (typeof raw !== "object" || raw === null) fail(file, "missing `export const meta = { ... }`.");
  const m = raw as Record<string, unknown>;
  if (typeof m.title !== "string" || m.title === "") fail(file, "meta.title must be a non-empty string.");
  return { title: m.title as string, claims: parseClaims(m, file) };
}

function parseChapterMeta(raw: unknown, file: string): ChapterMeta {
  const base = parseSectionMeta(raw, file);
  const m = raw as Record<string, unknown>;
  if (typeof m.id !== "string" || m.id === "") fail(file, "meta.id must be a non-empty string.");
  if (typeof m.order !== "number") fail(file, "meta.order must be a number.");
  if (m.visual !== undefined && !VISUALS.includes(m.visual as VisualKey)) {
    fail(file, `meta.visual must be one of: ${VISUALS.join(", ")}.`);
  }
  if (m.layout !== undefined && m.layout !== "split" && m.layout !== "full") {
    fail(file, 'meta.layout must be "split" or "full".');
  }
  if (m.align !== undefined && m.align !== "center" && m.align !== "start") {
    fail(file, 'meta.align must be "center" or "start".');
  }
  for (const flag of ["autoplay", "scrub"] as const) {
    if (m[flag] !== undefined && typeof m[flag] !== "boolean") fail(file, `meta.${flag} must be true or false.`);
  }
  return { ...base, ...(m as Omit<ChapterMeta, "title" | "claims">) } as ChapterMeta;
}

function section(mod: MdxModule, file: string, facts: Facts): SectionContent {
  const meta = parseSectionMeta(mod.meta, file);
  checkClaims(meta.title, meta.claims ?? [], facts);
  return { meta, Body: mod.default };
}

const CHAPTER_FILES: [string, MdxModule][] = [
  ["chapters/journey.mdx", journey as MdxModule],
  ["chapters/trend.mdx", trend as MdxModule],
  ["chapters/low.mdx", low as MdxModule],
  ["chapters/map.mdx", map as MdxModule],
];

/** The chapters in reading order. Fails the build on bad meta, duplicate ids or orders, or a claim the data does not support. */
export function loadChapters(facts: Facts): ChapterContent[] {
  const chapters = CHAPTER_FILES.map(([file, mod]) => {
    const meta = parseChapterMeta(mod.meta, file);
    checkClaims(meta.title, meta.claims ?? [], facts);
    return { meta, Body: mod.default };
  });
  for (const key of ["id", "order"] as const) {
    const seen = new Set<unknown>();
    for (const c of chapters) {
      if (seen.has(c.meta[key])) throw new Error(`Two chapters share ${key} "${c.meta[key]}".`);
      seen.add(c.meta[key]);
    }
  }
  return chapters.sort((a, b) => a.meta.order - b.meta.order);
}

export function loadHero(facts: Facts): SectionContent {
  return section(hero as MdxModule, "hero.mdx", facts);
}

export function loadAbout(facts: Facts): SectionContent {
  return section(about as MdxModule, "about.mdx", facts);
}
