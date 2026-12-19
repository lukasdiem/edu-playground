/**
 * WCAG 2.2 level A and AA success criteria, and the parser for the per-app accessibility statements
 * in `docs/accessibility/<id>.md`. Pure TypeScript without dependencies, so Playwright, Vitest and
 * plain Node (`scripts/accessibility.test.mjs`) can all import it.
 */

export type Level = 'A' | 'AA';

export interface Criterion {
  id: string;
  title: string;
  level: Level;
}

/** Every WCAG 2.2 A and AA success criterion. 4.1.1 Parsing is obsolete in 2.2 and left out. */
export const WCAG22_AA: readonly Criterion[] = [
  { id: '1.1.1', title: 'Non-text Content', level: 'A' },
  { id: '1.2.1', title: 'Audio-only and Video-only (Prerecorded)', level: 'A' },
  { id: '1.2.2', title: 'Captions (Prerecorded)', level: 'A' },
  { id: '1.2.3', title: 'Audio Description or Media Alternative (Prerecorded)', level: 'A' },
  { id: '1.2.4', title: 'Captions (Live)', level: 'AA' },
  { id: '1.2.5', title: 'Audio Description (Prerecorded)', level: 'AA' },
  { id: '1.3.1', title: 'Info and Relationships', level: 'A' },
  { id: '1.3.2', title: 'Meaningful Sequence', level: 'A' },
  { id: '1.3.3', title: 'Sensory Characteristics', level: 'A' },
  { id: '1.3.4', title: 'Orientation', level: 'AA' },
  { id: '1.3.5', title: 'Identify Input Purpose', level: 'AA' },
  { id: '1.4.1', title: 'Use of Color', level: 'A' },
  { id: '1.4.2', title: 'Audio Control', level: 'A' },
  { id: '1.4.3', title: 'Contrast (Minimum)', level: 'AA' },
  { id: '1.4.4', title: 'Resize Text', level: 'AA' },
  { id: '1.4.5', title: 'Images of Text', level: 'AA' },
  { id: '1.4.10', title: 'Reflow', level: 'AA' },
  { id: '1.4.11', title: 'Non-text Contrast', level: 'AA' },
  { id: '1.4.12', title: 'Text Spacing', level: 'AA' },
  { id: '1.4.13', title: 'Content on Hover or Focus', level: 'AA' },
  { id: '2.1.1', title: 'Keyboard', level: 'A' },
  { id: '2.1.2', title: 'No Keyboard Trap', level: 'A' },
  { id: '2.1.4', title: 'Character Key Shortcuts', level: 'A' },
  { id: '2.2.1', title: 'Timing Adjustable', level: 'A' },
  { id: '2.2.2', title: 'Pause, Stop, Hide', level: 'A' },
  { id: '2.3.1', title: 'Three Flashes or Below Threshold', level: 'A' },
  { id: '2.4.1', title: 'Bypass Blocks', level: 'A' },
  { id: '2.4.2', title: 'Page Titled', level: 'A' },
  { id: '2.4.3', title: 'Focus Order', level: 'A' },
  { id: '2.4.4', title: 'Link Purpose (In Context)', level: 'A' },
  { id: '2.4.5', title: 'Multiple Ways', level: 'AA' },
  { id: '2.4.6', title: 'Headings and Labels', level: 'AA' },
  { id: '2.4.7', title: 'Focus Visible', level: 'AA' },
  { id: '2.4.11', title: 'Focus Not Obscured (Minimum)', level: 'AA' },
  { id: '2.5.1', title: 'Pointer Gestures', level: 'A' },
  { id: '2.5.2', title: 'Pointer Cancellation', level: 'A' },
  { id: '2.5.3', title: 'Label in Name', level: 'A' },
  { id: '2.5.4', title: 'Motion Actuation', level: 'A' },
  { id: '2.5.7', title: 'Dragging Movements', level: 'AA' },
  { id: '2.5.8', title: 'Target Size (Minimum)', level: 'AA' },
  { id: '3.1.1', title: 'Language of Page', level: 'A' },
  { id: '3.1.2', title: 'Language of Parts', level: 'AA' },
  { id: '3.2.1', title: 'On Focus', level: 'A' },
  { id: '3.2.2', title: 'On Input', level: 'A' },
  { id: '3.2.3', title: 'Consistent Navigation', level: 'AA' },
  { id: '3.2.4', title: 'Consistent Identification', level: 'AA' },
  { id: '3.2.6', title: 'Consistent Help', level: 'A' },
  { id: '3.3.1', title: 'Error Identification', level: 'A' },
  { id: '3.3.2', title: 'Labels or Instructions', level: 'A' },
  { id: '3.3.3', title: 'Error Suggestion', level: 'AA' },
  { id: '3.3.4', title: 'Error Prevention (Legal, Financial, Data)', level: 'AA' },
  { id: '3.3.7', title: 'Redundant Entry', level: 'A' },
  { id: '3.3.8', title: 'Accessible Authentication (Minimum)', level: 'AA' },
  { id: '4.1.2', title: 'Name, Role, Value', level: 'A' },
  { id: '4.1.3', title: 'Status Messages', level: 'AA' },
];

export const STATUSES = ['met', 'partial', 'not met', 'n/a'] as const;
export type Status = (typeof STATUSES)[number];

export interface CriterionEntry {
  id: string;
  status: Status;
  /** How it is met, or why it is not. Required unless the status is `met`. */
  reason: string;
}

/** An automated finding (axe rule, or one of our own checks) that is accepted with a reason. */
export interface Exception {
  /** axe rule id, e.g. `color-contrast`, or one of ours: `keyboard`, `focus-visible`, `focus-obscured`, `reflow`, `text-spacing`, `motion`. */
  rule: string;
  /** CSS selector; the exception covers only elements that match it. */
  selector: string;
  criterion: string;
  reason: string;
}

export interface Statement {
  criteria: CriterionEntry[];
  exceptions: Exception[];
}

/** Our own checks that can be excused like axe rules. */
export const OWN_RULES = ['keyboard', 'keyboard-trap', 'focus-visible', 'focus-contrast', 'focus-obscured', 'reflow', 'text-spacing', 'motion'] as const;

const MIN_REASON = 10;

/** Splits a Markdown table row into trimmed cells; `null` for lines that are not table rows. */
function cells(line: string): string[] | null {
  const t = line.trim();
  if (!t.startsWith('|') || !t.endsWith('|')) return null;
  return t
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|').replace(/^`(.*)`$/, '$1'));
}

/** Rows of the first table after the heading `## <heading>`, header and separator removed. */
function tableUnder(markdown: string, heading: string): string[][] {
  const lines = markdown.split('\n');
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${heading}`.toLowerCase());
  if (start < 0) return [];
  const rows: string[][] = [];
  let inTable = false;
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    const row = cells(line);
    if (!row) {
      if (inTable) break;
      continue;
    }
    inTable = true;
    rows.push(row);
  }
  return rows.slice(2);
}

/**
 * Reads a statement. Criteria table under `## Criteria`: `| SC | Title | Status | Reason |`.
 * Exceptions table under `## Accepted findings`: `| Rule | Selector | SC | Reason |`.
 */
export function parseStatement(markdown: string): Statement {
  const criteria = tableUnder(markdown, 'Criteria').map(([id = '', , status = '', reason = '']) => ({
    id,
    status: status.toLowerCase() as Status,
    reason,
  }));
  const exceptions = tableUnder(markdown, 'Accepted findings')
    .map(([rule = '', selector = '', criterion = '', reason = '']) => ({ rule, selector, criterion, reason }))
    .filter((e) => e.rule !== '' && e.rule !== '–' && e.rule !== '-');
  return { criteria, exceptions };
}

/** Lists every problem in a statement; empty means it is complete. */
export function statementProblems(statement: Statement): string[] {
  const problems: string[] = [];
  const known = new Map(WCAG22_AA.map((c) => [c.id, c]));
  const seen = new Map<string, CriterionEntry>();
  for (const entry of statement.criteria) {
    if (!known.has(entry.id)) problems.push(`unknown criterion ${entry.id}`);
    if (seen.has(entry.id)) problems.push(`criterion ${entry.id} is listed twice`);
    seen.set(entry.id, entry);
    if (!(STATUSES as readonly string[]).includes(entry.status)) problems.push(`${entry.id}: status must be one of ${STATUSES.join(', ')}`);
    if (entry.status !== 'met' && entry.reason.length < MIN_REASON) problems.push(`${entry.id}: "${entry.status}" needs a reason`);
  }
  for (const c of WCAG22_AA) if (!seen.has(c.id)) problems.push(`criterion ${c.id} ${c.title} is missing`);
  for (const e of statement.exceptions) {
    const entry = seen.get(e.criterion);
    if (!entry) problems.push(`exception ${e.rule}: unknown criterion ${e.criterion}`);
    else if (entry.status === 'met' || entry.status === 'n/a') {
      problems.push(`exception ${e.rule}: criterion ${e.criterion} is "${entry.status}", so a violation cannot be accepted; mark it "partial" or "not met"`);
    }
    if (e.selector === '') problems.push(`exception ${e.rule}: a selector is required`);
    if (e.reason.length < MIN_REASON) problems.push(`exception ${e.rule}: a reason is required`);
  }
  return problems;
}
