import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button';
import { isPortaledEvent } from '@/utils/dom';

import type { Meta, StoryObj } from '@storybook/preact-vite';

import { Toast, type ToastCountdown, type ToastProps } from './toast';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<ToastProps>;

export default meta;

type Story = StoryObj<ToastProps>;

export const DescriptionOnly: Story = {
  name: 'Examples / Description only',
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <Toast open={open} onOpenChange={setOpen}>
        <Toast.Description>This is a basic notification, without anything special.</Toast.Description>
      </Toast>
    );
  },
};

export const WithIcon: Story = {
  name: 'Examples / With icon',
  render: () => (
    <div className='flex flex-col gap-3'>
      <Toast>
        <Toast.Icon tone='success' />
        <Toast.Description>Success: Operation completed successfully.</Toast.Description>
      </Toast>
      <Toast>
        <Toast.Icon tone='info' />
        <Toast.Description>Info: Here is some useful information.</Toast.Description>
      </Toast>
      <Toast>
        <Toast.Icon tone='warning' />
        <Toast.Description>Warning: Please review before proceeding.</Toast.Description>
      </Toast>
      <Toast>
        <Toast.Icon tone='error' />
        <Toast.Description>Error: Something went wrong.</Toast.Description>
      </Toast>
      <Toast>
        <Toast.Icon>
          <Bell strokeWidth={2} aria-hidden='true' />
        </Toast.Icon>
        <Toast.Description>Custom: Using a custom Bell icon.</Toast.Description>
      </Toast>
    </div>
  ),
};

export const WithClose: Story = {
  name: 'Examples / With Close',
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className='flex flex-col items-center gap-3'>
        <Toast open={open} onOpenChange={setOpen} withClose>
          <Toast.Icon tone='warning' />
          <Toast.Description>
            Editing is paused while we upgrade infrastructure. You will regain access as soon as the maintenance window
            ends.
          </Toast.Description>
        </Toast>
        <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
          Open toast
        </Button>
      </div>
    );
  },
};

export const WithoutIcon: Story = {
  name: 'Examples / Without icon',
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className='flex flex-col items-center gap-3'>
        <Toast open={open} onOpenChange={setOpen} withClose>
          <Toast.Description>
            Editing is paused while we upgrade infrastructure. You will regain access as soon as the maintenance window
            ends.
          </Toast.Description>
        </Toast>
        <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
          Open toast
        </Button>
      </div>
    );
  },
};

export const WithTitle: Story = {
  name: 'Examples / With title',
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className='flex flex-col items-center gap-3'>
        <Toast open={open} onOpenChange={setOpen} withClose>
          <Toast.Icon tone='warning' />
          <Toast.Title>Ye sir</Toast.Title>
          <Toast.Description>
            Editing is paused while we upgrade infrastructure. You will regain access as soon as the maintenance window
            ends.
          </Toast.Description>
        </Toast>
        <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
          Open toast
        </Button>
      </div>
    );
  },
};

export const WithLink: Story = {
  name: 'Examples / With Link',
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className='flex flex-col items-center gap-3'>
        <Toast open={open} onOpenChange={setOpen} withClose>
          <Toast.Icon tone='warning' />
          <Toast.Title>Ye sir</Toast.Title>
          <Toast.Description>
            Editing is paused while we upgrade infrastructure. You will regain access as soon as the maintenance window
            ends.
          </Toast.Description>
          <Toast.Link href='#'>View status</Toast.Link>
        </Toast>
        <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
          Open toast
        </Button>
      </div>
    );
  },
};

export const WithAction: Story = {
  name: 'Examples / With Action',
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className='flex flex-col items-center gap-3'>
        <Toast open={open} onOpenChange={setOpen} withClose>
          <Toast.Icon tone='error' />
          <Toast.Title>Ye sir</Toast.Title>
          <Toast.Description>
            Editing is paused while we upgrade infrastructure. You will regain access as soon as the maintenance window
            ends.
          </Toast.Description>
          <Toast.Link href='#'>View status</Toast.Link>
          <Toast.Button label='Notify me' onClick={() => undefined} />
        </Toast>
        <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
          Open toast
        </Button>
      </div>
    );
  },
};

export const InSmallContainer: Story = {
  name: 'Examples / In Small Container',
  render: () => (
    <div className='w-64 border border-dashed border-gray-400 p-2'>
      <Toast>
        <Toast.Icon tone='info' />
        <Toast.Description>Toast shrinks to fit the container width.</Toast.Description>
      </Toast>
    </div>
  ),
};

const PerimeterCountdownDemo = ({ durationMs = 8000 }: { durationMs?: number }) => {
  const [countdown, setCountdown] = useState<ToastCountdown>();
  const snapshot = useRef<ToastCountdown | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hovered = useRef(false);
  const focused = useRef(false);
  const manuallyPaused = useRef(false);

  const clearTimer = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
  };

  const close = () => {
    clearTimer();
    snapshot.current = undefined;
    manuallyPaused.current = false;
    setCountdown(undefined);
  };

  const update = (next: ToastCountdown) => {
    clearTimer();
    snapshot.current = next;
    setCountdown(next);
    if (next.startedAt != null) {
      timer.current = setTimeout(close, Math.max(0, next.remainingMs - (Date.now() - next.startedAt)));
    }
  };

  const syncPause = () => {
    const current = snapshot.current;
    const paused = manuallyPaused.current || hovered.current || focused.current;
    if (current == null || paused === (current.startedAt == null)) return;
    const now = Date.now();
    update({
      ...current,
      remainingMs: Math.max(0, current.remainingMs - (current.startedAt == null ? 0 : now - current.startedAt)),
      startedAt: paused ? undefined : now,
    });
  };

  const togglePause = () => {
    const current = snapshot.current;
    if (current == null) return;
    manuallyPaused.current = !manuallyPaused.current;
    if (manuallyPaused.current) {
      update({
        ...current,
        remainingMs: Math.max(
          0,
          current.remainingMs - (current.startedAt == null ? 0 : Date.now() - current.startedAt),
        ),
        startedAt: undefined,
      });
    } else {
      // Explicit resume releases the current hover/focus hold; a new entry can pause again.
      hovered.current = false;
      focused.current = false;
      update({ ...current, startedAt: Date.now() });
    }
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className='flex w-[min(36rem,calc(100vw-3rem))] flex-col items-center gap-4'>
      <p className='text-subtle max-w-130 text-sm'>
        The outline starts complete and shrinks counterclockwise from the top-right corner until the toast clears. Hover
        it or Tab into it to pause. Click or tap its message, or press Space while the toast itself is focused, to keep
        it paused at its current position even after leaving. Repeat the action to resume, or use the close button to
        dismiss.
      </p>
      <Button
        size='sm'
        variant='outline'
        onClick={() => {
          hovered.current = false;
          focused.current = false;
          manuallyPaused.current = false;
          update({ durationMs, remainingMs: durationMs, startedAt: Date.now() });
        }}
      >
        Show toast
      </Button>
      <div className='flex min-h-52 w-full items-center justify-center'>
        <Toast
          open={countdown != null}
          onOpenChange={open => !open && close()}
          withClose
          countdown={countdown}
          onClick={event => {
            if (event.defaultPrevented || isPortaledEvent(event)) return;
            const target = event.target;
            if (
              target instanceof Element &&
              target.closest('button, a, input, select, textarea, [role="button"], [role="link"], [contenteditable]')
            )
              return;
            togglePause();
          }}
          onKeyDown={event => {
            if (event.defaultPrevented || isPortaledEvent(event) || event.target !== event.currentTarget) return;
            if (event.key !== ' ' || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            if (!event.repeat) togglePause();
          }}
          onPointerEnter={event => {
            // Touch taps toggle the manual pause without creating a sticky hover hold.
            if (event.pointerType === 'touch') return;
            hovered.current = true;
            syncPause();
          }}
          onPointerLeave={event => {
            if (event.pointerType === 'touch') return;
            hovered.current = false;
            syncPause();
          }}
          onFocus={event => {
            if (isPortaledEvent(event)) return;
            focused.current = true;
            syncPause();
          }}
          onBlur={event => {
            if (isPortaledEvent(event)) return;
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
            focused.current = false;
            syncPause();
          }}
        >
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
          : manuallyPaused.current
            ? 'Countdown paused manually'
            : countdown.startedAt == null
              ? 'Countdown paused'
              : 'Countdown running'}
      </p>
    </div>
  );
};

export const PerimeterCountdown: Story = {
  name: 'Features / Perimeter countdown',
  render: () => <PerimeterCountdownDemo />,
};

export const PerimeterCountdownTest: Story = {
  name: 'Tests / Perimeter countdown',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <PerimeterCountdownDemo durationMs={1000} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const toast = canvas.getByRole('status');
    const outline = toast.querySelector('[data-component="Toast.Progress"]')!;
    const stroke = outline.querySelector('path')!;
    const offset = () => Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);
    const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    await expect(offset()).toBeGreaterThan(-0.5);
    await waitFor(() => expect(offset()).toBeLessThan(-0.02));
    await userEvent.hover(toast);
    await waitFor(() => expect(outline.getAttribute('data-paused')).toBe('true'));
    const stoppedAt = offset();
    await pause(1100);
    await expect(canvas.getByRole('status')).toBe(toast);
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.tab();
    await expect(document.activeElement).toBe(toast);
    await userEvent.unhover(toast);
    await expect(outline.getAttribute('data-paused')).toBe('true');
    await pause(1100);
    await expect(canvas.getByRole('status')).toBe(toast);
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(within(toast).getByRole('link', { name: 'View details' }));
    await expect(offset()).toBeCloseTo(stoppedAt, 3);
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(within(toast).getByRole('button', { name: 'Close notification' }));
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.tab();
    await expect(toast.contains(document.activeElement)).toBe(false);
    await waitFor(() => expect(outline.getAttribute('data-paused')).toBe('false'));
    await waitFor(() => expect(offset()).toBeLessThan(stoppedAt - 0.01));
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull(), { timeout: 1500 });

    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Close notification' }));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const ClickPauseCountdownTest: Story = {
  name: 'Tests / Click pause countdown',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <PerimeterCountdownDemo durationMs={1000} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: 'Show toast' });
    await userEvent.click(show);
    const toast = canvas.getByRole('status');
    const message = within(toast).getByText(/Your changes have been saved/);
    const outline = toast.querySelector('[data-component="Toast.Progress"]')!;
    const stroke = outline.querySelector('path')!;
    const offset = () => Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);

    await waitFor(() => expect(offset()).toBeLessThan(-0.02));
    await userEvent.click(message);
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    const stoppedAt = offset();
    await expect(stoppedAt).toBeLessThan(-0.02);
    await userEvent.unhover(toast);
    await new Promise(resolve => setTimeout(resolve, 1100));
    await expect(canvas.getByRole('status')).toBe(toast);
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    // Following a link and moving keyboard focus must not release the manual pause.
    await userEvent.click(within(toast).getByRole('link', { name: 'View details' }));
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.unhover(toast);
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    // The second click resumes immediately, even while the pointer stays on the message.
    await userEvent.click(message);
    await expect(canvas.getByText('Countdown running')).toBeInTheDocument();
    await waitFor(() => expect(offset()).toBeLessThan(stoppedAt - 0.01));
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull(), { timeout: 1500 });

    await userEvent.click(show);
    const nextToast = canvas.getByRole('status');
    await userEvent.click(within(nextToast).getByText(/Your changes have been saved/));
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await userEvent.click(within(nextToast).getByRole('button', { name: 'Close notification' }));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const KeyboardPauseCountdownTest: Story = {
  name: 'Tests / Keyboard pause countdown',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <PerimeterCountdownDemo durationMs={1000} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: 'Show toast' });
    await userEvent.click(show);
    const toast = canvas.getByRole('status');
    const stroke = toast.querySelector('[data-component="Toast.Progress"] path')!;
    const offset = () => Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);
    await waitFor(() => expect(offset()).toBeLessThan(-0.02));

    await userEvent.tab();
    await expect(document.activeElement).toBe(toast);
    const stoppedAt = offset();
    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(show);
    await new Promise(resolve => setTimeout(resolve, 1100));
    await expect(canvas.getByRole('status')).toBe(toast);
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.tab();
    await expect(document.activeElement).toBe(toast);
    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Countdown running')).toBeInTheDocument();
    await waitFor(() => expect(offset()).toBeLessThan(stoppedAt - 0.01));

    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(within(toast).getByRole('link', { name: 'View details' }));
    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(within(toast).getByRole('button', { name: 'Close notification' }));
    await userEvent.keyboard(' ');
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

const testSingleNotificationNavigation =
  (withAction: boolean): NonNullable<Story['play']> =>
  async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const open = canvas.getByRole('button', { name: 'Open toast' });
    const toast = canvasElement.querySelector<HTMLElement>('[data-toast-root]')!;
    const controls = within(toast);
    const link = controls.getByRole('link', { name: 'View status' });
    const close = controls.getByRole('button', { name: 'Close notification' });
    await userEvent.click(open);
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(toast);
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(link);
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(link);
    if (withAction) {
      const action = controls.getByRole('button', { name: 'Notify me' });
      await userEvent.keyboard('{ArrowRight}');
      await expect(document.activeElement).toBe(action);
      await userEvent.keyboard('{ArrowUp}');
      await expect(document.activeElement).toBe(close);
      await userEvent.keyboard('{ArrowDown}');
      await expect(document.activeElement).toBe(action);
      await userEvent.keyboard('{ArrowLeft}');
      await expect(document.activeElement).toBe(link);
    } else {
      await userEvent.keyboard('{ArrowRight}');
      await expect(document.activeElement).toBe(close);
      await userEvent.keyboard('{ArrowLeft}');
      await expect(document.activeElement).toBe(link);
    }
    await userEvent.keyboard('{ArrowLeft}');
    await expect(document.activeElement).toBe(toast);
    await userEvent.tab();
    await expect(document.activeElement).toBe(open);
    await userEvent.tab({ shift: true });
    await userEvent.keyboard(withAction ? '{ArrowRight}{ArrowRight}{ArrowUp} ' : '{ArrowRight}{ArrowRight} ');
    await expect(canvasElement.querySelector('[data-toast-root]')).toBeNull();
  };

export const SingleLinkNavigationTest: Story = {
  ...WithLink,
  name: 'Tests / Single link navigation',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  play: testSingleNotificationNavigation(false),
};

export const SingleActionNavigationTest: Story = {
  ...WithAction,
  name: 'Tests / Single action navigation',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  play: testSingleNotificationNavigation(true),
};
