import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { GridList } from '@/components/grid-list';
import { Toolbar } from '@/components/toolbar';
import { byId, keyDown, render } from '@/testing/render';

// jsdom ignores `focusVisible`, so these check what is passed to `focus()`. The stories check the ring itself.
const pointerDown = async (target: Element): Promise<void> => {
  await act(async () => {
    target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
  });
};

describe('useActiveItemFocus', () => {
  const focus = vi.spyOn(HTMLElement.prototype, 'focus');

  beforeEach(() => {
    focus.mockClear();
  });

  const lastFocus = (): { id: string; focusVisible: boolean | undefined } => {
    const element = focus.mock.contexts.at(-1) as HTMLElement;
    return { id: element.id, focusVisible: focus.mock.lastCall?.[0]?.focusVisible };
  };

  it('follows the last input when a toolbar item becomes active', async () => {
    await render(
      <Toolbar>
        <Toolbar.Container aria-label='Tools'>
          <Toolbar.Item id='one'>One</Toolbar.Item>
          <Toolbar.Item id='two'>Two</Toolbar.Item>
          <Toolbar.Item id='three'>Three</Toolbar.Item>
        </Toolbar.Container>
      </Toolbar>,
    );
    // jsdom has no layout, so the toolbar would skip every item as hidden.
    const items = [...document.querySelectorAll<HTMLElement>('[data-component="Toolbar.Item"]')];
    for (const item of items) item.checkVisibility = () => true;
    const [one, two, three] = items as [HTMLElement, HTMLElement, HTMLElement];

    await pointerDown(two);
    expect(lastFocus()).toEqual({ id: two.id, focusVisible: false });

    await keyDown(two, 'ArrowRight');
    expect(lastFocus()).toEqual({ id: three.id, focusVisible: true });

    await pointerDown(one);
    expect(lastFocus()).toEqual({ id: one.id, focusVisible: false });
  });

  it.each([
    ['text', undefined],
    ['search', undefined],
    ['checkbox', false],
    ['radio', false],
  ])('leaves the ring of a clicked input to the browser only when it takes text: %s', async (type, focusVisible) => {
    await render(
      <Toolbar>
        <Toolbar.Container aria-label='Tools'>
          <Toolbar.Item asChild>
            <input type={type} aria-label='Find' />
          </Toolbar.Item>
        </Toolbar.Container>
      </Toolbar>,
    );
    const input = document.querySelector('input')!;

    await pointerDown(input);
    expect(lastFocus()).toEqual({ id: input.id, focusVisible });
  });

  it('moves focus from a clicked action to its grid cell without a ring', async () => {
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
    const cell = byId('b').closest('[role="gridcell"]')!;

    await pointerDown(byId('b'));
    await act(async () => byId('b').focus());

    expect(document.activeElement).toBe(cell);
    expect(lastFocus()).toEqual({ id: cell.id, focusVisible: false });

    await keyDown(cell, 'ArrowUp');
    expect(lastFocus()).toEqual({ id: byId('a').closest('[role="gridcell"]')!.id, focusVisible: true });
  });
});
