/** Tiny DOM helpers. All text goes in through textContent, never innerHTML. */
import { ICONS, type IconName } from './icons.ts';

type Child = Node | string | null | undefined | false;
type Handler = (event: Event) => void;

export interface Props {
  class?: string;
  text?: string;
  on?: Partial<Record<keyof HTMLElementEventMap, Handler>>;
  /** Attributes, e.g. `aria-label`, `type`. `false`/`null`/`undefined` removes the attribute. */
  attrs?: Record<string, string | number | boolean | null | undefined>;
  style?: Record<string, string>;
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.text !== undefined) el.textContent = props.text;
  for (const [name, value] of Object.entries(props.attrs ?? {})) setAttr(el, name, value);
  for (const [name, value] of Object.entries(props.style ?? {})) el.style.setProperty(name, value);
  for (const [type, handler] of Object.entries(props.on ?? {})) if (handler) el.addEventListener(type, handler);
  append(el, ...children);
  return el;
}

export function append(el: Element, ...children: Child[]): void {
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
}

export function setAttr(el: Element, name: string, value: string | number | boolean | null | undefined): void {
  if (value === false || value === null || value === undefined) el.removeAttribute(name);
  else el.setAttribute(name, value === true ? '' : String(value));
}

const SVG = 'http://www.w3.org/2000/svg';

export function icon(name: IconName, extraClass = ''): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 -960 960 960');
  svg.setAttribute('class', `ico ${extraClass}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

export interface ButtonOptions {
  variant: 'filled' | 'tonal' | 'outlined' | 'text' | 'play';
  label: string;
  icon?: IconName;
  onClick?: () => void;
  attrs?: Props['attrs'];
  class?: string;
}

export function button(o: ButtonOptions): HTMLButtonElement {
  return h(
    'button',
    { class: `btn btn--${o.variant} ${o.class ?? ''}`.trim(), attrs: { type: 'button', ...o.attrs }, on: o.onClick ? { click: o.onClick } : {} },
    o.icon ? icon(o.icon) : null,
    h('span', { text: o.label }),
  );
}

/** Icon-only button; the label is required and becomes the accessible name. */
export function iconButton(name: IconName, label: string, onClick: () => void, variant: '' | 'tonal' | 'filled' = ''): HTMLButtonElement {
  return h(
    'button',
    { class: `icon-btn ${variant ? `icon-btn--${variant}` : ''}`.trim(), attrs: { type: 'button', 'aria-label': label, title: label }, on: { click: onClick } },
    icon(name),
  );
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Restart a CSS animation class on an element. */
export function replayClass(el: Element, cls: string): void {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth; // force reflow so the animation starts again
  el.classList.add(cls);
}

/** Text sizes a box may step down through, largest first (see `[data-fit]` in styles.css). */
const FIT_STEPS = 3;

/**
 * Keeps the text of a fixed-size box inside it: whenever its content changes, the text steps down
 * one size at a time until it fits, so the box (and the game around it) never grows or shrinks.
 * Returns `refit` for size changes and `stop` to disconnect.
 */
export function keepTextInside(box: HTMLElement): { refit: () => void; stop: () => void } {
  const refit = (): void => {
    for (let step = 0; step < FIT_STEPS; step++) {
      box.dataset.fit = String(step);
      if (box.scrollHeight <= box.clientHeight + 1) {
        box.removeAttribute('tabindex');
        return;
      }
    }
    // Still too long at the smallest size: the box scrolls, so keyboard users must reach it too.
    box.tabIndex = 0;
  };
  const mo = new MutationObserver(() => refit());
  mo.observe(box, { childList: true, subtree: true, characterData: true });
  return { refit, stop: () => mo.disconnect() };
}
