type InputState = {
  /** Whether the last input was a key press. */
  keyboard: boolean;
  /** The pressed node, from `pointerdown` until `mousedown`, when the browser moves focus itself. */
  pressTarget: Node | null;
};

const states = new WeakMap<Document, InputState>();

/**
 * Starts recording the last input in a document. The first call per document adds capture
 * listeners that stay for its lifetime; later calls do nothing.
 */
export const trackInput = (doc: Document): void => {
  if (states.has(doc)) return;

  const state: InputState = { keyboard: false, pressTarget: null };
  states.set(doc, state);

  const clearPress = (): void => {
    state.pressTarget = null;
  };
  doc.addEventListener(
    'keydown',
    () => {
      state.keyboard = true;
      clearPress();
    },
    true,
  );
  doc.addEventListener(
    'pointerdown',
    e => {
      state.keyboard = false;
      // The path sees into open shadow roots, where `target` would be the host.
      state.pressTarget = (e.composedPath()[0] ?? null) as Node | null;
    },
    true,
  );
  doc.addEventListener('mousedown', clearPress, true);
  doc.addEventListener('pointercancel', clearPress, true);
  doc.addEventListener('click', clearPress, true);
};

/** Whether the last input recorded in a document was a key press. */
export const isKeyboardInput = (doc: Document): boolean => states.get(doc)?.keyboard ?? false;

/** The node being pressed while the browser has not yet moved focus for that press. */
export const getPressTarget = (doc: Document): Node | null => states.get(doc)?.pressTarget ?? null;
