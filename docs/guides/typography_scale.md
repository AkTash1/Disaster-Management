# UI Typography Audit & Canonical Scale

This guide documents the typography audit across the global shell (`app/static/index.html`, `app/static/css/app.css`), the reference baseline (`app/static/js/views/OverviewView.js`), and the three Intelligence Suite dashboards (`HazardMonitoringView.js`, `SocialMediaIntelligenceView.js`, `MultimodalEventView.js`), and defines the canonical 10-role typography scale enforced across those three views.

---

## 1. Overview & Global Configuration Audit

### 1.1 Global Shell (`app/static/index.html` & `app/static/css/app.css`)
- **Loaded Typefaces (`index.html` line 12)**:
  - `Plus Jakarta Sans` — weights `400, 500, 600, 700` (note: weight `800` used by `font-extrabold` / `h1` is browser-synthesized or falls back to `700`).
  - `IBM Plex Mono` — weights `400, 500, 600`.
- **Tailwind Font Mapping (`index.html` lines 37–40 & `app.css` lines 83–92)**:
  - Both `fontFamily.sans` and `fontFamily.mono` in `window.tailwind.config` resolve to `"Plus Jakarta Sans", system-ui, -apple-system, Segoe UI, sans-serif`.
  - `.font-mono` in `app.css` sets `font-family: var(--font-sans); font-variant-numeric: tabular-nums; letter-spacing: normal;`, whereas `code, kbd, samp, pre` set `font-family: var(--font-mono)` (`IBM Plex Mono`). Consequently, `font-mono` on `<div>`/`<span>` does **not** render monospace, and `font-mono` on `<pre>` actively **overrides** `IBM Plex Mono` back to `Plus Jakarta Sans`.
- **Semantic Color Tokens (`index.html` lines 43–64 & `app.css` lines 9–17)**:
  - Neutrals: `text-ink` (`#0F172A`), `text-ink2` (`#334155`), `text-muted` (`#64748B`), `text-faint` (`#94A3B8`), `text-white` (`#FFFFFF`, preferred over `text-surface`).
  - Semantic: `text-accent` (`#0284C7`), `text-crit` (`#DC2626`), `text-high` (`#EA580C`), `text-warn` (`#D97706`), `text-ok` (`#059669`), `text-info` (`#4F46E5`). Because `text-warn`, `text-ok`, `text-accent`, and `text-crit` fall below 4.5:1 WCAG AA contrast on light `bg-*-50` / `bg-*-soft` fills, dark `*-800`/`*-700` text utilities are used on light tinted backgrounds.
- **Base & Heading Rules (`app.css` lines 22–81)**:
  - `html, body`: `14px`, `line-height: 1.5`, `font-variant-numeric: tabular-nums`, `color: #0F172A`.
  - `h1`: `24px !important`, `800 !important`, `1.25 !important`, `-0.025em !important`, `#0F172A !important`.
  - `h2`: `18px`, `700`, `1.3`, `-0.018em`; `h3, h4`: `700`, `-0.01em` (without `tracking-normal`, negative letter-spacing leaks onto `<h2>`/`<h3>` card titles).
  - `.panel-title`: `15.5px !important`, `700 !important`, `1.35 !important`, `-0.015em !important`, `#0F172A !important`.
  - `.panel-title + p`: `13.5px !important`, `400 !important`, `1.5 !important`, `#64748B !important`. Note that `h1 + p` does **not** match page subtitles when `<h1>` is wrapped inside a badge flex row, so the subtitle `<p>` relies on its explicit Tailwind classes (`text-sm font-normal leading-normal text-muted`).

### 1.2 Reference Baseline (`OverviewView.js` & Shared Components)
- **`OverviewView.js`**: Contains **zero** sub-`12px` arbitrary font sizes (`text-xs` = `12px` is the floor) and **zero** `font-mono` usages (`tabular-nums` is used consistently for numbers and timestamps). Establishes clear hierarchy across `h1` (`text-2xl font-extrabold`), `h2.panel-title` (`15.5px`), tables (`text-xs`), and buttons (`text-xs font-semibold`).
- **`KpiCard.js` & `Badges.js` Exclusion Note**: Both are immutable shared baseline components left untouched. `KpiCard.js` defines the visual KPI benchmark (`text-[13px] font-semibold text-ink2` title and `text-[28px] leading-none font-extrabold text-ink tracking-tight tabular-nums` value), while its internal `text-[11.5px]`/`text-[11px]` delta row is excluded from the 3-dashboard `>= 12px` rule. `Badges.js` sets `text-[12px] font-semibold leading-tight` with WCAG-AA dark text on tinted fills.

---

## 2. Dashboard Audit Summary

1. **`app/static/js/views/HazardMonitoringView.js`**
   - **Sub-12px micro-text**: 7 `text-[11px]` instances (`LineageBadge`, station `<label>`, 4 telemetry readout labels, decision log status pill), Leaflet tooltip `font-size:11px`, and 6 Chart.js `size: 11` settings.
   - **KPI & heading drift**: Custom KPI cards used `text-2xl` (`24px`) and `text-xs text-muted` titles instead of `28px` + `13px text-ink2`; `<h3>` (`Rainfall vs. River Stage`) and Role control card titles dropped to `text-xs font-semibold` (`12px`), while Citizen headers used `text-xs font-bold uppercase tracking-wider`.
   - **Weights & contrast**: Header read-only badge, map toggle buttons, and `<select>` controls used `font-medium` instead of `font-semibold`; predictive gauge `%` used inline `style={{ color: gauge.color }}` (`#EA580C`/`#D97706` fail 4.5:1 on `#F8FAFC`); citizen helplines (`1070`/`112`) used `text-base` (`16px`) instead of `text-sm font-bold text-crit tabular-nums`.

2. **`app/static/js/views/SocialMediaIntelligenceView.js`**
   - **Sub-12px clutter**: 20 arbitrary `text-[...]` instances — `text-[10px]` (2 lines in the fixed-height `h-40` 12h burst bar chart), `text-[10.5px]` (`Do not dispatch` pill), and 17 `text-[11px]` instances; Leaflet `24px` circle beacon used `font-family:var(--font-mono);font-size:10px;font-weight:800` (unsupported `800` weight).
   - **KPI & heading inversion**: Custom KPI cards used `text-2xl` (`24px`) and mixed title colors (`text-muted`, `text-crit`, `text-warn`); Selected Post Inspector title (`text-base`, `16px`) exceeded `.panel-title` (`15.5px`), whereas Citizen advisory titles dropped to `text-xs` (`12px`).
   - **Body, tokens & `font-mono`**: Feed body used `text-sm` (`14px`) while Post Inspector text shrank to `text-xs` (`12px`); dark buttons used `text-surface` instead of `text-white`; `font-mono` (9 occurrences) was mixed with `tabular-nums` (13 occurrences). Light tinted badges (`text-amber-800`, `text-blue-800`, `text-purple-800`, `text-purple-700`) already satisfied WCAG AA.

3. **`app/static/js/views/MultimodalEventView.js`**
   - **Sub-12px micro-text**: 13 arbitrary `text-[...]` instances — `text-[10px]` (timeline window pill) and 12 `text-[11px]` instances; Leaflet popups used `font-size:11px`, SOS `52x18` `divIcon` used `font-size:9px`, and fixed `152x52` SVG causal graph nodes used `fontSize="9.5"`/`"11.5"`.
   - **KPI fallback & heading inconsistency**: `KpiCard` fallback JSX used `text-xs text-muted` and `text-2xl`; Citizen card titles (`text-base`, `16px`) exceeded `.panel-title` (`15.5px`), while action titles dropped to `text-xs` (`12px`) and subheadings mixed `tracking-wide uppercase` with plain `text-xs`.
   - **Body, `<pre>` override & dark buttons**: Primary narrative used `text-sm` (`14px`) while Citizen copy, evidence bullets, and timeline details dropped to `text-xs` (`12px`); SITREP `<pre>` included `font-mono` (overriding `IBM Plex Mono` with `Plus Jakarta Sans`); dark buttons/pills used `text-surface` instead of `text-white`. `LINEAGE_META` (`*-800`/`*-700` on `bg-*-50`) preserved WCAG AA.

---

## 3. Canonical Typography Scale (10 UI Roles)

All standard UI text uses `Plus Jakarta Sans` (`font-sans`, with `IBM Plex Mono` on `<pre>` code/SITREP blocks without `font-mono`) and **never drops below `12px` (`text-xs`)** in HTML/JSX, Chart.js labels, or Leaflet popups/tooltips.

| # | UI Role | Font Family | Size | Weight | Line-Height | Letter-Spacing | Text Color | Exact Tailwind / CSS Classes |
|---|---|---|---|---|---|---|---|---|
| 1 | **Page title** (`<h1>` + page subtitle `<p>`) | `Plus Jakarta Sans` | `24px` (`14px` subtitle) | `800` (`400` subtitle) | `1.25` (`1.5` subtitle) | `-0.025em` (`0em` subtitle) | `text-ink` (`text-muted` subtitle) | Title: `text-2xl font-extrabold leading-tight tracking-tight text-ink`<br>Subtitle: `text-sm font-normal leading-normal text-muted` |
| 2 | **Section headings** (Top-level panel `<h2>`) | `Plus Jakarta Sans` | `15.5px` (`13.5px` subtitle) | `700` (`400` subtitle) | `1.35` (`1.5` subtitle) | `-0.015em` (`0em` subtitle) | `text-ink` (`text-muted` subtitle) | Heading: `panel-title`<br>Sibling `<p>`: `text-xs text-muted` (styled by `.panel-title + p`) |
| 3 | **Subheadings** (Sub-section `<h3>` / group kickers) | `Plus Jakarta Sans` | `14px` (`12px` overline kicker) | `600` | `1.375` | `-0.01em` (`+0.025em` overline) | `text-ink` (`text-muted` / semantic on overlines) | Named subheading: `text-sm font-semibold leading-snug tracking-tight text-ink`<br>Uppercase overline kicker: `text-xs font-semibold leading-snug tracking-wide uppercase text-muted` (or semantic `text-ok` / `text-amber-800` / `text-crit` / `text-accent`) |
| 4 | **Card titles** (Nested item/alert/evidence/inspector headers) | `Plus Jakarta Sans` | `14px` | `700` | `1.375` | `0em` | `text-ink` | `text-sm font-bold leading-snug tracking-normal text-ink` |
| 5 | **Body / content** (Primary narratives/posts/claims vs. compact card bullets; `<pre>` code) | `Plus Jakarta Sans` (`IBM Plex Mono` for `<pre>`) | `14px` primary / `12px` compact | `400` | `1.625` | `0em` | `text-ink` primary / `text-ink2` secondary | Primary prose/post/translation/claim: `text-sm font-normal leading-relaxed text-ink`<br>Compact card body/bullets/evidence: `text-xs font-normal leading-relaxed text-ink2`<br>Code/SITREP `<pre>`: `text-xs leading-relaxed text-ink` (omit `font-mono` so `app.css` applies `IBM Plex Mono`) |
| 6 | **Captions / meta labels** (Timestamps, `<label>`, `<dt>`, legends, helper text) | `Plus Jakarta Sans` | `12px` | `400` meta / `500` label | `1.5` | `0em` | `text-muted` (`text-ink2` form labels) | Meta/timestamp/caption: `text-xs font-normal leading-normal text-muted` (`+ tabular-nums` on numbers/times/coords)<br>Form `<label>` / `<dt>` key: `text-xs font-medium leading-normal text-ink2` (or `text-muted`) |
| 7 | **Badges / pills** (Lineage, severity, status, urgency, counts, tags) | `Plus Jakarta Sans` | `12px` | `600` | `1.25` | `0em` | WCAG-AA tinted `*-800`/`*-700` or semantic (`text-ok`, `text-crit`, `text-amber-800`, `text-accent`, `text-ink2`, `text-muted`, `text-white`) | `text-xs font-semibold leading-tight` (`+ tabular-nums` for numeric counts; `text-white` on solid dark/semantic pills; preserve `*-800`/`*-700` on light `bg-*-50` pills) |
| 8 | **KPI numbers** (Top-level KPI cards, gauges & inline callouts) | `Plus Jakarta Sans` | `28px` primary / `18px` gauge / `14px` inline | `800` primary / `700` secondary | `1.0` primary / `1.25` secondary | `-0.025em` (`0em` inline) | `text-ink` (or WCAG-AA status emphasis) | Primary KPI card: title `text-[13px] font-semibold leading-snug text-ink2`, value `text-[28px] font-extrabold leading-none tracking-tight tabular-nums text-ink` (or `text-crit`), delta/sub `text-xs font-medium text-muted`<br>Secondary gauge (`%`): `text-lg font-bold leading-tight tracking-tight tabular-nums` (`text-crit` / `text-orange-700` / `text-amber-800`)<br>Compact 4-up readouts / inline helpline numbers (`1070`/`112`): `text-sm font-bold tabular-nums` |
| 9 | **Table text** (`<table>` headers, rows & `<dl>` rows) | `Plus Jakarta Sans` | `12px` | `600` (`th` & primary `td`) / `500` (secondary `td`) / `400` (meta `td`) | `1.5` | `0em` | `text-muted` (`th`/meta), `text-ink` (primary), `text-ink2` (secondary) | Wrapper: `text-xs leading-normal`<br>`th`: `font-semibold text-muted`<br>Primary `td`: `font-semibold text-ink`<br>Secondary `td`: `font-medium text-ink2`<br>Numeric/time `td`: `text-muted tabular-nums` |
| 10 | **Buttons** (Primary CTAs, secondary, tabs, toggles, links, `<select>`) | `Plus Jakarta Sans` | `12px` | `600` | `1.25` | `0em` | `text-white` (primary), `text-ink` / `text-ink2` (secondary/tabs), `text-accent` (links), `text-muted` (disabled) | `text-xs font-semibold leading-tight` (`+ text-white` on `bg-accent` / `bg-crit` / `bg-ok` / `bg-ink`) |

### 3.1 Auto-Sizing vs. Fixed-Dimension Embedded Visualization Rules
- **Auto-sizing charts & Leaflet popups/tooltips (`>= 12px`)**:
  - **Chart.js** (`HazardMonitoringView.js`): Use `size: 12` across legend (`weight: "600"`), axis titles (`weight: "600"`), and ticks (`weight: "400"`) with `Plus Jakarta Sans`.
  - **Leaflet tooltips/popups** (`HazardMonitoringView.js`, `MultimodalEventView.js`): Use `font-size:12px;line-height:1.4;font-family:var(--font-sans);`.
- **Fixed-dimension visualizations (preserve container fit without clipping/overflow)**:
  - **SVG Causal Graph `<text>`** (`MultimodalEventView.js` inside fixed `152x52` `<rect>`): Keep `fontSize="9.5" fontWeight="600"` (`node.type`) and `fontSize="11.5" fontWeight="700"` (`node.label`) with `fontFamily="var(--font-sans)"`.
  - **Leaflet SOS `divIcon` pin** (`MultimodalEventView.js` inside fixed `52x18` badge): Keep `font-size:9px;font-weight:700;font-family:var(--font-sans);`.
  - **Leaflet Cluster Beacon `divIcon`** (`SocialMediaIntelligenceView.js` inside fixed `24px`/`28px` circle): Keep `font-size:10px` with `font-family:var(--font-sans);font-weight:700;`.
  - **12-Hour Signal Velocity Mini Bar Chart** (`SocialMediaIntelligenceView.js` inside fixed `h-40` `grid-cols-12` bars): Keep `text-[10px] tabular-nums` for bar totals and hour ticks.

---

## 4. Token & Usage Guardrails

1. **`>= 12px` Standard UI Minimum**: Never introduce `text-[10px]`, `text-[10.5px]`, or `text-[11px]` on standard UI text, badges, captions, labels, Chart.js labels, or Leaflet tooltips/popups. Exceptions apply strictly to the fixed-dimension embedded visualizations in Section 3.1.
2. **WCAG-AA Contrast on Tinted Surfaces**: Preserve dark `*-800` / `*-700` text utilities (e.g., `text-amber-800`, `text-orange-700`, `text-blue-800`, `text-purple-800`) on light `bg-*-50` / `bg-warn-soft` tinted fills and gauges; never downgrade them to low-contrast `text-warn`, `text-ok`, or `text-accent`.
3. **`tabular-nums` vs. `font-mono` / `<pre>`**: Because `app.css` maps `.font-mono` to `Plus Jakarta Sans`, use `tabular-nums` for numeric values, IDs, coordinates, and timestamps on standard elements, and **omit** `font-mono` from `<pre>` blocks so `app.css`'s `IBM Plex Mono` rule applies cleanly.
4. **`.panel-title` & `tracking-normal` Rules**: Use `.panel-title` exclusively for top-level panel `<h2>` headings (`15.5px`) with sibling `<p className="text-xs text-muted">` (styled to `13.5px` by `.panel-title + p`). Always add `tracking-normal` to `text-sm font-bold` card titles when rendered via `<h2>`/`<h3>` so `app.css`'s negative heading tracking does not leak.
5. **Solid Dark / Accent Button Contrast**: Always use `text-white` (never `text-surface`) on solid dark or semantic backgrounds (`bg-ink`, `bg-accent`, `bg-crit`, `bg-ok`, `bg-warn`).
