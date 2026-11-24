import { type ReactElement, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { Input } from '@/components/input';
import { TextArea } from '@/components/textarea';
import { I18nProvider } from '@/providers/i18n-provider';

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
      <p className='text-subtle text-sm'>Click or tab into the field to replace the asterisk with its required hint.</p>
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
      <Input label='Invalid title' aria-required error='Enter a title' requiredError />
      <Input label='Read-only title' aria-required readOnly defaultValue='Existing title' />
      <Input label='Disabled title' aria-required disabled />
    </div>
  ),
};

function ErrorPriorityExample(): ReactElement {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const errorFor = (value: string, missingMessage: string): string | undefined =>
    value.length === 0 ? missingMessage : value.length < 3 ? 'Use at least three characters' : undefined;

  return (
    <div className='flex w-80 flex-col gap-4'>
      <p className='text-subtle text-sm'>
        Empty fields show a required error. Type one or two characters for another error, or three to clear it.
      </p>
      <Input
        label='Title'
        aria-required
        value={title}
        onChange={event => setTitle(event.currentTarget.value)}
        error={errorFor(title, 'Enter a title')}
        requiredError={title.length === 0}
      />
      <TextArea
        label='Description'
        required
        value={description}
        onChange={event => setDescription(event.currentTarget.value)}
        error={errorFor(description, 'Enter a description')}
        requiredError={description.length === 0}
      />
    </div>
  );
}

export const ErrorPriority: Story = {
  name: 'Features / Error Priority',
  render: () => <ErrorPriorityExample />,
};

function ResponsiveLabelsExample(): ReactElement {
  const [width, setWidth] = useState(240);
  const [longWord, setLongWord] = useState(false);
  const [longHint, setLongHint] = useState(false);
  const label = longWord ? 'Organisationsnummerbestätigung' : 'Description of the content shown in search results';

  return (
    <div className='flex w-240 max-w-full flex-col gap-4'>
      <p className='text-subtle max-w-160 text-sm'>
        Compare the same label on required and optional fields. Narrow required fields reserve a hint line; wider fields
        keep the hint inline. Focus a field to replace its asterisk.
      </p>
      <div className='flex flex-wrap gap-2'>
        <Button label='Narrow columns' variant='outline' onClick={() => setWidth(240)} />
        <Button label='Wide columns' variant='outline' onClick={() => setWidth(480)} />
        <Button
          label={longWord ? 'Sentence label' : 'Long word'}
          variant='outline'
          onClick={() => setLongWord(value => !value)}
        />
        <Button label='Long hint' variant='outline' onClick={() => setLongHint(value => !value)} />
      </div>
      <I18nProvider
        translate={(_key, { defaultValue }) =>
          longHint && defaultValue === 'Required'
            ? 'Dieses Eingabefeld muss vollständig ausgefüllt werden'
            : defaultValue
        }
      >
        <div className='flex flex-wrap items-start gap-6'>
          <section aria-label='Required fields' className='flex max-w-full min-w-0 flex-col gap-4' style={{ width }}>
            <h3 className='text-subtle text-sm'>Required fields</h3>
            <Input label={label} aria-required />
            <TextArea label={label} required />
          </section>
          <section aria-label='Optional fields' className='flex max-w-full min-w-0 flex-col gap-4' style={{ width }}>
            <h3 className='text-subtle text-sm'>Optional fields</h3>
            <Input label={label} />
            <TextArea label={label} />
          </section>
        </div>
      </I18nProvider>
    </div>
  );
}

export const ResponsiveLabels: Story = {
  name: 'Features / Responsive Labels',
  render: () => <ResponsiveLabelsExample />,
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
    const [titleAsterisk, descriptionAsterisk] = canvas.getAllByText('*');
    const titleTop = title.getBoundingClientRect().top;
    const descriptionTop = description.getBoundingClientRect().top;

    await expect(titleHint).not.toBeVisible();
    await expect(descriptionHint).not.toBeVisible();
    await expect(titleAsterisk).toBeVisible();
    await expect(descriptionAsterisk).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Start tabbing' }));
    await userEvent.tab();
    await expect(title).toHaveFocus();
    await expect(title).toHaveAccessibleName('Title');
    await expect(titleHint).toBeVisible();
    await expect(titleAsterisk).not.toBeVisible();
    await expect(descriptionHint).not.toBeVisible();
    await expect(title.getBoundingClientRect().top).toBe(titleTop);
    await expect(description.getBoundingClientRect().top).toBe(descriptionTop);

    await userEvent.tab();
    await expect(description).toHaveFocus();
    await expect(titleHint).not.toBeVisible();
    await expect(descriptionHint).toBeVisible();
    await expect(titleAsterisk).toBeVisible();
    await expect(descriptionAsterisk).not.toBeVisible();

    await userEvent.tab();
    await expect(canvas.getByRole('textbox', { name: 'Optional note' })).toHaveFocus();
    await expect(descriptionHint).not.toBeVisible();
    await expect(descriptionAsterisk).toBeVisible();

    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Finish' })).toHaveFocus();

    await userEvent.click(canvas.getByText('Title', { selector: 'label div' }));
    await expect(title).toHaveFocus();
    await expect(titleHint).toBeVisible();
  },
};

export const ErrorPriorityTest: Story = {
  name: 'Tests / Error Priority',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: ErrorPriority.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hints = canvas.getAllByText('Required');
    const asterisks = canvas.getAllByText('*');

    for (const [index, name] of ['Title', 'Description'].entries()) {
      const control = canvas.getByRole('textbox', { name });
      await userEvent.click(control);
      await expect(hints[index]).not.toBeVisible();
      await expect(asterisks[index]).toBeVisible();
      await expect(control).toHaveAttribute('aria-required', 'true');
      await expect(control).toHaveAttribute('aria-invalid', 'true');
      await expect(control).toHaveAccessibleName(name);

      await userEvent.type(control, 'ab');
      await expect(hints[index]).toBeVisible();
      await expect(asterisks[index]).not.toBeVisible();
      await expect(control).toHaveAttribute('aria-invalid', 'true');

      await userEvent.type(control, 'c');
      await expect(hints[index]).toBeVisible();
      await expect(asterisks[index]).not.toBeVisible();
      await expect(control).not.toHaveAttribute('aria-invalid');

      await userEvent.clear(control);
      await expect(control).toHaveFocus();
      await expect(hints[index]).not.toBeVisible();
      await expect(asterisks[index]).toBeVisible();
      await expect(control).toHaveAttribute('aria-invalid', 'true');
    }
  },
};

export const ResponsiveLabelsTest: Story = {
  name: 'Tests / Responsive Labels',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: ResponsiveLabels.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const required = within(canvas.getByRole('region', { name: 'Required fields' })).getAllByRole('textbox');
    const optional = within(canvas.getByRole('region', { name: 'Optional fields' })).getAllByRole('textbox');
    const firstRequired = required[0];
    if (!firstRequired) throw new Error('Missing required fields');
    const parts = (control: HTMLElement) => {
      const field = control.closest<HTMLElement>('[data-component="Input"], [data-component="TextArea"]');
      const label = field?.querySelector('label');
      const asterisk = field?.querySelector('[data-component="RequiredFieldIndicator"] > span:first-child');
      const hint = field?.querySelector('[data-component="RequiredFieldIndicator"] > span:last-child');
      if (!field || !label || !asterisk || !hint) throw new Error('Missing required field label or hint');
      return { field, label, asterisk, hint };
    };
    const fits = async (control: HTMLElement): Promise<void> => {
      const field = control.closest<HTMLElement>('[data-component="Input"], [data-component="TextArea"]')!;
      await expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
    };

    for (const [index, control] of required.entries()) {
      const { label, hint, asterisk } = parts(control);
      const optionalControl = optional[index];
      if (!optionalControl) throw new Error('Missing matching optional field');
      const optionalLabel = optionalControl.closest('[data-component]')!.querySelector('label')!;
      const top = control.getBoundingClientRect().top;
      await expect(label.getBoundingClientRect().height).toBe(optionalLabel.getBoundingClientRect().height);
      await expect(hint.getBoundingClientRect().top).toBeGreaterThanOrEqual(label.getBoundingClientRect().bottom);
      await userEvent.click(control);
      await expect(hint).toBeVisible();
      await expect(asterisk).not.toBeVisible();
      await expect(control.getBoundingClientRect().top).toBe(top);
      await fits(control);
    }

    await userEvent.click(canvas.getByRole('button', { name: 'Long word' }));
    for (const control of [...required, ...optional]) await fits(control);

    await userEvent.click(canvas.getByRole('button', { name: 'Wide columns' }));
    await waitFor(() => expect(firstRequired.getBoundingClientRect().width).toBeGreaterThanOrEqual(384));
    for (const control of required) {
      const { label, hint } = parts(control);
      const top = control.getBoundingClientRect().top;
      await userEvent.click(control);
      await expect(hint).toBeVisible();
      await expect(hint.getBoundingClientRect().top).toBeLessThan(label.getBoundingClientRect().bottom);
      await expect(control.getBoundingClientRect().top).toBe(top);
      await fits(control);
    }

    await userEvent.click(canvas.getByRole('button', { name: 'Narrow columns' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Long hint' }));
    for (const control of required) {
      const { field, label, hint } = parts(control);
      const top = control.getBoundingClientRect().top;
      await userEvent.click(control);
      await expect(hint).toBeVisible();
      await expect(hint.getBoundingClientRect().top).toBeGreaterThanOrEqual(label.getBoundingClientRect().bottom);
      await expect(hint.getBoundingClientRect().right).toBeLessThanOrEqual(field.getBoundingClientRect().right);
      await expect(control.getBoundingClientRect().top).toBe(top);
      await fits(control);
    }
  },
};

export const IntrinsicSizingTest: Story = {
  name: 'Tests / Intrinsic Sizing',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: () => (
    <div className='flex flex-col items-start gap-4'>
      <div className='inline-block'>
        <Input label='Title' aria-required />
      </div>
      <div className='inline-block'>
        <TextArea label='Description' required />
      </div>
      <div className='inline-block'>
        <Input aria-label='Unlabeled' />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const control of within(canvasElement).getAllByRole('textbox')) {
      const field = control.closest<HTMLElement>('[data-component="Input"], [data-component="TextArea"]')!;
      await expect(field.getBoundingClientRect().width).toBeGreaterThan(100);
      await expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
    }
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

export const LabelClickTest: Story = {
  name: 'Tests / Label Click',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: WithFields.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const document = canvasElement.ownerDocument;
    const start = canvas.getByRole('button', { name: 'Start tabbing' });

    for (const name of ['Title', 'Description', 'Optional note']) {
      const control = canvas.getByRole('textbox', { name });
      const field = control.closest('[data-component="Input"], [data-component="TextArea"]');
      const label = field?.querySelector('label');
      if (!label) throw new Error(`Missing label for ${name}`);

      const clickAt = async (x: number, y: number): Promise<void> => {
        // userEvent does not hit-test coordinates; ask the browser which element owns the click.
        const target = document.elementFromPoint(x, y);
        if (!target) throw new Error(`No click target in the ${name} label row`);
        await userEvent.click(target);
        await expect(control).toHaveFocus();
        await expect(control).toHaveAccessibleName(name);
      };

      await userEvent.click(start);
      label.scrollIntoView({ block: 'center' });
      const row = label.parentElement!.getBoundingClientRect();
      await clickAt(row.right - 2, row.top + row.height / 2);

      const asterisk = field?.querySelector('[data-component="RequiredFieldIndicator"] > span');
      if (asterisk) {
        await userEvent.click(start);
        label.scrollIntoView({ block: 'center' });
        const marker = asterisk.getBoundingClientRect();
        await clickAt(marker.left + marker.width / 2, marker.top + marker.height / 2);
      }
    }
  },
};
