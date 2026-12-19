# Weichen-Express – accessibility (WCAG 2.2 AA)

Last reviewed: 2026-12-19. Format and process: [README.md](README.md).

Automated checks (`expectAccessibleScreen`: axe in light and dark mode, keyboard, focus, reflow, text
spacing, reduced motion) run on: start screen (de, en), in game in calm mode, after an arrival, pause dialog, results.
Manual review still open: screen reader (NVDA, VoiceOver), 200 % browser zoom by hand, and station buttons
overlapping on very small screens with five stations.

## Criteria

| SC | Title | Status | Reason |
|---|---|---|---|
| 1.1.1 | Non-text Content (A) | met | The pixel-art picture is decoration (`aria-hidden` canvas on the start screen). In game everything the picture shows is also in the DOM: every station is a button named by its sign, the pressed station shows where the route leads, and the sentence on top states the cargo. Checked by axe. |
| 1.2.1 | Audio-only and Video-only (Prerecorded) (A) | n/a | No audio or video content. |
| 1.2.2 | Captions (Prerecorded) (A) | n/a | No audio or video content. |
| 1.2.3 | Audio Description or Media Alternative (Prerecorded) (A) | n/a | No audio or video content. |
| 1.2.4 | Captions (Live) (AA) | n/a | No audio or video content. |
| 1.2.5 | Audio Description (Prerecorded) (AA) | n/a | No audio or video content. |
| 1.3.1 | Info and Relationships (A) | met | Headings, landmarks, a visually hidden game heading and a labelled group of station buttons. Checked by axe. |
| 1.3.2 | Meaningful Sequence (A) | met | DOM order is reading order: header, cargo sentence with speed and pause, the line with its station buttons, feedback and "Abfahrt". |
| 1.3.3 | Sensory Characteristics (A) | met | Students pick a station by its sign, not by a direction or a place in the picture; the chosen station is `aria-pressed` and announced in words ("Weg führt nach …"). In the yard the meaning of the sentence is given in words on top; the wagon order is read from the engine onwards and is also announced. |
| 1.3.4 | Orientation (AA) | met | No orientation lock. A phone in portrait gets a portrait track layout; tested on a phone and a desktop. |
| 1.3.5 | Identify Input Purpose (AA) | n/a | No field asks for personal data (no names, e-mail or accounts by design). |
| 1.4.1 | Use of Color (A) | met | Right and wrong arrivals show ✓ / ✗ and a text message as well as green / red; the lit route is also named in text ("Weg führt nach …"). |
| 1.4.2 | Audio Control (A) | n/a | Plays no sound. |
| 1.4.3 | Contrast (Minimum) (AA) | met | Kreide tokens are contrast-checked (design-tokens tests); axe checks every screen in light and dark mode. |
| 1.4.4 | Resize Text (AA) | met | Text in rem, layout in relative units; the 320 px reflow check stands in for 400 % zoom. In the game the task band and the feedback band have a fixed height so the picture never jumps; their text steps down in size and, if it still does not fit, the band scrolls and can be reached with Tab. |
| 1.4.5 | Images of Text (AA) | met | No images of text. Station signs and cargo labels are HTML text laid over the picture. |
| 1.4.10 | Reflow (AA) | met | Checked automatically: no sideways scrolling at 320 CSS px on every tested screen. |
| 1.4.11 | Non-text Contrast (AA) | met | The station signs have a 2 px dark-blue frame; station buttons show the 3 px focus ring, and the chosen station gets a thick frame, not only a colour. |
| 1.4.12 | Text Spacing (AA) | met | Checked automatically with the WCAG text spacing values: no clipped text, no sideways scrolling. |
| 1.4.13 | Content on Hover or Focus (AA) | n/a | No content appears on hover or focus (station buttons use `title`, which repeats the visible sign). |
| 2.1.1 | Keyboard (A) | partial | Everything the game needs works by keyboard: Tab reaches every station, Space/Enter sets the route there, "Abfahrt" sends the waiting train, Esc or P pauses, the speed button cycles 1×, 1,5×, 2× and 4× (covered in game.spec.ts and wcag.spec.ts). Not by keyboard: the easter eggs (tapping an animal makes it react, e.g. a hen lays an egg). They are decoration without learning content or information, and a Tab stop for every animal would bury the stations. On lines with a crossing every train's bubble is a toggle button in the Tab order: Space stops the train, Space again lets it go on (game.spec.ts). In the shunting yard (word order) every wagon is a button: Enter or Space couples a waiting wagon or uncouples a coupled one together with the ones behind it (game.spec.ts). |
| 2.1.2 | No Keyboard Trap (A) | met | Checked automatically: Tab moves on everywhere; dialogs close with Escape. |
| 2.1.4 | Character Key Shortcuts (A) | met | "P" pauses only while the focus is inside the game; Esc works anywhere. Tested in wcag.spec.ts. |
| 2.2.1 | Timing Adjustable (A) | met | Trains leave the signal by themselves after a few seconds; that is the game. "Ruhiger Modus" turns the time limit off: trains wait until "Abfahrt" is pressed (tested in wcag.spec.ts). Without it, the wait time grows by itself when a student is too slow, and Pause works at any time. Lines with a crossing, where one train has to be stopped in time, only come up outside calm mode and when the track dial is at 3 or more; a bump there costs nothing but a slower track dial. |
| 2.2.2 | Pause, Stop, Hide (A) | met | The moving trains are the game; Pause stops them and the animals; and the game pauses itself when the tab is hidden. Pause also stops the colour cycling and the seasonal snowflakes, petals or leaves. Animals, smoke, colour cycling (water, wind) and the seasonal particles stand still or are left out with reduced motion. |
| 2.3.1 | Three Flashes or Below Threshold (A) | met | Nothing flashes. The signal light changes at most once per train. |
| 2.4.1 | Bypass Blocks (A) | met | `<main>` landmark and a short header; the portal also has a skip link. |
| 2.4.2 | Page Titled (A) | met | Every screen sets a descriptive `document.title`. |
| 2.4.3 | Focus Order (A) | met | After a screen change the focus moves to the new heading; station buttons and the depart button keep their place in the Tab order. |
| 2.4.4 | Link Purpose (In Context) (A) | met | Link text names its target ("Alle Spiele"). |
| 2.4.5 | Multiple Ways (AA) | met | Reachable from the portal catalog (with filters) and by direct link. |
| 2.4.6 | Headings and Labels (AA) | met | Headings and labels describe their topic or purpose. |
| 2.4.7 | Focus Visible (AA) | met | Checked automatically: every focus stop shows the 3 px `--kr-focus-ring`. |
| 2.4.11 | Focus Not Obscured (Minimum) (AA) | met | Checked automatically: the focused element is never fully covered. |
| 2.5.1 | Pointer Gestures (A) | met | Only single taps; no multi-point or path-based gestures. |
| 2.5.2 | Pointer Cancellation (A) | met | Native buttons fire on release (`click`). |
| 2.5.3 | Label in Name (A) | met | Accessible names contain the visible label text (most start with it). Checked by axe. The stop buttons on the train bubbles say the action first ("Zug 1 anhalten:") and then the visible bubble text. Wagon buttons are named by their visible word followed by the action ("mañana, ankoppeln"). |
| 2.5.4 | Motion Actuation (A) | n/a | No device motion input. |
| 2.5.7 | Dragging Movements (AA) | n/a | No dragging. |
| 2.5.8 | Target Size (Minimum) (AA) | met | Station buttons cover the whole station building and are at least 44 × 44 CSS px on every screen size (checked in quality.spec.ts). The stop buttons on the train bubbles are at least 44 CSS px high. Wagon buttons in the shunting yard are at least 44 × 44 CSS px. |
| 3.1.1 | Language of Page (A) | met | `<html lang>` follows the chosen language (de or en). Checked by axe. |
| 3.1.2 | Language of Parts (AA) | met | Station signs, cargo, examples and the rule lines in Spanish carry `lang="es"`. |
| 3.2.1 | On Focus (A) | met | Focus never changes the context. |
| 3.2.2 | On Input (A) | met | Changing a setting does not move to another screen; the start level choice only redraws the topic cards and keeps the focus. |
| 3.2.3 | Consistent Navigation (AA) | met | The same top bar (back, language, fullscreen) on every screen. |
| 3.2.4 | Consistent Identification (AA) | met | The same icons, labels and Kreide components for the same functions across screens. |
| 3.2.6 | Consistent Help (A) | n/a | No help mechanism (contact, chat, FAQ) is offered. |
| 3.3.1 | Error Identification (A) | n/a | No form input that can be wrong; a wrong station is game feedback, explained in text. |
| 3.3.2 | Labels or Instructions (A) | met | Settings have visible labels and a short explanation each. |
| 3.3.3 | Error Suggestion (AA) | n/a | No form input that can be wrong. |
| 3.3.4 | Error Prevention (Legal, Financial, Data) (AA) | n/a | No legal, financial or data-changing submissions. |
| 3.3.7 | Redundant Entry (A) | n/a | Nothing has to be typed. |
| 3.3.8 | Accessible Authentication (Minimum) (AA) | n/a | No log-in or other authentication. |
| 4.1.2 | Name, Role, Value (A) | met | Native elements; the calm mode is a checkbox with `role="switch"`, the start level a radio group, the pause dialog a `<dialog>`. Station buttons are toggle buttons (`aria-pressed`) named by their sign; the speed button names the current tempo. The stop buttons on the train bubbles are toggle buttons (`aria-pressed`) and are disabled while a train waits or has arrived. Wagon buttons say in their name whether they are coupled and at which place; every coupling is announced with the whole train so far. |
| 4.1.3 | Status Messages (AA) | met | New trains, signs, the route after tapping a station and every arrival are announced through `aria-live="polite"`. |

## Accepted findings

Automated findings that are accepted on purpose. Each needs a criterion marked "partial" or "not met".

| Rule | Selector | SC | Reason |
|---|---|---|---|
