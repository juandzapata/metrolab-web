---
name: MetroLab
description: Metrology practice lab as an explorable explanation; every number live beside the formula and reading that produced it.
colors:
  paper: "#fbfcfd"
  paper-2: "#f2f5f8"
  ink: "#0e1726"
  ink-2: "#3a4658"
  ink-3: "#5d6a7d"
  rule: "#dce1e8"
  rule-strong: "#b9c2ce"
  surface: "#ffffff"
  m-longitud: "#2457d6"
  m-temperatura: "#d2461c"
  m-masa: "#7440d0"
  m-electrica: "#946200"
  m-presion: "#0a7f9e"
  m-tiempo: "#08775f"
  m-otra: "#4b5a70"
  ok: "#11804f"
  warn: "#a35f00"
  bad: "#c0283a"
typography:
  display:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"ss01\""
  lead:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.4
  value:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.005em"
    fontFeature: "\"tnum\", \"lnum\""
  code:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\""
  math:
    fontFamily: "ui-serif, Georgia, Cambria, Times New Roman, serif"
    fontSize: "1.125rem"
    fontWeight: 400
rounded:
  hairline: "2px"
  focus: "4px"
  tooltip: "8px"
  field: "12px"
  panel: "16px"
  pill: "9999px"
spacing:
  row: "14px"
  panel: "20px"
  panel-lg: "28px"
  gutter: "16px"
  gutter-sm: "24px"
  section: "64px"
  container: "72rem"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  button-tone:
    backgroundColor: "{colors.m-otra}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  button-quiet:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "40px"
  button-quiet-hover:
    backgroundColor: "{colors.paper-2}"
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.bad}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "10px 14px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "32px"
  chip-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.tooltip}"
    padding: "6px 10px"
---

# Design System: MetroLab

## Overview

**Creative North Star: "The Live Worksheet"**

MetroLab reads like a well-set lab worksheet that answers back. A cool white ground, ink type and hairline rules carry everything; the only saturated color on any screen is the hue of the magnitude being measured, and it lands on that magnitude's data, its chart, its substituted values and its highlighted result. The lineage is Distill, Desmos and PhET: an explorable explanation, not a dashboard. Numbers sit next to the formula that produced them and tween in place when a reading is dragged.

Density is moderate and typographic. Structure comes from hairline-ruled rows and a few white panels with 1px borders, not from card grids, sidebars or shadows. Equations are set as real math rows (italic serif variables, true fraction bars and radicals) and wrap only at the equals sign.

**Key Characteristics:**
- Cool paper ground, ink text, 1px hairline rules as the main structuring device.
- One hue per magnitude, scoped by subtree; neutrals everywhere else.
- Schibsted Grotesk for everything readable; tabular lining figures for every number; Geist Mono only for identifiers.
- Flat surfaces; the single shadow belongs to the floating chart tooltip.
- Pill-shaped controls, softly rounded panels, square-ish state marks.
- Motion is explanatory: numbers tween, sections rise once, chart geometry never animates.

## Colors

A near-neutral cool-grey system carrying one scoped, SI-inspired hue at a time.

### Primary
- **Magnitude Tone** (`--tone`, resolved per subtree): not one color but a slot. Any subtree sets it through a magnitude class, and every accent below that subtree (data points, mean line, ±s band at 9% mix, substituted values in equations, highlighted ledger result, slider, focus ring, selection, caret) reads from it. Defaults to Slate Unclassified.
- **Survey Blue** (m-longitud): longitude and dimensional instruments.
- **Kiln Orange** (m-temperatura): temperature; also the reading dot in the wordmark.
- **Balance Violet** (m-masa): mass.
- **Current Amber** (m-electrica): voltage, current, resistance.
- **Gauge Cyan** (m-presion): pressure.
- **Clock Teal** (m-tiempo): time; also the operating band on the availability tape when that view is in its tone.
- **Slate Unclassified** (m-otra): any magnitude without its own hue.

### Neutral
- **Cool Paper** (paper): page ground and sticky nav (88% mix with transparency plus backdrop blur).
- **Mist** (paper-2): inset notes, step counters, quiet-button hover, empty calibration ruler track.
- **White** (surface): panels, inputs, buttons, chips; sits one step above the paper.
- **Ink** (ink): body text, primary button, pressed chip, tooltip, active nav underline, the 2px top rule on home entry links.
- **Graphite** (ink-2): secondary text, labels, formula names.
- **Slate** (ink-3): captions, axis ticks, placeholders, hints, inactive nav.
- **Hairline** (rule): row dividers, panel borders, chart gridlines.
- **Strong Hairline** (rule-strong): control borders, link underlines, scrollbar thumb.

### Status
- **Calibrated Green** (ok), **Due Amber** (warn), **Lapsed Red** (bad): calibration state, operational state and the calibration ruler fill. Downtime blocks on the availability tape use Lapsed Red mixed 78% toward black, hatched at 135deg when the stop has no recorded start.

### Named Rules
**The One Hue Rule.** A view carries at most one magnitude hue, set by scoping the tone class on the containing subtree. Never hard-code a magnitude hex on a component; read the tone.

**The Neutral Chrome Rule.** Navigation, buttons, panels and tables stay ink and grey. Color belongs to data and its formulas; the primary action is ink, not a hue.

**The Mix, Don't Mint Rule.** Tints and shades are `color-mix(in oklab, ...)` of existing tokens (tone at 9% for bands, 16-18% for halos and focus glows, 22% for selection; ink 85% toward tone on primary hover). Do not add new tint tokens.

## Typography

**Display Font:** Schibsted Grotesk (with ui-sans-serif, system-ui)
**Body Font:** Schibsted Grotesk
**Label/Mono Font:** Geist Mono, for identifiers only
**Math Font:** the platform serif italic (ui-serif, Georgia) for variables and symbols

**Character:** a sturdy newsroom grotesk with stylistic set 01 on, tightened negatively at large sizes; figures always tabular and lining so live values never jitter while they tween.

### Hierarchy
- **Display** (600, 2.4rem rising to 3.6rem at sm, 1.02, -0.035em): the home statement only.
- **Headline** (600, 1.875rem rising to 2.6rem at sm, 1.05, -0.025em, balanced): one page title per route.
- **Title** (600, 1.125rem, -0.01em): section heads inside a page or panel.
- **Lead** (400, 17px, 1.625, max 46ch): the one intro paragraph under a display or headline.
- **Body** (400, 15px; inputs 16px on mobile to avoid zoom): prose, table cells, equations (15.5px, 17px when enlarged).
- **Label** (500, 13px, Graphite): field labels, figure captions, magnitude tags.
- **Caption** (400, 12.5px, Slate): hints, footnotes, legends; chart axes at 11-11.5px.
- **Value** (500, 1.25rem; 1.5rem in tone when highlighted, tabular lining): ledger results, always followed by the unit at 14px Slate.
- **Code** (Geist Mono 12-13px, Slate): test numbers (E-0001) and instrument codes only.

### Named Rules
**The Tabular Figures Rule.** Every number that can change is set with tabular lining figures and tweens in place over about 380ms; it never reflows its row.

**The Mono Is For IDs Rule.** Geist Mono marks identifiers. Measured values stay in the grotesk.

**The Real Math Rule.** Formulas use italic serif variables, true fraction bars and radicals, and break only before "=". Substituted values take the tone.

## Layout

Single centered column, max 72rem, 16px gutters (24px from sm). Top padding 32px (48px at sm), 96px bottom. Major sections stack 64px apart. Asymmetric two-track splits carry the key views: home is text 5fr beside a live specimen 7fr; the test view puts the chart in roughly two thirds with a live statistics column on the right; lower home content splits 7fr/5fr. Everything collapses to one column below lg.

Lists are rows, not cards: a hairline top border and 14px vertical padding per row, in a three-column grid (identifier, title with magnitude tag, right-aligned value with unit). Panels pad 20px (28px at sm). The sticky header is 64px on desktop; on mobile the section links drop into a horizontally scrolling second row under a hairline.

## Elevation & Depth

Flat. Depth comes from tonal stepping (Cool Paper ground, white panels, Mist insets) and 1px borders. The sticky header separates with a hairline and a blurred translucent paper fill, not a shadow.

### Shadow Vocabulary
- **Tooltip lift** (`box-shadow: 0 6px 18px -6px rgb(14 23 38 / 0.5)`): only on the ink tooltip that floats over a chart point.
- **Focus glow** (`box-shadow: 0 0 0 3px color-mix(in oklab, var(--tone) 18%, transparent)`): input focus state, paired with a tone border.

### Named Rules
**The Flat Panel Rule.** Panels and buttons never cast shadows. If something needs to feel above the page, it is either white on paper or it floats (tooltip).

## Shapes

Three radii families with distinct jobs. Pills (full radius) for anything pressable or tag-like: buttons, chips, calibration badges, step counters, the nav underline. Soft rectangles for containers: panels at 16px, inputs, inset notes and the availability tape at 12px, the tooltip at 8px. Near-square marks (2px) for state legends and the operational-state dot, kept deliberately distinct from the round magnitude dot. Borders are always 1px; the only heavier rule is the 2px ink top border on home entry links. The wordmark is an 8px-rounded ink tile with a tick scale and one reading in Kiln Orange.

## Components

### Buttons
Calm, pill-shaped, ink-forward.
- **Shape:** full pill, 40px tall (36px in the header, 44px for the home entry actions).
- **Default:** white with a Strong Hairline border, 13-14px medium ink text, optional 14-16px stroke icon at 8px gap. Hover darkens the border to Slate; active nudges down 1px.
- **Primary:** ink fill, white text; hover mixes 15% of the current tone into the ink.
- **Tone:** fills with the current magnitude tone; hover mixes 15% toward black.
- **Quiet:** transparent, Graphite text, 8px side padding; hover fills Mist.
- **Danger:** Lapsed Red text on a 40% red border; hover takes the full red border and a 6% red wash.
- **Focus:** 2px tone outline offset 2px. Disabled drops to 45% opacity.

### Chips
- **Style:** 32px pill, white, Strong Hairline border, 13px Graphite text with a 60%-opacity tabular count.
- **State:** pressed (aria-pressed) turns fully ink with white text. Filter selects reuse the input in pill form at 32px.

### Cards / Containers
- **Corner Style:** 16px (panel); 12px for insets.
- **Background:** white on Cool Paper; insets use Mist with no border.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px Hairline.
- **Internal Padding:** 20px, 28px from sm. Panel headers separate from content with a hairline.

### Inputs / Fields
- **Style:** white, 1px Strong Hairline, 12px radius, 10px by 14px padding, 16px text (15px from sm), Slate placeholder. Selects carry a 12px chevron in Slate.
- **Focus:** border turns tone plus the 3px tone focus glow. Hover darkens border to Slate.
- **Error:** border turns Lapsed Red; message below at 13px red with a 14px alert icon.
- **Field label:** 13px medium Graphite, 6px above; hint 12.5px Slate below.

### Navigation
Wordmark left, section links, ink primary action pinned right. Links are 14.5px: inactive Slate, hover ink, active medium ink with a 2px ink pill underline that scales in from center (300ms). Header is sticky with translucent paper and backdrop blur.

### Magnitude Tag and Status Marks
A 8px round dot in the tone plus the magnitude name in 13px Graphite (unit after a middle dot in Slate). Calibration status is an outlined pill (current color at 25% border) with a calendar icon; operational state is a 2px-radius square dot plus label. The two must stay visually distinct.

### Calibration Ruler
A full-width pill track in Mist (6px, 12px when enlarged) filled from last to next calibration in the status color, with "Última / faltan N días / Próxima" captions when enlarged.

### Series Plot (signature)
Readings against repetition: hairline gridlines, Slate 11.5px tabular ticks, a tone ±s band at 9%, a dashed tone mean line (1.75px, 7/5 dash) labeled in 12px semibold tone, tone stems from each point to the mean, and hollow white points with a 2.25px tone stroke that fill solid when active. Points drag vertically (and nudge with arrow keys) in a sandbox; the domain freezes during drag. A reference value draws as a dotted ink line. Chart geometry never transitions.

### Ledger (signature)
Hairline-separated math rows: italic serif symbol, name with its formula beneath in Slate, right-aligned tabular value with unit. The headline statistic (the mean) is set larger in the tone.

### Shift Tape (signature)
A 56px, 12px-radius strip tinted with the tone at 16% and 10% tick rules, with downtime blocks in darkened red sized to exact length and labeled in white tabular figures; the hovered block turns ink.

### Icons
One family: 16px grid, 1.5px round-capped strokes, current color, inline SVG.

## Do's and Don'ts

### Do:
- **Do** scope color by setting the magnitude tone on a subtree and read it through `--tone`.
- **Do** keep chrome in ink and greys; the primary action is ink (#0e1726).
- **Do** structure lists as hairline-ruled rows (1px #dce1e8, 14px vertical padding).
- **Do** set every changing number in tabular lining figures and tween it in place.
- **Do** put the formula, with substituted values in the tone, next to the value it produced.
- **Do** derive tints with `color-mix(in oklab, ...)` from existing tokens.
- **Do** limit entrance motion to the single rise (520ms, cubic-bezier(0.16, 1, 0.3, 1), 50ms stagger) and honor reduced motion.

### Don't:
- **Don't** build card grids or a sidebar; this is an explorable explanation, not a SaaS dashboard.
- **Don't** put two magnitude hues in the same view, or use a magnitude hue for chrome.
- **Don't** add shadows to panels, buttons or chips; the tooltip is the only lifted surface.
- **Don't** animate chart geometry (points, lines, bands); only numbers and section entrances move.
- **Don't** set measured values in Geist Mono; mono is for identifiers.
- **Don't** use a dark theme or terminal styling.
