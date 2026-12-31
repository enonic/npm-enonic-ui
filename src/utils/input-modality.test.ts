import { describe, expect, it } from 'vite-plus/test';

import { getPressTarget, isKeyboardInput, trackInput } from './input-modality';

const trackedDocument = (): Document => {
  const doc = document.implementation.createHTMLDocument();
  trackInput(doc);
  return doc;
};

const fire = (doc: Document, type: string): void => {
  doc.body.dispatchEvent(new Event(type, { bubbles: true }));
};

describe('input modality', () => {
  it('follows the last input', () => {
    const doc = trackedDocument();
    expect(isKeyboardInput(doc)).toBe(false);

    fire(doc, 'keydown');
    expect(isKeyboardInput(doc)).toBe(true);

    fire(doc, 'pointerdown');
    expect(isKeyboardInput(doc)).toBe(false);
  });

  it.each(['mousedown', 'pointercancel', 'click', 'keydown'])('holds the pressed node until %s', type => {
    const doc = trackedDocument();

    fire(doc, 'pointerdown');
    expect(getPressTarget(doc)).toBe(doc.body);

    fire(doc, type);
    expect(getPressTarget(doc)).toBeNull();
  });

  it('records input that a handler stops from propagating', () => {
    const doc = trackedDocument();
    doc.body.addEventListener('keydown', e => e.stopPropagation());

    fire(doc, 'keydown');
    expect(isKeyboardInput(doc)).toBe(true);
  });

  it('keeps documents apart', () => {
    const first = trackedDocument();
    const second = trackedDocument();

    fire(first, 'keydown');
    expect(isKeyboardInput(second)).toBe(false);
  });
});
