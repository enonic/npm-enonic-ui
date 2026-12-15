import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { StaggeredToastsDemo } from '@/testing/staggered-toasts-demo';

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
  vi.restoreAllMocks();
});

const toasts = (): HTMLElement[] => Array.from(container.querySelectorAll('[data-toast-root]'));
const button = (name: string): HTMLButtonElement =>
  Array.from(container.querySelectorAll('button')).find(element => element.textContent === name)!;
const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};
const focus = async (element: HTMLElement): Promise<void> => {
  await act(async () => element.focus());
};
const key = async (value: string, options: KeyboardEventInit = {}): Promise<boolean> => {
  const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...options });
  await act(async () => {
    container.ownerDocument.activeElement!.dispatchEvent(event);
  });
  return event.defaultPrevented;
};
const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => element.click());
};
const render = async (navigation: 'arrows' | 'tab' | 'native' = 'arrows'): Promise<void> => {
  await act(async () => root.render(<StaggeredToastsDemo navigation={navigation} />));
};
const arrive = async (): Promise<void> => {
  for (let i = 0; i < 3; i++) await advance(600);
};
const paused = (element: HTMLElement): string | null =>
  element.querySelector('[data-component="Toast.Progress"]')!.getAttribute('data-paused');

describe('staggered toast example', () => {
  it('starts a separate lifetime at each arrival, 600 ms apart', async () => {
    await render();
    expect(toasts()).toHaveLength(1);
    for (let count = 1; count < 4; count++) {
      await advance(599);
      expect(toasts()).toHaveLength(count);
      await advance(1);
      expect(toasts()).toHaveLength(count + 1);
    }
    expect(toasts().every(toast => paused(toast) === 'false')).toBe(true);
    await advance(10_199);
    expect(toasts()).toHaveLength(4);
    await advance(1);
    expect(toasts().map(toast => toast.dataset.demoToastId)).toEqual(['1', '2', '3']);
    for (let remaining = 2; remaining >= 0; remaining--) {
      await advance(600);
      expect(toasts()).toHaveLength(remaining);
    }
  });

  it('moves Up/Down between bodies without wrapping, keeping one Tab stop', async () => {
    await render();
    await focus(toasts()[0]!);
    await arrive();
    const [first, second, third, fourth] = toasts();
    expect(document.activeElement).toBe(first);
    await key('ArrowDown');
    expect(document.activeElement).toBe(second);
    expect(paused(first!)).toBe('false');
    expect(paused(second!)).toBe('true');
    expect(toasts().map(toast => toast.tabIndex)).toEqual([-1, 0, -1, -1]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(third);
    await key('ArrowDown');
    await key('ArrowDown');
    expect(document.activeElement).toBe(fourth);
    await key('ArrowUp');
    await key('ArrowUp');
    await key('ArrowUp');
    await key('ArrowUp');
    expect(document.activeElement).toBe(first);
  });

  it('crosses a vertical control boundary into the neighboring body, after local controls', async () => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      new DOMRect(0, 0, 80, 30),
    ] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.dataset.component === 'Toast.Button') return new DOMRect(412, 123, 94, 40);
      if (this.dataset.component === 'Toast.Close') return new DOMRect(470, 32, 36, 36);
      if (this.dataset.component === 'Toast.Link') return new DOMRect(61, 142, 79, 20);
      return new DOMRect(0, 0, 520, 180);
    });
    await render();
    await arrive();
    const [first, second, , fourth] = toasts();
    const action = (toast: HTMLElement): HTMLElement => toast.querySelector('[data-component="Toast.Button"]')!;
    const close = (toast: HTMLElement): HTMLElement => toast.querySelector('[data-component="Toast.Close"]')!;
    await focus(action(second!));
    await key('ArrowUp');
    expect(document.activeElement).toBe(close(second!));
    await key('ArrowUp');
    expect(document.activeElement).toBe(first);
    expect(paused(first!)).toBe('true');
    expect(paused(second!)).toBe('false');
    await focus(action(first!));
    await key('ArrowDown');
    expect(document.activeElement).toBe(second);
    expect(paused(first!)).toBe('false');
    expect(paused(second!)).toBe('true');
    await focus(close(first!));
    await key('ArrowUp');
    expect(document.activeElement).toBe(close(first!));
    await focus(action(fourth!));
    await key('ArrowDown');
    expect(document.activeElement).toBe(action(fourth!));
  });

  it('keeps every body in the Tab order and leaves arrows local in the comparison mode', async () => {
    await render('tab');
    await arrive();
    expect(toasts().map(toast => toast.tabIndex)).toEqual([0, 0, 0, 0]);
    await focus(toasts()[1]!);
    await key('ArrowUp');
    await key('ArrowDown');
    expect(document.activeElement).toBe(toasts()[1]);
    expect(toasts().map(toast => toast.tabIndex)).toEqual([0, 0, 0, 0]);
  });

  it('keeps native controls tabbable and uses Up/Down between bodies from any control', async () => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      new DOMRect(0, 0, 80, 30),
    ] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.dataset.component === 'Toast.Button') return new DOMRect(412, 123, 94, 40);
      if (this.dataset.component === 'Toast.Close') return new DOMRect(470, 32, 36, 36);
      if (this.dataset.component === 'Toast.Link') return new DOMRect(61, 142, 79, 20);
      return new DOMRect(0, 0, 520, 180);
    });
    await render('native');
    await arrive();
    const [first, second, , fourth] = toasts();
    for (const toast of toasts()) {
      expect(toast.tabIndex).toBe(0);
      expect(Array.from(toast.querySelectorAll<HTMLElement>('a, button')).map(control => control.tabIndex)).toEqual([
        0, 0, 0,
      ]);
    }
    const action = (toast: HTMLElement): HTMLElement => toast.querySelector('[data-component="Toast.Button"]')!;
    await focus(action(second!));
    expect(await key('ArrowUp')).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(paused(first!)).toBe('true');
    expect(paused(second!)).toBe('false');
    await key('ArrowDown');
    expect(document.activeElement).toBe(second);
    expect(await key('Enter')).toBe(false);
    expect(await key('ArrowDown', { shiftKey: true })).toBe(false);
    expect(await key('ArrowUp', { ctrlKey: true })).toBe(false);
    expect(document.activeElement).toBe(second);
    const link = second!.querySelector('a')!;
    await focus(link);
    expect(await key('ArrowLeft')).toBe(false);
    expect(await key('ArrowRight')).toBe(false);
    expect(await key('Tab')).toBe(false);
    expect(document.activeElement).toBe(link);
    await focus(first!.querySelector<HTMLElement>('[data-component="Toast.Close"]')!);
    await key('ArrowUp');
    expect(document.activeElement).toBe(first!.querySelector('[data-component="Toast.Close"]'));
    await focus(action(fourth!));
    await key('ArrowDown');
    expect(document.activeElement).toBe(action(fourth!));
  });

  it('preserves the manual pause in the native-controls comparison', async () => {
    await render('native');
    await arrive();
    const first = toasts()[0]!;
    await focus(first);
    await key(' ');
    await focus(button('Continue work'));
    await advance(12_000);
    expect(toasts()).toEqual([first]);
    expect(paused(first)).toBe('true');
    await focus(first);
    await key(' ');
    expect(paused(first)).toBe('true');
    await focus(button('Continue work'));
    expect(paused(first)).toBe('false');
    await advance(10_199);
    expect(toasts()).toHaveLength(1);
    await advance(1);
    expect(toasts()).toHaveLength(0);
  });

  it('holds only the focused toast while the other countdowns expire', async () => {
    await render();
    await focus(toasts()[0]!);
    await arrive();
    await advance(12_000);
    expect(toasts().map(toast => toast.dataset.demoToastId)).toEqual(['0']);
    expect(paused(toasts()[0]!)).toBe('true');
    await focus(button('Continue work'));
    await advance(11_999);
    expect(toasts()).toHaveLength(1);
    await advance(1);
    expect(toasts()).toHaveLength(0);
  });

  it('hands focus to a neighboring body on dismissal, then back to the trigger when empty', async () => {
    await render();
    await arrive();
    const second = toasts()[1]!;
    const close = second.querySelector<HTMLButtonElement>('[data-component="Toast.Close"]')!;
    await focus(close);
    await click(close);
    expect((document.activeElement as HTMLElement).dataset.demoToastId).toBe('2');
    expect(toasts().filter(toast => toast.tabIndex === 0)).toEqual([document.activeElement]);

    while (toasts().length) {
      const action = toasts()[0]!.querySelector<HTMLButtonElement>('[data-component="Toast.Button"]')!;
      await focus(action);
      await click(action);
    }
    expect(document.activeElement).toBe(button('Show four toasts'));
  });

  it('cancels the old arrivals and lifetimes when replayed', async () => {
    await render();
    await advance(600);
    await focus(button('Show four toasts'));
    await click(button('Show four toasts'));
    expect(toasts()).toHaveLength(1);
    await arrive();
    expect(toasts()).toHaveLength(4);
    expect(document.activeElement).toBe(button('Show four toasts'));
    await advance(9600);
    expect(toasts()).toHaveLength(4);
    await advance(600);
    expect(toasts()).toHaveLength(3);
  });
});
