import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { Input } from '@/components/input';
import { TextArea } from '@/components/textarea';

import type { Meta, StoryObj } from '@storybook/preact-vite';

import { RequiredFieldIndicator } from './required-field-indicator';

const meta: Meta<typeof RequiredFieldIndicator> = {
  title: 'Components/RequiredFieldIndicator',
  component: RequiredFieldIndicator,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: 'Examples / Default',
  render: () => (
    <div className='flex w-80 flex-col gap-4'>
      <p className='text-subtle text-sm'>Click or tab into the field to show its required hint beside the asterisk.</p>
      <Input label='Title' aria-required />
    </div>
  ),
};

export const WithFields: Story = {
  name: 'Examples / With Fields',
  render: () => (
    <div className='flex w-80 flex-col gap-4'>
      <p className='text-subtle text-sm'>
        Tab through the fields. Only the focused field shows its hint, with no extra tab stop or layout shift.
      </p>
      <Button label='Start tabbing' variant='outline' />
      <Input label='Title' aria-required />
      <TextArea label='Description' required />
      <Input label='Optional note' />
      <Button label='Finish' variant='solid' />
    </div>
  ),
};

export const FieldStates: Story = {
  name: 'States / Required Fields',
  render: () => (
    <div className='flex w-80 flex-col gap-4'>
      <Input label='Title with a longer label that wraps' aria-required />
      <Input label='Invalid title' aria-required error='Enter a title' />
      <Input label='Read-only title' aria-required readOnly defaultValue='Existing title' />
      <Input label='Disabled title' aria-required disabled />
    </div>
  ),
};

export const InDialog: Story = {
  name: 'Behavior / In Dialog',
  render: () => (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button label='Open required fields' variant='outline' />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className='w-120'>
          <Dialog.DefaultHeader title='Required fields' withClose />
          <Dialog.Body className='flex flex-col gap-4'>
            <p className='text-subtle text-sm'>
              Focus shows the hint in the label row. Press Escape once to close the dialog.
            </p>
            <Input label='Title' aria-required data-autofocus />
            <TextArea label='Description' required />
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button label='Close' variant='outline' />
            </Dialog.Close>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  ),
};

// Hidden from the sidebar so the examples stay manual; CI runs the smoke tests.
export const FieldFocusTest: Story = {
  name: 'Tests / Field Focus',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: WithFields.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole('textbox', { name: 'Title' });
    const description = canvas.getByRole('textbox', { name: 'Description' });
    const [titleHint, descriptionHint] = canvas.getAllByText('Required');
    const titleTop = title.getBoundingClientRect().top;
    const descriptionTop = description.getBoundingClientRect().top;

    await expect(titleHint).not.toBeVisible();
    await expect(descriptionHint).not.toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Start tabbing' }));
    await userEvent.tab();
    await expect(title).toHaveFocus();
    await expect(title).toHaveAccessibleName('Title');
    await expect(titleHint).toBeVisible();
    await expect(descriptionHint).not.toBeVisible();
    await expect(title.getBoundingClientRect().top).toBe(titleTop);
    await expect(description.getBoundingClientRect().top).toBe(descriptionTop);

    await userEvent.tab();
    await expect(description).toHaveFocus();
    await expect(titleHint).not.toBeVisible();
    await expect(descriptionHint).toBeVisible();

    await userEvent.tab();
    await expect(canvas.getByRole('textbox', { name: 'Optional note' })).toHaveFocus();
    await expect(descriptionHint).not.toBeVisible();

    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Finish' })).toHaveFocus();

    await userEvent.click(canvas.getByText('Title', { selector: 'label div' }));
    await expect(title).toHaveFocus();
    await expect(titleHint).toBeVisible();
  },
};

export const DialogEscapeTest: Story = {
  name: 'Tests / Dialog Escape',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: InDialog.render,
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole('button', { name: 'Open required fields' });
    await userEvent.click(opener);

    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole('dialog', { name: 'Required fields' });
    const title = within(dialog).getByRole('textbox', { name: 'Title' });
    await waitFor(() => expect(title).toHaveFocus());
    // Focus can arrive while the dialog's opening animation still has zero opacity.
    await waitFor(() => expect(within(dialog).getAllByText('Required')[0]).toBeVisible());

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};
