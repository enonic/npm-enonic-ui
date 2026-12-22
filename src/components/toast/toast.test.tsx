import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Toast, type ToastCountdown } from './toast';

let container: HTMLDivElement;
let root: Root;
const cancel = vi.fn();
const animate = vi.fn(() => ({ cancel }));
const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate');
const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(10_000);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  animate.mockClear();
  cancel.mockClear();
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
  if (originalAnimate) Object.defineProperty(Element.prototype, 'animate', originalAnimate);
  else Reflect.deleteProperty(Element.prototype, 'animate');
});

const draw = async (countdown?: ToastCountdown): Promise<void> => {
  await act(async () =>
    root.render(
      <Toast withClose countdown={countdown}>
        <Toast.Description>Saved</Toast.Description>
        <Toast.Link href='#details'>View details</Toast.Link>
        <Toast.Button>Undo</Toast.Button>
      </Toast>,
    ),
  );
};
const toast = (): HTMLElement => container.querySelector('[data-component="Toast"]')!;
const fill = (): HTMLElement => container.querySelector('[data-component="Toast.Progress"] > div > div')!;
const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

describe('Toast native controls', () => {
  it('leaves the body out of the Tab order and preserves native link, close and action controls', async () => {
    await draw();
    expect(toast().hasAttribute('tabindex')).toBe(false);
    const controls = Array.from(toast().querySelectorAll<HTMLElement>('a, button'));
    expect(controls.map(control => control.tabIndex)).toEqual([0, 0, 0]);
    controls[2]!.focus();
    toast().focus();
    expect(document.activeElement).toBe(controls[2]);
    for (const key of ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      controls[2]!.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(controls[2]);
    }
  });
});

describe('Toast countdown bar', () => {
  it('renders without a countdown when no timer snapshot is supplied', async () => {
    await draw();
    expect(container.querySelector('[data-component="Toast.Progress"]')).toBeNull();
    expect(toast()).not.toBeNull();
  });

  it('catches up to the caller timer when mounted late', async () => {
    await draw({ durationMs: 10_000, remainingMs: 8000, startedAt: 8000 });
    expect(fill().style.transform).toBe('scaleX(0.6)');
    expect(animate).toHaveBeenCalledWith([{ transform: 'scaleX(0.6)' }, { transform: 'scaleX(0)' }], {
      duration: 6000,
      easing: 'linear',
      fill: 'forwards',
    });
  });

  it('pauses and resumes from the supplied remaining time without moving control focus', async () => {
    await draw({ durationMs: 10_000, remainingMs: 8000, startedAt: 10_000 });
    const action = toast().querySelector<HTMLButtonElement>('[data-component="Toast.Button"]')!;
    action.focus();
    await advance(1000);
    await draw({ durationMs: 10_000, remainingMs: 7000 });
    expect(cancel).toHaveBeenCalledOnce();
    expect(fill().style.transform).toBe('scaleX(0.7)');
    expect(document.activeElement).toBe(action);
    await advance(5000);
    await draw({ durationMs: 10_000, remainingMs: 7000, startedAt: Date.now() });
    expect(animate).toHaveBeenLastCalledWith([{ transform: 'scaleX(0.7)' }, { transform: 'scaleX(0)' }], {
      duration: 7000,
      easing: 'linear',
      fill: 'forwards',
    });
    expect(document.activeElement).toBe(action);
  });

  it('clamps remaining time to an empty or complete bar', async () => {
    await draw({ durationMs: 10_000, remainingMs: 20_000 });
    expect(fill().style.transform).toBe('scaleX(1)');
    await draw({ durationMs: 10_000, remainingMs: -100 });
    expect(fill().style.transform).toBe('scaleX(0)');
    expect(animate).not.toHaveBeenCalled();
  });

  it.each([
    { durationMs: 0, remainingMs: 5000 },
    { durationMs: -1, remainingMs: 5000 },
    { durationMs: Number.POSITIVE_INFINITY, remainingMs: 5000 },
    { durationMs: 10_000, remainingMs: Number.NaN },
    { durationMs: 10_000, remainingMs: 5000, startedAt: Number.NaN },
  ])('omits invalid countdown snapshots: %o', async snapshot => {
    await draw(snapshot);
    expect(container.querySelector('[data-component="Toast.Progress"]')).toBeNull();
    expect(toast()).not.toBeNull();
  });

  it('leaves dismissal with the caller when a snapshot has expired', async () => {
    await draw({ durationMs: 10_000, remainingMs: 1000, startedAt: 8000 });
    expect(fill().style.transform).toBe('scaleX(0)');
    expect(animate).not.toHaveBeenCalled();
    expect(toast()).not.toBeNull();
  });

  it('keeps reduced-motion progress accurate with steps and stops updating at zero', async () => {
    const query = new EventTarget();
    Object.defineProperty(query, 'matches', { value: true });
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => query });
    await draw({ durationMs: 2000, remainingMs: 1500, startedAt: 10_000 });
    expect(fill().style.transform).toBe('scaleX(0.75)');
    await advance(1000);
    expect(fill().style.transform).toBe('scaleX(0.25)');
    await advance(500);
    expect(fill().style.transform).toBe('scaleX(0)');
    expect(animate).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(toast()).not.toBeNull();
  });

  it('catches up when reduced motion changes and cleans up the stepped timer', async () => {
    const query = new EventTarget();
    let reduced = false;
    Object.defineProperty(query, 'matches', { get: () => reduced });
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => query });
    await draw({ durationMs: 10_000, remainingMs: 8000, startedAt: 10_000 });
    await advance(1000);
    await act(async () => {
      reduced = true;
      query.dispatchEvent(new Event('change'));
    });
    expect(cancel).toHaveBeenCalledOnce();
    expect(fill().style.transform).toBe('scaleX(0.7)');
    await advance(1000);
    expect(fill().style.transform).toBe('scaleX(0.6)');
    await act(async () => {
      reduced = false;
      query.dispatchEvent(new Event('change'));
    });
    expect(animate).toHaveBeenLastCalledWith([{ transform: 'scaleX(0.6)' }, { transform: 'scaleX(0)' }], {
      duration: 6000,
      easing: 'linear',
      fill: 'forwards',
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears a rearmed step timer and detaches the media listener when unmounted', async () => {
    const query = new EventTarget();
    Object.defineProperty(query, 'matches', { value: true });
    const addListener = vi.spyOn(query, 'addEventListener');
    const removeListener = vi.spyOn(query, 'removeEventListener');
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => query });
    await draw({ durationMs: 10_000, remainingMs: 5000, startedAt: 10_000 });
    await advance(2000);
    expect(fill().style.transform).toBe('scaleX(0.3)');
    expect(vi.getTimerCount()).toBe(1);
    await act(async () => root.render(null));
    expect(removeListener).toHaveBeenCalledWith('change', addListener.mock.calls[0]![1]);
    expect(vi.getTimerCount()).toBe(0);
    query.dispatchEvent(new Event('change'));
    await advance(5000);
    expect(vi.getTimerCount()).toBe(0);
    expect(animate).not.toHaveBeenCalled();
  });

  it('falls back to steps without Web Animations and clears them when unmounted', async () => {
    Reflect.deleteProperty(Element.prototype, 'animate');
    await draw({ durationMs: 10_000, remainingMs: 5000, startedAt: 10_000 });
    await advance(1000);
    expect(fill().style.transform).toBe('scaleX(0.4)');
    await act(async () => root.render(null));
    expect(vi.getTimerCount()).toBe(0);
  });
});
