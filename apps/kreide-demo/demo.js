// Kreide demo page. Plain ES module, no framework, no network, nothing stored.
// Strings live in a small DE/EN dictionary here; real games use i18next via packages/i18n.
import { ICONS } from './icons.js';
import { tonalPalette } from './vendor/hct.js';

{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const icon = (n) => `<svg class="ico" viewBox="0 -960 960 960" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

  /* ------------------------------------------------------------------ i18n */
  const T = {
    de: {
      skip: 'Zum Inhalt springen',
      'nav.logo': 'Logo', 'nav.colors': 'Farben', 'nav.type': 'Schrift', 'nav.space': 'Abstände & Formen', 'nav.components': 'Komponenten',
      'nav.catalog': 'Spielekatalog', 'nav.motion': 'Bewegung', 'nav.layout': 'Layout', 'nav.tune': 'Anpassen',
      'hero.kicker': 'Designsprache für Edu Playground · Entwurf 0.1', 'hero.title': 'Kreide',
      'hero.lead': 'Ruhige Flächen, lebendige Momente. Kreidestriche, die Heftecke und das Orange der Marille machen jedes Spiel wiedererkennbar. Probier die Aufgabe aus: so fühlen sich richtig und falsch an.',
      'hero.tune': 'Farben anpassen', 'hero.catalog': 'Katalog ansehen',
      'game.title': 'Bruch-Pizza', 'game.ask': 'Wie viel von der Pizza ist schon belegt?', 'game.stamp': 'Super!',
      'game.right': 'Richtig! {f}, gut überlegt.', 'game.wrong': 'Fast! Zähl zuerst alle Stücke, dann die belegten.',
      'game.pizza': 'Pizza mit {n} Stücken, {k} davon belegt', 'game.next': 'Nächste Pizza',
      back: 'Zurück', fullscreen: 'Vollbild', progress: 'Fortschritt', again: 'Nochmal', hintLabel: 'Tipp', checkLabel: 'Prüfen',
      'logo.h': 'Logo: das Heft zwinkert', 'logo.p': 'Ein Heftblatt als Gesicht: ein Auge, ein Lächeln, und das Eselsohr zwinkert. Einfach genug für 16 px, freundlich genug für die Startseite. Fahr mit der Maus darüber oder tippe darauf.',
      'logo.label': 'Kreide-Logo, zwinkert beim Antippen', 'logo.sizes': '64 · 32 · 16 px', 'logo.dark': 'Auf Dunkel', 'logo.mono': 'Einfarbig', 'logo.lockup': 'Mit Wortmarke', 'logo.tab': 'Als Favicon im Browser-Tab', 'logo.smiles': 'Lächeln zur Wahl: tippen zum Vergleichen', 'logo.sketches': 'Deine Skizzen, sauber gezeichnet: Raster eingeblendet, tippen setzt das Logo überall auf der Seite',
      'colors.h': 'Farben: Donau, Tafel, Marille',
      'colors.p': 'Jede Rolle zeigt hell und dunkel nebeneinander. Komponenten verwenden nur Rollen, nie Töne direkt. Marille ist der eine Akzent pro Bildschirm.',
      'colors.palettes': 'Tonpaletten', 'colors.subjects': 'Fächerfarben', light: 'Hell', dark: 'Dunkel',
      'role.primary': 'Hauptaktionen, Links, aktive Zustände', 'role.primaryC': 'Ausgewählte Karten, Tonal-Buttons',
      'role.secondary': 'Nebenaktionen', 'role.secondaryC': 'Filter-Chips, Schlagworte',
      'role.accent': 'Belohnung, der Spielen-Button', 'role.accentC': 'Stempel, Erfolgsbanner',
      'role.success': 'Richtig, erledigt', 'role.warning': 'Tipp, fast richtig', 'role.error': 'Nur Systemfehler', 'role.info': 'Hinweise',
      'role.surface': 'Seitenhintergrund', 'role.surfaceC': 'Navigation, Panels',
      'subj.math': 'Mathematik', 'subj.language': 'Sprachen', 'subj.science': 'Naturwissenschaften', 'subj.society': 'Gesellschaft', 'subj.arts': 'Kreatives', 'subj.logic': 'Logik & Informatik',
      'type.h': 'Schrift: Lexend trifft Atkinson',
      'type.p': 'Lexend wurde für leichteres Lesen entwickelt und trägt die Überschriften, Atkinson Hyperlegible Next sorgt im Text für Lesbarkeit. Ziffern in Aufgaben stehen in Atkinson Mono, damit Rechnungen sauber untereinander stehen.',
      'spec.display': 'Geschafft, Level 3!', 'spec.headline': 'Brüche entdecken mit Pizza', 'spec.title': 'Teile gerecht auf',
      'spec.body': 'Im Jänner backt die 3b Pizza. Jede Pizza wird in gleich große Stücke geteilt. Wie viele Stücke bekommt jedes Kind, wenn vier Kinder an einem Tisch sitzen?',
      'spec.label': 'Weiter zur nächsten Aufgabe',
      'space.h': 'Abstände, Formen, Tiefe', 'space.p': 'Ein 4-px-Raster, Ecken nach Material 3 und als Erkennungszeichen die Heftecke: ein Eselsohr oben rechts, gerade geknickt, mit derselben kleinen Rundung wie die anderen Ecken.',
      'space.scale': 'Abstandsskala', 'space.shapes': 'Formen', 'space.elev': 'Tiefe',
      'comp.h': 'Komponenten', 'comp.p': 'Die erste Gruppe für packages/ui. Mindestgröße 48 px, in Spielen für 6- bis 10-Jährige 56 px. Fokus mit der Tabulatortaste ausprobieren.',
      'comp.buttons': 'Buttons', 'comp.check': 'Prüfen', 'comp.hint': 'Tipp', 'comp.skip': 'Überspringen', 'comp.cancel': 'Abbrechen',
      'comp.play': 'Spielen', 'comp.young': '56 px für Kleine', 'comp.disabled': 'Deaktiviert', 'comp.chips': 'Chips & Auswahl',
      'comp.progress': 'Fortschritt', 'comp.badges': 'Abzeichen', 'comp.new': 'Neu', 'comp.offline': 'Offline bereit', 'comp.feedback': 'Rückmeldungen',
      'fb.success': 'Richtig! Drei Viertel, gut überlegt.', 'fb.warning': 'Fast! Zähl zuerst, in wie viele Stücke die Pizza geteilt ist.',
      'fb.info': 'Tipp: Du kannst auch mit der Tastatur spielen.', 'fb.error': 'Das Spiel konnte nicht geladen werden. Lade die Seite neu.',
      'fb.note': 'Falsche Antworten sind kein Fehler: sie bekommen Honig mit Tipp. Ziegelrot gibt es nur, wenn etwas kaputt ist.',
      'cat.h': 'Spielekatalog', 'cat.p': 'So könnte die Startseite Spiele nach Fach, Zweck und Alter ordnen. Karten zeigen nur das Nötigste, ein Tipp auf die Karte öffnet die Details. Die Filter funktionieren.',
      'cat.subject': 'Fach', 'cat.age': 'Alter', 'cat.all': 'Alle Fächer', 'cat.anyAge': 'Jedes Alter',
      'cat.vs': 'Volksschule · 6–10', 'cat.s1': 'Sek I · 10–14', 'cat.s2': 'Sek II · 14–19', 'cat.years': 'Jahre', 'cat.min': 'Min.',
      'cat.empty': 'Noch kein Spiel für diese Auswahl. Vielleicht das nächste?', 'cat.details': 'Details zu {g}', 'cat.close': 'Schließen',
      'cat.ageLabel': 'Alter', 'cat.level': 'Schulstufe', 'cat.duration': 'Dauer', 'cat.purpose': 'Zweck', 'cat.offlineLabel': 'Offline',
      'level.vs': 'Volksschule', 'level.s1': 'Sek\u00a0I', 'level.s2': 'Sek\u00a0II', 'cat.offlineYes': 'Ja, nach dem ersten Laden', 'cat.sample': 'Beispielspiele zur Illustration, noch nicht gebaut.',
      'purpose.practice': 'Üben', 'purpose.discover': 'Entdecken', 'purpose.challenge': 'Knobeln', 'purpose.create': 'Gestalten',
      'motion.h': 'Bewegung erklärt, was passiert ist',
      'motion.p': 'Kurven und Dauern nach Material 3, Federn für Spielmomente. Mit „Bewegung reduzieren“ im System werden alle Animationen zu kurzen Überblendungen.',
      'motion.run': 'Abspielen', 'motion.correct': 'Richtig: Einrasten', 'motion.wrong': 'Falsch: sanftes Schubsen', 'motion.stamp': 'Stempel statt Konfetti', 'motion.done': 'Geschafft!',
      'lane.standard': 'Standard', 'lane.decel': 'Hereinkommen', 'lane.accel': 'Hinausgehen', 'lane.bouncy': 'Feder, verspielt', 'lane.gentle': 'Feder, sanft',
      'layout.h': 'Vom Handy bis zum Beamer',
      'layout.p': 'Fünf Fenstergrößen nach Material 3. Zieh das Fenster schmäler oder breiter: die markierte Klasse folgt, der Katalog oben stellt Spalten um.',
      'layout.note': 'Links: Kompakt, Antworten im Daumenbereich. Rechts: Erweitert, Spielfeld mit Seitenleiste für Fortschritt und Tipps.',
      'cls.compact': 'Kompakt', 'cls.medium': 'Mittel', 'cls.expanded': 'Erweitert', 'cls.large': 'Groß', 'cls.xl': 'Extragroß', 'cls.now': 'Du bist hier',
      'tune.h': 'Anpassen', 'tune.p': 'Ändere die Ausgangsfarben: die ganze Seite rechnet ihre Tonpaletten mit Materials HCT-Farbmodell neu. Wenn es passt, kopiere die Werte und schick sie mir.',
      'tune.out': 'Tokens', 'tune.copy': 'Kopieren', 'tune.copied': 'Kopiert', 'tune.reset': 'Zurücksetzen',
      'tune.primary': 'Primär (Donau)', 'tune.secondary': 'Sekundär (Tafel)', 'tune.accent': 'Akzent (Marille)',
      'tune.radius': 'Eckenradius', 'tune.ear': 'Eselsohr-Größe',
      footer: 'Kreide 0.1 · Teil von Edu Playground · Schriften und Icons lokal eingebunden, keine externen Anfragen, nichts gespeichert.',
      theme: 'Farbschema: {m}', 'theme.auto': 'System', 'theme.light': 'Hell', 'theme.dark': 'Dunkel',
    },
    en: {
      skip: 'Skip to content',
      'nav.logo': 'Logo', 'nav.colors': 'Color', 'nav.type': 'Type', 'nav.space': 'Space & shape', 'nav.components': 'Components',
      'nav.catalog': 'Game catalog', 'nav.motion': 'Motion', 'nav.layout': 'Layout', 'nav.tune': 'Tune',
      'hero.kicker': 'Design language for Edu Playground · draft 0.1', 'hero.title': 'Kreide',
      'hero.lead': 'Calm surfaces, lively moments. Chalk strokes, the dog-eared corner and the orange of an apricot make every game recognisable. Try the task: this is how right and wrong feel.',
      'hero.tune': 'Tune the colors', 'hero.catalog': 'See the catalog',
      'game.title': 'Fraction Pizza', 'game.ask': 'How much of the pizza has toppings?', 'game.stamp': 'Great!',
      'game.right': 'Right! {f}, well thought through.', 'game.wrong': 'Almost! Count all the slices first, then the ones with toppings.',
      'game.pizza': 'Pizza with {n} slices, {k} with toppings', 'game.next': 'Next pizza',
      back: 'Back', fullscreen: 'Fullscreen', progress: 'Progress', again: 'Again', hintLabel: 'Hint', checkLabel: 'Check',
      'logo.h': 'Logo: the exercise book winks', 'logo.p': 'A sheet of an exercise book as a face: one eye, a smile, and the dog-ear winks. Simple enough for 16 px, friendly enough for the landing page. Hover or tap it.',
      'logo.label': 'Kreide logo, winks when tapped', 'logo.sizes': '64 · 32 · 16 px', 'logo.dark': 'On dark', 'logo.mono': 'Single color', 'logo.lockup': 'With wordmark', 'logo.tab': 'As favicon in a browser tab', 'logo.smiles': 'Smile options: tap to compare', 'logo.sketches': 'Your sketches, drawn clean: grid shown, tap to use it as the logo everywhere on this page',
      'colors.h': 'Color: Donau, Tafel, Marille',
      'colors.p': 'Each role shows light and dark side by side. Components only use roles, never tones directly. Marille is the one accent per screen.',
      'colors.palettes': 'Tonal palettes', 'colors.subjects': 'Subject colors', light: 'Light', dark: 'Dark',
      'role.primary': 'Main actions, links, active states', 'role.primaryC': 'Selected cards, tonal buttons',
      'role.secondary': 'Secondary actions', 'role.secondaryC': 'Filter chips, tags',
      'role.accent': 'Reward, the play button', 'role.accentC': 'Stamps, success banners',
      'role.success': 'Correct, done', 'role.warning': 'Hint, almost', 'role.error': 'System errors only', 'role.info': 'Tips',
      'role.surface': 'Page background', 'role.surfaceC': 'Navigation, panels',
      'subj.math': 'Math', 'subj.language': 'Languages', 'subj.science': 'Science', 'subj.society': 'Society', 'subj.arts': 'Arts & music', 'subj.logic': 'Logic & computing',
      'type.h': 'Type: Lexend meets Atkinson',
      'type.p': 'Lexend was designed for reading ease and carries the headings; Atkinson Hyperlegible Next keeps body text readable. Numbers in tasks use Atkinson Mono so sums line up.',
      'spec.display': 'Done, level 3!', 'spec.headline': 'Discover fractions with pizza', 'spec.title': 'Share it fairly',
      'spec.body': 'In January, class 3b bakes pizza. Each pizza is cut into equal slices. How many slices does each child get when four children share a table?',
      'spec.label': 'On to the next task',
      'space.h': 'Space, shape, depth', 'space.p': 'A 4 px grid, Material 3 corners and, as a signature, the Heftecke: a dog-ear folded straight across the top-right corner, rounded like the other small corners.',
      'space.scale': 'Spacing scale', 'space.shapes': 'Shapes', 'space.elev': 'Depth',
      'comp.h': 'Components', 'comp.p': 'The first set for packages/ui. Minimum size 48 px, 56 px in games for ages 6–10. Try the focus with the Tab key.',
      'comp.buttons': 'Buttons', 'comp.check': 'Check', 'comp.hint': 'Hint', 'comp.skip': 'Skip', 'comp.cancel': 'Cancel',
      'comp.play': 'Play', 'comp.young': '56 px for little ones', 'comp.disabled': 'Disabled', 'comp.chips': 'Chips & selection',
      'comp.progress': 'Progress', 'comp.badges': 'Badges', 'comp.new': 'New', 'comp.offline': 'Works offline', 'comp.feedback': 'Feedback',
      'fb.success': 'Right! Three quarters, well thought through.', 'fb.warning': 'Almost! First count how many slices the pizza has.',
      'fb.info': 'Tip: you can also play with the keyboard.', 'fb.error': 'The game could not be loaded. Reload the page.',
      'fb.note': 'A wrong answer is not an error: it gets honey and a hint. Brick red is only for things that are broken.',
      'cat.h': 'Game catalog', 'cat.p': 'How the landing page could sort games by subject, purpose and age. Cards show only the essentials; tap a card for the details. The filters work.',
      'cat.subject': 'Subject', 'cat.age': 'Age', 'cat.all': 'All subjects', 'cat.anyAge': 'Any age',
      'cat.vs': 'Primary · 6–10', 'cat.s1': 'Lower secondary · 10–14', 'cat.s2': 'Upper secondary · 14–19', 'cat.years': 'years', 'cat.min': 'min',
      'cat.empty': 'No game for this choice yet. Maybe the next one?', 'cat.details': 'Details for {g}', 'cat.close': 'Close',
      'cat.ageLabel': 'Age', 'cat.level': 'School level', 'cat.duration': 'Duration', 'cat.purpose': 'Purpose', 'cat.offlineLabel': 'Offline',
      'level.vs': 'Primary', 'level.s1': 'Lower\u00a0secondary', 'level.s2': 'Upper\u00a0secondary', 'cat.offlineYes': 'Yes, after the first load', 'cat.sample': 'Sample games for illustration, not built yet.',
      'purpose.practice': 'Practice', 'purpose.discover': 'Discover', 'purpose.challenge': 'Puzzle', 'purpose.create': 'Create',
      'motion.h': 'Motion explains what happened',
      'motion.p': 'Curves and durations from Material 3, springs for game moments. With "reduce motion" turned on in the system, every animation becomes a short fade.',
      'motion.run': 'Play', 'motion.correct': 'Correct: snap in', 'motion.wrong': 'Wrong: gentle nudge', 'motion.stamp': 'Stamps, not confetti', 'motion.done': 'Done!',
      'lane.standard': 'Standard', 'lane.decel': 'Entering', 'lane.accel': 'Leaving', 'lane.bouncy': 'Spring, playful', 'lane.gentle': 'Spring, gentle',
      'layout.h': 'From phone to projector',
      'layout.p': 'Five window size classes from Material 3. Make the window narrower or wider: the highlighted class follows, and the catalog above changes its columns.',
      'layout.note': 'Left: compact, answers in the thumb zone. Right: expanded, board with a side panel for progress and hints.',
      'cls.compact': 'Compact', 'cls.medium': 'Medium', 'cls.expanded': 'Expanded', 'cls.large': 'Large', 'cls.xl': 'Extra-large', 'cls.now': 'You are here',
      'tune.h': 'Tune', 'tune.p': 'Change the seed colors: the whole page recomputes its tonal palettes with Material\'s HCT color model. When it feels right, copy the values and send them to me.',
      'tune.out': 'Tokens', 'tune.copy': 'Copy', 'tune.copied': 'Copied', 'tune.reset': 'Reset',
      'tune.primary': 'Primary (Donau)', 'tune.secondary': 'Secondary (Tafel)', 'tune.accent': 'Accent (Marille)',
      'tune.radius': 'Corner radius', 'tune.ear': 'Dog-ear size',
      footer: 'Kreide 0.1 · part of Edu Playground · fonts and icons self-hosted, no external requests, nothing stored.',
      theme: 'Color scheme: {m}', 'theme.auto': 'System', 'theme.light': 'Light', 'theme.dark': 'Dark',
    },
  };
  let lang = 'de';
  const t = (k, vars = {}) => (T[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, v) => vars[v]);

  /* ------------------------------------------------------------------ data */
  const SUBJECTS = [
    { key: 'math', icon: 'calculate', fill: ['#e1dfff', '#404178'] },
    { key: 'language', icon: 'menu_book', fill: ['#ffdada', '#723338'] },
    { key: 'science', icon: 'science', fill: ['#c3efad', '#2b4f1e'] },
    { key: 'society', icon: 'public', fill: ['#ffddb2', '#624000'] },
    { key: 'arts', icon: 'palette', fill: ['#ffd6fb', '#633664'] },
    { key: 'logic', icon: 'extension', fill: ['#9cf1ef', '#00504f'] },
  ];
  const ROLES = [
    // p: tuned palette, tones [light bg, light ink, dark bg, dark ink]; 100 = white
    { n: 'Primary', tok: 'primary', d: 'role.primary', p: 'donau', tn: [40, 100, 80, 20] },
    { n: 'Primary container', tok: 'primary-container', d: 'role.primaryC', p: 'donau', tn: [90, 10, 30, 90] },
    { n: 'Secondary', tok: 'secondary', d: 'role.secondary', p: 'tafel', tn: [40, 100, 80, 20] },
    { n: 'Secondary container', tok: 'secondary-container', d: 'role.secondaryC', p: 'tafel', tn: [90, 10, 30, 90] },
    { n: 'Accent', tok: 'accent', d: 'role.accent', p: 'marille', tn: [70, 10, 80, 20] },
    { n: 'Accent container', tok: 'accent-container', d: 'role.accentC', p: 'marille', tn: [90, 10, 30, 90] },
    { n: 'Success', tok: 'success-container', d: 'role.success', l: ['#97F7B7', '#00210F'], k: ['#00522D', '#97F7B7'] },
    { n: 'Warning', tok: 'warning-container', d: 'role.warning', l: ['#FFDEA8', '#271900'], k: ['#5E4200', '#FFDEA8'] },
    { n: 'Error', tok: 'error-container', d: 'role.error', l: ['#FFDAD5', '#410000'], k: ['#930002', '#FFDAD5'] },
    { n: 'Info', tok: 'info-container', d: 'role.info', l: ['#D9E2FF', '#001945'], k: ['#00429C', '#D9E2FF'] },
    { n: 'Surface', tok: 'surface', d: 'role.surface', l: ['#F7F9FD', '#181C1F'], k: ['#101416', '#E0E3E6'] },
    { n: 'Surface container', tok: 'surface-container', d: 'role.surfaceC', l: ['#ECEEF1', '#181C1F'], k: ['#1C2023', '#E0E3E6'] },
  ];
  const TONES = [10, 20, 30, 40, 50, 60, 70, 80, 90, 95];
  const PALETTES = [
    { name: 'Donau', v: 'donau' }, { name: 'Tafel', v: 'tafel' }, { name: 'Marille', v: 'marille' },
  ];
  const SEEDS = { donau: { hex: '#1E6A8D', min: 48, label: 'tune.primary' }, tafel: { hex: '#4F6B5C', min: 24, label: 'tune.secondary' }, marille: { hex: '#F28C28', min: 48, label: 'tune.accent' } };
  const DEFAULT_SEEDS = Object.fromEntries(Object.entries(SEEDS).map(([k, v]) => [k, v.hex]));

  const ART = {
    pizza: `<circle cx="140" cy="70" r="46" fill="var(--kr-marille-80)" stroke="var(--kr-on-surface)" stroke-width="2"/><circle cx="140" cy="70" r="38" fill="var(--kr-surface-container-lowest)" stroke="var(--kr-on-surface)" stroke-width="1.5"/><path d="M140 70V32A38 38 0 0 1 178 70ZM140 70H178A38 38 0 0 1 140 108Z" fill="currentColor" stroke="var(--kr-on-surface)" stroke-width="1.5"/><path d="M140 70H102M140 70V108" stroke="var(--kr-on-surface)" stroke-width="1.5"/>`,
    train: `<g stroke="var(--kr-on-surface)" stroke-width="2"><rect x="28" y="44" width="64" height="44" rx="8" fill="currentColor"/><rect x="104" y="44" width="64" height="44" rx="8" fill="var(--kr-surface-container-lowest)"/><rect x="180" y="44" width="64" height="44" rx="8" fill="var(--kr-surface-container-lowest)"/><circle cx="46" cy="94" r="7" fill="var(--kr-surface-container-lowest)"/><circle cx="76" cy="94" r="7" fill="var(--kr-surface-container-lowest)"/><circle cx="122" cy="94" r="7" fill="var(--kr-surface-container-lowest)"/><circle cx="152" cy="94" r="7" fill="var(--kr-surface-container-lowest)"/><circle cx="198" cy="94" r="7" fill="var(--kr-surface-container-lowest)"/><circle cx="228" cy="94" r="7" fill="var(--kr-surface-container-lowest)"/></g><g font-family="var(--kr-font-display)" font-weight="700" font-size="20" text-anchor="middle" fill="var(--kr-on-surface)"><text x="60" y="73" fill="var(--kr-surface-container-lowest)">Scho</text><text x="136" y="73">ko</text><text x="212" y="73">la</text></g>`,
    plant: `<path d="M60 108H220" stroke="var(--kr-on-surface)" stroke-width="2"/><path d="M140 108V54" stroke="var(--kr-on-surface)" stroke-width="2.5"/><path d="M140 70C120 70 108 58 106 40 126 40 138 52 140 70ZM140 60C142 42 156 32 176 32 174 52 160 62 140 60Z" fill="currentColor" stroke="var(--kr-on-surface)" stroke-width="2"/><circle cx="212" cy="34" r="14" fill="var(--kr-marille-80)" stroke="var(--kr-on-surface)" stroke-width="2"/><path d="M140 108c-10 6-22 8-30 14M140 108c8 6 20 9 26 16" stroke="var(--kr-on-surface)" stroke-width="1.5" fill="none" stroke-dasharray="3 4"/>`,
    river: `<path d="M20 86C64 62 92 96 134 74S206 46 260 62" stroke="currentColor" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M20 86C64 62 92 96 134 74S206 46 260 62" stroke="var(--kr-on-surface)" stroke-width="2" fill="none" stroke-dasharray="1 9" stroke-linecap="round"/><g stroke="var(--kr-on-surface)" stroke-width="2"><path d="M88 78c0-14 22-14 22 0 0 10-11 18-11 18s-11-8-11-18Z" fill="var(--kr-marille-70)"/><path d="M196 52c0-14 22-14 22 0 0 10-11 18-11 18s-11-8-11-18Z" fill="var(--kr-surface-container-lowest)"/></g>`,
    beats: `<g stroke="var(--kr-on-surface)" stroke-width="1.5">${Array.from({ length: 24 }, (_, i) => { const c = i % 8, r = Math.floor(i / 8); const on = [0, 3, 4, 6, 9, 10, 13, 16, 18, 20, 22].includes(i); return `<rect x="${44 + c * 25}" y="${28 + r * 27}" width="19" height="21" rx="4" fill="${on ? 'currentColor' : 'var(--kr-surface-container-lowest)'}"/>`; }).join('')}</g><rect x="117" y="22" width="25" height="88" rx="6" fill="none" stroke="var(--kr-marille-60)" stroke-width="3"/>`,
    curve: `<path d="M40 110H250M40 110V20" stroke="var(--kr-on-surface)" stroke-width="2"/><path d="M40 104C110 100 160 90 196 64S236 24 246 18" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 104L246 74" stroke="var(--kr-on-surface)" stroke-width="2" stroke-dasharray="5 6" fill="none"/><circle cx="196" cy="64" r="8" fill="var(--kr-marille-70)" stroke="var(--kr-on-surface)" stroke-width="2"/>`,
    robot: `<g stroke="var(--kr-on-surface)" stroke-width="1.2" fill="var(--kr-surface-container-lowest)">${Array.from({ length: 15 }, (_, i) => `<rect x="${80 + (i % 5) * 24}" y="${30 + Math.floor(i / 5) * 24}" width="24" height="24"/>`).join('')}</g><path d="M92 42H164V90H200" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="82" y="32" width="20" height="20" rx="5" fill="var(--kr-marille-70)" stroke="var(--kr-on-surface)" stroke-width="2"/><circle cx="188" cy="90" r="8" fill="currentColor" stroke="var(--kr-on-surface)" stroke-width="2"/>`,
  };
  const GAMES = [
    { id: 'bruch-pizza', subj: 'math', art: 'pizza', age: [8, 11], purposes: ['discover', 'practice'], min: 10, isNew: true,
      t: { de: 'Bruch-Pizza', en: 'Fraction Pizza' }, s: { de: 'Teile Pizzen gerecht auf und entdecke, was ein Viertel wirklich ist.', en: 'Share pizzas fairly and find out what a quarter really is.' } },
    { id: 'silbenzug', subj: 'language', art: 'train', age: [6, 8], purposes: ['practice'], min: 8,
      t: { de: 'Silbenzug', en: 'Syllable Train' }, s: { de: 'Koppel die Waggons in der richtigen Reihenfolge, bis das Wort losfährt.', en: 'Couple the wagons in the right order until the word sets off.' } },
    { id: 'keimling', subj: 'science', art: 'plant', age: [8, 10], purposes: ['discover'], min: 12,
      t: { de: 'Keimling', en: 'Sprout' }, s: { de: 'Licht, Wasser, Erde: finde heraus, was deine Pflanze zum Wachsen braucht.', en: 'Light, water, soil: find out what your plant needs to grow.' } },
    { id: 'donau-detektiv', subj: 'society', art: 'river', age: [10, 13], purposes: ['challenge'], min: 15,
      t: { de: 'Donau-Detektiv', en: 'Danube Detective' }, s: { de: 'Folge Hinweisen von Passau bis Hainburg und setze die Städte richtig.', en: 'Follow clues from Passau to Hainburg and place the towns correctly.' } },
    { id: 'rhythmus-raster', subj: 'arts', art: 'beats', age: [9, 14], purposes: ['create'], min: 10,
      t: { de: 'Rhythmus-Raster', en: 'Rhythm Grid' }, s: { de: 'Baue deinen eigenen Beat und lerne Takt und Pausen kennen.', en: 'Build your own beat and get to know bars and rests.' } },
    { id: 'roboter-pfad', subj: 'logic', art: 'robot', age: [7, 10], purposes: ['challenge', 'create'], min: 10,
      t: { de: 'Roboter-Pfad', en: 'Robot Path' }, s: { de: 'Programmiere den Roboter mit Pfeilen bis ins Ziel. Je kürzer, desto besser.', en: 'Program the robot with arrows to reach the goal. The shorter, the better.' } },
    { id: 'zinseszins', subj: 'math', art: 'curve', age: [15, 18], purposes: ['discover'], min: 15,
      t: { de: 'Zinseszins-Labor', en: 'Compound Interest Lab' }, s: { de: 'Spiel mit Zinssatz und Laufzeit und sieh, wann exponentielles Wachstum zuschlägt.', en: 'Play with rate and term and see when exponential growth kicks in.' } },
  ];
  const AGES = [{ k: 'cat.anyAge', r: null }, { k: 'cat.vs', r: [6, 10] }, { k: 'cat.s1', r: [10, 14] }, { k: 'cat.s2', r: [14, 19] }];

  /* ------------------------------------------------------------------ render helpers */
  const subjStyle = (k) => `--subj: var(--kr-${k}); --on-subj: var(--kr-on-${k}); --subj-strong: var(--kr-${k}-strong)`;

  const tone = (p, tn) => (tn === 100 ? '#FFFFFF' : pal[p][tn].toUpperCase());
  function renderRoles() {
    $('#roles').innerHTML = ROLES.map((r0) => {
      const r = r0.p ? { ...r0, l: [tone(r0.p, r0.tn[0]), tone(r0.p, r0.tn[1])], k: [tone(r0.p, r0.tn[2]), tone(r0.p, r0.tn[3])] } : r0;
      return `
      <div class="role">
        <div class="role__sw">
          <div style="background:${r.l[0]};color:${r.l[1]}"><span>${t('light')}</span><small>${r.l[0]}</small></div>
          <div style="background:${r.k[0]};color:${r.k[1]}"><span>${t('dark')}</span><small>${r.k[0]}</small></div>
        </div>
        <div class="role__meta"><b>${r.n}</b><span>${esc(t(r.d))}</span><code>--kr-${r.tok}</code></div>
      </div>`;
    }).join('');
  }

  function renderStatic() {
    renderRoles();

    $('#subjects').innerHTML = SUBJECTS.map((s) => `
      <div class="subj heft" style="${subjStyle(s.key)}">${icon(s.icon)}<div><b>${esc(t('subj.' + s.key))}</b><br><code>--kr-${s.key}</code></div></div>`).join('');

    const specs = [
      ['display-lg', 'Lexend 700', 'spec.display'], ['headline-lg', 'Lexend 650', 'spec.headline'], ['headline-sm', 'Lexend 600', 'spec.headline'],
      ['title-lg', 'Atkinson Next 700', 'spec.title'], ['body-lg', 'Atkinson Next 400', 'spec.body'], ['body-md', 'Atkinson Next 400', 'spec.body'],
      ['label-lg', 'Atkinson Next 700', 'spec.label'], ['task-xl', 'Atkinson Mono 600', null],
    ];
    $('#specimen').innerHTML = specs.map(([tok, fam, k]) => `
      <div class="spec"><div class="spec__meta"><b>${tok}</b>${fam}</div>
      <div class="spec__sample" style="font:var(--kr-${tok})">${k ? esc(t(k)) : '3/4 + 1/8 = 7/8 · 0 O 1 l I'}</div></div>`).join('');

    const space = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 24];
    $('#spacing').innerHTML = space.map((n) => `<li><span>space-${n}</span><span>${n * 4}px</span><i style="width:var(--kr-space-${n})"></i></li>`).join('');
    $('#shapes').innerHTML = ['xs', 'sm', 'md', 'lg', 'xl', 'full'].map((s) =>
      `<div class="shape" style="border-radius:var(--kr-shape-${s})">shape-${s}</div>`).join('') +
      `<div class="shape shape--heft heft" style="--subj-strong:var(--kr-accent-strong)">shape-heft</div>`;
    $('#elevations').innerHTML = [0, 1, 2, 3].map((e) =>
      `<div class="elev" style="box-shadow:${e ? `var(--kr-elevation-${e})` : '0 0 0 1px var(--kr-outline-variant)'}">elevation-${e}</div>`).join('');

    const demoChips = [['purpose.practice', true], ['purpose.discover', false], ['purpose.challenge', false], ['purpose.create', true]];
    $('#demo-chips').innerHTML = demoChips.map(([k, on]) => `<button type="button" class="chip" aria-pressed="${on}">${on ? icon('check') : ''}${esc(t(k))}</button>`).join('');

    const lanes = [['lane.standard', '--kr-ease-standard', 'medium-2'], ['lane.decel', '--kr-ease-decelerate', 'medium-4'], ['lane.accel', '--kr-ease-accelerate', 'short-4'], ['lane.bouncy', '--kr-spring-bouncy', 'celebrate'], ['lane.gentle', '--kr-spring-gentle', 'long-1']];
    $('#lanes').innerHTML = lanes.map(([k, e, d]) => `
      <div class="lane"><div class="lane__label">${esc(t(k))}<small>${e.replace('--kr-', '')} · ${d}</small></div>
      <div class="lane__track"><span class="lane__dot" style="transition: left var(--kr-duration-${d}) var(${e})"></span></div></div>`).join('');

    const classes = [['compact', '< 600'], ['medium', '600–839'], ['expanded', '840–1199'], ['large', '1200–1599'], ['xl', '≥ 1600']];
    $('#classes').innerHTML = classes.map(([k, r]) => `<li data-cls="${k}"><b>${esc(t('cls.' + k))}</b><span>${r} px</span></li>`).join('');
    markClass();
  }

  /* ------------------------------------------------------------------ catalog */
  const filter = { subj: null, age: 0 };
  function renderCatalog() {
    $('#f-subject').innerHTML = [`<button type="button" class="chip" data-subj="" aria-pressed="${!filter.subj}">${!filter.subj ? icon('check') : ''}${esc(t('cat.all'))}</button>`]
      .concat(SUBJECTS.map((s) => `<button type="button" class="chip" data-subj="${s.key}" aria-pressed="${filter.subj === s.key}" style="${subjStyle(s.key)}">${filter.subj === s.key ? icon('check') : `<span class="chip__dot" style="--dot:var(--kr-${s.key}-strong)"></span>`}${esc(t('subj.' + s.key))}</button>`)).join('');
    $('#f-age').innerHTML = AGES.map((a, i) => `<button type="button" class="chip" data-age="${i}" aria-pressed="${filter.age === i}">${filter.age === i ? icon('check') : ''}${esc(t(a.k))}</button>`).join('');
    const r = AGES[filter.age].r;
    const list = GAMES.filter((g) => (!filter.subj || g.subj === filter.subj) && (!r || (g.age[0] < r[1] && g.age[1] >= r[0])));
    $('#cards').innerHTML = list.length ? list.map((g, i) => `
      <article class="card heft" style="${subjStyle(g.subj)}; animation-delay:${i * 40}ms">
        <div class="card__thumb" aria-hidden="true">${icon(SUBJECTS.find((x) => x.key === g.subj).icon)}</div>
        <div class="card__body">
          <span class="card__subj">${esc(t('subj.' + g.subj))}${g.isNew ? `<span class="badge badge--accent">${esc(t('comp.new'))}</span>` : ''}</span>
          <h3><button type="button" class="card__open" data-game="${g.id}" aria-haspopup="dialog" aria-label="${esc(t('cat.details', { g: g.t[lang] }))}">${esc(g.t[lang])}</button></h3>
          <div class="card__meta">
            <span class="badge">${g.age[0]}–${g.age[1]}</span>
            <span>${icon('schedule')} ${g.min} ${esc(t('cat.min'))}</span>
          </div>
        </div>
        <button type="button" class="icon-btn icon-btn--accent card__play" aria-label="${esc(t('comp.play'))}: ${esc(g.t[lang])}">${icon('play_arrow')}</button>
      </article>`).join('') : `<p class="empty">${esc(t('cat.empty'))}</p>`;
  }

  const levelOf = (age) => [['level.vs', 6, 10], ['level.s1', 10, 14], ['level.s2', 14, 19]]
    .filter(([, lo, hi]) => age[0] < hi && age[1] > lo).map(([k]) => t(k)).join(' · ');
  function openSheet(id) {
    const g = GAMES.find((x) => x.id === id);
    const sheet = $('#sheet');
    sheet.setAttribute('style', subjStyle(g.subj));
    sheet.innerHTML = `
      <div class="sheet__art" aria-hidden="true"><svg viewBox="0 0 280 132" preserveAspectRatio="xMidYMid meet">${ART[g.art]}</svg></div>
      <div class="sheet__body">
        <div class="sheet__head">
          <div><span class="card__subj">${esc(t('subj.' + g.subj))}</span><h2 id="sheet-title">${esc(g.t[lang])}</h2></div>
          <button type="button" class="icon-btn" data-close aria-label="${esc(t('cat.close'))}">${icon('close')}</button>
        </div>
        <p>${esc(g.s[lang])}</p>
        <dl class="facts">
          <div><dt>${esc(t('cat.ageLabel'))}</dt><dd>${g.age[0]}–${g.age[1]} ${esc(t('cat.years'))}</dd></div>
          <div><dt>${esc(t('cat.level'))}</dt><dd>${esc(levelOf(g.age))}</dd></div>
          <div><dt>${esc(t('cat.duration'))}</dt><dd>${g.min} ${esc(t('cat.min'))}</dd></div>
          <div><dt>${esc(t('cat.purpose'))}</dt><dd>${g.purposes.map((p) => esc(t('purpose.' + p))).join(' · ')}</dd></div>
          <div><dt>${esc(t('cat.offlineLabel'))}</dt><dd>${esc(t('cat.offlineYes'))}</dd></div>
        </dl>
        <button type="button" class="btn btn--play">${icon('play_arrow')}${esc(t('comp.play'))}</button>
      </div>`;
    sheet.showModal();
  }
  $('#cards').addEventListener('click', (e) => { const b = e.target.closest('.card__open'); if (b) openSheet(b.dataset.game); });
  $('#sheet').addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target === e.currentTarget) e.currentTarget.close();
  });
  $('#f-subject').addEventListener('click', (e) => { const b = e.target.closest('[data-subj]'); if (!b) return; filter.subj = b.dataset.subj || null; renderCatalog(); $(`#f-subject [data-subj="${filter.subj ?? ''}"]`).focus(); });
  $('#f-age').addEventListener('click', (e) => { const b = e.target.closest('[data-age]'); if (!b) return; filter.age = +b.dataset.age; renderCatalog(); $(`#f-age [data-age="${filter.age}"]`).focus(); });
  $('#demo-chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.querySelector('.ico')?.remove(); if (on) b.insertAdjacentHTML('afterbegin', icon('check')); });

  /* ------------------------------------------------------------------ sample game */
  const TASKS = [[4, 3], [8, 3], [6, 2], [3, 1], [8, 5], [5, 2], [6, 5], [4, 1]];
  const game = { i: 0, done: [] };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function options(n, k) {
    const right = `${k}/${n}`;
    const wrong = new Set([`${n - k}/${n}`, `${k}/${n + 1}`, `${k + 1}/${n}`, `${n}/${k}`].filter((f) => f !== right && !f.startsWith('0/')));
    const opts = [right, ...[...wrong].slice(0, 2)];
    return opts.sort(() => Math.random() - 0.5);
  }
  function drawPizza(n, k) {
    const R = 100, r = 86, slices = [];
    for (let s = 0; s < n; s++) {
      const a0 = (s / n) * 2 * Math.PI - Math.PI / 2, a1 = ((s + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const p = (a, rad) => `${(Math.cos(a) * rad).toFixed(2)} ${(Math.sin(a) * rad).toFixed(2)}`;
      const d = n === 1 ? `M0 -${r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 -${r}Z` : `M0 0L${p(a0, r)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1, r)}Z`;
      slices.push(`<path class="slice" d="${d}" fill="${s < k ? 'var(--kr-marille-70)' : 'var(--kr-marille-95)'}" stroke="var(--kr-on-surface)" stroke-width="2.5" stroke-linejoin="round"/>`);
      if (s < k) {
        const am = (a0 + a1) / 2;
        slices.push(`<circle cx="${(Math.cos(am) * 52).toFixed(1)}" cy="${(Math.sin(am) * 52).toFixed(1)}" r="9" fill="var(--kr-ziegel-40)" stroke="var(--kr-on-surface)" stroke-width="2"/>`);
      }
    }
    $('#pizza').innerHTML = `<title id="pizza-label">${esc(t('game.pizza', { n, k }))}</title><circle r="${R}" fill="var(--kr-marille-80)" stroke="var(--kr-on-surface)" stroke-width="3"/>${slices.join('')}`;
  }
  function renderProgress() {
    $('#progress').innerHTML = TASKS.map((_, j) => `<li class="${game.done[j] ? 'done' : j === game.i ? 'now' : ''}"></li>`).join('');
  }
  function renderTask() {
    const [n, k] = TASKS[game.i];
    drawPizza(n, k);
    $('#answers').innerHTML = options(n, k).map((o) => `<button type="button" class="answer" data-f="${o}">${o}</button>`).join('');
    $('#feedback').innerHTML = '';
    $('#pizza').classList.remove('is-solved');
    renderProgress();
  }
  $('#answers').addEventListener('click', (e) => {
    const b = e.target.closest('.answer'); if (!b || b.disabled) return;
    const [n, k] = TASKS[game.i];
    const [pn, pd] = b.dataset.f.split('/').map(Number);
    if (pn === k && pd === n) {
      b.classList.add('is-right');
      $$('.answer').forEach((x) => (x.disabled = true));
      game.done[game.i] = true;
      const g = gcd(k, n);
      $('#feedback').innerHTML = `<p class="banner banner--success">${icon('check_circle')}<span>${esc(t('game.right', { f: g > 1 ? `${k}/${n} = ${k / g}/${n / g}` : `${k}/${n}` }))}</span></p>`;
      $('#pizza').classList.add('is-solved');
      const st = $('#stamp'); st.classList.remove('is-on'); void st.offsetWidth; st.classList.add('is-on');
      renderProgress();
      setTimeout(() => { st.classList.remove('is-on'); game.i = (game.i + 1) % TASKS.length; if (game.i === 0) game.done = []; renderTask(); $('.answer')?.focus({ preventScroll: true }); }, 1700);
    } else {
      b.classList.remove('is-wrong'); void b.offsetWidth; b.classList.add('is-wrong');
      $('#feedback').innerHTML = `<p class="banner banner--warning">${icon('lightbulb')}<span>${esc(t('game.wrong'))}</span></p>`;
    }
  });
  $('#fs-btn').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('.game').requestFullscreen(); } catch { /* not allowed in this frame */ }
  });

  /* ------------------------------------------------------------------ motion */
  $('#run-lanes').addEventListener('click', () => { $$('.lane__track').forEach((l) => l.classList.toggle('is-go')); });
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  $('#b-correct').addEventListener('click', () => replay($('#m-correct'), 'is-snap'));
  $('#b-wrong').addEventListener('click', () => replay($('#m-wrong'), 'is-nudge'));
  $('#b-stamp').addEventListener('click', () => replay($('#m-stamp'), 'is-stamp'));

  /* ------------------------------------------------------------------ layout class */
  function markClass() {
    const w = window.innerWidth;
    const k = w < 600 ? 'compact' : w < 840 ? 'medium' : w < 1200 ? 'expanded' : w < 1600 ? 'large' : 'xl';
    $$('#classes li').forEach((li) => { const on = li.dataset.cls === k; li.classList.toggle('is-now', on); li.querySelector('em')?.remove(); if (on) li.insertAdjacentHTML('beforeend', `<em class="sr">${esc(t('cls.now'))}</em>`); });
  }
  const onResize = () => markClass();
  window.addEventListener('resize', onResize);

  /* ------------------------------------------------------------------ palettes + tuner */
  const seeds = { ...DEFAULT_SEEDS };
  let radius = 8, ear = 36;
  const pal = {};
  function computePalettes() {
    for (const [k, v] of Object.entries(SEEDS)) pal[k] = tonalPalette(seeds[k], v.min);
    const root = document.documentElement.style;
    for (const k of Object.keys(pal)) for (const tone of TONES) root.setProperty(`--kr-${k}-${tone}`, pal[k][tone]);
    root.setProperty('--kr-radius-card', `${radius}px`);
    root.setProperty('--kr-ear', `${ear}px`);
  }
  function renderPalettes() {
    $('#palettes').innerHTML = PALETTES.map((p) => `
      <div class="pal"><b>${p.name}</b><div class="pal__tones">${TONES.map((tn) =>
        `<span style="background:${pal[p.v][tn]};color:${tn >= 60 ? pal[p.v][10] : tn === 50 ? '#000' : '#fff'}" title="${p.name} ${tn} ${pal[p.v][tn]}">${tn}</span>`).join('')}</div></div>`).join('');
  }
  function renderTokens() {
    const lines = ['/* Kreide seeds */', ...Object.entries(seeds).map(([k, v]) => `/* ${k}: ${v.toUpperCase()} */`), ':root {'];
    for (const k of Object.keys(pal)) for (const half of [TONES.slice(0, 5), TONES.slice(5)]) lines.push('  ' + half.map((tn) => `--kr-${k}-${tn}: ${pal[k][tn]};`).join(' '));
    lines.push(`  --kr-radius-card: ${radius}px; --kr-ear: ${ear}px;`, '}');
    $('#tokens-out').textContent = lines.join('\n');
  }
  function renderTuner() {
    $('#tuner').innerHTML = Object.entries(SEEDS).map(([k, v]) => `
      <div class="seed"><input type="color" id="seed-${k}" value="${seeds[k]}" aria-describedby="seed-${k}-hex">
      <label for="seed-${k}"><b>${esc(t(v.label))}</b><span id="seed-${k}-hex">${seeds[k].toUpperCase()}</span></label>
      <button type="button" class="btn btn--text" data-reset="${k}">${esc(t('tune.reset'))}</button></div>`).join('') + `
      <div class="range"><label for="radius">${esc(t('tune.radius'))}<span>${radius}px</span></label><input type="range" id="radius" min="4" max="14" step="1" value="${radius}"></div>
      <div class="range"><label for="ear">${esc(t('tune.ear'))}<span>${ear}px</span></label><input type="range" id="ear" min="24" max="48" step="2" value="${ear}"></div>`;
  }
  function applyTuning() { computePalettes(); renderPalettes(); renderRoles(); renderTokens(); }
  $('#tuner').addEventListener('input', (e) => {
    const el = e.target;
    if (el.id.startsWith('seed-')) { const k = el.id.slice(5); seeds[k] = el.value; $(`#seed-${k}-hex`).textContent = el.value.toUpperCase(); }
    if (el.id === 'radius') { radius = +el.value; el.previousElementSibling.lastElementChild.textContent = `${radius}px`; }
    if (el.id === 'ear') { ear = +el.value; el.previousElementSibling.lastElementChild.textContent = `${ear}px`; }
    applyTuning();
  });
  $('#tuner').addEventListener('click', (e) => {
    const b = e.target.closest('[data-reset]'); if (!b) return;
    const k = b.dataset.reset; seeds[k] = DEFAULT_SEEDS[k]; $(`#seed-${k}`).value = seeds[k]; $(`#seed-${k}-hex`).textContent = seeds[k].toUpperCase(); applyTuning();
  });
  $('#copy').addEventListener('click', async () => {
    const label = $('#copy span');
    try { await navigator.clipboard.writeText($('#tokens-out').textContent); label.textContent = t('tune.copied'); setTimeout(() => (label.textContent = t('tune.copy')), 1600); }
    catch { const sel = getSelection(); const r = document.createRange(); r.selectNodeContents($('#tokens-out')); sel.removeAllRanges(); sel.addRange(r); }
  });

  /* ------------------------------------------------------------------ theme + language */
  const MODES = ['auto', 'light', 'dark'];
  let mode = MODES.includes(document.documentElement.dataset.theme) ? document.documentElement.dataset.theme : 'auto';
  function applyTheme() {
    if (mode === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = mode;
    const b = $('#theme-btn');
    b.innerHTML = icon(mode === 'dark' ? 'dark_mode' : mode === 'light' ? 'light_mode' : 'contrast');
    b.setAttribute('aria-label', t('theme', { m: t('theme.' + mode) }));
    b.title = b.getAttribute('aria-label');
  }
  $('#theme-btn').addEventListener('click', () => { mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; applyTheme(); });

  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-label]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    renderStatic(); renderCatalog(); renderTuner(); applyTheme();
    renderSmiles(); renderSketches();
    const [n, k] = TASKS[game.i]; drawPizza(n, k);
    $('#feedback').innerHTML = '';
  }
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.lang; applyLang(); }));

  /* ------------------------------------------------------------------ nav highlight */
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) $$('.nav a').forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => io.observe(s));

  /* ------------------------------------------------------------------ logo */
  const LOGO = $('.brand__mark').innerHTML;
  const logo = (variant = 'color') => `<svg class="logo${variant === 'color' ? '' : ' logo--' + variant}" viewBox="0 0 32 32" aria-hidden="true">${LOGO}</svg>`;
  $('#logo-hero').innerHTML = logo();
  $('#logo-sizes').innerHTML = logo() + logo() + logo();
  $$('[data-logo]').forEach((el) => { el.innerHTML = logo(el.dataset.logo); });
  $('#logo-hero').addEventListener('click', () => replay($('#logo-hero .logo'), 'is-winking'));

  // Smile variants for review; the chosen one is written into every logo on the page.
  const SMILES = [
    { id: 'soft', d: 'M12.2 18.2c1.7 2.6 6.6 2.9 8.9-.4', label: { de: 'Sanft · Empfehlung', en: 'Soft · recommended' } },
    { id: 'smirk', d: 'M11.6 19.8c3.4 1.4 7.2.9 9.6-2.2', label: { de: 'Einseitig', en: 'One-sided' } },
    { id: 'open', d: 'M11.8 17.4h9.4a4.7 4.7 0 0 1-9.4 0Z', fill: true, label: { de: 'Offen lachend', en: 'Open laugh' } },
    { id: 'wide', d: 'M9.8 18.4c2.8 4 9.6 3.9 13-.9', label: { de: 'Bisher', en: 'Previous' } },
  ];
  let smile = 'soft';
  const smileEl = (sm) => (sm.fill ? `<path class="logo__mouth" d="${sm.d}"/>` : `<path class="logo__smile" d="${sm.d}"/>`);
  const withSmile = (sm) => { const t = document.createElement('template'); t.innerHTML = `<svg>${LOGO}</svg>`; t.content.querySelector('.logo__smile, .logo__mouth').outerHTML = smileEl(sm); return t.content.firstChild.innerHTML; };
  function renderSmiles() {
    $('#smiles').innerHTML = SMILES.map((sm) => `<button type="button" role="radio" aria-checked="${sm.id === smile}" data-smile="${sm.id}">
      <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">${withSmile(sm)}</svg><small>${esc(sm.label[lang])}</small></button>`).join('');
  }
  $('#smiles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-smile]'); if (!b) return;
    smile = b.dataset.smile; const sm = SMILES.find((x) => x.id === smile);
    $$('svg.logo').forEach((svg) => { const old = svg.querySelector('.logo__smile, .logo__mouth'); if (old && !svg.closest('#sketches')) old.outerHTML = smileEl(sm); });
    renderSmiles();
  });
  renderSmiles();

  /* ------------------------------------------------------------------ logo sketches */
  // Clean redraws of Lukas's sketches: page 26 units wide inside the 32 viewBox, every
  // anchor sits on a thirds or golden-ratio grid line. Tapping one uses it everywhere.
  // Logo generator: square page 3..29 (26 units) on a 32 grid.
  function sketchSvg(o, { grid = false } = {}) {
    const L = 3, T = 3, S = 26, R = L + S, B = T + S, r = o.r ?? 3.2, rf = o.rf ?? 1.6;
    const x0 = L + S * (1 - o.earW), y0 = T + S * o.earH;
    const page = `M${L + r} ${T}H${x0}L${R} ${y0}V${B - r}A${r} ${r} 0 0 1 ${R - r} ${B}H${L + r}A${r} ${r} 0 0 1 ${L} ${B - r}V${T + r}A${r} ${r} 0 0 1 ${L + r} ${T}Z`;
    const flap = `M${x0} ${T}V${y0 - rf}A${rf} ${rf} 0 0 0 ${x0 + rf} ${y0}H${R}Z`;
    const ex = o.eyes.map((f) => L + S * f), ey = T + S * o.eyeY, ew = o.eyeW ?? 2.2, eh = o.eyeH ?? 4.2;
    const eyes = ex.map((x) => `<rect class="logo__ink" x="${(x - ew / 2).toFixed(2)}" y="${(ey - eh / 2).toFixed(2)}" width="${ew}" height="${eh}" rx="${ew / 2}"/>`).join('');
    const [sx1, sx2] = o.smile.x.map((f) => L + S * f), sy = T + S * o.smile.y, lift = o.smile.lift ?? 0, depth = o.smile.depth ?? 1.7;
    const smile = `<path class="logo__smile" d="M${sx1.toFixed(2)} ${sy.toFixed(2)}C${(sx1 + (sx2 - sx1) * 0.3).toFixed(2)} ${(sy + depth).toFixed(2)} ${(sx1 + (sx2 - sx1) * 0.75).toFixed(2)} ${(sy + depth * 0.9 - lift).toFixed(2)} ${sx2.toFixed(2)} ${(sy - lift).toFixed(2)}"/>`;
    const lines = grid ? (o.grid === 'golden' ? [0.382, 0.618] : [1 / 3, 2 / 3]).flatMap((f) => [`<path d="M${L + S * f} ${T - 2}V${B + 2}"/>`, `<path d="M${L - 2} ${T + S * f}H${R + 2}"/>`]).join('') : '';
    return `<path class="logo__page" d="${page}"/><path class="logo__wink" d="${flap}"/>${eyes}${smile}${grid ? `<g class="logo__grid">${lines}</g>` : ''}`;
  }
  const SKETCHES = [
    { id: 'third-wide', grid: 'thirds', earW: 2 / 3, earH: 1 / 3, eyes: [1 / 3, 2 / 3], eyeY: 0.5, smile: { x: [0.38, 0.62], y: 0.69, lift: 0.3 },
      label: { de: 'Drittel, breites Ohr', en: 'Thirds, wide ear' } },
    { id: 'third-corner', grid: 'thirds', earW: 1 / 3, earH: 1 / 3, eyes: [1 / 3, 2 / 3], eyeY: 0.45, smile: { x: [1 / 3, 0.6], y: 0.66, lift: 1.4, depth: 1.5 },
      label: { de: 'Drittel, Eckohr, einseitig', en: 'Thirds, corner ear, one-sided' } },
    { id: 'golden-wide', grid: 'golden', earW: 0.618, earH: 0.236, eyes: [0.382, 0.618], eyeY: 0.47, smile: { x: [0.382, 0.618], y: 0.66, lift: 0.3 },
      label: { de: 'Goldener Schnitt, flaches Ohr', en: 'Golden ratio, flat ear' } },
    { id: 'golden-corner', grid: 'golden', earW: 0.382, earH: 0.382, eyes: [0.382, 0.618], eyeY: 0.5, smile: { x: [0.382, 0.618], y: 0.68, lift: 0.9 },
      label: { de: 'Goldener Schnitt, Eckohr', en: 'Golden ratio, corner ear' } },
  ];
  let sketch = null;
  function renderSketches() {
    $('#sketches').innerHTML = SKETCHES.map((sk) => `<button type="button" class="sketch" role="radio" aria-checked="${sk.id === sketch}" data-sketch="${sk.id}">
      <svg class="logo logo--grid" viewBox="0 0 32 32" aria-hidden="true">${sketchSvg(sk, { grid: true })}</svg>
      <span class="sketch__small">${[40, 24, 16].map((s) => `<svg class="logo" viewBox="0 0 32 32" width="${s}" height="${s}" aria-hidden="true">${sketchSvg(sk)}</svg>`).join('')}</span>
      <small>${esc(sk.label[lang])}</small></button>`).join('');
  }
  $('#sketches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sketch]'); if (!b) return;
    sketch = b.dataset.sketch; const sk = SKETCHES.find((x) => x.id === sketch);
    $$('svg.logo').forEach((svg) => { if (!svg.closest('#sketches, #smiles')) svg.innerHTML = sketchSvg(sk); });
    renderSketches();
  });
  renderSketches();

  /* ------------------------------------------------------------------ boot */
  $$('[data-icon]').forEach((el) => { if (!el.innerHTML.trim()) el.innerHTML = icon(el.dataset.icon); });
  computePalettes();
  applyLang();
  renderTask();
  renderPalettes();
  renderTokens();
}
