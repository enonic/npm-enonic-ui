import { userEvent } from 'storybook/test';

// `userEvent` from `storybook/test` dispatches synthetic events and calls `.focus()` itself, so the
// browser shows a focus ring that a mouse press does not. These send real input when a story runs
// as a test, and fall back to synthetic events in the Storybook UI, which has no way to send it.
const isTestRun = '__vitest_browser__' in globalThis;

export const clickWithMouse = async (element: HTMLElement): Promise<void> => {
  const user = isTestRun ? (await import('vite-plus/test/browser/context')).userEvent : userEvent;
  await user.click(element);
};

export const pressKey = async (key: string): Promise<void> => {
  const user = isTestRun ? (await import('vite-plus/test/browser/context')).userEvent : userEvent;
  await user.keyboard(`{${key}}`);
};
