# Error Invaders – accessibility (WCAG 2.2 AA)

Last reviewed: 2026-12-14. Format and process: [README.md](README.md).

Automated checks (`expectAccessibleScreen`: axe in light and dark mode, keyboard, focus, reflow, text
spacing, reduced motion) run on: start screen (de, en), in game after a hit, a sentence waiting without time limit, pause dialog, results, teacher editor, QR code dialog.
Manual review still open: screen reader (NVDA, VoiceOver) and 200 % browser zoom by hand.

## Criteria

| SC | Title | Status | Reason |
|---|---|---|---|
| 1.1.1 | Non-text Content (A) | met | Icons are decorative (`aria-hidden`) next to visible text; images that carry meaning have a text alternative. Checked by axe. |
| 1.2.1 | Audio-only and Video-only (Prerecorded) (A) | n/a | No audio or video content. |
| 1.2.2 | Captions (Prerecorded) (A) | n/a | No audio or video content. |
| 1.2.3 | Audio Description or Media Alternative (Prerecorded) (A) | n/a | No audio or video content. |
| 1.2.4 | Captions (Live) (AA) | n/a | No audio or video content. |
| 1.2.5 | Audio Description (Prerecorded) (AA) | n/a | No audio or video content. |
| 1.3.1 | Info and Relationships (A) | met | Headings, lists, landmarks and labelled fields; each falling sentence is a group of word buttons. Checked by axe. |
| 1.3.2 | Meaningful Sequence (A) | met | DOM order is reading order; the layout only rearranges with CSS grid, not by moving content. |
| 1.3.3 | Sensory Characteristics (A) | met | Instructions name things by their text, not by shape, position or colour. |
| 1.3.4 | Orientation (AA) | met | No orientation lock; tested on a phone in portrait and a desktop. |
| 1.3.5 | Identify Input Purpose (AA) | n/a | No field asks for personal data (no names, e-mail or accounts by design). |
| 1.4.1 | Use of Color (A) | met | Feedback uses icon, text and colour together; selected states use a dot or pressed state as well as colour. |
| 1.4.2 | Audio Control (A) | n/a | Plays no sound. |
| 1.4.3 | Contrast (Minimum) (AA) | met | Kreide tokens are contrast-checked (design-tokens tests); axe checks every screen in light and dark mode. |
| 1.4.4 | Resize Text (AA) | met | Text in rem, layout in relative units; the 320 px reflow check stands in for 400 % zoom. |
| 1.4.5 | Images of Text (AA) | met | No images of text; the logo is the only exception allowed by WCAG. |
| 1.4.10 | Reflow (AA) | met | Checked automatically: no sideways scrolling at 320 CSS px on every tested screen. |
| 1.4.11 | Non-text Contrast (AA) | met | Input borders use `--kr-outline` (≥ 3:1); the focus ring contrast is checked automatically. |
| 1.4.12 | Text Spacing (AA) | met | Checked automatically with the WCAG text spacing values: no clipped text, no sideways scrolling. |
| 1.4.13 | Content on Hover or Focus (AA) | n/a | No content appears on hover or focus (no tooltips). |
| 2.1.1 | Keyboard (A) | met | Arrows aim at a word, Space/Enter hits, Esc or P pauses (covered in game.spec.ts); menus and editor are checked automatically. |
| 2.1.2 | No Keyboard Trap (A) | met | Checked automatically: Tab moves on everywhere; dialogs close with Escape. |
| 2.1.4 | Character Key Shortcuts (A) | met | "P" pauses only while the focus is inside the game area ("active only on focus"); Esc works anywhere. Tested in wcag.spec.ts. |
| 2.2.1 | Timing Adjustable (A) | met | Falling sentences are a time limit and the core mechanic, so the tempo "Ohne Zeitdruck" turns it off: sentences sink above the ledge and wait until they are answered (tested in engine.test.ts and wcag.spec.ts). The timed tempos add pause at any time and no lives: a landed sentence shows its fix and comes back once. |
| 2.2.2 | Pause, Stop, Hide (A) | met | The falling sentences are the game; Pause stops them, and the game pauses itself when the tab is hidden. |
| 2.3.1 | Three Flashes or Below Threshold (A) | met | Nothing flashes; reduced-motion users get fades only (checked automatically). |
| 2.4.1 | Bypass Blocks (A) | met | `<main>` landmark and a short header; the portal also has a skip link. |
| 2.4.2 | Page Titled (A) | met | Every screen sets a descriptive `document.title`. |
| 2.4.3 | Focus Order (A) | met | After a hit the focus moves to the next sentence; after a screen change to the new heading. |
| 2.4.4 | Link Purpose (In Context) (A) | met | Link text names its target ("Alle Spiele", "Error Invaders spielen"). |
| 2.4.5 | Multiple Ways (AA) | met | Reachable from the portal catalog (with filters) and by direct link. |
| 2.4.6 | Headings and Labels (AA) | met | Headings and labels describe their topic or purpose. |
| 2.4.7 | Focus Visible (AA) | met | Checked automatically: every focus stop shows the 3 px `--kr-focus-ring`. |
| 2.4.11 | Focus Not Obscured (Minimum) (AA) | met | Checked automatically: the focused element is never fully covered. |
| 2.5.1 | Pointer Gestures (A) | met | Only single taps; no multi-point or path-based gestures. |
| 2.5.2 | Pointer Cancellation (A) | met | Native buttons fire on release (`click`). |
| 2.5.3 | Label in Name (A) | met | Accessible names start with the visible label text. Checked by axe. |
| 2.5.4 | Motion Actuation (A) | n/a | No device motion input. |
| 2.5.7 | Dragging Movements (AA) | n/a | No dragging. |
| 2.5.8 | Target Size (Minimum) (AA) | met | Word buttons have at least 24 px targets with spacing; axe checks target size in game. |
| 3.1.1 | Language of Page (A) | met | `<html lang>` follows the chosen language (de or en). Checked by axe. |
| 3.1.2 | Language of Parts (AA) | met | Spanish sentences, corrections and editor fields carry `lang="es"`. |
| 3.2.1 | On Focus (A) | met | Focus never changes the context. |
| 3.2.2 | On Input (A) | met | Changing a setting does not move to another screen; buttons do. |
| 3.2.3 | Consistent Navigation (AA) | met | The same top bar (back, language, fullscreen) on every screen. |
| 3.2.4 | Consistent Identification (AA) | met | The same icons, labels and Kreide components for the same functions across screens. |
| 3.2.6 | Consistent Help (A) | n/a | No help mechanism (contact, chat, FAQ) is offered. |
| 3.3.1 | Error Identification (A) | met | Teacher editor: a problem is shown as text, announced (`aria-live`), and the focus moves to the field to fix. |
| 3.3.2 | Labels or Instructions (A) | met | Teacher editor: every field has a visible label; the text format is explained next to it. |
| 3.3.3 | Error Suggestion (AA) | met | Teacher editor: problems say what to change (e.g. "Wähl das falsche Wort"). |
| 3.3.4 | Error Prevention (Legal, Financial, Data) (AA) | n/a | No legal, financial or data-changing submissions. |
| 3.3.7 | Redundant Entry (A) | met | Teacher sets keep their content in the tab; nothing has to be typed twice. |
| 3.3.8 | Accessible Authentication (Minimum) (AA) | n/a | No log-in or other authentication. |
| 4.1.2 | Name, Role, Value (A) | met | Native elements; toggles use `aria-pressed`, dialogs use `<dialog>`. Checked by axe. |
| 4.1.3 | Status Messages (AA) | met | Feedback and counts are announced through `role="status"` / `aria-live="polite"`. |

## Accepted findings

Automated findings that are accepted on purpose. Each needs a criterion marked "partial" or "not met".

| Rule | Selector | SC | Reason |
|---|---|---|---|
