# ESSAI Churn Dashboard — Design System

A design system for the **ESSAI Churn Prediction Dashboard**, a B2B internal analytics product used by marketing & retention teams at a telecom operator to identify at-risk customers, understand churn drivers, and trigger targeted retention actions.

This is a **greenfield** system — there is no existing codebase, Figma file, or brand kit attached. Everything in here is derived from the written product brief (5 pages, mock data spec, palette, type direction). Treat it as v0: opinionated enough to ship a coherent prototype, but every choice is open to challenge.

> **Brand note.** "ESSAI" is used in the brief as the operator name. The primary color (`#00468C`) anchors the brand. Logo, wordmark, and any real iconography were not provided — placeholders are used and clearly marked.

---

## What's in this folder

| File / Folder | What it is |
|---|---|
| `README.md` | You are here. Brand context, content & visual fundamentals, iconography. |
| `colors_and_type.css` | Single source of truth for color, type, spacing, radii, shadow, motion tokens (light + dark). |
| `fonts/` | Webfont references (currently CDN — see substitution flag below). |
| `assets/` | Logos (placeholder), background motifs, illustrations. |
| `preview/` | Design-system preview cards (Type, Colors, Spacing, Components, Brand). |
| `ui_kits/churn-dashboard/` | Pixel-level recreation of the 5 dashboard pages with reusable JSX components. |

UI kits index:

- `ui_kits/churn-dashboard/index.html` — interactive click-thru across **Overview → At-risk customers → Customer profile → Cohort analysis → Model insights**.

---

## Product context

- **Audience.** Marketing & retention ops in a French-speaking telecom. Mixed technical literacy: the marketer reads KPIs, the data analyst reads SHAP, both share the same screen.
- **Job-to-be-done.** "Show me who's about to churn this month, why, and what to do about it — fast."
- **Data shape.** 89 133 customers, 115 predictive variables. A stacking ensemble (LightGBM + XGBoost + GBM + RF, meta-LR) outputs `churnProbability ∈ [0, 1]`. Decision threshold = **0.36** (recall-tuned). ROC-AUC 0.7024, F1 0.696.
- **Pages (5).** Overview, At-risk customers (list + filters), Customer profile (drill-down + SHAP), Cohort analysis (heatmap + funnel), Model insights (importance + ROC + confusion).
- **Tech stack target.** TypeScript + React, TailwindCSS, shadcn/ui, Recharts.
- **Density.** Data-dense but breathable. No horizontal scroll. Desktop-first (1280+ priority, graceful at 1024).

### Sources provided

- Written product brief only (pasted prompt). No Figma, no codebase, no slide deck, no logo file.
- All visual decisions below are **inferred + invented** to fit the brief. Flag in the Caveats section at end.

---

## Content fundamentals

### Language & voice

- **Language: French (fr-FR)** for all UI copy. The product is for French marketing teams. Numbers use French formatting: `89 133` (non-breaking space), `49,56 %`, `1 250 €`. The percent sign has a space before it. The euro symbol comes after the number with a space.
- **Voice: precise, professional, neutral.** Think internal-tool dashboard, not consumer marketing. No exclamation marks, no emoji, no "Bravo !".
- **Address: implicit / no pronoun.** Action labels are infinitive verbs: *"Voir le profil"*, *"Déclencher campagne"*, *"Exporter CSV"*. We don't say *"vous"* or *"tu"* in CTAs.
- **Tone is observational, not alarmist.** A red badge says *"Risque élevé"*, not *"DANGER"*. The system reports; the human decides.
- **Casing.**
  - Page titles: sentence case — *"Clients à risque"*, not *"CLIENTS À RISQUE"* and not Title Case.
  - Buttons: sentence case — *"Voir le profil"*.
  - Captions / table headers / KPI labels: **UPPERCASE with letter-spacing** — *"CLIENTS ACTIFS"*, *"TAUX DE CHURN"*. This is the only place we caps.
- **No emoji. No unicode glyphs as icons** (no `→`, no `▲`). Use real icons (Lucide).
- **Numbers are first-class.** Tabular numerals everywhere a number lives in a table or KPI. Always specify a unit (€, %, j, mois). Always show a delta with a sign and color when comparing periods (`+2,4 %` green, `−1,1 %` red).

### Copy patterns (with concrete examples)

| Surface | Pattern | Example |
|---|---|---|
| KPI label | UPPERCASE, short, no verb | *"REVENU MENSUEL À RISQUE"* |
| KPI value | Number + unit, tabular | *"1 247 €"* |
| KPI delta | Sign + value + period | *"+2,4 % vs mois dernier"* |
| Section title | Sentence case, ~3–6 words | *"Distribution des risques"* |
| Empty state | Neutral, single sentence | *"Aucun client ne correspond à ces filtres."* |
| Risk reason chip | Noun phrase, ≤ 3 words | *"Équipement vieux"*, *"Usage en baisse"* |
| Primary CTA | Verb, infinitive, ≤ 3 words | *"Déclencher campagne"* |
| Tooltip | One sentence, ends with period | *"Probabilité prédite par le modèle au seuil de 0,36."* |
| Toast / confirmation | Past tense, neutral | *"Campagne déclenchée pour 24 clients."* |

### Numbers, units & dates

- Thousands separator: thin / non-breaking space — `89 133`.
- Decimal separator: comma — `0,36`, `49,56 %`.
- Currency: `€` after, with a space — `1 247 €`.
- Duration in days: `j` suffix, no space — `412 j` (équipement).
- Dates: `9 mai 2026` long form, `09/05/2026` for tables.
- Probabilities: 2 decimal places — `0,76`. Never `76 %` for a model probability (that risks confusion with %-formatted fields).

---

## Visual foundations

### Palette philosophy

Two color families do almost all the work:

1. **Slate neutrals** (`--slate-50`…`--slate-950`) — every surface, border, and most text. The dashboard reads as a calm, near-monochrome canvas.
2. **ESSAI blue** (`--essai-blue-700` primary, `--essai-blue-500` accent) — only for brand moments: the active nav item, the primary button, the focus ring, the line in a hero chart.

A **risk ramp** (red / amber / emerald) is reserved for *one* meaning: churn risk. We never use red for "delete", emerald for "success of an arbitrary action", etc. Risk-color = risk, full stop. This keeps the dashboard scannable.

Background hierarchy:

- `--bg-app` (`#F8FAFC`) — page background.
- `--bg-surface` (`#FFFFFF`) — every card, panel, table, modal.
- `--bg-subtle` / `--bg-muted` — table headers, hover rows, code blocks.

Dark mode uses navy-tinted slates (`#0B1220` app, `#111B2E` surface) — never pure black. Brand blue lifts to `--essai-blue-500` so it stays legible.

### Typography

- **Inter** (variable, 400/500/600/700) for the entire UI. *Substitution flag below.*
- **JetBrains Mono** (400/500/600) for tabular IDs, code, raw probability values like `0.7624`. *Substitution flag below.*
- Scale per the brief: 14 body, 24 section title, 32 hero. Captions at 12 with `0.04em` tracking + uppercase.
- Tabular numerals (`font-variant-numeric: tabular-nums`) on every KPI, table cell, and chart axis label that contains a number. Aligning columns of numbers cleanly is non-negotiable for a data product.

### Backgrounds, imagery, gradients

- **No full-bleed photography. No gradients on app surfaces.** Backgrounds are flat slate.
- A single subtle gradient is allowed on the auth screen (a 6° brand-blue radial in the corner). Inside the app: never.
- No textures, no grain, no hand-drawn illustrations. The illustrations we do have (empty states) are **flat geometric SVGs** in slate + a single accent.
- Images of customers do not exist (B2B internal tool, privacy). Where avatars appear (the user profile in the header), they're monogram circles.

### Corner radii

| Token | Used for |
|---|---|
| `--radius-md` 8px | Inputs, buttons, badges, table rows on hover |
| `--radius-lg` 12px | Smaller cards, dropdowns, popovers |
| `--radius-xl` 16px | **Default for cards & panels** — matches `rounded-xl` from brief |
| `--radius-2xl` 20px | Modals, the gauge frame |
| `--radius-pill` 999px | Filter chips, score badges |

### Shadows & elevation

A 4-step ladder, all near-vertical, no colored shadows:

- `--shadow-xs` — table row on hover, sticky header.
- `--shadow-sm` — **default for cards**. Just enough lift to read against the app background.
- `--shadow-md` — dropdowns, hovered cards, focus on a draggable.
- `--shadow-lg` — modals, the customer-profile drawer.
- `--shadow-popover` — tooltips, command palette.

Cards do **not** combine border + shadow. Light mode uses `shadow-sm` and no border. Dark mode uses a 1px hairline border and no shadow (shadows disappear on dark surfaces). The token `--border-1` switches automatically.

### Borders

- `1px` everywhere. `1.5px` only for an active selected row in the at-risk table.
- Never colored borders for emphasis (no red border on an error input — use a red-tinted background and a red icon instead).

### Hover, press, focus, disabled

- **Hover, surfaces**: background shifts one step lighter (light) or one step darker (dark) — `--bg-subtle`. No scale, no shadow change.
- **Hover, primary button**: bg moves from `--brand` to `--brand-hover` (one shade darker).
- **Press**: subtle inset — `transform: translateY(0.5px); filter: brightness(0.97)`. No shrink scale.
- **Focus**: 3px focus ring at `rgba(30,144,255,0.25)` (`--shadow-focus-ring`), always visible on keyboard focus. We don't suppress with `:focus { outline: none }`.
- **Disabled**: 50% opacity, `cursor: not-allowed`. No tooltip required, but allowed.

### Motion

- Durations: `120ms` (micro), `180ms` (default), `320ms` (drawer/modal slide).
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (out-quint) for entrances; `cubic-bezier(0.4, 0, 0.2, 1)` for everything else.
- **No bounces, no springs, no parallax.** This is a serious tool.
- Charts animate values on first mount only (Recharts default, ~400ms). They do not re-animate on filter change — values just snap. Otherwise filtering a 50-row table feels seasick.

### Transparency & blur

- The header has `backdrop-filter: blur(8px)` + `rgba(255,255,255,0.85)` on light, `rgba(15,23,42,0.7)` on dark — the rest of the app is opaque.
- Modals use `--bg-overlay` (slate-900 @ 55%). No blur on the overlay; the modal itself is opaque white.

### Imagery vibe

- B&W or near-monochrome where it appears. Cool tones only. Never warm.
- Charts use the brand blue as primary series, slate-400 as a secondary "everyone else" line, and the risk ramp only when the chart's *meaning* is risk.

### Layout rules

- App grid: **`72px sidebar` + `1fr content`**. Header is `64px` and sticky.
- Content max-width: `1280px`, centered, `32px` horizontal padding.
- Card grid gap: `24px`. Inside a card: `24px` padding (default), `16px` on dense KPIs.
- KPI bandeau: 4 columns, equal width. On 1024px viewports, becomes 2×2.
- Tables: full-bleed inside their card, `12px` row padding, header in `--bg-subtle` with uppercase caption.

---

## Iconography

- **Lucide** (`lucide-react` / `lucide` CDN) is the icon system. Stroke-based, 1.5px, 24×24 default, 16px in tight UI. Open source, comprehensive, matches the calm shadcn aesthetic the brief points at. **Substitution flag — the brief did not specify an icon family.** If the team has an existing Material/Phosphor preference, swap the import line.
- Icons are loaded from CDN: `https://unpkg.com/lucide@latest`. For the prototype, icons are inlined as SVG so the previews work offline; in the real codebase use `lucide-react`.
- **No emoji anywhere in product UI.** This is a serious analytics tool used by professionals. Emoji read as casual / consumer.
- **No unicode glyph icons** (no `▲▼→×✓`). Always a real icon component.
- A small custom icon set lives in `assets/icons/` for things Lucide doesn't cover well in a churn context: a "stacking ensemble" model-architecture glyph and a "SHAP waterfall" mark. These are Lucide-styled (1.5 stroke, 24px viewBox).
- Logos: a placeholder ESSAI wordmark sits in `assets/logo-essai.svg`. It is **not** a real brand asset — replace before any external use.

---

## Caveats & substitutions

These are decisions I had to make without source material. Each is a candidate for the next iteration:

1. **Logo & wordmark are placeholders.** I've used the brand name "ESSAI" set in Inter Semibold with a small blue square mark. Send the real SVG and I'll swap.
2. **Inter and JetBrains Mono** are loaded from Google Fonts CDN; no `.ttf` is bundled in `fonts/`. If you want the system to be offline-capable, drop the TTFs in and update the `@font-face` rule.
3. **Lucide icons** were chosen as the closest open-source match to the shadcn/ui aesthetic the brief implies. If you have a different icon system, tell me.
4. **All data is mock.** 60 customers, 12 months of history, and KPIs are coherent within the prototype but invented.
5. **Dark mode** is fully tokenized but only lightly tested visually — confirm during review.
6. **The "ESSAI" name** I'm treating as the operator. If it's actually an internal codename for a different real telecom, the wordmark and color may need to change.

---

## Iterating

The fastest way to make this perfect is to send any of:
- a real logo / wordmark file,
- one screenshot from an existing tool the team likes (so we know the density preference),
- a confirmed icon family,
- the actual French copy you want on the 5 pages (page titles, KPI labels, button text).

Without those, the system is still internally consistent — just not yet *yours*.
