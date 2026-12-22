import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { ToastCountdownDemo } from '@/testing/toast-countdown-demo';

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(10_000);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});
const toast = (): Element | null => container.querySelector('[data-component="Toast"]');
const button = (name: string): HTMLButtonElement =>
  Array.from(container.querySelectorAll('button')).find(element => element.textContent === name)!;
const click = async (name: string): Promise<void> => {
  await act(async () => button(name).click());
};
const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};
const start = async (): Promise<void> => {
  await act(async () => root.render(<ToastCountdownDemo durationMs={1000} />));
  await click('Show toast');
};

describe('caller-owned countdown bar example', () => {
  it('dismisses at the supplied lifetime', async () => {
    await start();
    await advance(999);
    expect(toast()).not.toBeNull();
    await advance(1);
    expect(toast()).toBeNull();
  });

  it('pauses and resumes with the time left instead of restarting', async () => {
    await start();
    await advance(250);
    await click('Pause countdown');
    await advance(2000);
    expect(toast()).not.toBeNull();
    await click('Resume countdown');
    await advance(749);
    expect(toast()).not.toBeNull();
    await advance(1);
    expect(toast()).toBeNull();
  });

  it('starts a fresh lifetime on replay and dismisses through its native action', async () => {
    await start();
    await advance(250);
    await click('Pause countdown');
    await click('Show toast');
    await advance(999);
    expect(toast()).not.toBeNull();
    await click('Undo');
    expect(toast()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
