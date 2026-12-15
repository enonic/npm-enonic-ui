import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { PerimeterCountdownDemo } from '@/testing/toast-countdown-demo';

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

const toast = (): HTMLElement | null => container.querySelector('[data-toast-root]');
const status = (): string | null => container.querySelector('[data-testid="countdown-status"]')!.textContent;
const button = (name: string): HTMLButtonElement =>
  Array.from(container.querySelectorAll('button')).find(element => element.textContent === name)!;
const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => element.click());
};
const focus = async (element: HTMLElement): Promise<void> => {
  await act(async () => element.focus());
};
const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};
const space = async (): Promise<void> => {
  await act(async () =>
    toast()!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })),
  );
};
const pointer = async (type: 'pointerover' | 'pointerout'): Promise<void> => {
  await act(async () => {
    const event = new MouseEvent(type, { bubbles: true, relatedTarget: button('Continue work') });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    toast()!.dispatchEvent(event);
  });
};
const start = async (): Promise<void> => {
  await act(async () => root.render(<PerimeterCountdownDemo durationMs={1000} />));
  await click(button('Show toast'));
};

describe('caller-owned toast countdown example', () => {
  it('dismisses at the exact remaining lifetime using a controlled clock', async () => {
    await start();
    await advance(999);
    expect(toast()).not.toBeNull();
    await advance(1);
    expect(toast()).toBeNull();
  });

  it('keeps hover and focus holds after manual resume, until both leave', async () => {
    await start();
    await advance(250);
    await pointer('pointerover');
    await focus(toast()!);
    await space();
    expect(status()).toBe('Countdown paused manually');
    await space();
    expect(status()).toBe('Countdown paused');
    await advance(2000);
    expect(toast()).not.toBeNull();

    await pointer('pointerout');
    await advance(2000);
    expect(toast()).not.toBeNull();
    await focus(button('Continue work'));
    expect(status()).toBe('Countdown running');
    await advance(749);
    expect(toast()).not.toBeNull();
    await advance(1);
    expect(toast()).toBeNull();
  });

  it('retains a manual pause outside the toast and resumes without resetting its lifetime', async () => {
    await start();
    await advance(200);
    await focus(toast()!);
    await space();
    await focus(button('Continue work'));
    await advance(5000);
    expect(status()).toBe('Countdown paused manually');
    expect(toast()).not.toBeNull();

    await focus(toast()!);
    await space();
    expect(status()).toBe('Countdown paused');
    await advance(5000);
    expect(toast()).not.toBeNull();
    await focus(button('Continue work'));
    await advance(800);
    expect(toast()).toBeNull();
  });
});
