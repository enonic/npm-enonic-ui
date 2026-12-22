import { useLayoutEffect, useState, type ReactElement } from 'react';

import { Button } from '@/components/button';
import { Toast, type ToastCountdown } from '@/components/toast';

export type ToastCountdownDemoProps = { durationMs?: number };

export function ToastCountdownDemo({ durationMs = 12_000 }: ToastCountdownDemoProps): ReactElement {
  const [countdown, setCountdown] = useState<ToastCountdown>();
  useLayoutEffect(() => {
    if (countdown?.startedAt == null) return;
    const timeLeft = Math.max(0, countdown.remainingMs - (Date.now() - countdown.startedAt));
    const timer = setTimeout(() => setCountdown(undefined), timeLeft);
    return () => clearTimeout(timer);
  }, [countdown]);
  const close = (): void => setCountdown(undefined);

  return (
    <div className='flex w-[min(36rem,calc(100vw-3rem))] flex-col items-center gap-4'>
      <p className='text-subtle max-w-130 text-sm'>
        Start the notification, then pause or resume its countdown using the controls below. The caller owns the timer
        and dismissal. Tab moves through the link, close button and action.
      </p>
      <div className='flex flex-wrap justify-center gap-3'>
        <Button
          size='sm'
          variant='outline'
          onClick={() => setCountdown({ durationMs, remainingMs: durationMs, startedAt: Date.now() })}
        >
          Show toast
        </Button>
        <Button
          size='sm'
          variant='outline'
          disabled={countdown == null}
          onClick={() =>
            setCountdown(current => {
              if (current == null) return current;
              const now = Date.now();
              return {
                ...current,
                remainingMs: Math.max(
                  0,
                  current.remainingMs - (current.startedAt == null ? 0 : Math.max(0, now - current.startedAt)),
                ),
                startedAt: current.startedAt == null ? now : undefined,
              };
            })
          }
        >
          {countdown?.startedAt == null && countdown != null ? 'Resume countdown' : 'Pause countdown'}
        </Button>
      </div>
      <div className='flex min-h-52 w-full items-center justify-center'>
        <Toast open={countdown != null} onOpenChange={open => !open && close()} withClose countdown={countdown}>
          <Toast.Icon tone='success' />
          <Toast.Description>
            Your changes have been saved. The bar shows when this notification will clear.
          </Toast.Description>
          <Toast.Link href='#details' onClick={event => event.preventDefault()}>
            View details
          </Toast.Link>
          <Toast.Button onClick={close}>Undo</Toast.Button>
        </Toast>
      </div>
      <Button size='sm' variant='outline'>
        Continue work
      </Button>
    </div>
  );
}
