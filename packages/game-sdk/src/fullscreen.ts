/** Fullscreen helpers (Fullscreen API). Safe to call where the API is missing, e.g. iPhone Safari. */

export function canFullscreen(doc: Document = document): boolean {
  return doc.fullscreenEnabled === true;
}

export function isFullscreen(doc: Document = document): boolean {
  return doc.fullscreenElement !== null && doc.fullscreenElement !== undefined;
}

export async function toggleFullscreen(target: Element = document.documentElement): Promise<boolean> {
  const doc = target.ownerDocument;
  try {
    if (isFullscreen(doc)) await doc.exitFullscreen();
    else await target.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // Denied by the browser (e.g. not triggered by a user gesture): stay as we are.
  }
  return isFullscreen(doc);
}

export function onFullscreenChange(listener: (active: boolean) => void, doc: Document = document): () => void {
  const handler = (): void => listener(isFullscreen(doc));
  doc.addEventListener('fullscreenchange', handler);
  return () => doc.removeEventListener('fullscreenchange', handler);
}
