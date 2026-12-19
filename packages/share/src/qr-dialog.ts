/**
 * A full-screen dialog with a big QR code for a share link, made to be shown on a projector and
 * photographed by students with a tablet or phone. Uses the native <dialog> (focus stays inside,
 * Esc closes). Always light, because scanners read dark modules on a light ground most reliably.
 * Style: import `@edu/share/qr-dialog.css`.
 */
import { qrCode, qrSvg } from './qr.ts';

export interface QrDialogTexts {
  /** Heading, e.g. the set's title. */
  title: string;
  /** Line under the code, e.g. "Mit der Kamera scannen". */
  hint: string;
  /** Accessible name of the code itself. */
  codeLabel: string;
  /** Shown when the code is very dense. */
  dense: string;
  /** Shown instead of a code when the link is too long for one. */
  tooLong: string;
  close: string;
}

/** Opens the dialog; resolves when it is closed. Focus returns to the element that opened it. */
export function openQrDialog(url: string, texts: QrDialogTexts, doc: Document = document): Promise<void> {
  const opener = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
  const code = qrCode(url);
  const dialog = doc.createElement('dialog');
  dialog.className = 'qr-dialog';
  dialog.setAttribute('aria-labelledby', 'qr-dialog-title');

  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'qr-dialog__close';
  close.textContent = texts.close;
  close.addEventListener('click', () => dialog.close());

  const title = doc.createElement('h2');
  title.id = 'qr-dialog-title';
  title.className = 'qr-dialog__title';
  title.textContent = texts.title;

  const figure = doc.createElement('div');
  figure.className = 'qr-dialog__code';
  const note = doc.createElement('p');
  note.className = 'qr-dialog__hint';
  if (code) {
    figure.innerHTML = qrSvg(code, texts.codeLabel); // Our own SVG; the label is escaped.
    note.textContent = code.dense ? `${texts.hint} ${texts.dense}` : texts.hint;
  } else {
    figure.hidden = true;
    note.textContent = texts.tooLong;
  }

  dialog.append(close, title, figure, note);
  // A click on the backdrop (the dialog element itself, outside its content) closes it too.
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  doc.body.append(dialog);
  dialog.showModal();
  close.focus();
  return new Promise((resolve) =>
    dialog.addEventListener('close', () => {
      dialog.remove();
      opener?.focus();
      resolve();
    }),
  );
}
