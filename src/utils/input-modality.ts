export type InputModality = 'keyboard' | 'pointer';

// `undefined` for a tracked document that has seen no input yet.
const modalities = new WeakMap<Document, InputModality | undefined>();

/**
 * Starts recording whether the last input in a document came from the keyboard or a pointer. The
 * first call per document adds two capture listeners that stay for its lifetime; later calls do nothing.
 */
export const trackInputModality = (doc: Document): void => {
  if (modalities.has(doc)) return;

  modalities.set(doc, undefined);
  doc.addEventListener('keydown', () => modalities.set(doc, 'keyboard'), true);
  doc.addEventListener('pointerdown', () => modalities.set(doc, 'pointer'), true);
};

/** The last input recorded in a document, or `undefined` when there was none since tracking began. */
export const getInputModality = (doc: Document): InputModality | undefined => modalities.get(doc);
