---
name: Sprintos
description: Atlas nocturno. A team's tasks and notes on a star chart drawn after midnight, and the same chart printed on paper by day.
colors:
  abyss: "#100d1f"
  night: "#171329"
  night-raised: "#1e1937"
  night-hover: "#262046"
  line: "#2e2750"
  line-strong: "#3d3466"
  star: "#f7f5ff"
  ink: "#c9c2de"
  mute: "#a39cc0"
  faint: "#8a83ac"
  purple: "#6c31dd"
  purple-hover: "#7b44ea"
  purple-soft: "#b49cf6"
  deep: "#4d398d"
  teal: "#23ccb7"
  coral: "#f28b98"
  mint: "#7fd6a6"
  amber: "#e8b45a"
  paper: "#f6f4fb"
  sheet: "#ffffff"
  margin: "#efecf8"
  paper-line: "#dcd6ee"
  night-ink: "#171329"
  print-ink: "#3b3458"
  print-mute: "#5d5680"
  print-teal: "#0b7569"
  print-coral: "#b8344b"
  print-green: "#22754a"
  print-amber: "#8a5a0c"
  logo-panel: "#f0e1c9"
  logo-tile: "#f17919"
typography:
  display:
    fontFamily: "Alfa Slab One, Georgia, serif"
    fontSize: "clamp(2rem, 1.4rem + 2.2vw, 2.75rem)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Alfa Slab One, Georgia, serif"
    fontSize: "clamp(1.625rem, 1.3rem + 1vw, 2rem)"
    fontWeight: 400
    lineHeight: 1.06
  title:
    fontFamily: "Fira Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Fira Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Fira Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Fira Mono, ui-monospace, monospace"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.06em"
  numeral:
    fontFamily: "Jersey 15, Fira Mono, monospace"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1
  numeral-lg:
    fontFamily: "Jersey 15, Fira Mono, monospace"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "14px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
  gutter: "28px"
components:
  button-primary:
    backgroundColor: "{colors.purple}"
    textColor: "{colors.star}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.purple-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.star}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 14px"
  panel:
    backgroundColor: "{colors.night}"
    textColor: "{colors.star}"
    rounded: "{rounded.lg}"
  popover:
    backgroundColor: "{colors.night-raised}"
    textColor: "{colors.star}"
    rounded: "{rounded.md}"
  label:
    textColor: "{colors.mute}"
    typography: "{typography.label}"
  figure:
    textColor: "{colors.star}"
    typography: "{typography.numeral-lg}"
---

# Design System: Sprintos

## Overview

**Creative North Star: "Atlas nocturno"**

The team's work is a sky chart drawn after midnight: every task is a plotted point, every change a logged line with its time. In daylight the same chart comes off the press: ink on lavender paper. Mystery comes from darkness and restraint; luxury comes from space, scarce large type and care in small details, never from ornament.

Sprintos is a working tool, so the world lends four things only: type, palette, density and one signature move. Navigation, controls and layout stay the ones people already know. The signature move is the sky itself: a static star field, a graticule and slow nebula washes behind the canvas, strongest on the sign-in screen and receding behind working screens.

**Key Characteristics:**
- Dark night (Atlas nocturno) is the default; light (Atlas impreso) is the printed edition, redefined rather than inverted.
- One action colour, purple, used as a fill only on the primary control.
- Four voices of type, each with one job: slab for titles, sans for reading, mono for labels, pixel numerals for figures and times.
- Depth is light in the dark theme and a hairline in the light one.

## Colors

The palette is about 85% night, 8% starlight, 4% purple, 2% turquoise and 1% deep purple. State colours sit on top only where they carry meaning.

### Primary
- **Nebula Purple** (#6c31dd): the primary button fill, the checkbox fill and the glows behind floating surfaces. Never a filled band or section.
- **Soft Purple** (#b49cf6): in the dark theme, links, active navigation, focus rings and accent icons. In the light theme that role moves to Nebula Purple (#6c31dd), with Deep Purple for strong text links.
- **Deep Purple** (#4d398d): graticule hairlines and the light theme's strong links.

### Secondary
- **Live Turquoise** (#23ccb7; printed #0b7569): only what is live: the connection dot, presence, the current time.

### Tertiary
- **Coral** (#f28b98; printed #b8344b): overdue dates, destructive actions, errors.
- **Mint** (#7fd6a6; printed #22754a) and **Amber** (#e8b45a; printed #8a5a0c): done and in-progress states only.

### Neutral
- **Abyss** (#100d1f): the dark canvas.
- **Night** (#171329): sidebar, panels and cards.
- **Night Raised** (#1e1937): popovers, the drawer and dialogs.
- **Night Hover** (#262046): hover and selected rows.
- **Line** (#2e2750) and **Line Strong** (#3d3466): hairlines and control borders.
- **Star** (#f7f5ff), **Ink** (#c9c2de), **Mute** (#a39cc0), **Faint** (#8a83ac): headings, reading text, fine print and icons, all AA on Night (16.8, 10.6, 7.0 and 5.1 to 1).
- **Paper** (#f6f4fb), **Sheet** (#ffffff), **Margin** (#efecf8), **Paper Line** (#dcd6ee): the light canvas, panels, sidebar and hairlines.
- **Night Ink** (#171329), **Print Ink** (#3b3458), **Print Mute** (#5d5680): light theme text, AA on Paper.

### Named Rules
**The One Action Rule.** Only the primary control is filled with purple. Turquoise never sits on a button.

**The Live Turquoise Rule.** Turquoise marks something happening now, nothing else.

**The Untouched Logo Rule.** The cube keeps its beige panels (#f0e1c9) and orange tile (#f17919) on both themes; never recolour or stretch it.

## Typography

**Display Font:** Alfa Slab One (with Georgia, serif)
**Body Font:** Fira Sans (with ui-sans-serif, system-ui)
**Label Font:** Fira Mono (with ui-monospace)
**Numeral Font:** Jersey 15 (with Fira Mono)

All four are self-hosted as WOFF2 (latin and latin-ext) in `public/fonts`, so the Tauri app works offline. Only Fira Sans 400 is preloaded; `font-size-adjust: from-font` keeps fallbacks stable.

### Hierarchy
- **Display** (Alfa Slab One 400, clamp(2rem, 1.4rem + 2.2vw, 2.75rem), 1.06): the sign-in headline and the Home greeting.
- **Headline** (Alfa Slab One 400, clamp(1.625rem, 1.3rem + 1vw, 2rem), 1.06): one page title per view.
- **Title** (Fira Sans 600, 17px, 1.3): section and panel titles, task titles in the drawer.
- **Body** (Fira Sans 400, 14.5px, 1.5): all UI and reading text; 500 and 600 for names and emphasis; italic for notes and asides.
- **Label** (Fira Mono 400, 11.5px, 0.06em, uppercase): table heads, sidebar groups, panel labels, task keys.
- **Numeral** (Jersey 15 400, 22px and 34px): counts, metrics, times, calendar days.

### Named Rules
**The Scarce Slab Rule.** Alfa Slab One appears once per view at most, never in dense UI, never in long text, one weight only (never synthesize bold).

**The Pixel Figure Rule.** Jersey 15 is for numbers and times at 16px or larger; never for words.

## Layout

The shell is a 256px sidebar and a working area with a 52px top bar. Every view starts on a shared 28px gutter. Content pages centre at 1160px; full-bleed views (board, table, calendar) use the whole width. Spacing follows a 4px scale (4 to 64px). Rows are 42px (36px compact); controls are 28, 34 and 40px tall. Hierarchy comes from brightness and space; rows are separated by hairlines rather than boxed.

## Elevation & Depth

Depth is light, not shadow. In the dark theme, floating surfaces carry a 1px soft-purple ring and a long purple glow beneath; the sign-in panel uses the strongest version. In the light theme the same surfaces get a hairline and a soft ink shadow.

### Shadow Vocabulary
- **Pop** (dark: `0 0 0 1px rgba(180,156,246,.16), 0 22px 48px -18px rgba(0,0,0,.75), 0 26px 70px -34px rgba(108,49,221,.5)`): popovers, menus, the command palette.
- **Panel** (dark: `0 0 0 1px rgba(108,49,221,.38), 0 30px 80px -30px rgba(108,49,221,.6), 0 18px 40px -20px rgba(0,0,0,.7)`): the sign-in panel and the task drawer.
- **Drag** (dark: `0 0 0 1px rgba(180,156,246,.3), 0 22px 44px -14px rgba(0,0,0,.8)`): a card being dragged.

### The Sky
The background is three static layers painted with theme tokens, so one set of SVGs serves both themes: a night-to-abyss gradient with nebula washes, a star field (two tiles at 720px and 1130px, masked), and a graticule of declination circles and meridians around a pole above the top-right corner. `.sky` is the full chart (sign-in); `.sky-quiet` dims stars to 32% and the graticule to 45% behind working screens; `.sky-sealed` is flat night for dense content. In the light theme stars are ink dots and the graticule is tenue ink. The sky is hidden in forced-colours mode.

### Named Rules
**The Quiet Sky Rule.** Stars never sit behind dense text; tables, boards and editors work on flat night.

## Shapes

Gently rounded controls (6px), menus and inputs (8px), large panels (14px), pills only for status and counts.

## Components

### Buttons
- **Primary:** Nebula Purple fill, Star text, 6px radius, a faint inner ring; hover Purple Hover (#7b44ea).
- **Ghost / secondary:** transparent with a hairline border, Star text.
- **Focus:** a 2px Soft Purple outline (Nebula Purple in light) with 2px offset.

### Labels and figures
- Mono uppercase labels sit above Jersey 15 figures; the pair is the system's way to show a metric without a card.

### Navigation
- Sidebar on Night with Fira Sans 500 items; the active item is a Night Hover tile with Star text; group headings are labels.

## Do's and Don'ts

### Do:
- **Do** use `--action` for the primary fill and `--accent` for text, icons and focus; never hard-code the hex.
- **Do** keep readable text at Mute (#a39cc0) or brighter in the dark theme and Print Mute (#5d5680) or darker in the light theme.
- **Do** start every view on the 28px gutter.
- **Do** keep motion short (120, 200, 320ms) with an exponential ease-out, and opt into spatial motion inside `prefers-reduced-motion: no-preference`.

### Don't:
- **Don't** fill sections with purple or turquoise.
- **Don't** put stars behind tables, boards or editors.
- **Don't** add eyebrows or kickers above headings.
- **Don't** invent testimonials, client logos or results.
