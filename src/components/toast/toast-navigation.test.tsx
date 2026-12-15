import { act } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Toast, type ToastProps } from './toast';

let container: HTMLDivElement;
let root: Root;
let rects: Map<HTMLElement, DOMRect>;
const activate = vi.fn();
beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  rects = new Map();
  activate.mockClear();
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 520, 180),
  ] as unknown as DOMRectList);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return rects.get(this) ?? new DOMRect(0, 0, 520, 180);
  });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});
const draw = async (
  withAction: boolean,
  withLink = true,
  onNavigationBoundary?: ToastProps['onNavigationBoundary'],
): Promise<{ toast: HTMLElement; link: HTMLElement; action: HTMLElement; close: HTMLElement }> => {
  const notification = (
    <Toast id='notice' withClose onNavigationBoundary={onNavigationBoundary}>
      <Toast.Title>Ye sir</Toast.Title>
      <Toast.Description>Editing is paused while we upgrade infrastructure.</Toast.Description>
      {withLink && <Toast.Link href='#status'>View status</Toast.Link>}
      {withAction && <Toast.Button onClick={activate}>Notify me</Toast.Button>}
    </Toast>
  );
  await act(async () => root.render(notification));
  const toast = container.querySelector<HTMLElement>('#notice')!;
  const link = toast.querySelector<HTMLElement>('a')!;
  const action = toast.querySelector<HTMLElement>('[data-component="Toast.Button"]')!;
  const close = toast.querySelector<HTMLElement>('[data-component="Toast.Close"]')!;
  if (link) rects.set(link, new DOMRect(61, 142, 79, 20));
  if (action) rects.set(action, new DOMRect(412, 123, 94, 40));
  rects.set(close, new DOMRect(470, withAction ? 32 : 80, 36, 36));
  return { toast, link, action, close };
};
const focus = async (element: HTMLElement): Promise<void> => {
  await act(async () => element.focus());
};
const press = async (key: string, options: KeyboardEventInit = {}): Promise<boolean> => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  await act(async () => {
    document.activeElement?.dispatchEvent(event);
  });
  return event.defaultPrevented;
};

describe('toast spatial navigation', () => {
  it('reaches a side close button with Right, while Up does not jump right from the link', async () => {
    const nodes = await draw(false);
    await focus(nodes.toast);
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.link);
    await press('ArrowUp');
    expect(document.activeElement).toBe(nodes.link);
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.close);
    await press('ArrowDown');
    expect(document.activeElement).toBe(nodes.close);
    await press('ArrowLeft');
    expect(document.activeElement).toBe(nodes.link);
    await press('ArrowLeft');
    expect(document.activeElement).toBe(nodes.toast);
    expect(nodes.link.tabIndex).toBe(-1);
    expect(nodes.close.tabIndex).toBe(-1);
  });

  it('uses horizontal link/action movement and vertical action/close movement', async () => {
    const nodes = await draw(true);
    await focus(nodes.toast);
    await press('Enter');
    expect(document.activeElement).toBe(nodes.link);
    expect(activate).not.toHaveBeenCalled();
    await press('ArrowUp');
    expect(document.activeElement).toBe(nodes.link);
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.action);
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.action);
    await press('ArrowUp');
    expect(document.activeElement).toBe(nodes.close);
    await press('ArrowDown');
    expect(document.activeElement).toBe(nodes.action);
    await press('ArrowLeft');
    expect(document.activeElement).toBe(nodes.link);
  });

  it('enters the action when toolkit provides buttons without an inline link', async () => {
    const nodes = await draw(true, false);
    await focus(nodes.toast);
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.action);
    await press('ArrowUp');
    expect(document.activeElement).toBe(nodes.close);
    await press('ArrowLeft');
    expect(document.activeElement).toBe(nodes.toast);
  });

  it('reports body Up/Down to the caller without reporting horizontal navigation', async () => {
    const boundary = vi.fn();
    const nodes = await draw(true, true, boundary);
    await focus(nodes.toast);
    expect(await press('ArrowUp')).toBe(true);
    expect(boundary).toHaveBeenLastCalledWith('up');
    expect(await press('ArrowDown')).toBe(true);
    expect(boundary).toHaveBeenLastCalledWith('down');
    await press('ArrowLeft');
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.link);
    expect(boundary).toHaveBeenCalledTimes(2);
  });

  it('uses local controls before reporting a vertical boundary, including a close-only toast', async () => {
    const boundary = vi.fn();
    const nodes = await draw(true, true, boundary);
    await focus(nodes.action);
    await press('ArrowUp');
    expect(document.activeElement).toBe(nodes.close);
    expect(boundary).not.toHaveBeenCalled();
    await press('ArrowUp');
    expect(boundary).toHaveBeenLastCalledWith('up');
    expect(document.activeElement).toBe(nodes.close);
    boundary.mockClear();
    await press('ArrowDown');
    expect(document.activeElement).toBe(nodes.action);
    expect(boundary).not.toHaveBeenCalled();
    await press('ArrowDown');
    expect(boundary).toHaveBeenLastCalledWith('down');
    boundary.mockClear();
    const closeOnly = await draw(false, false, boundary);
    await focus(closeOnly.close);
    await press('ArrowUp');
    await press('ArrowDown');
    expect(boundary.mock.calls).toEqual([['up'], ['down']]);
  });

  it('does not report boundaries for modified, editable or consumer-handled keys', async () => {
    const boundary = vi.fn();
    await act(async () =>
      root.render(
        <Toast
          onNavigationBoundary={boundary}
          onKeyDown={event => {
            if (event.key === 'ArrowUp') event.preventDefault();
          }}
        >
          <input aria-label='Inline input' />
        </Toast>,
      ),
    );
    const toast = container.querySelector<HTMLElement>('[data-toast-root]')!;
    await focus(toast);
    await press('ArrowUp');
    expect(await press('ArrowDown', { ctrlKey: true })).toBe(false);
    await focus(container.querySelector('input')!);
    expect(await press('ArrowDown')).toBe(false);
    expect(boundary).not.toHaveBeenCalled();
    expect(toast.hasAttribute('onNavigationBoundary')).toBe(false);
  });

  it('uses current layout after a resize and supports wide controls in the same column', async () => {
    const nodes = await draw(true);
    rects.set(nodes.action, new DOMRect(200, 110, 306, 40));
    await focus(nodes.action);
    await press('ArrowUp');
    expect(document.activeElement).toBe(nodes.close);
    rects.set(nodes.close, new DOMRect(10, 125, 36, 36));
    await press('ArrowRight');
    expect(document.activeElement).toBe(nodes.link);
  });
  it.each([false, true])(
    'normalizes a control Tab to its body and leaves native navigation in charge (shift: %s)',
    async shiftKey => {
      const nodes = await draw(true);
      await focus(nodes.action);
      expect(await press('Tab', { shiftKey })).toBe(false);
      expect(document.activeElement).toBe(nodes.toast);
    },
  );

  it('skips disabled and hidden actions and enters Close instead', async () => {
    await act(async () =>
      root.render(
        <Toast id='notice' withClose>
          <Toast.Button disabled>Disabled</Toast.Button>
          <Toast.Button hidden>Hidden</Toast.Button>
        </Toast>,
      ),
    );
    const toast = container.querySelector<HTMLElement>('#notice')!;
    await focus(toast);
    await press('ArrowRight');
    expect(document.activeElement).toBe(toast.querySelector('[data-component="Toast.Close"]'));
  });

  it('leaves editable controls and modified arrows alone', async () => {
    await act(async () =>
      root.render(
        <Toast>
          <input aria-label='Inline input' />
        </Toast>,
      ),
    );
    const input = container.querySelector('input')!;
    await focus(input);
    expect(await press('ArrowLeft')).toBe(false);
    expect(await press('ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(input);
    const nodes = await draw(true);
    await focus(nodes.toast);
    expect(await press('ArrowRight', { ctrlKey: true })).toBe(false);
    expect(document.activeElement).toBe(nodes.toast);
  });

  it('honors consumer preventDefault and leaves native control activation alone', async () => {
    await act(async () =>
      root.render(
        <Toast
          onKeyDown={event => {
            if (event.key === 'ArrowRight') event.preventDefault();
          }}
          withClose
        >
          <Toast.Button>Open</Toast.Button>
        </Toast>,
      ),
    );
    const toast = container.querySelector<HTMLElement>('[data-toast-root]')!;
    await focus(toast);
    await press('ArrowRight');
    expect(document.activeElement).toBe(toast);
    expect(await press(' ')).toBe(false);
    await press('Enter');
    expect(document.activeElement?.textContent).toBe('Open');
    expect(await press('Enter')).toBe(false);
    expect(await press(' ')).toBe(false);
  });

  it('ignores keyboard events from a React portal', async () => {
    const portal = document.body.appendChild(document.createElement('div'));
    try {
      await act(async () => root.render(<Toast>{createPortal(<button>Portaled action</button>, portal)}</Toast>));
      const button = portal.querySelector('button')!;
      await focus(button);
      expect(await press('ArrowDown')).toBe(false);
      expect(await press('Tab')).toBe(false);
      expect(document.activeElement).toBe(button);
    } finally {
      portal.remove();
    }
  });
  it.each(['link', 'input', 'button'])('preserves native Tab order for a consumer-supplied %s', async kind => {
    await act(async () =>
      root.render(
        <Toast withClose>
          <Toast.Description>
            {kind === 'link' ? (
              <a href='#details'>Native link</a>
            ) : kind === 'input' ? (
              <input aria-label='Native input' />
            ) : (
              <Toast.Button tabIndex={0}>Native button</Toast.Button>
            )}
          </Toast.Description>
        </Toast>,
      ),
    );
    const control = container.querySelector<HTMLElement>(
      kind === 'link' ? 'a' : kind === 'input' ? 'input' : '[data-component="Toast.Button"]',
    )!;
    for (const shiftKey of [false, true]) {
      await focus(control);
      expect(await press('Tab', { shiftKey })).toBe(false);
      expect(document.activeElement).toBe(control);
    }
  });

  it('allows toast navigation inside a contenteditable=false container', async () => {
    await act(async () =>
      root.render(
        <div contentEditable={false}>
          <Toast withClose>
            <Toast.Button>Open</Toast.Button>
          </Toast>
        </div>,
      ),
    );
    const toast = container.querySelector<HTMLElement>('[data-toast-root]')!;
    await focus(toast);
    await press('ArrowRight');
    expect(document.activeElement).toBe(toast.querySelector('[data-component="Toast.Button"]'));
  });

  it('enters controls when the toast belongs to an iframe document', async () => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    const frameDocument = frame.contentDocument!;
    try {
      await act(async () =>
        root.render(
          createPortal(
            <Toast withClose>
              <Toast.Button>Open in frame</Toast.Button>
            </Toast>,
            frameDocument.body,
          ),
        ),
      );
      const toast = frameDocument.querySelector<HTMLElement>('[data-toast-root]')!;
      const action = frameDocument.querySelector<HTMLElement>('[data-component="Toast.Button"]')!;
      for (const control of Array.from(frameDocument.querySelectorAll<HTMLElement>('button'))) {
        vi.spyOn(control, 'getClientRects').mockReturnValue([new DOMRect(0, 0, 60, 30)] as unknown as DOMRectList);
      }
      expect(toast instanceof HTMLElement).toBe(false);
      await focus(toast);
      await act(async () => {
        toast.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      });
      expect(frameDocument.activeElement).toBe(action);
    } finally {
      await act(async () => root.render(null));
      frame.remove();
    }
  });

  it('preserves caret arrows in an actual contenteditable region', async () => {
    await act(async () =>
      root.render(
        <Toast withClose>
          <div role='textbox' aria-label='Editable message' contentEditable suppressContentEditableWarning tabIndex={0}>
            Editable text
          </div>
        </Toast>,
      ),
    );
    const editor = container.querySelector<HTMLElement>('[contenteditable]')!;
    await focus(editor);
    expect(await press('ArrowLeft')).toBe(false);
    expect(await press('ArrowRight')).toBe(false);
    expect(document.activeElement).toBe(editor);
  });
});
