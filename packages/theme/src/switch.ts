/**
 * The color-mode switch for a top bar: an icon button that opens a small panel with the four modes.
 * Disclosure pattern: the button has `aria-expanded`, each mode is a toggle button with `aria-pressed`.
 * Works with touch, mouse and keyboard (arrow keys, Home/End, Esc); nothing depends on hover.
 * Style: import `@edu/theme/switch.css`. The trigger also gets the caller's icon-button class.
 */
import { THEME_MODES, currentThemeMode, setThemeMode, type ThemeMode } from './index.ts';

export interface ThemeSwitchTexts {
  /** Name of the setting, e.g. "Farbmodus". Names the panel. */
  label: string;
  /** Accessible name of the button; `{mode}` is replaced by the current mode, e.g. "Farbmodus: {mode}". */
  button: string;
  modes: Record<ThemeMode, string>;
}

export interface ThemeSwitchOptions {
  texts: ThemeSwitchTexts;
  /** Class of the app's own icon button, so the trigger looks like its neighbours. */
  buttonClass?: string;
  /** Called after the user picked a mode. */
  onChange?: (mode: ThemeMode) => void;
}

// Material Symbols Rounded, weight 500 (Apache-2.0), from @material-symbols/svg-500 0.50.0.
// viewBox 0 -960 960 960.
const ICONS: Record<ThemeMode | 'check', string> = {
  auto: 'M405.59-412.09h151.37l30.06 89.18q2.24 8.71 9.38 13.07 7.13 4.36 15.73 4.36 14 0 22.1-11.73 8.1-11.74 3.1-25.14L511.91-679.13q-2.4-7.6-8.76-11.9-6.35-4.3-13.55-4.3h-17.05q-7.54 0-13.8 4.3-6.26 4.3-8.66 11.9L324.91-341.39q-5 12.86 2.36 24.38 7.36 11.53 21.58 11.53 9.24 0 17.03-5.31 7.79-5.31 10.62-14.12l29.09-87.18Zm14.76-50.39 57.87-157.5H483l58.89 157.5H420.35Zm-75.14 308.46H222.15q-28.35 0-48.24-19.89t-19.89-48.24v-122.48L66.8-432.26q-10.19-10.2-14.79-22.44-4.6-12.25-4.6-25.11t4.6-25.3q4.6-12.43 14.79-22.63l87.22-87.63v-122.48q0-28.45 19.89-48.41 19.89-19.96 48.24-19.96h122.48l87.63-86.98q10.2-10.19 23.14-14.79 12.94-4.6 25.81-4.6 12.86 0 25.12 5.3 12.26 5.29 22.41 15.09l86.22 85.98h122.89q28.45 0 48.41 19.96 19.96 19.96 19.96 48.41v122.48l86.98 87.63q10.19 10.2 14.79 22.45 4.6 12.26 4.6 25.11t-4.6 25.29q-4.6 12.43-14.79 22.63l-86.98 87.63v122.48q0 28.35-19.96 48.24t-48.41 19.89H614.96L528.74-68.8q-10.15 9.56-22.41 14.47-12.26 4.92-25.13 4.92t-25.27-4.92q-12.4-4.91-22.67-14.47l-88.05-85.22Zm27.42-68.13L481-117.78l105.53-104.37h151.32v-151.48L844.46-480 737.85-586.61v-151.24H586.61L481-844.46 373.63-737.85H222.15v151.24L115.78-480l106.37 106.37v151.48h150.48ZM480-481Z',
  light: 'M573.26-386.62q38.61-38.26 38.61-93.14 0-54.89-38.37-93.5-38.38-38.61-93.26-38.61-54.89 0-93.38 38.37-38.49 38.38-38.49 93.26 0 54.89 38.25 93.38 38.26 38.49 93.14 38.49 54.89 0 93.5-38.25ZM338.5-338.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM70-445.93q-14.42 0-24.24-9.88-9.83-9.87-9.83-24.37 0-14.49 9.83-24.19 9.82-9.7 24.24-9.7h100q14.42 0 24.24 9.88 9.83 9.87 9.83 24.37 0 14.49-9.83 24.19-9.82 9.7-24.24 9.7H70Zm720 0q-14.42 0-24.24-9.88-9.83-9.87-9.83-24.37 0-14.49 9.83-24.19 9.82-9.7 24.24-9.7h100q14.42 0 24.24 9.88 9.83 9.87 9.83 24.37 0 14.49-9.83 24.19-9.82 9.7-24.24 9.7H790ZM455.63-765.76q-9.7-9.82-9.7-24.24v-100q0-14.42 9.88-24.24 9.87-9.83 24.37-9.83 14.49 0 24.19 9.83 9.7 9.82 9.7 24.24v100q0 14.42-9.88 24.24-9.87 9.83-24.37 9.83-14.49 0-24.19-9.83Zm0 720q-9.7-9.82-9.7-24.24v-100q0-14.42 9.88-24.24 9.87-9.83 24.37-9.83 14.49 0 24.19 9.83 9.7 9.82 9.7 24.24v100q0 14.42-9.88 24.24-9.87 9.83-24.37 9.83-14.49 0-24.19-9.83Zm-218.5-629.13-57-56q-10.2-10.2-9.82-24.47.37-14.28 9.72-24.61 10.09-10.1 24.25-10.1 14.15 0 24.59 10.2l56.24 57q9.19 10.2 9.19 23.87 0 13.67-9.19 23.37-9.44 9.7-23.61 9.93-14.17.24-24.37-9.19Zm494 494.76-56.24-57q-9.19-10.2-9.19-24.13 0-13.92 9.69-23.61 9.7-10.2 23.49-10.2t23.99 10.2l57 55.76q10.2 10.2 9.82 24.47-.37 14.28-9.72 24.61-10.09 10.1-24.25 10.1-14.15 0-24.59-10.2Zm-56-494.76q-10.2-10.2-10.2-23.99t10.2-23.99l55.76-57q10.2-10.2 24.47-9.82 14.28.37 24.61 9.72 10.1 10.09 10.1 24.25 0 14.15-10.2 24.59l-57 56.24q-9.2 9.19-23.23 9.19-14.04 0-24.51-9.19Zm-495.1 494.86q-10.1-10.09-10.1-24.25 0-14.15 10.2-24.59l57-56.24q10-10.19 23.65-10.19 13.65 0 23.7 10.19 10.59 10.2 10.59 23.99t-10.2 23.99l-55.76 57q-10.2 10.2-24.47 9.82-14.28-.37-24.61-9.72ZM480-480Z',
  dark: 'M480.24-117.37q-152.23 0-257.55-105.2Q117.37-327.77 117.37-480q0-132.13 75.55-226.01 75.56-93.88 203.36-124.47 22.15-5.95 37.71-2.43 15.55 3.52 24.87 14.52 9.07 10.24 9.77 25.96.7 15.71-6.59 37.39-6.61 22.28-10.77 44.5-4.16 22.23-4.16 44.8 0 91.3 63.98 155.2 63.97 63.91 155.37 63.91 22.84 0 44.67-3.3 21.83-3.31 42.87-9.4 23.43-7.04 40.03-5.2 16.6 1.83 26.49 11.03 9.87 9.2 12.39 25.39 2.52 16.2-3.43 39.11-30.59 118.13-123.63 194.88-93.05 76.75-225.61 76.75Zm0-68.13q104.22 0 182.23-63.91 78.01-63.92 98.25-149.89-23.09 10.28-49.8 15.3-26.7 5.02-53.55 4.54-114.28-3.11-194.42-82.65-80.15-79.54-83.49-195.26 0-21.85 4.4-47.55 4.4-25.71 16.68-58.8-92.74 27.48-153.77 107.11-61.03 79.63-61.03 176.61 0 122.89 85.81 208.69 85.8 85.81 208.69 85.81Zm-6.39-289.11Z',
  contrast: 'M321.76-105.95q-74.05-31.92-128.96-86.83-54.92-54.9-86.85-128.93-31.93-74.04-31.93-158.26 0-84.23 31.98-158.3 31.98-74.08 86.82-128.91 54.83-54.84 128.89-86.94 74.05-32.1 158.29-32.1t158.29 32.1q74.06 32.1 128.89 86.94 54.84 54.83 86.94 128.89 32.1 74.05 32.1 158.29t-32.1 158.29q-32.1 74.06-86.94 128.89Q712.35-137.98 638.3-106q-74.04 31.98-158.27 31.98t-158.27-31.93Zm180.39-36.68q135.33-10.48 225.51-105.28 90.19-94.8 90.19-232.08 0-136.58-90.19-231.62-90.18-95.04-225.51-105.76v674.74Z',
  check: 'm378-338.22 359.89-359.65q10.2-10.2 24.49-10.2t24.49 10.2q10.2 10.2 10.2 24.49t-10.2 24.49L402.11-264.37q-10.2 10.2-24.11 10.2t-24.11-10.2L172.37-445.89q-10.2-10.2-9.82-24.49.38-14.29 10.58-24.49t24.49-10.2q14.29 0 24.49 10.2L378-338.22Z',
};

const SVG = 'http://www.w3.org/2000/svg';
let counter = 0;

function icon(doc: Document, name: keyof typeof ICONS, cls: string): SVGSVGElement {
  const svg = doc.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 -960 960 960');
  svg.setAttribute('class', `ico ${cls}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = doc.createElementNS(SVG, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

export interface ThemeSwitch {
  el: HTMLElement;
  /** Removes the document listeners. */
  destroy(): void;
}

export function createThemeSwitch(options: ThemeSwitchOptions, doc: Document = document): ThemeSwitch {
  const { texts } = options;
  const root = doc.documentElement;
  const panelId = `theme-switch-${++counter}`;

  const el = doc.createElement('div');
  el.className = 'theme-switch';

  const button = doc.createElement('button');
  button.type = 'button';
  button.className = `${options.buttonClass ?? 'icon-btn'} theme-switch__button`;
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panelId);

  const panel = doc.createElement('div');
  panel.className = 'theme-switch__panel';
  panel.id = panelId;
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', texts.label);
  panel.hidden = true;

  const items = THEME_MODES.map((mode) => {
    const item = doc.createElement('button');
    item.type = 'button';
    item.className = 'theme-switch__option';
    item.dataset['mode'] = mode;
    const name = doc.createElement('span');
    name.textContent = texts.modes[mode];
    item.append(icon(doc, mode, 'theme-switch__icon'), name, icon(doc, 'check', 'theme-switch__check'));
    item.addEventListener('click', () => {
      setThemeMode(mode, root);
      sync();
      close(true);
      options.onChange?.(mode);
    });
    return item;
  });
  panel.append(...items);
  el.append(button, panel);

  function sync(): void {
    const mode = currentThemeMode(root);
    const name = texts.button.replace('{mode}', texts.modes[mode]);
    button.setAttribute('aria-label', name);
    button.title = name;
    button.replaceChildren(icon(doc, mode, ''));
    for (const item of items) item.setAttribute('aria-pressed', String(item.dataset['mode'] === mode));
  }

  const isOpen = (): boolean => !panel.hidden;
  function open(): void {
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    (items.find((i) => i.getAttribute('aria-pressed') === 'true') ?? items[0])?.focus();
  }
  function close(refocus: boolean): void {
    if (!isOpen()) return;
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  }

  button.addEventListener('click', () => (isOpen() ? close(false) : open()));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      e.preventDefault();
      close(true);
      return;
    }
    const at = items.indexOf(doc.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    items[(next + items.length) % items.length]?.focus();
  });
  // Leaving the switch with Tab or a tap elsewhere closes the panel without moving focus.
  el.addEventListener('focusout', (e) => {
    // Safari does not focus a tapped button (relatedTarget is null); taps are handled by pointerdown.
    if (e.relatedTarget instanceof Node && !el.contains(e.relatedTarget)) close(false);
  });
  const onPointer = (e: PointerEvent): void => {
    if (e.target instanceof Node && !el.contains(e.target)) close(false);
  };
  doc.addEventListener('pointerdown', onPointer);

  sync();
  return { el, destroy: () => doc.removeEventListener('pointerdown', onPointer) };
}
