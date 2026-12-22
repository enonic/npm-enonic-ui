import { Pin } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement } from 'react';

import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { IconButton } from '@/components/icon-button';
import { Toast } from '@/components/toast';
import { isPortaledEvent } from '@/utils/dom';

const duration = 12_000;
const preference = 'storybook.toast.autoDismiss';
const notices = [
  { tone: 'success', title: 'Draft saved', message: 'Your draft has been saved.' },
  { tone: 'info', title: 'Update available', message: 'A newer version is available.' },
  { tone: 'warning', title: 'Review changes', message: 'Two edits were applied to your draft.', action: 'Undo' },
  { tone: 'error', title: 'Upload failed', message: 'The file could not be uploaded.', action: 'Retry' },
] as const;

type Notice = (typeof notices)[number];

function Countdown({
  notice,
  paused,
  onExpire,
}: {
  notice: Notice;
  paused: boolean;
  onExpire: (notice: Notice) => void;
}): ReactElement {
  const remaining = useRef(duration);
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (paused) return;
    const fill = bar.current!;
    const end = Date.now() + remaining.current;
    const animation = fill.animate?.(
      [{ transform: `scaleX(${remaining.current / duration})` }, { transform: 'scaleX(0)' }],
      { duration: remaining.current, fill: 'forwards' },
    );
    const timer = setTimeout(() => onExpire(notice), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, end - Date.now());
      animation?.cancel();
      fill.style.transform = `scaleX(${remaining.current / duration})`;
    };
  }, [notice, paused, onExpire]);

  return (
    <div aria-hidden='true' className='bg-alt/20 absolute inset-x-0 bottom-0 h-1 overflow-hidden motion-reduce:hidden'>
      <div ref={bar} className='bg-surface-info dark:bg-alt h-full origin-left' />
    </div>
  );
}

const firstControl = (toast: Element | null): HTMLElement | null =>
  toast?.querySelector<HTMLElement>('a[href], button') ?? null;

export function PausableToastsDemo(): ReactElement {
  const [batch, setBatch] = useState(0);
  const [visible, setVisible] = useState<Notice[]>([]);
  const [pinned, setPinned] = useState<Notice[]>([]);
  const [autoDismiss, setAutoDismiss] = useState(() => localStorage.getItem(preference) !== 'false');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [feedback, setFeedback] = useState('');
  const stack = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const show = useRef<HTMLButtonElement>(null);
  const after = useRef<HTMLButtonElement>(null);
  const detailsId = useId();
  const reading = hovered || focused;
  const pinnable = visible.filter(notice => !('action' in notice));
  const allPinned = pinnable.every(notice => pinned.includes(notice));
  const hasTimer = !allPinned;

  useEffect(() => {
    setVisible([notices[0]]);
    const arrivals = notices
      .slice(1)
      .map((notice, index) => setTimeout(() => setVisible(current => [...current, notice]), (index + 1) * 600));
    return () => arrivals.forEach(clearTimeout);
  }, [batch]);

  const dismiss = useCallback((notice: Notice): void => {
    const toast = stack.current?.querySelector(`[data-demo-toast-id="${notice.tone}"]`);
    if (toast?.contains(toast.ownerDocument.activeElement)) {
      const neighbor = firstControl(toast.nextElementSibling) ?? firstControl(toast.previousElementSibling);
      (neighbor ?? (origin.current?.isConnected ? origin.current : show.current))?.focus();
    }
    setVisible(current => current.filter(item => item !== notice));
  }, []);

  return (
    <div className='mx-auto grid w-full max-w-130 gap-4 p-2'>
      <p className='text-subtle text-sm'>
        Hover or focus the stack to pause all timers. Pin a toast to keep it open. Tab moves between controls, Up/Down
        switches notifications and Escape returns to work.
      </p>
      <Checkbox
        label='Auto-dismiss routine notifications after 12s'
        checked={autoDismiss}
        onCheckedChange={checked => {
          setAutoDismiss(checked === true);
          localStorage.setItem(preference, String(checked));
        }}
      />
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Button
          ref={show}
          variant='outline'
          onClick={() => {
            setVisible([]);
            setPinned([]);
            setFeedback('');
            setBatch(current => current + 1);
          }}
        >
          Show four toasts
        </Button>
      </div>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='text-lg font-semibold'>Notifications ({visible.length})</h3>
        <span className='text-subtle text-sm'>
          {!autoDismiss
            ? 'Auto-dismiss is off'
            : !hasTimer
              ? 'No active timers'
              : reading
                ? 'Paused while reading'
                : 'Timers running'}
        </span>
      </div>
      {autoDismiss && pinnable.length > 0 && (
        <IconButton
          variant={allPinned ? 'solid' : 'text'}
          size='sm'
          className='me-[calc(--spacing(2)+1px)] justify-self-end'
          icon={Pin}
          iconSize='md'
          iconClassName={allPinned ? 'fill-current' : undefined}
          aria-label={allPinned ? 'Unpin all' : 'Pin all'}
          title={allPinned ? 'Unpin all' : 'Pin all'}
          onClick={() => setPinned(allPinned ? [] : pinnable)}
        />
      )}
      <div className='sr-only' role='log' aria-label='New notifications'>
        {visible.map(notice => (
          <p key={notice.tone}>
            {notice.title}. {notice.message}
          </p>
        ))}
      </div>
      <div
        ref={stack}
        role='group'
        aria-label='Toast notifications'
        className='@container grid gap-3'
        onPointerMove={event => {
          if (event.pointerType !== 'touch') setHovered(true);
        }}
        onPointerLeave={event => {
          if (event.pointerType !== 'touch') setHovered(false);
        }}
        onFocusCapture={event => {
          if (isPortaledEvent(event)) return;
          if (event.relatedTarget instanceof HTMLElement && !event.currentTarget.contains(event.relatedTarget)) {
            origin.current = event.relatedTarget;
          }
          setFocused(event.target.matches(':focus-visible'));
        }}
        onBlurCapture={event => {
          if (isPortaledEvent(event) || event.currentTarget.contains(event.relatedTarget)) return;
          setFocused(false);
        }}
        onKeyDownCapture={event => {
          if (!event.altKey && !event.ctrlKey && !event.metaKey) setHovered(false);
          if (event.defaultPrevented || isPortaledEvent(event) || !(event.target instanceof HTMLElement)) return;
          if (!event.target.matches('button, a[href], [data-toast-root]')) return;
          const toast = event.target.closest('[data-toast-root]');
          if (!toast) return;
          if (event.key.startsWith('Arrow') || (event.key === 'Enter' && event.target === toast))
            event.stopPropagation();
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            after.current?.focus();
          } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            firstControl(event.key === 'ArrowUp' ? toast.previousElementSibling : toast.nextElementSibling)?.focus();
          }
        }}
      >
        {visible.map(notice => {
          const action = 'action' in notice ? notice.action : undefined;
          const pinnedHere = pinned.includes(notice);
          const timed = autoDismiss && !action;
          return (
            <Toast
              key={`${batch}-${notice.tone}`}
              data-demo-toast-id={notice.tone}
              role='group'
              aria-label={notice.title}
              aria-live='off'
              tabIndex={-1}
              className='overflow-hidden p-4 pe-12 before:hidden'
              onOpenChange={open => !open && dismiss(notice)}
            >
              <Toast.Icon tone={notice.tone} className='self-start' />
              <div className='flex flex-col gap-3 @md:flex-row @md:items-center'>
                <div className='flex flex-1 flex-col gap-1'>
                  <Toast.Title className='text-base'>{notice.title}</Toast.Title>
                  <Toast.Description className='text-sm'>{notice.message}</Toast.Description>
                  {notice.tone === 'warning' && (
                    <Toast.Link
                      href={`#${detailsId}`}
                      target='_self'
                      tabIndex={0}
                      className='text-sm'
                      onClick={() =>
                        setFeedback('The draft title and summary changed. The published page is unchanged.')
                      }
                    >
                      View changes
                    </Toast.Link>
                  )}
                </div>
                <div className='flex flex-wrap items-center gap-3 text-sm'>
                  {!action && (
                    <div hidden={!timed}>
                      <Countdown notice={notice} paused={!timed || pinnedHere || reading} onExpire={dismiss} />
                    </div>
                  )}
                  {action && (
                    <Toast.Button
                      tabIndex={0}
                      size='sm'
                      onClick={() => {
                        setFeedback(action === 'Undo' ? 'Edits undone.' : 'Upload complete.');
                        dismiss(notice);
                      }}
                    >
                      {action}
                    </Toast.Button>
                  )}
                </div>
              </div>
              <Toast.Close
                tabIndex={0}
                aria-label={`Dismiss ${notice.title}`}
                className='absolute end-2 top-3 @md:top-1/2 @md:-translate-y-1/2'
              />
            </Toast>
          );
        })}
      </div>
      <p role='status' id={detailsId} tabIndex={-1} className='empty:hidden'>
        {feedback}
      </p>
      <Button ref={after} className='w-fit' variant='outline'>
        Continue work
      </Button>
    </div>
  );
}
