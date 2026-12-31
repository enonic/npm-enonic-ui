import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { GridList } from '@/components/grid-list';
import { Toolbar } from '@/components/toolbar';
import { byId, keyDown, render } from '@/testing/render';

// jsdom ignores `focusVisible` and does not focus on `mousedown`, so these play the browser's part and
// check what is passed to `focus()`. The stories check the ring itself.
const fire = async (target: Element, type: string): Promise<void> => {
  await act(async () => {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
  });
};

const press = async (target: HTMLElement): Promise<void> => {
  await fire(target, 'pointerdown');
  await fire(target, 'mousedown');
  await act(async () => target.focus());
  await fire(target, 'click');
};

describe('useActiveItemFocus', () => {
  const focus = vi.spyOn(HTMLElement.prototype, 'focus');

  beforeEach(() => {
    focus.mockClear();
  });

  /** Focus calls that carry options, which only the hook makes. */
  const hookFocus = (): { target: unknown; focusVisible: boolean | undefined }[] =>
    focus.mock.calls.flatMap(([options], i) =>
      options == null ? [] : [{ target: focus.mock.contexts[i], focusVisible: options.focusVisible }],
    );

  const renderToolbar = async (): Promise<[HTMLElement, HTMLElement]> => {
    await render(
      <Toolbar>
        <Toolbar.Container aria-label='Tools'>
          <Toolbar.Item asChild>
            <button id='one'>One</button>
          </Toolbar.Item>
          <Toolbar.Item asChild>
            <button id='two'>Two</button>
          </Toolbar.Item>
        </Toolbar.Container>
      </Toolbar>,
    );
    const items = [...document.querySelectorAll<HTMLElement>('[role="toolbar"] button')] as [HTMLElement, HTMLElement];
    // jsdom has no layout, so the toolbar would skip every item as hidden.
    for (const item of items) item.checkVisibility = () => true;
    return items;
  };

  it('leaves a pressed item to the browser', async () => {
    const [, two] = await renderToolbar();

    await press(two);

    expect(document.activeElement).toBe(two);
    expect(hookFocus()).toEqual([]);
  });

  it('focuses a pressed item on click when the press moved no focus', async () => {
    const [, two] = await renderToolbar();

    await fire(two, 'pointerdown');
    await fire(two, 'mousedown');
    expect(document.activeElement).not.toBe(two);

    await fire(two, 'click');
    expect(document.activeElement).toBe(two);
    expect(hookFocus()).toEqual([{ target: two, focusVisible: undefined }]);
  });

  it.each(['input', 'button'])('leaves focus on a clicked %s after a press that ended without a click', async tag => {
    const [, two] = await renderToolbar();
    const other = document.body.appendChild(document.createElement(tag));

    await fire(two, 'pointerdown');
    await fire(two, 'pointercancel');
    other.focus();
    await fire(other, 'click');

    expect(document.activeElement).toBe(other);
    expect(hookFocus()).toEqual([]);
  });

  it('leaves focus in a popup that the press opened', async () => {
    const [, two] = await renderToolbar();
    const input = document.body.appendChild(document.createElement('input'));

    await fire(two, 'pointerdown');
    await fire(two, 'mousedown');
    input.focus();
    await fire(two, 'click');

    expect(document.activeElement).toBe(input);
    expect(hookFocus()).toEqual([]);
  });

  it('shows the ring when a key moves focus after a press', async () => {
    const [one, two] = await renderToolbar();

    await press(two);
    await keyDown(two, 'ArrowLeft');

    expect(hookFocus()).toEqual([{ target: one, focusVisible: true }]);
  });

  it('moves focus from a pressed action to its grid cell, leaving the ring to the browser', async () => {
    await render(
      <GridList label='Rows'>
        {['a', 'b'].map(id => (
          <GridList.Row key={id} id={id}>
            <GridList.Cell>
              <GridList.Action>
                <button id={id}>{id}</button>
              </GridList.Action>
            </GridList.Cell>
          </GridList.Row>
        ))}
      </GridList>,
    );
    const cellOf = (id: string): Element | null => byId(id).closest('[role="gridcell"]');

    await press(byId('b'));
    expect(document.activeElement).toBe(cellOf('b'));
    expect(hookFocus()).toEqual([{ target: cellOf('b'), focusVisible: undefined }]);

    await keyDown(byId('b'), 'ArrowUp');
    expect(hookFocus().at(-1)).toEqual({ target: cellOf('a'), focusVisible: true });
  });
});
