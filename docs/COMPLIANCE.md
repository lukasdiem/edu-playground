# Compliance: Austrian law, DSGVO, accessibility

This is an engineering guideline, not legal advice. Before the site is promoted to schools, and in any
case before a teacher dashboard or other server-side processing exists, have it checked by a lawyer or
the school's data protection officer.

## Legal frame (Austria)

| Topic | Source | What it means for us |
|---|---|---|
| Data protection | DSGVO (EU GDPR) + Datenschutzgesetz (DSG) | Data minimisation (Art. 5), privacy by design and by default (Art. 25). Best: process no personal data at all. |
| Children's consent | § 4 Abs. 4 DSG | Consent-based processing for under-14s needs a guardian's consent. We avoid the problem by not processing personal data. |
| Storage on the device | § 165 Abs. 3 TKG 2021 (ePrivacy) | Writing to the browser (`sessionStorage`, cookies, …) is allowed without consent only when strictly necessary for a service the user asked for. Game state during play qualifies; analytics would not. |
| Imprint | § 25 Abs 5 MedienG (§ 5 ECG only if the site becomes commercial) | A private, non-commercial site needs the "kleine Offenlegung": name and Wohnort of the Medieninhaber. We add the grundlegende Richtung voluntarily. Owner data lives only in `apps/portal/src/legal.ts`. |
| Hosting logs | Art. 6 Abs. 1 lit. f, Art. 45 DSGVO | GitHub Pages logs visitors' IP addresses for security. The Datenschutz page names GitHub as host, the logs, the legal basis and the US transfer. |
| Third-party resources | DSGVO, Austrian warning-letter wave 2022 on remote Google Fonts | Loading fonts, scripts or images from other servers sends the visitor's IP address there. All assets are self-hosted. |
| Accessibility | Web-Zugänglichkeits-Gesetz (public bodies), Barrierefreiheitsgesetz, EN 301 549 | Schools may only use accessible tools. We target WCAG 2.2 AA. |
| Youth protection | general | No ads, no in-app purchases, no external links without a clear notice, no chat between users. |

## Rules for every game and page

1. **No personal data.** No names, e-mail, age, class, photos, voice or free-text that could identify a
   student. If a game asks for a nickname for fun, keep it in memory or `sessionStorage` only.
2. **`sessionStorage` only**, through `packages/storage`. Store the minimum: progress and settings.
3. **No third-party requests at runtime.** A Playwright test fails the build if any request leaves the
   site's origin.
4. **No analytics, tracking pixels, fingerprinting or error reporting services.**
5. **No cookies.** If ever needed, they must be strictly necessary and documented here first.
6. **Service worker caches only static assets.** Never responses containing user data.
7. **Declare storage in the manifest** (`privacy.stores`). The portal's Datenschutz page lists it
   automatically, so the privacy notice can never drift from the code.
8. **No dark patterns.** No streak guilt, countdowns that pressure, loot boxes, or variable rewards
   designed to keep children playing longer than they want. Motivation comes from mastery and
   curiosity.
9. **External links** (e.g. to further reading) open only after a clear "you are leaving the site"
   step and never carry tracking parameters.

## Pages the portal must have

- **Impressum / Offenlegung** (DE and EN) at `impressum/` and `en/imprint/`.
- **Datenschutz** (DE and EN) at `datenschutz/` and `en/privacy/` – plain-language explanation for
  students, teachers and parents: what is stored (generated from manifests), where (only this browser
  tab), for how long (until the tab is closed), that nothing is sent to us or anyone else, the host
  (GitHub Pages) and its server logs, the controller, the rights under Art. 15–21 and the complaint
  authority.
- The portal footer and every game and app link both pages (`SITE_PAGES` in `packages/game-sdk`).
- **Barrierefreiheitserklärung** (accessibility statement) once the first games are stable.

## Future: teacher dashboard

Goal: a teacher sees how a class performs without anyone's real identity. Constraints for when it is
designed:

- **Opt-in per class, started by the teacher.** The teacher creates a class and gets a shareable link
  or code. Without that link a game behaves exactly as today.
- **Pseudonymous tokens, generated on the device.** Students pick from generated codes (e.g. an animal
  plus a number); no free-text names. The teacher maps codes to students offline, on paper, if at all.
- **Aggregate where possible.** Prefer class-level statistics; per-token detail only where it helps
  teaching.
- **Minimal payload.** Game id, task type, correct/incorrect, timestamp rounded to the day. No device
  data, no IP logging beyond what the host needs, no free text.
- **Short retention** (e.g. end of school year) with automatic deletion; the teacher can delete a class
  at any time.
- **EU hosting**, a data processing agreement (Art. 28) with the host, and a records-of-processing
  entry. Pseudonymous data is still personal data under DSGVO, so a data protection impact assessment
  (Art. 35) is likely needed because the users are children.
- Teacher accounts, if any, use the minimum (e.g. a magic link to a school e-mail or a secret admin
  link), never student accounts.
- It needs a backend, so it is out of scope for the GitHub Pages deployment.
