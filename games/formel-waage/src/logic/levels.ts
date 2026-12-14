/**
 * Built-in levels, from equations with numbers (AHS Unterstufe, 3./4. Klasse) to formulas with
 * several variables, squares and roots (AHS Oberstufe, 5. Klasse). See README for the curriculum map.
 */
export type UiLocale = 'de' | 'en';
export type LocalizedText = Record<UiLocale, string>;
export type Text = string | LocalizedText;

export function localize(text: Text, lng: UiLocale): string {
  return typeof text === 'string' ? text : text[lng];
}

export interface TaskDef {
  /** The equation as typed, e.g. `2(x + 3) = 14`. */
  eq: string;
  /** The variable to solve for. */
  target: string;
}

/** AHS class the content belongs to: 3./4. Klasse (Unterstufe) or 5. Klasse (Oberstufe). */
export type Grade = 3 | 4 | 5;

export interface Level {
  id: string;
  title: Text;
  blurb: Text;
  grade?: Grade;
  tasks: TaskDef[];
  source: 'starter' | 'custom';
}

const x = (...eqs: string[]): TaskDef[] => eqs.map((e) => ({ eq: e, target: 'x' }));

export const STARTER_LEVELS: Level[] = [
  {
    id: 'plus-minus',
    title: { de: 'Plus und Minus', en: 'Plus and minus' },
    blurb: { de: 'Eine Zahl wandert auf die andere Seite.', en: 'Move a number to the other side.' },
    grade: 3,
    source: 'starter',
    tasks: x('x + 5 = 12', 'x − 4 = 9', '7 + x = 15', '20 = x − 7', 'x + 13 = 6'),
  },
  {
    id: 'mal-durch',
    title: { de: 'Mal und durch', en: 'Times and divided by' },
    blurb: { de: 'Die Zahl vor dem x muss weg.', en: 'Get rid of the number next to x.' },
    grade: 3,
    source: 'starter',
    tasks: x('3x = 21', 'x/4 = 5', '−5x = 35', '2/3 x = 8', '42 = 6x'),
  },
  {
    id: 'zwei-schritte',
    title: { de: 'Zwei Schritte', en: 'Two steps' },
    blurb: { de: 'Erst Plus und Minus, dann Mal und durch.', en: 'First plus and minus, then times and divided by.' },
    grade: 4,
    source: 'starter',
    tasks: x('2x + 3 = 11', '3x − 7 = 14', 'x/2 + 4 = 9', '15 = 4x − 5', '5 − 2x = 11'),
  },
  {
    id: 'beide-seiten',
    title: { de: 'x auf beiden Seiten', en: 'x on both sides' },
    blurb: { de: 'Bring alle x auf eine Seite.', en: 'Bring every x to one side.' },
    grade: 4,
    source: 'starter',
    tasks: x('5x − 2 = 3x + 6', '7x + 4 = 2x + 19', '3x − 8 = 5x + 2', '2x + 9 = 6x − 3', '4 − x = 2x + 13'),
  },
  {
    id: 'klammern',
    title: { de: 'Klammern', en: 'Brackets' },
    blurb: { de: 'Klammer auflösen oder geschickt dividieren.', en: 'Expand the brackets or divide cleverly.' },
    grade: 4,
    source: 'starter',
    tasks: x('2(x + 3) = 14', '−2(x − 4) = 10', '3(x − 2) = 2x + 1', '5(x − 1) = 3(x + 1)', '4(x + 1) = 2(x + 5)'),
  },
  {
    id: 'brueche',
    title: { de: 'Brüche', en: 'Fractions' },
    blurb: { de: 'Mit dem Nenner multiplizieren hilft.', en: 'Multiplying by the denominator helps.' },
    grade: 4,
    source: 'starter',
    tasks: x('(x − 1)/4 = 2', '2x/5 − 1 = 3', 'x/2 + x/3 = 10', 'x/3 + 2 = x/2', '(x + 2)/3 = (x − 1)/2'),
  },
  {
    id: 'formeln-1',
    title: { de: 'Formeln: ein Schritt', en: 'Formulas: one step' },
    blurb: { de: 'Buchstaben statt Zahlen, gleiche Regeln.', en: 'Letters instead of numbers, same rules.' },
    grade: 4,
    source: 'starter',
    tasks: [
      { eq: 'A = a·b', target: 'b' },
      { eq: 'F = m·a', target: 'm' },
      { eq: 'v = s/t', target: 's' },
      { eq: 'u = 4a', target: 'a' },
      { eq: 'U = a + b + c', target: 'c' },
    ],
  },
  {
    id: 'formeln-2',
    title: { de: 'Formeln aus Geometrie und Physik', en: 'Formulas from geometry and physics' },
    blurb: { de: 'Zwei oder drei Schritte bis zur gesuchten Größe.', en: 'Two or three steps to the quantity you want.' },
    grade: 4,
    source: 'starter',
    tasks: [
      { eq: 'U = 2a + 2b', target: 'a' },
      { eq: 'A = a·h/2', target: 'h' },
      { eq: 'v = s/t', target: 't' },
      { eq: 'ρ = m/V', target: 'V' },
      { eq: 'A = (a + c)/2 · h', target: 'h' },
      { eq: 'Z = K·p·t/100', target: 'p' },
    ],
  },
  {
    id: 'formeln-3',
    title: { de: 'Formeln mit mehreren Schritten', en: 'Formulas with several steps' },
    blurb: { de: 'Erst wegbringen, was dazugezählt wird.', en: 'First move what is added on.' },
    grade: 5,
    source: 'starter',
    tasks: [
      { eq: 's = v·t + s0', target: 't' },
      { eq: 'y = k·x + d', target: 'k' },
      { eq: 'A = (a + c)/2 · h', target: 'a' },
      { eq: 'a = (v − v0)/t', target: 'v' },
      { eq: 'C = 5/9 · (F − 32)', target: 'F' },
    ],
  },
  {
    id: 'quadrat-wurzel',
    title: { de: 'Quadrat und Wurzel', en: 'Squares and roots' },
    blurb: { de: 'Wurzelziehen ist erlaubt, weil alle Größen positiv sind.', en: 'Taking roots is allowed because all quantities are positive.' },
    grade: 5,
    source: 'starter',
    tasks: [
      { eq: 'A = a²', target: 'a' },
      { eq: 'E = m·c²', target: 'c' },
      { eq: 'A = r²·π', target: 'r' },
      { eq: 'c² = a² + b²', target: 'a' },
      { eq: 'E = m·v²/2', target: 'v' },
      { eq: 'F = G·m1·m2/r²', target: 'r' },
    ],
  },
  {
    id: 'herausheben',
    title: { de: 'Herausheben', en: 'Factoring out' },
    blurb: { de: 'Steht die Variable zweimal da, hebe sie heraus.', en: 'If the variable appears twice, factor it out.' },
    grade: 5,
    source: 'starter',
    tasks: [
      { eq: 'a·x + b·x = c', target: 'x' },
      { eq: 'O = 2a² + 4a·h', target: 'h' },
      { eq: 'a·x − c = b·x', target: 'x' },
      { eq: 'K = K0 + K0·p/100', target: 'K0' },
      { eq: 'R = R1·R2/(R1 + R2)', target: 'R1' },
    ],
  },
];

export function levelById(id: string): Level | undefined {
  return STARTER_LEVELS.find((l) => l.id === id);
}
