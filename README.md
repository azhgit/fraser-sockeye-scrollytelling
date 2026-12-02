# Wild Swings: Fraser Sockeye, 1950–2024

A scroll-driven look at 75 years of Fraser River sockeye salmon counts, built from public data.

An independent project. It is not affiliated with the [Pacific Salmon Foundation](https://psf.ca/).

By [Andrew Huang](https://azhgit.github.io/).

![The first screen: a salmon above the headline "Wild swings, and recent lows"](docs/images/hero.png)

## What it shows

The page is one long scroll in six parts:

1. **A salmon** swims into the first screen. The headline is the finding: the counts swing wildly, and recent years are low.
2. **The route.** A line is drawn up a winding river as you scroll, and a salmon swims along it.
3. **Year by year.** A line chart of the yearly count, drawn as the chapter scrolls past.
4. **Smaller peaks, a deeper low.** Counts peak every four years (2010, 2014, 2018, 2022), and each peak is smaller than the one before. 2019 and 2020 are the two lowest years in the series.
5. **Where it happened.** A map with one circle per conservation unit (CU), showing how its last four years compare with its 1990–2020 average. Click a circle to see that unit's history.
6. **About the data.** What the numbers are, and what they are not.

|  |  |
|---|---|
| ![Line chart of yearly counts, 1950 to 2024](docs/images/trend.png) | ![Bars for 2010 to 2024, with the four-year peaks in orange](docs/images/peaks.png) |

![Map of conservation units. Circles are sized by monitored streams and colored by how the last four years compare with the long-term average](docs/images/map.png)

## Technology

This table shows where each part of the stack is in the code.

| Technology | Where it is |
|---|---|
| React, Next.js, TypeScript, Tailwind CSS | App Router, Server and Client Components. Design tokens are in [`src/app/globals.css`](src/app/globals.css). |
| GSAP, ScrollTrigger, Lenis | [`src/components/SmoothScroll.tsx`](src/components/SmoothScroll.tsx) runs Lenis on the GSAP ticker. [`src/hooks/useScrollTimeline.ts`](src/hooks/useScrollTimeline.ts) skips animation for reduced motion. [`src/components/ChapterShell.tsx`](src/components/ChapterShell.tsx) pins a chapter and writes its progress to a CSS variable. [`src/components/RouteMap.tsx`](src/components/RouteMap.tsx) and [`src/components/CountUp.tsx`](src/components/CountUp.tsx) use ScrollTrigger directly. |
| D3 and SVG | [`src/components/TrendChart.tsx`](src/components/TrendChart.tsx) and [`src/components/cu/CuSeriesChart.tsx`](src/components/cu/CuSeriesChart.tsx) are custom charts. The salmon is exact SVG geometry ([`Salmon.tsx`](src/components/Salmon.tsx)). The route curve is computed with D3 ([`src/lib/route.ts`](src/lib/route.ts)). |
| Mapbox GL JS and React Map GL | [`src/components/cu/CuMap.tsx`](src/components/cu/CuMap.tsx). The map is downloaded only when you scroll near it ([`CuMapLoader.tsx`](src/components/cu/CuMapLoader.tsx)), because the library is about 500 KB compressed. |
| Headless CMS and content modelling | Copy lives in [`content/`](content) as MDX with typed metadata, and is loaded by [`src/lib/content.ts`](src/lib/content.ts). A CMS such as Strapi would replace the loader and leave the components alone. |
| Structured data and data pipelines | Node and TypeScript scripts in [`scripts/`](scripts) turn a 300 MB CSV into three small files. |
| Accessibility and performance | Reduced-motion support, a table version of every data chart, a keyboard-operable list that does everything the map does, and an automated axe scan. Fonts and the map were measured and trimmed. See [`docs/decisions.md`](docs/decisions.md). |
| Testing, version control, documentation, CI | Vitest unit tests, Playwright browser tests, a GitHub Actions workflow ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), and a written record of every decision. |

## Data and credits

| What | Source | Licence |
|---|---|---|
| Spawner survey counts | Pacific Salmon Foundation, *Cleaned spawner survey data*, Zenodo, [doi:10.5281/zenodo.19959144](https://doi.org/10.5281/zenodo.19959144). This is a cleaned copy of the Fisheries and Oceans Canada NuSEDS database, with each stream matched to a conservation unit. | CC BY 4.0 |
| Conservation unit outlines | Fisheries and Oceans Canada, Pacific Salmon Conservation Units, [lake type](https://open.canada.ca/data/en/dataset/39aa4ce0-7185-448a-be87-9b69a87854a4) and [river type](https://open.canada.ca/data/en/dataset/6c8bc9b9-5f99-48fc-bd28-3c0af2ec379e) sockeye. | Open Government Licence - Canada |
| Basemap | © Mapbox © OpenStreetMap contributors | Mapbox terms |
| Fonts | Bricolage Grotesque and Source Serif 4, from Google Fonts | SIL Open Font License |

**What was done to the data.** Only Fraser sockeye are used. A stream counts only if it has data in at least 70% of the years since 1950, because the number of surveyed streams grew from a few dozen to about 250 over the decades, and adding them all up would measure survey effort, not fish. The count for a stream and year is the largest estimate reported (the `MAX_ESTIMATE` field). A year with no data is left out. It is never treated as zero.

**What the numbers are not.** They are the sum of 58 monitored streams, not the total Fraser sockeye population. A conservation unit's circle often rests on a single stream (15 of 23 do), so it describes that stream, not the whole unit. The page says so next to the map.

Details of every data decision are in [`docs/data-findings.md`](docs/data-findings.md) and [`docs/decisions.md`](docs/decisions.md).

## How this was built

### Decisions made by Andrew Huang

Each of these was either set by him in [`docs/plan.md`](docs/plan.md) or put to him as a question with a recommendation, and he chose. They are recorded, with the reasons, in [`docs/decisions.md`](docs/decisions.md).

- **The subject and the scope:** a one-page scrolling story about Fraser sockeye, with a map as the one stretch goal. Recharts, Lottie and a real CMS were left out.
- **How to handle the data:** the 70% coverage rule above, over two alternatives.
- **The message:** "Wild swings, and recent lows". The data does not support "steady decline", so the page does not say it.
- **The look:** a dark, underwater feel with one accent color.
- **The map:** one circle per conservation unit, colored in three classes rather than on a continuous scale, built with Mapbox GL JS and React Map GL.
- **The testing scope:** unit tests for the data logic, browser tests for the page, and CI.
- **The language and licence:** English only, and MIT for the code.

### Problems found along the way

Some of the work was finding things that were wrong:

- A first version of the per-unit numbers treated a year with no data as zero, which made a unit with no recent data look like it had collapsed. It now leaves the year out.
- Reading an empty coordinate as a number gives `0`, which would put a stream in the Gulf of Guinea. A test found this.
- A map inside a pinned element did not resize with the window. The cause was found and fixed.
- On a slow connection the headline wrapped to three lines, then jumped to two when its font arrived. The stand-in font was measured and corrected.

### How correctness was checked

- **Unit tests** cover the data logic: parsing, the coverage rule, the per-unit summaries, the join to the map outlines, and the facts the copy uses.
- **Page text is checked at build time.** Chapters list the claims they make, such as "each peak is smaller than the last". If the data stops supporting a claim, the build fails.
- **The figures were recomputed independently** straight from the raw CSV, and cross-checked: the yearly totals of all units add up to the national total in every year.
- **Browser tests** check the pinning, reduced motion, chart values, keyboard use, and that the map is not downloaded until needed. An axe scan checks for accessibility problems.
- **Tests were tested.** Features were broken on purpose to confirm a test fails. This found a test that could never fail, and it was fixed.

## Run it locally

You need Node.js 20.9 or newer.

```bash
git clone <this repository>
cd <this repository>
npm install
npm run dev
```

Open <http://localhost:3000>.

The map needs a free [Mapbox](https://www.mapbox.com/) public token. Create a file named `.env.local` in the project root:

```
NEXT_PUBLIC_MAPBOX_TOKEN=pk.your-public-token
```

Without a token the page still works. The map area says it is not set up, and the list below it does the same job.

### Rebuilding the data (optional)

The three small data files in `public/data/` are already in the repository. To rebuild them, download the 300 MB source file first. The `-C -` makes the download resume if the server times out, which Zenodo sometimes does.

```bash
mkdir -p data/raw
curl -L --retry 20 --retry-delay 10 --retry-all-errors -C - -fS -o data/raw/nuseds.csv \
  "https://zenodo.org/records/19959144/files/2_nuseds_cuid_streamid_2026-02-20.csv?download=1"

npm run build:data        # yearly totals            -> public/data/fraser-sockeye.json
npm run build:cu          # unit outlines (network)  -> public/data/cu.geojson
npm run build:cu-series   # per-unit numbers         -> public/data/cu-series.json
```

`data/raw/` is ignored by git.

## Tests

```bash
npm run lint
npm test              # unit tests (Vitest)
npm run test:e2e      # browser tests (Playwright): builds the site and starts it on port 3100
```

The browser tests use the Chrome you have installed. The map tests need the Mapbox token and are skipped without one. In CI there is no token, so those tests are skipped and a test of the "map is not set up" message runs instead.

## Project structure

```
content/            the words, as MDX with typed metadata
docs/               plan, data findings, and a record of every decision
e2e/                Playwright browser tests
public/data/        the three small data files the page reads
scripts/            Node and TypeScript data pipeline, with unit tests
src/app/            the page, layout, and design tokens
src/components/     charts, the route, the hero, and the map (src/components/cu/)
src/hooks/          scroll animation hook
src/lib/            data access, facts for the copy, content loader
```

## Known limitations

- The numbers describe monitored streams, not populations. Many conservation unit circles rest on one stream.
- Four of the 28 conservation units in the survey data have no outline in the Fisheries and Oceans Canada boundary data. Two of them (Fraser-Early Summer and Adams-Early Summer) have enough data and are on the map as circles without an outline. The other two have too little data to be on the map.
- Circles near the mouth of the Fraser overlap. Zoom in to separate them.
- Accessibility has been checked with an automated scanner, with keyboard use, and in tests. It has not been checked with a screen reader or on real touch devices.
- The performance numbers come from simulated slow connections in Chrome, not from real devices.

## Licence

The code is under the [MIT licence](LICENSE). The data and map outlines have their own licences, listed above.
