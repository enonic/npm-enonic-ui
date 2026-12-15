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
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  animate.mockClear();
  cancel.mockClear();
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
  vi.spyOn(Date, 'now').mockReturnValue(10_000);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
  if (originalAnimate) {
    Object.defineProperty(Element.prototype, 'animate', originalAnimate);
  } else {
    Reflect.deleteProperty(Element.prototype, 'animate');
  }
});

const draw = async (countdown?: ToastCountdown): Promise<void> => {
  await act(async () => {
    root.render(
      <Toast open withClose countdown={countdown}>
        <Toast.Description>Saved</Toast.Description>
      </Toast>,
    );
  });
};

const stroke = (): SVGPathElement => container.querySelector('[data-component="Toast.Progress"] path')!;

describe('Toast perimeter countdown', () => {
  it('keeps the toast itself focused when its countdown pauses', async () => {
    await draw({ durationMs: 10_000, remainingMs: 10_000, startedAt: 10_000 });
    const toast = container.querySelector<HTMLDivElement>('[data-component="Toast"]')!;
    toast.focus();
    expect(document.activeElement).toBe(toast);

    await draw({ durationMs: 10_000, remainingMs: 9000 });
    expect(container.querySelector('[data-component="Toast"]')).toBe(toast);
    expect(document.activeElement).toBe(toast);
    expect(stroke().style.strokeDashoffset).toBe('-0.1');
  });

  it('catches up to a running timer when mounted late', async () => {
    await draw({ durationMs: 10_000, remainingMs: 5000, startedAt: 8000 });

    expect(animate).toHaveBeenCalledWith([{ strokeDashoffset: -0.7 }, { strokeDashoffset: -1 }], {
      duration: 3000,
      easing: 'linear',
      fill: 'forwards',
    });
    expect(stroke().style.strokeDashoffset).toBe('-0.7');
  });

  it('freezes at the supplied remaining time without replacing the focused close button', async () => {
    await draw({ durationMs: 10_000, remainingMs: 10_000, startedAt: 10_000 });
    expect(stroke().style.strokeDashoffset).toBe('0');
    const close = container.querySelector('button')!;
    close.focus();
    vi.mocked(Date.now).mockReturnValue(11_000);

    await draw({ durationMs: 10_000, remainingMs: 9000 });

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(animate).toHaveBeenCalledTimes(1);
    expect(stroke().style.strokeDashoffset).toBe('-0.1');
    expect(document.activeElement).toBe(close);
    expect(container.querySelector('button')).toBe(close);

    vi.mocked(Date.now).mockReturnValue(20_000);
    await draw({ durationMs: 10_000, remainingMs: 9000 });
    expect(stroke().style.strokeDashoffset).toBe('-0.1');
  });

  it('resumes from a paused snapshot and cancels its animation when removed', async () => {
    await draw({ durationMs: 10_000, remainingMs: 4000 });
    expect(animate).not.toHaveBeenCalled();

    await draw({ durationMs: 10_000, remainingMs: 4000, startedAt: 10_000 });
    expect(animate).toHaveBeenLastCalledWith([{ strokeDashoffset: -0.6 }, { strokeDashoffset: -1 }], {
      duration: 4000,
      easing: 'linear',
      fill: 'forwards',
    });

    await draw();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-component="Toast.Progress"]')).toBeNull();
  });

  it('keeps the animation across unrelated renders with equivalent timer snapshots', async () => {
    await draw({ durationMs: 10_000, remainingMs: 10_000, startedAt: 10_000 });
    vi.mocked(Date.now).mockReturnValue(12_000);
    await draw({ durationMs: 10_000, remainingMs: 10_000, startedAt: 10_000 });

    expect(animate).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();
  });

  it('leaves dismissal to the caller when the timer snapshot has expired', async () => {
    await draw({ durationMs: 1000, remainingMs: 1000, startedAt: 8000 });

    expect(stroke().style.strokeDashoffset).toBe('-1');
    expect(animate).not.toHaveBeenCalled();
    expect(container.textContent).toBe('Saved');
  });

  it('renders without the animation API and ignores invalid lifetimes', async () => {
    Reflect.deleteProperty(Element.prototype, 'animate');
    await draw({ durationMs: 10_000, remainingMs: 5000, startedAt: 10_000 });
    expect(stroke().style.strokeDashoffset).toBe('-0.5');

    await draw({ durationMs: 0, remainingMs: 5000 });
    expect(container.querySelector('[data-component="Toast.Progress"]')).toBeNull();
  });
  it('keeps a reduced-motion snapshot visible and reacts to preference changes', async () => {
    const query = new EventTarget();
    let reduced = true;
    Object.defineProperty(query, 'matches', { get: () => reduced });
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => query });
    await draw({ durationMs: 10_000, remainingMs: 8000, startedAt: 8000 });
    expect(stroke().style.strokeDashoffset).toBe('-0.4');
    expect(animate).not.toHaveBeenCalled();

    vi.mocked(Date.now).mockReturnValue(11_000);
    await act(async () => {
      reduced = false;
      query.dispatchEvent(new Event('change'));
    });
    expect(animate).toHaveBeenLastCalledWith([{ strokeDashoffset: -0.5 }, { strokeDashoffset: -1 }], {
      duration: 5000,
      easing: 'linear',
      fill: 'forwards',
    });

    vi.mocked(Date.now).mockReturnValue(12_000);
    await act(async () => {
      reduced = true;
      query.dispatchEvent(new Event('change'));
    });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(stroke().style.strokeDashoffset).toBe('-0.6');
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('uses ResizeObserver without installing a duplicate window resize listener', async () => {
    const disconnect = vi.fn();
    class ResizeObserverStub {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = disconnect;
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    const listen = vi.spyOn(window, 'addEventListener');
    await draw({ durationMs: 10_000, remainingMs: 5000 });
    expect(listen.mock.calls.some(([name]) => name === 'resize')).toBe(false);
    await act(async () => root.render(null));
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('keeps and cleans up the resize fallback when ResizeObserver is unavailable', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const listen = vi.spyOn(window, 'addEventListener');
    const unlisten = vi.spyOn(window, 'removeEventListener');
    await draw({ durationMs: 10_000, remainingMs: 5000 });
    expect(listen).toHaveBeenCalledWith('resize', expect.any(Function));
    await act(async () => root.render(null));
    expect(unlisten).toHaveBeenCalledWith('resize', expect.any(Function));
  });
});
