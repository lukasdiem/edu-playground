/**
 * Who is responsible for the site (Medieninhaber, DSGVO controller). The only personal data in the
 * repository, kept in one place so the Impressum and the Datenschutz page cannot disagree.
 */
export const OWNER = {
  name: 'Lukas Diem',
  /** § 25 Abs 5 MedienG asks for the Wohnort only; no street address. */
  place: '6850 Dornbirn, Österreich',
  /**
   * How visitors reach the owner about privacy (Art. 13 Abs. 1 lit. a DSGVO). Rendered through
   * Mail.astro: encoded in the HTML, decoded into a mailto: link by a script. Empty until chosen.
   */
  email: '',
} as const;

/** The Austrian data protection authority, where anyone can lodge a complaint (Art. 77 DSGVO). */
export const AUTHORITY = {
  name: 'Österreichische Datenschutzbehörde',
  address: 'Barichgasse 40–42, 1030 Wien',
  web: 'https://www.dsb.gv.at/',
} as const;

/** GitHub, the host. Shown as text: external links need a "leaving the site" step (docs/COMPLIANCE.md). */
export const HOST = {
  name: 'GitHub, Inc.',
  address: '88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA',
} as const;

/** GitHub's privacy statement, named (not linked) in the hosting section. */
export const HOST_PRIVACY_URL = 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement';
