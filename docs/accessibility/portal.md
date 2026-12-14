# Portal (catalog and privacy page) – accessibility (WCAG 2.2 AA)

Last reviewed: 2026-12-14. Format and process: [README.md](README.md).

Automated checks (`expectAccessibleScreen`: axe in light and dark mode, keyboard, focus, reflow, text
spacing, reduced motion) run on: start page (de), English start page with filters open, details dialog, privacy page (de, en).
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
| 1.3.1 | Info and Relationships (A) | met | Headings, lists, landmarks, labelled form fields and button groups in HTML. Checked by axe. |
| 1.3.2 | Meaningful Sequence (A) | met | DOM order is reading order; the layout only rearranges with CSS grid, not by moving content. |
| 1.3.3 | Sensory Characteristics (A) | met | Instructions name things by their text, not by shape, position or colour. |
| 1.3.4 | Orientation (AA) | met | No orientation lock; tested on a phone in portrait and a desktop. |
| 1.3.5 | Identify Input Purpose (AA) | n/a | No field asks for personal data (no names, e-mail or accounts by design). |
| 1.4.1 | Use of Color (A) | met | Feedback uses icon, text and colour together; selected states use a dot or pressed state as well as colour. |
| 1.4.2 | Audio Control (A) | n/a | Plays no sound. |
| 1.4.3 | Contrast (Minimum) (AA) | met | Kreide tokens are contrast-checked (design-tokens tests); axe checks every screen in light and dark mode. |
| 1.4.4 | Resize Text (AA) | met | Text in rem, layout in relative units; the 320 px reflow check stands in for 400 % zoom. |
| 1.4.5 | Images of Text (AA) | met | No images of text; the logo is the only exception allowed by WCAG. |
| 1.4.10 | Reflow (AA) | met | Checked automatically at 320 CSS px. Long German words in headings wrap (`overflow-wrap: break-word`), found by this check on "Datenschutz". |
| 1.4.11 | Non-text Contrast (AA) | met | Input borders use `--kr-outline` (≥ 3:1); the focus ring contrast is checked automatically. |
| 1.4.12 | Text Spacing (AA) | met | Checked automatically with the WCAG text spacing values: no clipped text, no sideways scrolling. |
| 1.4.13 | Content on Hover or Focus (AA) | n/a | No content appears on hover or focus (no tooltips). |
| 2.1.1 | Keyboard (A) | met | Checked automatically: every control is reached with Tab and works with Enter/Space. |
| 2.1.2 | No Keyboard Trap (A) | met | Checked automatically: Tab moves on everywhere; dialogs close with Escape. |
| 2.1.4 | Character Key Shortcuts (A) | n/a | No single-character shortcuts. |
| 2.2.1 | Timing Adjustable (A) | n/a | No time limits. |
| 2.2.2 | Pause, Stop, Hide (A) | met | Nothing moves, blinks or updates automatically for more than 5 seconds. |
| 2.3.1 | Three Flashes or Below Threshold (A) | met | Nothing flashes; reduced-motion users get fades only (checked automatically). |
| 2.4.1 | Bypass Blocks (A) | met | Skip link "Zum Inhalt springen" and landmarks. |
| 2.4.2 | Page Titled (A) | met | Every screen sets a descriptive `document.title`. |
| 2.4.3 | Focus Order (A) | met | Focus moves to the new heading when the screen changes and back to the opener when a dialog closes. |
| 2.4.4 | Link Purpose (In Context) (A) | met | Card links name the game ("Error Invaders spielen"). |
| 2.4.5 | Multiple Ways (AA) | met | Catalog with filters on the start page; header and footer link every page. |
| 2.4.6 | Headings and Labels (AA) | met | Headings and labels describe their topic or purpose. |
| 2.4.7 | Focus Visible (AA) | met | Checked automatically: every focus stop shows the 3 px `--kr-focus-ring`. |
| 2.4.11 | Focus Not Obscured (Minimum) (AA) | met | Checked automatically: the focused element is never fully covered. |
| 2.5.1 | Pointer Gestures (A) | met | Only single taps; no multi-point or path-based gestures. |
| 2.5.2 | Pointer Cancellation (A) | met | Native buttons fire on release (`click`). |
| 2.5.3 | Label in Name (A) | met | Accessible names start with the visible label text. Checked by axe. |
| 2.5.4 | Motion Actuation (A) | n/a | No device motion input. |
| 2.5.7 | Dragging Movements (AA) | n/a | No dragging. |
| 2.5.8 | Target Size (Minimum) (AA) | met | Buttons are at least 48 px (style guide); axe checks target size. |
| 3.1.1 | Language of Page (A) | met | `<html lang>` follows the chosen language (de or en). Checked by axe. |
| 3.1.2 | Language of Parts (AA) | n/a | All content is in the page language. |
| 3.2.1 | On Focus (A) | met | Focus never changes the context. |
| 3.2.2 | On Input (A) | met | Filter buttons only filter the list in place; the count is announced. |
| 3.2.3 | Consistent Navigation (AA) | met | The same header and footer on every page. |
| 3.2.4 | Consistent Identification (AA) | met | The same icons, labels and Kreide components for the same functions across screens. |
| 3.2.6 | Consistent Help (A) | n/a | No help mechanism (contact, chat, FAQ) is offered. |
| 3.3.1 | Error Identification (A) | n/a | No form input; filters are toggle buttons. |
| 3.3.2 | Labels or Instructions (A) | met | Filter groups have visible headings; the language switch has a label. |
| 3.3.3 | Error Suggestion (AA) | n/a | No form input. |
| 3.3.4 | Error Prevention (Legal, Financial, Data) (AA) | n/a | No legal, financial or data-changing submissions. |
| 3.3.7 | Redundant Entry (A) | n/a | No multi-step process that asks for the same information twice. |
| 3.3.8 | Accessible Authentication (Minimum) (AA) | n/a | No log-in or other authentication. |
| 4.1.2 | Name, Role, Value (A) | met | Native elements; toggles use `aria-pressed`, dialogs use `<dialog>`. Checked by axe. |
| 4.1.3 | Status Messages (AA) | met | Feedback and counts are announced through `role="status"` / `aria-live="polite"`. |

## Accepted findings

Automated findings that are accepted on purpose. Each needs a criterion marked "partial" or "not met".

| Rule | Selector | SC | Reason |
|---|---|---|---|
