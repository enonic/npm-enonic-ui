import { useEffect, useRef, useState, type ReactElement } from 'react';

import { Button } from '@/components/button';
import { Toast, type ToastCountdown, type ToastProps } from '@/components/toast';
import { isPortaledEvent } from '@/utils/dom';

type CountdownDemoOptions = {
  durationMs: number;
  defaultOpen?: boolean;
  onDismiss?: () => void;
};

type CountdownDemo = {
  countdown: ToastCountdown | undefined;
  manuallyPaused: boolean;
  show: () => void;
  close: () => void;
  toastProps: Pick<
    ToastProps,
    | 'open'
    | 'countdown'
    | 'onOpenChange'
    | 'onClick'
    | 'onKeyDown'
    | 'onPointerEnter'
    | 'onPointerLeave'
    | 'onFocus'
    | 'onBlur'
  >;
};

/** Consumer-owned lifecycle shared by the countdown examples and their controlled-clock tests. */
export function useToastCountdownDemo({
  durationMs,
  defaultOpen = false,
  onDismiss,
}: CountdownDemoOptions): CountdownDemo {
  const [countdown, setCountdown] = useState<ToastCountdown | undefined>(() =>
    defaultOpen ? { durationMs, remainingMs: durationMs, startedAt: Date.now() } : undefined,
  );
  const snapshot = useRef(countdown);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const hovered = useRef(false);
  const focused = useRef(false);
  const manuallyPaused = useRef(false);

  const clearTimer = (): void => {
    clearTimeout(timer.current);
    timer.current = undefined;
  };

  const close = (): void => {
    clearTimer();
    snapshot.current = undefined;
    manuallyPaused.current = false;
    setCountdown(undefined);
    onDismissRef.current?.();
  };

  const update = (next: ToastCountdown): void => {
    clearTimer();
    snapshot.current = next;
    setCountdown(next);
    if (next.startedAt != null) {
      timer.current = setTimeout(close, Math.max(0, next.remainingMs - (Date.now() - next.startedAt)));
    }
  };

  const syncPause = (refresh = false): void => {
    const current = snapshot.current;
    const paused = manuallyPaused.current || hovered.current || focused.current;
    if (current == null || (!refresh && paused === (current.startedAt == null))) return;
    const now = Date.now();
    update({
      ...current,
      remainingMs: Math.max(0, current.remainingMs - (current.startedAt == null ? 0 : now - current.startedAt)),
      startedAt: paused ? undefined : now,
    });
  };

  const togglePause = (): void => {
    if (snapshot.current == null) return;
    manuallyPaused.current = !manuallyPaused.current;
    // Refresh the status text even when hover/focus already holds the timer.
    syncPause(true);
  };

  const show = (): void => {
    hovered.current = false;
    focused.current = false;
    manuallyPaused.current = false;
    update({ durationMs, remainingMs: durationMs, startedAt: Date.now() });
  };

  useEffect(() => {
    // Read the ref so an early hover/focus event also holds an initially open toast.
    if (snapshot.current != null) update(snapshot.current);
    return clearTimer;
  }, []);

  return {
    countdown,
    manuallyPaused: manuallyPaused.current,
    show,
    close,
    toastProps: {
      open: countdown != null,
      countdown,
      onOpenChange: open => !open && close(),
      onClick: event => {
        if (event.defaultPrevented || isPortaledEvent(event)) return;
        const target = event.target;
        if (
          target instanceof Element &&
          target.closest('button, a, input, select, textarea, [role="button"], [role="link"], [contenteditable]')
        )
          return;
        togglePause();
      },
      onKeyDown: event => {
        if (event.defaultPrevented || isPortaledEvent(event) || event.target !== event.currentTarget) return;
        if (event.key !== ' ' || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        if (!event.repeat) togglePause();
      },
      onPointerEnter: event => {
        // Touch taps toggle the manual pause without creating a sticky hover hold.
        if (event.pointerType === 'touch') return;
        hovered.current = true;
        syncPause();
      },
      onPointerLeave: event => {
        if (event.pointerType === 'touch') return;
        hovered.current = false;
        syncPause();
      },
      onFocus: event => {
        if (isPortaledEvent(event)) return;
        focused.current = true;
        syncPause();
      },
      onBlur: event => {
        if (isPortaledEvent(event)) return;
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        focused.current = false;
        syncPause();
      },
    },
  };
}

export type PerimeterCountdownDemoProps = { durationMs?: number };

export function PerimeterCountdownDemo({ durationMs = 8000 }: PerimeterCountdownDemoProps): ReactElement {
  const { countdown, manuallyPaused, show, toastProps } = useToastCountdownDemo({ durationMs });

  return (
    <div className='flex w-[min(36rem,calc(100vw-3rem))] flex-col items-center gap-4'>
      <p className='text-subtle max-w-130 text-sm'>
        This example owns the timer, pause handling and dismissal. Toast only renders the countdown snapshot. The
        outline starts complete and shrinks counterclockwise from the top-right corner until the toast clears. Hover it
        or Tab into it to pause. Click or tap its message, or press Space while the toast itself is focused, to keep it
        paused at its current position even after leaving. Repeat the action to release the manual pause. The timer
        resumes after hover and focus leave, or you can dismiss it with the close button.
      </p>
      <Button size='sm' variant='outline' onClick={show}>
        Show toast
      </Button>
      <div className='flex min-h-52 w-full items-center justify-center'>
        <Toast {...toastProps} withClose>
          <Toast.Icon tone='success' />
          <Toast.Description>
            Your changes have been saved. The outline shows when this notification will clear.
          </Toast.Description>
          <Toast.Link href='#details' onClick={event => event.preventDefault()}>
            View details
          </Toast.Link>
        </Toast>
      </div>
      <p className='text-subtle text-sm' data-testid='countdown-status'>
        {countdown == null
          ? 'No toast'
          : manuallyPaused
            ? 'Countdown paused manually'
            : countdown.startedAt == null
              ? 'Countdown paused'
              : 'Countdown running'}
      </p>
      <Button size='sm' variant='outline'>
        Continue work
      </Button>
    </div>
  );
}
