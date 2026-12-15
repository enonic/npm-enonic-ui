import { type ReactElement, useLayoutEffect, useRef } from 'react';

/** A timer snapshot supplied by the owner of the toast's lifetime. */
export type ToastCountdown = {
  /** The full lifetime, in milliseconds. */
  durationMs: number;
  /** Time left at `startedAt`, or time left when paused. */
  remainingMs: number;
  /** `Date.now()` at the last start/resume. Omit while paused. */
  startedAt?: number;
};

export const ToastProgress = ({ durationMs, remainingMs, startedAt }: ToastCountdown): ReactElement | null => {
  const fillRef = useRef<HTMLDivElement>(null);
  const valid =
    Number.isFinite(durationMs) &&
    durationMs > 0 &&
    Number.isFinite(remainingMs) &&
    (startedAt == null || Number.isFinite(startedAt));
  const remaining = valid ? Math.min(durationMs, Math.max(0, remainingMs)) : 0;

  useLayoutEffect(() => {
    const fill = fillRef.current;
    if (!valid || fill == null) return;
    const motion = fill.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
    let animation: Animation | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = (): void => {
      animation?.cancel();
      animation = undefined;
      clearTimeout(timer);
      const elapsed = startedAt == null ? 0 : Math.max(0, Date.now() - startedAt);
      const timeLeft = Math.max(0, remaining - elapsed);
      const transform = `scaleX(${timeLeft / durationMs})`;
      fill.style.transform = transform;
      if (startedAt == null || timeLeft === 0) return;
      // Reduced motion retains an accurate, stepped countdown instead of hiding or freezing it.
      if (motion?.matches || typeof fill.animate !== 'function') {
        timer = setTimeout(sync, Math.min(1000, timeLeft));
        return;
      }
      // ! This only visualizes the caller's timer; it never dismisses the toast.
      animation = fill.animate([{ transform }, { transform: 'scaleX(0)' }], {
        duration: timeLeft,
        easing: 'linear',
        fill: 'forwards',
      });
    };
    sync();
    motion?.addEventListener('change', sync);
    return () => {
      animation?.cancel();
      clearTimeout(timer);
      motion?.removeEventListener('change', sync);
    };
  }, [durationMs, remaining, startedAt, valid]);

  if (!valid) return null;
  return (
    <div
      data-component='Toast.Progress'
      data-paused={startedAt == null}
      aria-hidden='true'
      // Absolute positioning starts inside the border; extend to its outer edge for a flush bar.
      className='pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit]'
    >
      <div className='bg-alt/20 absolute inset-x-0 bottom-0 h-1'>
        <div
          ref={fillRef}
          className='bg-surface-info dark:bg-alt h-full origin-left'
          style={{ transform: `scaleX(${remaining / durationMs})` }}
        />
      </div>
    </div>
  );
};
ToastProgress.displayName = 'Toast.Progress';
