# Kreide – the Edu Playground design language

Version 0.1 · draft for refinement

"Kreide" (chalk) is our own design language. It borrows its system thinking from Google's
**Material Design 3** (color roles, tonal palettes, type roles, window size classes, motion tokens) and
learns from other public systems such as **GOV.UK** (plain language, accessibility as a baseline) and
**Atlassian** and **IBM Carbon** (token naming, spacing discipline). Its character comes from the
Austrian classroom: the dog-eared corner of a Heft, chalk on a green board,
and the warm orange of a Marille.

All values below are design tokens. Components use tokens, never raw values. They live in
[`packages/design-tokens/tokens.css`](packages/design-tokens/tokens.css) as CSS custom properties
(`--kr-…`); a test checks every role pair against WCAG AA contrast. See them in action in
[`apps/kreide-demo`](apps/kreide-demo).

---

## 1. Principles

1. **Play is the lesson.** Interfaces get out of the way of the task. The most important element on a
   game screen is the thing the student manipulates.
2. **Calm surface, lively moments.** Screens are quiet and readable. Color, motion and sound are saved
   for feedback and success, so they mean something.
3. **Kind feedback.** Mistakes are part of learning. Wrong answers get a hint, never red alarms or shame.
4. **One hand, any screen.** Everything is reachable with a thumb on a phone and with a keyboard on a
   desktop, and scales up gracefully to a fullscreen projector.
5. **Readable by everyone.** WCAG 2.2 AA minimum, generous sizes for young readers, color never the only
   signal.
6. **Crafted, not templated.** Every screen should look like someone made a choice. See section 11.

---

## 2. Color

Generated with Material's HCT color science (`@material/material-color-utilities`) from our own seeds,
so tones are perceptually even and contrast is predictable: tone 40 on 100 ≈ 6.5:1, tone 30 on 90 ≈
7.2:1, tone 80 on 20 ≈ 7.7:1.

### 2.1 Seeds and meaning

| Role | Name | Seed | Meaning |
|---|---|---|---|
| Primary | **Donau** (petrol blue) | `#1E6A8D` | Structure, navigation, primary actions. Calm and trustworthy. |
| Secondary | **Tafel** (chalkboard green) | `#4F6B5C` | Supporting actions, filters, chips, secondary surfaces. |
| Accent | **Marille** (apricot) | `#F28C28` | Reward, attention, "this is the fun bit". Used sparingly. |
| Success | **Klee** (clover) | `#2E8B57` | Correct answers, completed levels. |
| Warning | **Honig** (honey) | `#E0A100` | Hints, "almost", caution. |
| Error | **Ziegel** (brick) | `#D93A2B` | System errors only (failed load, invalid input). Not for wrong answers. |
| Info | **Himmel** (sky) | `#3B6FD6` | Neutral information, tips. |

### 2.2 Tonal palettes

| Tone | Donau | Tafel | Marille | Klee | Honig | Ziegel | Himmel |
|---|---|---|---|---|---|---|---|
| 10 | `#001E2D` | `#002114` | `#2F1500` | `#00210F` | `#271900` | `#410000` | `#001945` |
| 20 | `#00344A` | `#0F3727` | `#4D2600` | `#00391D` | `#422D00` | `#690001` | `#002D6F` |
| 30 | `#004C69` | `#284E3C` | `#6E3900` | `#00522D` | `#5E4200` | `#930002` | `#00429C` |
| 40 | `#00658B` | `#406653` | `#914D00` | `#006D3D` | `#7C5800` | `#B72116` | `#1E59C0` |
| 50 | `#0080AE` | `#587F6B` | `#B56100` | `#248752` | `#9C6F00` | `#DB3B2C` | `#4073DA` |
| 60 | `#279ACD` | `#719984` | `#D8780F` | `#43A26A` | `#BD8700` | `#FF5542` | `#5D8DF6` |
| 70 | `#4DB5EA` | `#8BB49E` | `#F9922E` | `#5FBE83` | `#DFA000` | `#FF8A79` | `#85A9FF` |
| 80 | `#7DD0FF` | `#A6D0B9` | `#FFB77D` | `#7BDA9C` | `#FEBB2A` | `#FFB4A8` | `#B0C6FF` |
| 90 | `#C4E7FF` | `#C1ECD4` | `#FFDCC3` | `#97F7B7` | `#FFDEA8` | `#FFDAD5` | `#D9E2FF` |
| 95 | `#E3F3FF` | `#CFFBE2` | `#FFEDE3` | `#C2FFD2` | `#FFEED8` | `#FFEDEA` | `#EEF0FF` |

Neutrals are tinted toward Donau (hue 235) so greys feel cool and clean rather than dead:

| Tone | Neutral | Neutral variant |
|---|---|---|
| 4 | `#0B0F11` | `#060F15` |
| 6 | `#101416` | `#0B151A` |
| 10 | `#181C1F` | `#131D23` |
| 12 | `#1C2023` | `#172127` |
| 17 | `#272A2D` | `#222B31` |
| 22 | `#323538` | `#2D363C` |
| 30 | `#44474A` | `#3E484F` |
| 50 | `#74777A` | `#6F7880` |
| 60 | `#8E9194` | `#88929A` |
| 80 | `#C4C7CA` | `#BEC8D0` |
| 90 | `#E0E3E6` | `#DAE4EC` |
| 92 | `#E6E8EC` | `#E0E9F2` |
| 94 | `#ECEEF1` | `#E5EFF8` |
| 96 | `#F2F4F7` | `#EBF5FD` |
| 98 | `#F7F9FD` | `#F5FAFF` |
| 100 | `#FFFFFF` | `#FFFFFF` |

### 2.3 Color roles

Components use **roles**, never palette tones. Light and dark themes are both first-class; the theme
follows `prefers-color-scheme` and can be changed with the color-mode switch in every top bar
(`packages/theme`: Wie am Gerät, Hell, Dunkel, Hoher Kontrast; the choice is kept in `sessionStorage`).

**High contrast** (`data-theme="contrast"`) is a light theme for low vision and bright projectors: pure
white surfaces, near-black ink (Neutral 4), tone 30 for colored text, lines and subject accents, tone 95
containers, Neutral 10 outlines and Neutral-variant 30 dividers. Every text pair reaches 7:1 (AAA) and
every UI pair 4.5:1. The accent fill stays Marille 70 with Marille 10 ink, so the play button still looks
like ours. Components need nothing extra: the role tokens change underneath them.

| Role token | Light | Dark | Use |
|---|---|---|---|
| `--kr-primary` | Donau 40 `#00658B` | Donau 80 `#7DD0FF` | Filled buttons, active states, links |
| `--kr-on-primary` | `#FFFFFF` | Donau 20 `#00344A` | Text/icons on primary |
| `--kr-primary-container` | Donau 90 `#C4E7FF` | Donau 30 `#004C69` | Selected cards, tonal buttons |
| `--kr-on-primary-container` | Donau 10 `#001E2D` | Donau 90 `#C4E7FF` | |
| `--kr-secondary` | Tafel 40 `#406653` | Tafel 80 `#A6D0B9` | Secondary actions |
| `--kr-on-secondary` | `#FFFFFF` | Tafel 20 `#0F3727` | |
| `--kr-secondary-container` | Tafel 90 `#C1ECD4` | Tafel 30 `#284E3C` | Filter chips, tags |
| `--kr-on-secondary-container` | Tafel 10 `#002114` | Tafel 90 `#C1ECD4` | |
| `--kr-accent` | Marille 70 `#F9922E` | Marille 80 `#FFB77D` | Reward fills, the one highlight per screen |
| `--kr-on-accent` | Marille 10 `#2F1500` | Marille 20 `#4D2600` | Text on accent (never white: contrast) |
| `--kr-accent-strong` | Marille 40 `#914D00` | Marille 80 `#FFB77D` | Accent-colored text and icons on surfaces |
| `--kr-accent-container` | Marille 90 `#FFDCC3` | Marille 30 `#6E3900` | Celebration banners, badges |
| `--kr-on-accent-container` | Marille 10 `#2F1500` | Marille 90 `#FFDCC3` | |
| `--kr-success` / `-container` / `on-success-container` | 40 / 90 / 10 | 80 / 30 / 90 | Correct, done |
| `--kr-warning` / `-container` / `on-warning-container` | 40 / 90 / 10 | 80 / 30 / 90 | Hint, almost |
| `--kr-error` / `-container` / `on-error-container` | 40 / 90 / 10 | 80 / 30 / 90 | System errors |
| `--kr-info` / `-container` / `on-info-container` | 40 / 90 / 10 | 80 / 30 / 90 | Tips |
| `--kr-surface` | Neutral 98 `#F7F9FD` | Neutral 6 `#101416` | Page background |
| `--kr-surface-container-lowest` | Neutral 100 | Neutral 4 | Game board, input fields |
| `--kr-surface-container-low` | Neutral 96 | Neutral 10 | Cards at rest |
| `--kr-surface-container` | Neutral 94 | Neutral 12 | Navigation, sheets |
| `--kr-surface-container-high` | Neutral 92 | Neutral 17 | Dialogs, menus |
| `--kr-surface-container-highest` | Neutral 90 | Neutral 22 | Pressed cards, progress tracks |
| `--kr-on-surface` | Neutral 10 `#181C1F` | Neutral 90 `#E0E3E6` | Body text |
| `--kr-on-surface-variant` | N.variant 30 `#3E484F` | N.variant 80 `#BEC8D0` | Secondary text, icons |
| `--kr-outline` | N.variant 50 `#6F7880` | N.variant 60 `#88929A` | Input borders, focus-adjacent lines |
| `--kr-outline-variant` | N.variant 80 `#BEC8D0` | N.variant 30 `#3E484F` | Dividers, card borders |
| `--kr-focus-ring` | Marille 40 | Marille 80 | 3 px focus outline, 2 px offset |

**Rules**

- **One accent moment per screen.** Marille marks the reward, the current goal or the main call to play.
  If everything is orange, nothing is.
- **Wrong ≠ error.** A wrong answer uses `warning-container` with a hint and an icon. `error` is for
  things that are broken.
- Never put white text on Marille; always `on-accent`.
- Every status color is paired with an icon and words.
- No gradients on UI chrome. Illustrations may use flat tonal steps from the palettes.

### 2.4 Subject colors

Each subject has its own hue for catalog cards, chips and game headers. Use the container tone as the
fill and tone 10 for text on it (light), tone 30 / 90 in dark.

| Subject | Key | 40 | 90 (container) | 10 (on container) | 30 / 80 (dark) |
|---|---|---|---|---|---|
| Mathematik / Math | `math` | `#585992` | `#E1DFFF` | `#13144A` | `#404178` / `#C1C1FF` |
| Sprachen / Languages | `language` | `#8F4A4F` | `#FFDADA` | `#3B0810` | `#723338` / `#FFB3B6` |
| Naturwissenschaften / Science | `science` | `#426834` | `#C3EFAD` | `#042100` | `#2B4F1E` / `#A8D293` |
| Gesellschaft / Society (history, geography) | `society` | `#7F5610` | `#FFDDB2` | `#291800` | `#624000` / `#F4BD6E` |
| Kreatives / Arts & music | `arts` | `#7D4E7D` | `#FFD6FB` | `#320936` | `#633664` / `#EDB4EB` |
| Logik & Informatik / Logic & computing | `logic` | `#006A68` | `#9CF1EF` | `#00201F` | `#00504F` / `#80D5D2` |

New subjects get a hue at least 30° away from existing ones, generated at chroma 36 with the same tool.

---

## 3. Typography

All fonts are open source (SIL OFL) and **self-hosted** as variable WOFF2 subsets (Latin + Latin
Extended for ä ö ü ß and other languages). No Google Fonts CDN.

| Use | Family | Why |
|---|---|---|
| Display, headlines | **Lexend** | Designed to make reading easier, which suits a learning product; calm, open letterforms with a plain "f". |
| Body, labels, UI | **Atkinson Hyperlegible Next** | Designed by the Braille Institute for legibility; clearly distinct letterforms (I l 1, O 0) help young and dyslexic readers. |
| Numbers in tasks, code | **Atkinson Hyperlegible Mono** | Same legibility, equal-width digits so sums line up. |

Fallback stacks end in `system-ui, sans-serif` and `ui-monospace, monospace`.

### Type scale

Based on Material 3 type roles, slightly larger for young readers. Sizes in `rem` (1 rem = 16 px).
Display sizes are fluid between the compact and expanded window classes.

| Token | Family | Size / line height | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `display-lg` | Lexend | `clamp(2.75rem, 6vw, 4rem)` / 1.05 | 700 | -0.02em | Portal hero, level complete |
| `display-md` | Lexend | `clamp(2.25rem, 4.5vw, 3rem)` / 1.1 | 700 | -0.015em | Game title screens |
| `headline-lg` | Lexend | 2rem / 1.2 | 650 | -0.01em | Page titles |
| `headline-md` | Lexend | 1.75rem / 1.25 | 650 | 0 | Section titles |
| `headline-sm` | Lexend | 1.5rem / 1.3 | 600 | 0 | Card group titles |
| `title-lg` | Atkinson Next | 1.375rem / 1.35 | 700 | 0 | Card titles, dialog titles |
| `title-md` | Atkinson Next | 1.125rem / 1.4 | 700 | 0.005em | List headers |
| `body-lg` | Atkinson Next | 1.125rem / 1.55 | 400 | 0 | Default body, task instructions |
| `body-md` | Atkinson Next | 1rem / 1.5 | 400 | 0 | Secondary text |
| `label-lg` | Atkinson Next | 1rem / 1.25 | 700 | 0.01em | Buttons |
| `label-md` | Atkinson Next | 0.875rem / 1.25 | 700 | 0.02em | Chips, badges |
| `task-xl` | Atkinson Mono | `clamp(2rem, 5vw, 3.5rem)` / 1.1 | 600 | 0 | Numbers and answers in play |

Rules: body text for children never below `body-md` (16 px). Line length 45–75 characters. Use real
typographic quotes („…" in German, "…" in English) and `hyphens: auto` with `lang` set on `<html>`.

---

## 4. Spacing, layout and sizing

### Spacing scale (4 px base)

| Token | Value | | Token | Value |
|---|---|---|---|---|
| `space-0` | 0 | | `space-6` | 24 px |
| `space-1` | 4 px | | `space-8` | 32 px |
| `space-2` | 8 px | | `space-10` | 40 px |
| `space-3` | 12 px | | `space-12` | 48 px |
| `space-4` | 16 px | | `space-16` | 64 px |
| `space-5` | 20 px | | `space-24` | 96 px |

### Window size classes (Material 3)

| Class | Width | Portal layout | Game layout |
|---|---|---|---|
| Compact | < 600 px | 1 column, filters in a bottom sheet, bottom navigation | Board fills width, controls in thumb zone at the bottom |
| Medium | 600–839 px | 2 columns, filter chips row | Board centered, controls below or beside |
| Expanded | 840–1199 px | 3 columns, side filter rail | Board + side panel (progress, hints) |
| Large | 1200–1599 px | 4 columns, max content width 1440 px | As expanded, larger board |
| Extra-large | ≥ 1600 px | 4–5 columns, centered | Fullscreen: board scales, chrome stays compact |

- Page margins: 16 px compact, 24 px medium, 32 px expanded and up.
- Use container queries for components so cards adapt to their slot, not the window.
- Use `dvh` and `env(safe-area-inset-*)` for full-height game screens.

### Touch targets

- Minimum **48 × 48 px** (Material 3); **56 × 56 px** for games aimed at ages 6–10.
- At least 8 px between targets.

### Shape

| Token | Radius | Use |
|---|---|---|
| `shape-xs` | 4 px | Badges, small tags |
| `shape-sm` | 8 px | Inputs, chips |
| `shape-md` | 12 px | Buttons, cards |
| `shape-lg` | 16 px | Sheets, dialogs |
| `shape-xl` | 28 px | Hero panels |
| `shape-full` | 9999 px | Pills, round icon buttons |
| `shape-heft` | `radius-card` (8 px) on three corners; top-right cut straight by the fold | **Signature**: cards with a folded dog-ear of size `ear` (36 px). The flap's corner uses the same `radius-card`, so the fold matches the other corners |

### Elevation

Like Material 3, depth comes mainly from **tonal surfaces** (`surface-container-*`), not shadows.
Shadows are reserved for things that float: dialogs, dragged game pieces and the FAB.

| Token | Shadow (light; in dark use a lighter surface tone instead) |
|---|---|
| `elevation-0` | none |
| `elevation-1` | `0 1px 2px rgb(0 30 45 / 0.12), 0 1px 3px 1px rgb(0 30 45 / 0.08)` |
| `elevation-2` | `0 2px 6px 2px rgb(0 30 45 / 0.10), 0 1px 2px rgb(0 30 45 / 0.14)` |
| `elevation-3` | `0 6px 12px 4px rgb(0 30 45 / 0.10), 0 2px 4px rgb(0 30 45 / 0.14)` |

Shadows are tinted with Donau 10, never pure black.

---

## 5. Signature elements

These make the product recognisable and keep it from looking generic.

- **Heftecke (dog-ear).** Cards use `shape-heft`: small corners (`radius-card`) and a folded top-right
  corner of size `ear` in the subject color. The card is cut along the fold (`clip-path`), so no border or
  background remains behind the flap, and the flap's corner uses the same `radius-card` as the card.
  Because the cut also clips shadows and outlines, cards show hover and focus with border color and an
  inset ring instead. Keep actions (play
  buttons, icons) clear of the ear. Backgrounds stay plain (no paper textures): the content is the picture.
- **Kreidestrich (chalk stroke).** Underlines for active navigation and highlighted words are a
  slightly irregular hand-drawn stroke (SVG), in `accent`.
- **Stamps, not confetti.** Success is shown with a stamp-like badge ("Super!", "Geschafft!") that
  presses in with a spring, in `accent-container`. Bigger milestones may add a short burst of paper
  scraps in subject colors.

---

## 5a. Logo

The mark is a page from an exercise book turned into a face: two upright eyes, a short soft smile, and
a wide dog-ear folded over the top-right corner. It is built on a rule-of-thirds grid over the page
(26 × 26 units inside a 32 viewBox):

- the dog-ear spans the right two thirds of the top edge and folds down to the top third;
- the eyes sit on the two vertical thirds lines, centred at half height;
- the smile spans the middle of the face, just above the lower third, lifting slightly to the right;
- the outer corners use a radius of 3.2 units and the inner corner of the flap 1.6, so the fold stays
  crisp at small sizes.

Positive, simple, readable at 16 px, and built from the same Heftecke shape as the cards.

| File | Use |
|---|---|
| [`brand/logo.svg`](packages/design-tokens/brand/logo.svg) | Default: Donau 40 page, Marille 70 dog-ear, white eyes and smile |
| [`brand/logo-dark.svg`](packages/design-tokens/brand/logo-dark.svg) | On dark backgrounds: Donau 80 page, Marille 80 dog-ear, Donau 20 ink |
| [`brand/logo-mono.svg`](packages/design-tokens/brand/logo-mono.svg) | Single color (`currentColor`), e.g. on a primary surface or in print |
| [`brand/favicon.svg`](packages/design-tokens/brand/favicon.svg) | Browser tab; switches to the dark variant with `prefers-color-scheme` |

Rules: minimum size 16 px; keep clear space of a quarter of the mark's width; never rotate, outline or
recolor the dog-ear in anything but the accent (or the single color in the mono version). The dog-ear may
flip once on hover or tap (`spring-bouncy`, `duration-long-2`), never loop.

## 6. Iconography and illustration

- Icons: **Material Symbols Rounded**, self-hosted as an SVG subset, weight 500, grade 0, optical size
  matched to the text (20/24/40). Filled variant only for selected states.
- Never use emoji as UI icons (they render differently on every device).
- Illustrations: flat shapes from the tonal palettes, visible hand-drawn outlines in `on-surface` at
  1.5–2 px, no gradients, no 3D renders, no stock photos of children.
- Every meaningful image has alt text in both languages; decorative images use `alt=""`.

---

## 7. Motion

Built on Material 3 easing and duration tokens. Motion explains what happened; it never delays a
student who wants to continue.

### Easing

| Token | Curve | Use |
|---|---|---|
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Most UI transitions |
| `ease-emphasized-decelerate` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | Elements entering |
| `ease-emphasized-accelerate` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | Elements leaving |
| `spring-bouncy` | spring, damping 0.6, stiffness 400 (Web Animations / `linear()` approximation) | Game feedback: stamps, snapping pieces |
| `spring-gentle` | spring, damping 0.9, stiffness 300 | Drag and drop settle |

### Duration

| Token | Value | Use |
|---|---|---|
| `duration-short-1` … `short-4` | 50 / 100 / 150 / 200 ms | Hover, press, small state changes |
| `duration-medium-1` … `medium-4` | 250 / 300 / 350 / 400 ms | Cards, sheets, page transitions |
| `duration-long-1` … `long-2` | 450 / 500 ms | Level transitions |
| `duration-celebrate` | 700–1000 ms | Success stamp and scraps, skippable by tap |

### Rules

- **Correct:** quick spring "snap" + stamp, ≤ 700 ms, then the next task is ready.
- **Wrong:** a gentle horizontal nudge (2 × 4 px, 200 ms) and a hint. No shaking screens, no red flash.
- Respect `prefers-reduced-motion`: replace movement with opacity/color changes, keep durations ≤ 150 ms.
- Nothing flashes more than three times per second.
- Sound is optional, off by default on the portal, and every sound has a visual equivalent.

---

## 8. Components (first set)

Built once in `packages/ui` as Web Components, styled only with tokens.

| Component | Notes |
|---|---|
| Button (filled, tonal, outlined, text) | `label-lg`, `shape-md`, height 48 (56 in young games). One filled button per view. |
| Icon button | 48 × 48 min, always with an accessible label |
| Play button | Large pill in `accent` with `on-accent`; the single most important action on a game card or title screen |
| Chip (filter, assist) | `secondary-container` when selected, with a check icon |
| Game card | Compact: `shape-heft`, subject icon tile, subject, title, age, minutes, play button. Summary, school level, purpose and offline status live in a detail sheet opened by tapping the card. |
| Top app bar | Back, title, language switch, fullscreen toggle |
| Progress | Segmented bar (one segment per task) rather than a percentage |
| Feedback banner | Success / hint / info variants, icon + text, `aria-live="polite"` |
| Dialog and bottom sheet | Sheet on compact, dialog from medium up |
| Language switch | "DE / EN" segmented button; never flags |

---

## 9. Voice and tone

- Address students with **du** in German and plain "you" in English.
- Short sentences, active voice, everyday words. Read-aloud test: would a 9-year-old understand it?
- Encourage effort, not talent: "Gut überlegt!" rather than "Du bist so schlau!".
- Hints point to the next step, they do not give the answer away on the first try.
- Errors say what happened and what to do: "Das Spiel konnte nicht geladen werden. Lade die Seite neu."

---

## 10. Accessibility checklist

- Contrast: text ≥ 4.5:1, large text and UI parts ≥ 3:1 (the role pairs above meet this).
- Visible focus on every interactive element (`focus-ring`), logical tab order, no keyboard traps.
- Every game can be started and played with a keyboard, or offers an equivalent keyboard mode.
- `lang` attribute set per page; language switch changes it.
- Live regions announce task results; drag-and-drop has a click/tap alternative.
- Zoom to 200 % without loss of content; layouts reflow at 320 px width.

---

## 11. What we avoid (the "generic AI app" look)

- Purple-to-blue gradients, glowing blobs, glassmorphism and frosted panels.
- Inter or the system font everywhere with nothing else; uniform grey text on white.
- Three identical cards in a row with the same icon-title-text pattern and soft drop shadows.
- Centered hero with a vague slogan and two buttons.
- Emoji as icons, sparkles (✨) as decoration, stock 3D illustrations.
- Over-rounded everything (24 px radius on every element) and pastel without contrast.
- Confetti for every click. Celebration is earned.

Instead: content-led layouts on plain surfaces, the Heftecke card, a confident type pairing,
one accent moment per screen, and real game previews on the catalog.

---

## 12. Open questions for refinement

- Is Donau + Marille the right core pair, or should the accent be cooler (e.g. a magenta) for older
  students?
- Should Sekundarstufe II games use a calmer variant (fewer springs, less accent)?
