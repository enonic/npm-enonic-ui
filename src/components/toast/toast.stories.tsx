import { Bell } from 'lucide-react';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button';
import { PausableToastsDemo } from '@/testing/pausable-toasts-demo';
import { StaggeredToastsDemo } from '@/testing/staggered-toasts-demo';
import { PerimeterCountdownDemo } from '@/testing/toast-countdown-demo';

import type { Meta, StoryObj } from '@storybook/preact-vite';

import { Toast, type ToastProps } from './toast';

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

export const PerimeterCountdown: Story = {
  name: 'Features / Perimeter countdown',
  render: () => <PerimeterCountdownDemo />,
};

// Long lifetimes keep browser interaction checks independent of CI speed. Fake-clock unit tests cover expiry.
const TEST_DURATION_MS = 60_000;

export const PerimeterCountdownTest: Story = {
  name: 'Tests / Perimeter countdown',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <PerimeterCountdownDemo durationMs={TEST_DURATION_MS} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const toast = canvas.getByRole('status');
    const outline = toast.querySelector('[data-component="Toast.Progress"]')!;
    const stroke = outline.querySelector('path')!;
    const offset = () => Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);
    const running = () => stroke.getAnimations().some(animation => animation.playState === 'running');
    await waitFor(() => expect(running()).toBe(true));

    await userEvent.hover(toast);
    await waitFor(() => expect(outline.getAttribute('data-paused')).toBe('true'));
    const stoppedAt = offset();
    await userEvent.tab();
    await expect(document.activeElement).toBe(toast);
    await userEvent.unhover(toast);
    await expect(outline.getAttribute('data-paused')).toBe('true');
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(within(toast).getByRole('link', { name: 'View details' }));
    await expect(offset()).toBeCloseTo(stoppedAt, 3);
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toBe(within(toast).getByRole('button', { name: 'Close notification' }));
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.tab();
    await expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue work' }));
    await waitFor(() => expect(outline.getAttribute('data-paused')).toBe('false'));
    await waitFor(() => expect(running()).toBe(true));
    await userEvent.click(within(toast).getByRole('button', { name: 'Close notification' }));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const ClickPauseCountdownTest: Story = {
  name: 'Tests / Click pause countdown',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <PerimeterCountdownDemo durationMs={TEST_DURATION_MS} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const toast = canvas.getByRole('status');
    const controls = within(toast);
    const message = controls.getByText(/Your changes have been saved/);
    const outline = toast.querySelector('[data-component="Toast.Progress"]')!;
    const stroke = outline.querySelector('path')!;
    const offset = () => Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);
    await waitFor(() => expect(stroke.getAnimations().length).toBeGreaterThan(0));
    await userEvent.click(message);
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    const stoppedAt = offset();
    await userEvent.click(canvas.getByRole('button', { name: 'Continue work' }));
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.click(controls.getByRole('link', { name: 'View details' }));
    await userEvent.tab();
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    // Releasing the manual hold must preserve the current hover/focus holds.
    await userEvent.click(message);
    await expect(canvas.getByText('Countdown paused')).toBeInTheDocument();
    await expect(outline.getAttribute('data-paused')).toBe('true');
    await expect(offset()).toBeCloseTo(stoppedAt, 3);
    await userEvent.unhover(toast);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue work' }));
    await waitFor(() => expect(outline.getAttribute('data-paused')).toBe('false'));
    await waitFor(() => expect(stroke.getAnimations().length).toBeGreaterThan(0));
    await userEvent.click(controls.getByRole('button', { name: 'Close notification' }));
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const KeyboardPauseCountdownTest: Story = {
  name: 'Tests / Keyboard pause countdown',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <PerimeterCountdownDemo durationMs={TEST_DURATION_MS} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: 'Show toast' });
    await userEvent.click(show);
    const toast = canvas.getByRole('status');
    const outline = toast.querySelector('[data-component="Toast.Progress"]')!;
    const stroke = outline.querySelector('path')!;
    const offset = () => Number.parseFloat(getComputedStyle(stroke).strokeDashoffset);
    await userEvent.tab();
    await expect(document.activeElement).toBe(toast);
    const stoppedAt = offset();
    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(show);
    await expect(canvas.getByText('Countdown paused manually')).toBeInTheDocument();
    await expect(offset()).toBeCloseTo(stoppedAt, 3);

    await userEvent.tab();
    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Countdown paused')).toBeInTheDocument();
    await expect(outline.getAttribute('data-paused')).toBe('true');
    await userEvent.tab();
    await expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue work' }));
    await waitFor(() => expect(outline.getAttribute('data-paused')).toBe('false'));
    await waitFor(() => expect(stroke.getAnimations().length).toBeGreaterThan(0));

    await userEvent.tab({ shift: true });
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

export const StaggeredNotifications: Story = {
  name: 'Behavior / Staggered notifications with arrows',
  render: () => <StaggeredToastsDemo />,
};

export const StaggeredNotificationsTab: Story = {
  name: 'Behavior / Staggered notifications with Tab',
  render: () => <StaggeredToastsDemo navigation='tab' />,
};

export const StaggeredNotificationsNativeTab: Story = {
  name: 'Behavior / Staggered notifications with native Tab controls',
  render: () => <StaggeredToastsDemo navigation='native' />,
};

export const StaggeredNotificationsPausable: Story = {
  name: 'Behavior / Staggered notifications with pausable timers',
  parameters: { layout: 'padded' },
  render: () => <PausableToastsDemo />,
};

export const StaggeredNotificationsTest: Story = {
  name: 'Tests / Staggered notifications',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <StaggeredToastsDemo durationMs={TEST_DURATION_MS} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: 'Show four toasts' });
    await userEvent.click(show);
    const toasts = () => Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-toast-root]'));
    await waitFor(() => expect(toasts().length).toBeGreaterThan(0));
    const first = toasts()[0]!;
    await userEvent.tab();
    await expect(document.activeElement).toBe(first);
    // Appended notifications must not take focus from the one being read.
    await waitFor(() => expect(toasts()).toHaveLength(4), { timeout: 6000 });
    const [, second, third, fourth] = toasts();
    await expect(document.activeElement).toBe(first);
    for (const toast of toasts()) {
      await expect(within(toast).getByRole('link', { name: 'View details' })).toBeInTheDocument();
      await expect(within(toast).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
      await expect(within(toast).getByRole('button', { name: 'Close notification' })).toBeInTheDocument();
      await expect(toast.querySelector('[data-component="Toast.Progress"] path')).toBeInTheDocument();
    }
    await userEvent.tab();
    await expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue work' }));
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(first);
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(second);
    await expect(first.querySelector('[data-component="Toast.Progress"]')).toHaveAttribute('data-paused', 'false');
    await expect(second!.querySelector('[data-component="Toast.Progress"]')).toHaveAttribute('data-paused', 'true');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expect(document.activeElement).toBe(fourth);
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(third);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect(document.activeElement).toBe(within(third!).getByRole('button', { name: 'Undo' }));
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(within(third!).getByRole('button', { name: 'Close notification' }));
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(second);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    await expect(document.activeElement).toBe(third);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    await expect(document.activeElement).toBe(fourth);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    await expect(document.activeElement).toBe(within(fourth!).getByRole('button', { name: 'Undo' }));
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowUp}{ArrowRight}{ArrowRight}{ArrowUp}');
    await expect(document.activeElement).toBe(within(third!).getByRole('button', { name: 'Close notification' }));
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}{ArrowLeft}');
    await expect(document.activeElement).toBe(third);
    await userEvent.keyboard('{ArrowUp}{ArrowRight}{ArrowRight} ');
    await expect(toasts()).toHaveLength(3);
    await expect(document.activeElement).toBe(third);
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(show);
    await userEvent.tab();
    await expect(document.activeElement).toBe(third);
    await userEvent.tab();
    await expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue work' }));
  },
};

export const StaggeredNotificationsTabTest: Story = {
  name: 'Tests / Staggered notifications with Tab',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <StaggeredToastsDemo durationMs={TEST_DURATION_MS} navigation='tab' />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: 'Show four toasts' });
    await userEvent.click(show);
    const toasts = () => Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-toast-root]'));
    await waitFor(() => expect(toasts()).toHaveLength(4), { timeout: 6000 });
    const [first, second, third, fourth] = toasts();
    await userEvent.tab();
    await expect(document.activeElement).toBe(first);
    await userEvent.tab();
    await expect(document.activeElement).toBe(second);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowUp}');
    const close = within(second!).getByRole('button', { name: 'Close notification' });
    await expect(document.activeElement).toBe(close);
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(close);
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(within(second!).getByRole('button', { name: 'Undo' }));
    await userEvent.tab();
    await expect(document.activeElement).toBe(third);
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(second);
    await userEvent.keyboard('{ArrowUp}{ArrowDown}');
    await expect(document.activeElement).toBe(second);
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(first);
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(show);
    for (const toast of [first, second, third, fourth]) {
      await userEvent.tab();
      await expect(document.activeElement).toBe(toast);
    }
    await userEvent.tab();
    await expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue work' }));
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(fourth);
  },
};

export const StaggeredNotificationsNativeTabTest: Story = {
  name: 'Tests / Staggered notifications with native Tab controls',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => <StaggeredToastsDemo durationMs={TEST_DURATION_MS} navigation='native' />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show four toasts' }));
    const toasts = () => Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-toast-root]'));
    await waitFor(() => expect(toasts().length).toBeGreaterThan(0));
    const first = toasts()[0]!;
    await userEvent.tab();
    await expect(document.activeElement).toBe(first);
    await waitFor(() => expect(toasts()).toHaveLength(4), { timeout: 6000 });
    const [, second, third, fourth] = toasts();
    await expect(document.activeElement).toBe(first);
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}{Enter}');
    await expect(document.activeElement).toBe(first);
    const controls = (toast: HTMLElement) => within(toast);
    await userEvent.tab();
    await expect(document.activeElement).toBe(controls(first).getByRole('link', { name: 'View details' }));
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}');
    await expect(document.activeElement).toBe(controls(first).getByRole('link', { name: 'View details' }));
    await userEvent.tab();
    await expect(document.activeElement).toBe(controls(first).getByRole('button', { name: 'Close notification' }));
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(controls(first).getByRole('link', { name: 'View details' }));
    await userEvent.tab();
    await userEvent.tab();
    const undo = controls(first).getByRole('button', { name: 'Undo' });
    await expect(document.activeElement).toBe(undo);
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(undo);
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(second);
    await expect(first.querySelector('[data-component="Toast.Progress"]')).toHaveAttribute('data-paused', 'false');
    await expect(second!.querySelector('[data-component="Toast.Progress"]')).toHaveAttribute('data-paused', 'true');
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(undo);
    await userEvent.tab();
    await expect(document.activeElement).toBe(second);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(document.activeElement).toBe(controls(second!).getByRole('button', { name: 'Undo' }));
    // Up switches toasts directly, instead of taking the close button above this action.
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement).toBe(first);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expect(document.activeElement).toBe(fourth);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(document.activeElement).toBe(controls(fourth!).getByRole('button', { name: 'Undo' }));
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(controls(fourth!).getByRole('button', { name: 'Undo' }));
    await userEvent.tab();
    await expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue work' }));
    await userEvent.tab({ shift: true });
    await expect(document.activeElement).toBe(controls(fourth!).getByRole('button', { name: 'Undo' }));
    await userEvent.tab({ shift: true });
    await userEvent.keyboard(' ');
    await expect(toasts()).toHaveLength(3);
    await expect(document.activeElement).toBe(third);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect(toasts()).toHaveLength(2);
    await expect(document.activeElement).toBe(second);
  },
};
