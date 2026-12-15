import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { Button } from '@/components/button';
import { Toast, type ToastProps } from '@/components/toast';
import { isPortaledEvent } from '@/utils/dom';

import { useToastCountdownDemo } from './toast-countdown-demo';

const notices = [
  { tone: 'success', title: 'Draft saved', message: 'Your draft has been saved.' },
  { tone: 'info', title: 'Update available', message: 'A newer version is available.' },
  { tone: 'warning', title: 'Review changes', message: 'Review your changes before publishing.' },
  { tone: 'error', title: 'Upload failed', message: 'The file could not be uploaded.' },
] as const;

type StaggeredCountdownToastProps = {
  id: number;
  durationMs: number;
  tabIndex: number;
  nativeControls?: boolean;
  onNavigationBoundary?: ToastProps['onNavigationBoundary'];
  onDismiss: () => void;
};

function StaggeredCountdownToast({
  id,
  durationMs,
  tabIndex,
  nativeControls = false,
  onNavigationBoundary,
  onDismiss,
}: StaggeredCountdownToastProps): ReactElement {
  const { close, toastProps } = useToastCountdownDemo({ durationMs, defaultOpen: true, onDismiss });
  const notice = notices[id]!;
  return (
    <Toast
      {...toastProps}
      data-demo-toast-id={id}
      withClose={!nativeControls}
      tabIndex={tabIndex}
      onNavigationBoundary={onNavigationBoundary}
    >
      <Toast.Icon tone={notice.tone} />
      <Toast.Title>{notice.title}</Toast.Title>
      <Toast.Description>{notice.message}</Toast.Description>
      <Toast.Link
        href={`#notice-${id}`}
        tabIndex={nativeControls ? 0 : undefined}
        onClick={event => event.preventDefault()}
      >
        View details
      </Toast.Link>
      {/* The story supplies a close action because withClose fixes the built-in close button's tabIndex at -1. */}
      {nativeControls && (
        <Toast.Button
          data-component='Toast.Close'
          aria-label='Close notification'
          title='Close notification'
          tabIndex={0}
          variant='text'
          size='sm'
          startIcon={X}
          iconSize={24}
          iconStrokeWidth={1}
          className='text-alt hover:bg-btn-tertiary-hover hover:text-alt size-9 justify-self-end border-0 bg-transparent p-0'
          onClick={close}
        />
      )}
      <Toast.Button tabIndex={nativeControls ? 0 : undefined} onClick={close}>
        Undo
      </Toast.Button>
    </Toast>
  );
}

export type StaggeredToastsDemoProps = { durationMs?: number; navigation?: 'arrows' | 'tab' | 'native' };

/** The story owns stack navigation; the core Toast only handles its own controls. */
export function StaggeredToastsDemo({
  durationMs = 12_000,
  navigation = 'arrows',
}: StaggeredToastsDemoProps): ReactElement {
  const [batch, setBatch] = useState(0);
  const [visible, setVisible] = useState<number[]>([]);
  const [active, setActive] = useState(0);
  const stack = useRef<HTMLDivElement>(null);
  const show = useRef<HTMLButtonElement>(null);
  const tabStop = visible.includes(active) ? active : visible[0];

  useEffect(() => {
    setVisible([0]);
    let next = 1;
    let timer: ReturnType<typeof setTimeout>;
    const showNext = (): void => {
      const id = next++;
      setVisible(current => [...current, id]);
      if (next < notices.length) timer = setTimeout(showNext, 600);
    };
    timer = setTimeout(showNext, 600);
    return () => clearTimeout(timer);
  }, [batch]);

  const moveFocus = (id: number, direction: 'up' | 'down'): void => {
    const toasts = Array.from(stack.current?.querySelectorAll<HTMLElement>('[data-toast-root]') ?? []);
    const index = toasts.findIndex(toast => toast.dataset.demoToastId === String(id));
    toasts[index + (direction === 'down' ? 1 : -1)]?.focus();
  };

  const dismiss = (id: number): void => {
    const toasts = Array.from(stack.current?.querySelectorAll<HTMLElement>('[data-toast-root]') ?? []);
    const index = toasts.findIndex(toast => toast.dataset.demoToastId === String(id));
    const toast = toasts[index];
    if (toast?.contains(toast.ownerDocument.activeElement)) {
      (toasts[index + 1] ?? toasts[index - 1] ?? show.current)?.focus();
    }
    setVisible(current => current.filter(item => item !== id));
  };

  return (
    <div className='grid w-full max-w-130 gap-4 p-2'>
      <p className='text-subtle text-sm'>
        Four notifications arrive 600 ms apart, each with its own {durationMs / 1000}-second countdown.{' '}
        {navigation === 'arrows'
          ? 'Tab enters or leaves the stack. Up/Down moves between toast bodies and, from a control, crosses to the neighboring toast body only when no control remains in that direction.'
          : navigation === 'tab'
            ? 'Tab and Shift+Tab move between toast bodies. Arrows stay within the current toast.'
            : 'Tab and Shift+Tab follow the native order through toast bodies, links, close buttons and actions. Up/Down moves to the neighboring toast body, including from a link or button. Left/Right and Enter have their native behavior.'}{' '}
        {navigation !== 'native' &&
          'Right or Enter reaches the controls, where arrows follow their positions. Left returns to the body. '}
        Hover or focus pauses a toast; click its message or press Space on its body to toggle a lasting pause. The left
        marker is muted while focus is inside a toast.
      </p>
      <Button
        ref={show}
        className='w-fit'
        variant='outline'
        onClick={() => {
          setVisible([]);
          setActive(0);
          setBatch(current => current + 1);
        }}
      >
        Show four toasts
      </Button>
      <div
        ref={stack}
        role='group'
        aria-label='Toast notifications'
        className='grid gap-3'
        onFocusCapture={event => {
          if (isPortaledEvent(event) || !(event.target instanceof Element)) return;
          const toast = event.target.closest<HTMLElement>('[data-toast-root]');
          if (toast != null) setActive(Number(toast.dataset.demoToastId));
        }}
        onKeyDownCapture={
          navigation === 'native'
            ? event => {
                if (event.defaultPrevented || isPortaledEvent(event) || !(event.target instanceof HTMLElement)) return;
                const target = event.target;
                const toast = target.closest<HTMLElement>('[data-toast-root]');
                if (
                  toast == null ||
                  target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
                )
                  return;
                // Isolate this comparison from Toast's spatial key handlers, without cancelling native defaults.
                if (
                  event.key === 'ArrowLeft' ||
                  event.key === 'ArrowRight' ||
                  (event.key === 'Enter' && target === toast)
                ) {
                  event.stopPropagation();
                } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                  event.stopPropagation();
                  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                  event.preventDefault();
                  moveFocus(Number(toast.dataset.demoToastId), event.key === 'ArrowDown' ? 'down' : 'up');
                }
              }
            : undefined
        }
      >
        {visible.map(id => (
          <StaggeredCountdownToast
            key={`${batch}-${id}`}
            id={id}
            durationMs={durationMs}
            tabIndex={navigation !== 'arrows' || id === tabStop ? 0 : -1}
            nativeControls={navigation === 'native'}
            onNavigationBoundary={navigation === 'arrows' ? direction => moveFocus(id, direction) : undefined}
            onDismiss={() => dismiss(id)}
          />
        ))}
      </div>
      <Button className='w-fit' variant='outline'>
        Continue work
      </Button>
    </div>
  );
}
