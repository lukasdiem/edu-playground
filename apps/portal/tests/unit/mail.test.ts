import { describe, expect, it } from 'vitest';
import { decodeMail, encodeMail, spokenMail } from '../../src/mail.ts';

describe('spam-resistant e-mail', () => {
  it('never puts the address or its parts in plain text', () => {
    const encoded = encodeMail('kontakt@beispiel.at');
    expect(encoded).not.toContain('@');
    expect(encoded).not.toContain('kontakt');
    expect(encoded).not.toContain('beispiel');
  });

  it('decodes back to the same address, also with umlauts', () => {
    for (const a of ['kontakt@beispiel.at', 'jänner@straße.at']) expect(decodeMail(encodeMail(a))).toBe(a);
  });

  it('has a readable fallback without JavaScript', () => {
    expect(spokenMail('kontakt@beispiel.at', 'at', 'Punkt')).toBe('kontakt [at] beispiel [Punkt] at');
  });
});
