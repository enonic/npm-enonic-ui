import { describe, expect, it } from 'vite-plus/test';

import { getInputModality, trackInputModality } from './input-modality';

const createDocument = (): Document => document.implementation.createHTMLDocument();

describe('input modality', () => {
  it('is unknown until the document sees input, then follows the last one', () => {
    const doc = createDocument();
    trackInputModality(doc);
    expect(getInputModality(doc)).toBeUndefined();

    doc.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(getInputModality(doc)).toBe('pointer');

    doc.body.dispatchEvent(new Event('keydown', { bubbles: true }));
    expect(getInputModality(doc)).toBe('keyboard');
  });

  it('records input that a handler stops from propagating', () => {
    const doc = createDocument();
    trackInputModality(doc);
    doc.body.addEventListener('pointerdown', e => e.stopPropagation());

    doc.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(getInputModality(doc)).toBe('pointer');
  });

  it('keeps documents apart', () => {
    const first = createDocument();
    const second = createDocument();
    trackInputModality(first);
    trackInputModality(second);

    first.body.dispatchEvent(new Event('keydown', { bubbles: true }));
    expect(getInputModality(second)).toBeUndefined();
  });
});
