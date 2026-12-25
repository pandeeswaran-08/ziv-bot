---
name: "Aether — Particle Agent Design System"
description: "Dark-first, spatial-minimalist mobile design system built around a real-time WebGL particle bust, pairing deep obsidian surfaces with crisp white typography and warm amber accents."
---

## Overview

Aether is an agentic personal AI companion mobile app anchored by a live, faceless WebGL particle bust. The interface steps back so the particle figure's light, posture, and motion remain the primary focus. Deep obsidian surfaces blend seamlessly with the WebGL canvas, while translucent frosted controls, crisp neo-grotesque typography, and warm amber highlights communicate agent states (listening, thinking, voice, research, review, analyse, reading, speaking, streaming, error, asleep) at a glance.

The design style combines **Spatial Minimalism** and **Restrained Glassmorphism**: generous negative space around the particle bust, subtle hairline borders (`outline-variant`), and pill-shaped floating controls.

## Colors

The palette is dark-first, anchored in deep obsidian neutrals that merge naturally with the WebGL particle canvas (`#000000`), paired with warm amber (`#FFB870`) from the particle engine's warm-hand tint (`vec3(1.0, 0.72, 0.44)`), cool cyan (`#82D1EF`) for voice and research states, and soft coral (`#FFB4AB`) reserved strictly for error states.

- **Primary (`#FFB870`):** Warm amber used for active agent highlights, primary action pills, and key state indicators.
- **Surface (`#09090B` / `#121215` / `#1A1A1F`):** Deep obsidian and elevated charcoal layers that frame the particle bust without harsh contrast edges.
- **Tertiary (`#82D1EF`):** Cool sky-cyan used for live voice waveforms and research telemetry.

```yaml
colors:
  primary: "#FFB870"
  on-primary: "#2C1600"
  primary-container: "#4A2800"
  on-primary-container: "#FFDCBE"
  secondary: "#E6C09D"
  on-secondary: "#2B1702"
  secondary-container: "#2A241E"
  on-secondary-container: "#EDE0D8"
  tertiary: "#82D1EF"
  on-tertiary: "#001F28"
  tertiary-container: "#003544"
  on-tertiary-container: "#B8EAFF"
  error: "#FFB4AB"
  on-error: "#410002"
  error-container: "#690005"
  on-error-container: "#FFDAD6"
  success: "#6EE7B7"
  on-success: "#022C22"
  background: "#050507"
  on-background: "#F4F4F5"
  surface: "#09090B"
  on-surface: "#F4F4F5"
  surface-container-lowest: "#050507"
  surface-container-low: "#111114"
  surface-container: "#18181C"
  surface-container-high: "#222228"
  surface-container-highest: "#2C2C34"
  on-surface-variant: "#A1A1AA"
  outline: "#71717A"
  outline-variant: "#27272A"
  inverse-surface: "#F4F4F5"
  inverse-on-surface: "#09090B"
```

## Typography

Aether pairs **Hubot Sans** (technical grotesque) for crisp, architectural display and screen titles, **Commissioner** (humanist sans, 97.3 legibility) for effortless dark-mode reading and controls, and **Source Code Pro** for agent telemetry, timestamps, and state codes.

```yaml
typography:
  display-lg:
    fontFamily: "Hubot Sans"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Hubot Sans"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Hubot Sans"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Hubot Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.05px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 15px
    letterSpacing: 0.3px
```

## Layout & Spacing

Mobile-first single-column layout (`390px` viewport) built on a strict `4px` / `8px` spacing scale. The particle bust occupies the upper/center focal zone with generous breathing room, while interactive controls, state chips, and task cards anchor cleanly at the bottom or in a scrollable feed with `16px` horizontal page padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy is conveyed through **Tonal Layering** and **Subtle Hairline Outlines** (`outline-variant` `#27272A`) rather than drop shadows. Floating overlays over the particle canvas (the prompt dock, state pill bar, and bottom navigation) use translucent `surface-container` fills with `backdrop-blur-md` and `1px` low-contrast borders so particles remain softly visible behind the controls.

## Shapes

A soft, organic-meets-precision shape language: pill-shaped (`full`) buttons, state chips, and prompt inputs echo the fluid particle cloud, while task cards and activity sheets use generous `16px`–`24px` (`lg`–`xl`) corner radii.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 14px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

UI transitions are understated and never compete with the 60fps WebGL particle shader. State pill switches and button feedback resolve in `120ms`, while bottom sheets and panel transitions decelerate smoothly over `240ms`. All motion honors `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, concise, and direct — like a capable personal chief-of-staff. Avoid exclamation marks, hype, or robotic boilerplate.
- **Capitalisation:** Sentence case for all headings, task titles, and prompts; uppercase mono (`label-sm`) only for short live state badges (`THINKING`, `VOICE`, `LISTENING`).
- **Action labels:** Verb-led and specific (`Run morning brief`, `Review 3 emails`, `Hold to speak`).
- **Numbers & time:** Use `tabular-nums` for all durations, task counts, and timestamps (`09:42`, `3/5 steps`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
