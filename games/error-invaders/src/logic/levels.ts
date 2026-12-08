/**
 * Starter levels: typical mistakes of beginners (A1–A2) with German or English as first language.
 * Syntax: see sentence.ts. Every rule is one short line in German and English.
 */
import type { Category, LocalizedText, SentenceSet } from './sets.ts';

interface Entry {
  text: string;
  de: string;
  en: string;
  category?: Category;
}

interface LevelDef {
  id: string;
  category: Category | null;
  title: LocalizedText;
  entries: Entry[];
}

const DEFS: LevelDef[] = [
  {
    id: 'ser-estar',
    category: 'serEstar',
    title: { de: 'ser oder estar?', en: 'ser or estar?' },
    entries: [
      { text: 'Yo [soy|estoy] cansado.', de: 'Zustände und Gefühle → estar.', en: 'States and feelings → estar.' },
      { text: 'Madrid [está|es] una ciudad grande.', de: 'Beschreiben, was etwas ist → ser.', en: 'Saying what something is → ser.' },
      { text: 'Mi hermano [es|está] en el colegio.', de: 'Wo jemand ist → estar.', en: 'Where someone is → estar.' },
      { text: 'Hoy [está|es] lunes.', de: 'Tage und Daten → ser.', en: 'Days and dates → ser.' },
      { text: 'La sopa [es|está] fría.', de: 'Wie etwas gerade ist → estar.', en: 'How something is right now → estar.' },
      { text: 'Nosotros [estamos|somos] hermanos.', de: 'Beziehungen → ser.', en: 'Relationships → ser.' },
      { text: 'Mi madre [está|es] profesora.', de: 'Berufe → ser.', en: 'Jobs → ser.' },
      { text: '¿Dónde [es|está] el baño?', de: 'Wo etwas ist → estar.', en: 'Where something is → estar.' },
      { text: 'Los chicos [son|están] contentos hoy.', de: 'Stimmung heute → estar.', en: 'Today’s mood → estar.' },
      { text: 'Mi padre [está|es] austriaco.', de: 'Herkunft und Nationalität → ser.', en: 'Origin and nationality → ser.' },
      { text: 'Estoy muy contento hoy.', de: 'Richtig! Gefühl heute → estar.', en: 'Correct! Feeling today → estar.' },
      { text: 'Mi hermana es médica.', de: 'Richtig! Beruf → ser.', en: 'Correct! Job → ser.' },
      { text: 'El libro está en la mesa.', de: 'Richtig! Wo etwas ist → estar.', en: 'Correct! Where something is → estar.' },
      { text: 'Somos de Viena.', de: 'Richtig! Herkunft → ser.', en: 'Correct! Origin → ser.' },
    ],
  },
  {
    id: 'genero',
    category: 'gender',
    title: { de: 'der, die, el, la', en: 'Gender and agreement' },
    entries: [
      { text: '[La|El] agua está fría.', de: 'Weiblich, aber betontes a- am Anfang: el agua.', en: 'Feminine, but stressed a- at the start: el agua.' },
      { text: '[El|La] mano de Pedro está sucia.', de: 'mano ist weiblich, obwohl es auf -o endet.', en: 'mano is feminine although it ends in -o.' },
      { text: '[La|El] problema es difícil.', de: 'Viele Wörter auf -ma sind männlich: el problema.', en: 'Many nouns in -ma are masculine: el problema.' },
      { text: '[El|La] foto es muy bonita.', de: 'la foto ist kurz für la fotografía.', en: 'la foto is short for la fotografía.' },
      { text: 'Tengo una casa [pequeño|pequeña].', de: 'Das Adjektiv passt sich an: una casa pequeña.', en: 'The adjective agrees: una casa pequeña.' },
      { text: 'Las chicas son [simpáticos|simpáticas].', de: 'Adjektive passen zu Geschlecht und Zahl.', en: 'Adjectives match gender and number.' },
      { text: 'Hoy es [una|un] día bonito.', de: 'día ist männlich, obwohl es auf -a endet.', en: 'día is masculine although it ends in -a.' },
      { text: 'Me gustan [los|las] flores rojas.', de: 'la flor ist weiblich: las flores.', en: 'flor is feminine: las flores.' },
      { text: 'Mi camiseta es [rojo|roja].', de: 'camiseta ist weiblich → roja.', en: 'camiseta is feminine → roja.' },
      { text: '[La|El] mapa está en la mesa.', de: 'mapa ist männlich: el mapa.', en: 'mapa is masculine: el mapa.' },
      { text: 'La mano está fría.', de: 'Richtig! mano ist weiblich.', en: 'Correct! mano is feminine.' },
      { text: 'El sistema es nuevo.', de: 'Richtig! sistema ist männlich.', en: 'Correct! sistema is masculine.' },
      { text: 'El aula es grande.', de: 'Richtig! aula ist weiblich, nimmt aber el (betontes a-).', en: 'Correct! aula is feminine but takes el (stressed a-).' },
      { text: 'Las casas son blancas.', de: 'Richtig! Weiblich, Mehrzahl → blancas.', en: 'Correct! Feminine plural → blancas.' },
    ],
  },
  {
    id: 'gustar',
    category: 'gustar',
    title: { de: 'Me gusta …', en: 'Me gusta …' },
    entries: [
      { text: 'Me [gusto|gusta] el chocolate.', de: 'Das Verb richtet sich nach dem, was gefällt.', en: 'The verb agrees with the thing that is liked.' },
      { text: 'Me [gusta|gustan] las tapas.', de: 'Mehrere Dinge gefallen → gustan.', en: 'Several things are liked → gustan.' },
      { text: '[Yo|A mí] me gusta bailar.', de: 'Bei gustar sagt man a mí, nicht yo.', en: 'With gustar say a mí, not yo.' },
      { text: '¿Te [gustas|gusta] el fútbol?', de: 'Es gefällt el fútbol → gusta.', en: 'El fútbol is liked → gusta.' },
      { text: 'A mi hermana le [gustan|gusta] la música.', de: 'Eine Sache gefällt → gusta.', en: 'One thing is liked → gusta.' },
      { text: '[Nosotros|A nosotros] nos gustan los perros.', de: 'Bei gustar: a nosotros, nicht nosotros.', en: 'With gustar: a nosotros, not nosotros.' },
      { text: 'A Pablo [lo|le] gusta leer.', de: 'Bei gustar steht le (ihm, ihr).', en: 'gustar takes le (to him, to her).' },
      { text: 'Me [gusta|gustan] los gatos.', de: 'los gatos sind mehrere → gustan.', en: 'los gatos are several → gustan.' },
      { text: '¿Os [gusta|gustan] las películas de terror?', de: 'Mehrere Filme gefallen → gustan.', en: 'Several films are liked → gustan.' },
      { text: 'A ellos les [gustan|gusta] jugar al fútbol.', de: 'Vor einem Verb (jugar) steht gusta.', en: 'Before a verb (jugar) use gusta.' },
      { text: 'Me gustan los libros.', de: 'Richtig! Mehrere Bücher → gustan.', en: 'Correct! Several books → gustan.' },
      { text: 'A mi madre le gusta cocinar.', de: 'Richtig! Vor einem Verb steht gusta.', en: 'Correct! Before a verb use gusta.' },
      { text: '¿Te gusta el helado?', de: 'Richtig! Eine Sache gefällt → gusta.', en: 'Correct! One thing is liked → gusta.' },
      { text: 'Nos gusta la playa.', de: 'Richtig! la playa gefällt → gusta.', en: 'Correct! la playa is liked → gusta.' },
    ],
  },
  {
    id: 'por-para',
    category: 'porPara',
    title: { de: 'por oder para?', en: 'por or para?' },
    entries: [
      { text: 'Este regalo es [por|para] ti.', de: 'Für wen etwas ist → para.', en: 'Who something is for → para.' },
      { text: 'Gracias [para|por] tu ayuda.', de: 'Danke für … → gracias por.', en: 'Thanks for … → gracias por.' },
      { text: 'Estudio mucho [por|para] aprobar el examen.', de: 'Zweck (um … zu) → para.', en: 'Purpose (in order to) → para.' },
      { text: 'Caminamos [para|por] el parque.', de: 'Durch einen Ort → por.', en: 'Through a place → por.' },
      { text: '[Por|Para] mí, el español es fácil.', de: 'Meinung (für mich) → para mí.', en: 'Opinion (to me) → para mí.' },
      { text: 'Hablo con mi abuela [para|por] teléfono.', de: 'Mittel (per Telefon) → por.', en: 'Means (by phone) → por.' },
      { text: 'Necesito el libro [por|para] el lunes.', de: 'Frist (bis Montag) → para.', en: 'Deadline (by Monday) → para.' },
      { text: 'Compré la bici [para|por] cien euros.', de: 'Preis und Tausch → por.', en: 'Price and exchange → por.' },
      { text: 'Voy al cine dos veces [para|por] semana.', de: 'Wie oft pro … → por.', en: 'How often per … → por.' },
      { text: 'Estudio [para|por] la mañana.', de: 'Tageszeit → por la mañana.', en: 'Time of day → por la mañana.' },
      { text: 'Gracias por el regalo.', de: 'Richtig! Danke für → gracias por.', en: 'Correct! Thanks for → gracias por.' },
      { text: 'Este libro es para mi hermano.', de: 'Richtig! Für wen → para.', en: 'Correct! Who it is for → para.' },
      { text: 'Paseamos por la ciudad.', de: 'Richtig! Durch einen Ort → por.', en: 'Correct! Through a place → por.' },
      { text: 'Estudio para ser médico.', de: 'Richtig! Zweck (um … zu) → para.', en: 'Correct! Purpose (in order to) → para.' },
    ],
  },
  {
    id: 'falsos-amigos',
    category: 'falseFriends',
    title: { de: 'Falsche Freunde', en: 'False friends' },
    entries: [
      { text: 'Estoy muy [embarazada|avergonzada] porque olvidé tu cumpleaños.', de: 'embarazada heißt schwanger! Peinlich → avergonzada.', en: 'embarazada means pregnant! Embarrassed → avergonzada.' },
      { text: 'Saco libros de la [librería|biblioteca] del colegio.', de: 'librería = Buchhandlung, Bibliothek = biblioteca.', en: 'librería = bookshop, library = biblioteca.' },
      { text: 'Busco la [éxito|salida] del metro.', de: 'éxito = Erfolg, Ausgang = salida.', en: 'éxito = success, exit = salida.' },
      { text: 'Hace frío, me pongo el [mantel|abrigo].', de: 'el mantel = Tischtuch! Mantel = el abrigo.', en: 'el mantel = tablecloth! Coat = el abrigo.' },
      { text: 'Mi hermano tiene 15 años y va al [gimnasio|instituto].', de: 'gimnasio = Fitnessstudio. Gymnasium = instituto.', en: 'gimnasio = gym. Secondary school = instituto.' },
      { text: 'No es mi hermano, [actualmente|en realidad] es mi primo.', de: 'actualmente = zurzeit, eigentlich = en realidad.', en: 'actualmente = currently, actually = en realidad.' },
      { text: 'En el salón hay una [carpeta|alfombra] roja.', de: 'carpeta = Mappe, Teppich = alfombra.', en: 'carpeta = folder, carpet = alfombra.' },
      { text: 'Te [introduzco|presento] a mi amiga Laura.', de: 'Jemanden vorstellen = presentar.', en: 'Introduce someone = presentar.' },
      { text: 'Tengo dos [cartas|entradas] para el concierto.', de: 'carta = Brief, Eintrittskarte = entrada.', en: 'carta = letter, ticket = entrada.' },
      { text: 'Ana es muy [sensible|sensata] y nunca hace tonterías.', de: 'sensible = empfindlich, vernünftig = sensata.', en: 'sensible = sensitive, sensible (EN) = sensata.' },
      { text: 'La biblioteca abre a las nueve.', de: 'Richtig! Bibliothek = biblioteca.', en: 'Correct! Library = biblioteca.' },
      { text: 'Compré un libro en la librería.', de: 'Richtig! librería = Buchhandlung.', en: 'Correct! librería = bookshop.' },
      { text: 'Pongo el mantel en la mesa.', de: 'Richtig! el mantel = Tischtuch.', en: 'Correct! el mantel = tablecloth.' },
      { text: 'Voy al gimnasio los lunes.', de: 'Richtig! gimnasio = Fitnessstudio.', en: 'Correct! gimnasio = gym.' },
    ],
  },
  {
    id: 'tildes',
    category: 'accents',
    title: { de: 'Akzente', en: 'Accents' },
    entries: [
      { text: 'Mi mamá [esta|está] en casa.', de: 'está (ist) hat einen Akzent, esta heißt diese.', en: 'está (is) has an accent, esta means this.' },
      { text: '¿[Que|Qué] quieres comer?', de: 'Fragewörter tragen einen Akzent: qué.', en: 'Question words carry an accent: qué.' },
      { text: '¿[Donde|Dónde] vives?', de: 'Fragewörter tragen einen Akzent: dónde.', en: 'Question words carry an accent: dónde.' },
      { text: '[El|Él] es mi mejor amigo.', de: 'él = er, el = der.', en: 'él = he, el = the.' },
      { text: '¿[Tu|Tú] hablas español?', de: 'tú = du, tu = dein.', en: 'tú = you, tu = your.' },
      { text: 'Mi hermano tiene [mas|más] libros que yo.', de: 'más = mehr.', en: 'más = more.' },
      { text: '¿Vienes? [Si|Sí], claro.', de: 'sí = ja, si = wenn.', en: 'sí = yes, si = if.' },
      { text: 'Me gusta la [musica|música] pop.', de: 'Betonung auf mú-: música.', en: 'Stress on mú-: música.' },
      { text: 'Mañana vamos al cine [tambien|también].', de: 'Betonung auf der letzten Silbe nach -n: también.', en: 'Last-syllable stress after -n: también.' },
      { text: '¿[Cuando|Cuándo] empieza la clase?', de: 'Fragewörter tragen einen Akzent: cuándo.', en: 'Question words carry an accent: cuándo.' },
      { text: 'Esta mesa es nueva.', de: 'Richtig! esta (diese) ohne Akzent.', en: 'Correct! esta (this) has no accent.' },
      { text: 'Si tienes tiempo, ven.', de: 'Richtig! si = wenn, ohne Akzent.', en: 'Correct! si = if, no accent.' },
      { text: 'Tu casa es bonita.', de: 'Richtig! tu = dein, ohne Akzent.', en: 'Correct! tu = your, no accent.' },
      { text: '¿Qué hora es?', de: 'Richtig! Fragewort mit Akzent.', en: 'Correct! Question word with accent.' },
    ],
  },
  {
    id: 'mezcla',
    category: null,
    title: { de: 'Mix: Fehler oder nicht?', en: 'Mix: mistake or not?' },
    entries: [
      { text: 'Mi amigo [es|está] triste hoy.', de: 'Gefühl heute → estar.', en: 'Feeling today → estar.', category: 'serEstar' },
      { text: 'El agua está muy fría.', de: 'Richtig! agua ist weiblich, nimmt aber el.', en: 'Correct! agua is feminine but takes el.', category: 'gender' },
      { text: 'A mí me [gusta|gustan] los perros.', de: 'Mehrere Hunde gefallen → gustan.', en: 'Several dogs are liked → gustan.', category: 'gustar' },
      { text: 'Gracias por la invitación.', de: 'Richtig! Danke für → gracias por.', en: 'Correct! Thanks for → gracias por.', category: 'porPara' },
      { text: 'Este café es [por|para] mi madre.', de: 'Für wen etwas ist → para.', en: 'Who something is for → para.', category: 'porPara' },
      { text: '¿Dónde está la estación?', de: 'Richtig! Ort → estar, Fragewort mit Akzent.', en: 'Correct! Location → estar, question word with accent.', category: 'accents' },
      { text: '[La|El] problema no es grave.', de: 'problema ist männlich: el problema.', en: 'problema is masculine: el problema.', category: 'gender' },
      { text: 'Mi abrigo es azul.', de: 'Richtig! Mantel = el abrigo.', en: 'Correct! Coat = el abrigo.', category: 'falseFriends' },
      { text: 'Las niñas están [cansados|cansadas].', de: 'niñas ist weiblich, Mehrzahl → cansadas.', en: 'niñas is feminine plural → cansadas.', category: 'gender' },
      { text: 'Hoy es martes y estoy contento.', de: 'Richtig! Tag → ser, Gefühl → estar.', en: 'Correct! Day → ser, feeling → estar.', category: 'serEstar' },
      { text: '¿[Como|Cómo] te llamas?', de: 'Fragewörter tragen einen Akzent: cómo.', en: 'Question words carry an accent: cómo.', category: 'accents' },
      { text: 'Esta casa es muy bonita.', de: 'Richtig! esta (diese) ohne Akzent.', en: 'Correct! esta (this) has no accent.', category: 'accents' },
    ],
  },
];

export const STARTER_LEVELS: SentenceSet[] = DEFS.map((d) => ({
  id: d.id,
  title: d.title,
  source: 'starter',
  items: d.entries.map((e) => {
    const category = e.category ?? d.category;
    return { text: e.text, rule: { de: e.de, en: e.en }, ...(category ? { category } : {}) };
  }),
}));
