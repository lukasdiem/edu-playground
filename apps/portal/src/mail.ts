/**
 * Keeps an e-mail address out of the plain HTML so simple address harvesters miss it. The page
 * carries an encoded string; a small script decodes it into a normal mailto: link in the browser.
 */
export function encodeMail(address: string): string {
  const reversed = [...address].reverse().join('');
  return btoa(String.fromCharCode(...new TextEncoder().encode(reversed)));
}

export function decodeMail(encoded: string): string {
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  return [...new TextDecoder().decode(bytes)].reverse().join('');
}

/** Readable fallback without JavaScript: "name [at] example [dot] org". */
export function spokenMail(address: string, at: string, dot: string): string {
  return address.replace('@', ` [${at}] `).replaceAll('.', ` [${dot}] `);
}

/** Turns every `[data-mail]` placeholder into a mailto: link. */
export function revealMail(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-mail]')) {
    const address = decodeMail(el.dataset.mail ?? '');
    const a = document.createElement('a');
    a.href = `mailto:${address}`;
    a.textContent = address;
    el.replaceWith(a);
  }
}
