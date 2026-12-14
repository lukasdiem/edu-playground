/**
 * Waagi, the balance: a little scale with a face. An equation is a balance, so Waagi stays level
 * after every allowed move, wobbles when a move is not allowed, and cheers when the task is solved.
 * Flat shapes from the palette with hand-drawn outlines (style guide §6). Decorative: the speech
 * bubble next to it carries the words.
 */
const SVG = 'http://www.w3.org/2000/svg';

export type Mood = 'idle' | 'happy' | 'think' | 'oops' | 'cheer';

function el(tag: string, attrs: Record<string, string>, ...children: SVGElement[]): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

function pan(x: number): SVGElement {
  return el(
    'g',
    { class: 'waagi__pan' },
    el('path', { class: 'waagi__string', d: `M${x} 46 L${x - 13} 78 M${x} 46 L${x + 13} 78` }),
    el('path', { class: 'waagi__dish', d: `M${x - 17} 78 H${x + 17} Q${x + 15} 92 ${x} 92 Q${x - 15} 92 ${x - 17} 78 Z` }),
  );
}

export function createMascot(): { el: SVGSVGElement; setMood(mood: Mood): void } {
  const mouth = el('path', { class: 'waagi__mouth', d: 'M53 41 Q60 46 67 41' });
  const svg = el(
    'svg',
    { viewBox: '0 0 120 124', class: 'waagi', 'aria-hidden': 'true', focusable: 'false' },
    el('path', { class: 'waagi__foot', d: 'M40 118 H80 Q78 108 66 106 H54 Q42 108 40 118 Z' }),
    el('rect', { class: 'waagi__pillar', x: '56', y: '44', width: '8', height: '64', rx: '3' }),
    el(
      'g',
      { class: 'waagi__beam' },
      el('path', { class: 'waagi__bar', d: 'M14 46 H106' }),
      pan(20),
      pan(100),
    ),
    el(
      'g',
      { class: 'waagi__head' },
      el('circle', { class: 'waagi__face', cx: '60', cy: '34', r: '18' }),
      el('ellipse', { class: 'waagi__eye', cx: '53.5', cy: '31', rx: '2.4', ry: '3.4' }),
      el('ellipse', { class: 'waagi__eye', cx: '66.5', cy: '31', rx: '2.4', ry: '3.4' }),
      mouth,
    ),
  ) as SVGSVGElement;

  const mouths: Record<Mood, string> = {
    idle: 'M53 41 Q60 46 67 41',
    happy: 'M52 40 Q60 49 68 40',
    cheer: 'M52 39 Q60 51 68 39 Z',
    think: 'M55 42 Q60 43 65 41',
    oops: 'M55 44 Q60 40 65 44',
  };

  return {
    el: svg,
    setMood(mood) {
      mouth.setAttribute('d', mouths[mood]);
      svg.dataset.mood = mood;
      // Restart the animation for repeated moods.
      svg.classList.remove('is-animating');
      void svg.getBoundingClientRect();
      svg.classList.add('is-animating');
    },
  };
}
