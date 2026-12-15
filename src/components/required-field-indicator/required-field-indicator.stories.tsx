import { type ReactElement, useId, useState } from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { RadioGroup } from '@/components/radio-group';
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

const textBounds = (node: Node, start = 0, end = node.textContent!.length): DOMRect => {
  const range = node.ownerDocument!.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);
  return range.getBoundingClientRect();
};
const requiredText = (label: Element): ChildNode =>
  label.querySelector('[data-component="RequiredFieldIndicator"] > span')!.firstChild!;

export const Default: Story = {
  name: 'Examples / Default',
  render: () => <Input label='Title' aria-required className='w-80' />,
};

export const PlainLabels: Story = {
  name: 'Examples / Plain Labels',
  render: () => (
    <div className='flex flex-wrap items-start gap-6'>
      <section aria-label='Inline required label' className='w-80'>
        <label htmlFor='inline-required' className='text-main mb-2 block text-base font-semibold'>
          Plain label
          <RequiredFieldIndicator />
        </label>
        <Input id='inline-required' aria-label='Plain label' aria-required />
      </section>
      <section aria-label='Wrapped required label' className='w-24'>
        <label htmlFor='wrapped-required' className='text-main mb-2 block text-base font-semibold'>
          Title
          <RequiredFieldIndicator />
        </label>
        <Input id='wrapped-required' aria-label='Title' aria-required />
      </section>
    </div>
  ),
};

export const WithFields: Story = {
  name: 'Examples / With Fields',
  render: () => (
    <div className='flex w-80 flex-col gap-4'>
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
      <Input label='Invalid title' aria-required error='Enter a title' />
      <TextArea label='Invalid description' required error='Enter a description' />
      <Input label='Read-only title' aria-required readOnly defaultValue='Existing title' />
      <Input label='Disabled title' aria-required disabled />
      <Input label='Processing title' aria-required processing />
    </div>
  ),
};

function ExampleOptions({
  name,
  label,
  value,
  options,
  onValueChange,
}: {
  name: string;
  label: string;
  value: string;
  options: [string, string][];
  onValueChange: (value: string) => void;
}): ReactElement {
  return (
    <fieldset className='min-w-0'>
      <legend className='text-subtle mb-2 text-sm'>{label}</legend>
      <RadioGroup.Root
        name={name}
        aria-label={label}
        value={value}
        onValueChange={onValueChange}
        orientation='horizontal'
        className='flex-wrap p-0'
      >
        {options.map(([option, text]) => (
          <RadioGroup.Item key={option} value={option}>
            <RadioGroup.Indicator />
            {text}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </fieldset>
  );
}

function ResponsiveLabelsExample(): ReactElement {
  const widthId = useId();
  const [width, setWidth] = useState(240);
  const [longWord, setLongWord] = useState(false);
  const [longTranslation, setLongTranslation] = useState(false);
  const label = longWord ? 'Organisationsnummerbestätigung' : 'Description of the content shown';

  return (
    <div className='mx-auto flex w-336 max-w-full flex-col items-center gap-6 py-6'>
      <header className='flex w-full max-w-160 flex-col gap-4'>
        <h2 className='text-main flex min-h-14 items-center justify-center text-center text-xl font-semibold'>
          {width}px columns · {longWord ? 'Long word' : 'Sentence'} · {longTranslation ? 'German' : 'English'}
        </h2>
        <p className='text-subtle text-center text-sm'>
          Required text stays visible and wraps with the label. Compare the same label on required and optional fields.
        </p>
        <div role='group' aria-label='Example controls' className='grid gap-4 sm:grid-cols-3'>
          <div className='flex min-w-0 flex-col gap-2'>
            <div className='flex items-baseline justify-between gap-2 text-sm'>
              <label htmlFor={widthId} className='text-subtle'>
                Column width
              </label>
              <output htmlFor={widthId} aria-hidden='true' className='tabular-nums'>
                {width}px
              </output>
            </div>
            <input
              id={widthId}
              type='range'
              min={240}
              max={640}
              step={1}
              value={width}
              aria-valuetext={`${width} pixels`}
              onInput={event => setWidth(event.currentTarget.valueAsNumber)}
              className='accent-main w-full cursor-pointer'
            />
            <div aria-hidden='true' className='text-subtle flex justify-between text-xs'>
              <span>240px</span>
              <span>640px</span>
            </div>
          </div>
          <ExampleOptions
            name='label-type'
            label='Label type'
            value={longWord ? 'word' : 'sentence'}
            onValueChange={value => setLongWord(value === 'word')}
            options={[
              ['sentence', 'Sentence'],
              ['word', 'Long word'],
            ]}
          />
          <ExampleOptions
            name='required-text'
            label='Required text'
            value={longTranslation ? 'long' : 'english'}
            onValueChange={value => setLongTranslation(value === 'long')}
            options={[
              ['english', 'English'],
              ['long', 'German'],
            ]}
          />
        </div>
      </header>
      <I18nProvider
        translate={(_key, { defaultValue }) =>
          longTranslation && defaultValue === 'Required'
            ? 'Dieses Eingabefeld muss vollständig ausgefüllt werden'
            : defaultValue
        }
      >
        <div className='flex w-full flex-wrap items-start justify-center gap-6'>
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
  parameters: { layout: 'padded' },
  render: () => <ResponsiveLabelsExample />,
};

// Hidden from the sidebar so the examples stay manual; CI runs the smoke tests.
export const FieldNavigationTest: Story = {
  name: 'Tests / Field Navigation',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: WithFields.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const start = canvas.getByRole('button', { name: 'Start tabbing' });
    const markers = canvas.getAllByText('(Required)');
    for (const marker of markers) await expect(marker).toBeVisible();

    await userEvent.click(start);
    for (const name of ['Title', 'Description', 'Optional note']) {
      const control = canvas.getByRole('textbox', { name });
      const top = control.getBoundingClientRect().top;
      await userEvent.tab();
      await expect(control).toHaveFocus();
      await expect(control).toHaveAccessibleName(name);
      for (const marker of markers) await expect(marker).toBeVisible();
      await expect(control.getBoundingClientRect().top).toBe(top);
    }
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Finish' })).toHaveFocus();

    for (const name of ['Title', 'Description', 'Optional note']) {
      const control = canvas.getByRole('textbox', { name });
      const label = control.closest('[data-component]')!.querySelector('label')!;
      await userEvent.click(start);
      label.scrollIntoView({ block: 'center' });
      const rect = label.getBoundingClientRect();
      // userEvent does not hit-test coordinates; use the browser's actual label-row target.
      const target = canvasElement.ownerDocument.elementFromPoint(rect.right - 2, rect.top + rect.height / 2);
      if (!target) throw new Error(`Missing label click target for ${name}`);
      await userEvent.click(target);
      await expect(control).toHaveFocus();
      const marker = label.querySelector('[data-component="RequiredFieldIndicator"]');
      if (marker) {
        await userEvent.click(start);
        await userEvent.click(marker);
        await expect(control).toHaveFocus();
      }
    }
  },
};

export const InlineSpacingTest: Story = {
  name: 'Tests / Inline Spacing',
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: PlainLabels.render,
  play: async ({ canvasElement }) => {
    const labels = canvasElement.querySelectorAll('label');
    const inline = labels[0]!;
    const wrapped = labels[1]!;
    const labelText = inline.firstChild!;
    const space = labelText.textContent!.indexOf(' ');
    const normalSpace = textBounds(labelText, space, space + 1).width;
    const titleEnd = textBounds(labelText, labelText.textContent!.length - 1).right;
    const suffix = textBounds(requiredText(inline), 0, 1);
    await expect(suffix.left - titleEnd).toBeGreaterThan(normalSpace);
    const wrappedSuffix = textBounds(requiredText(wrapped), 0, 1);
    await expect(wrappedSuffix.top).toBeGreaterThan(textBounds(wrapped.firstChild!).top);
    await expect(wrappedSuffix.left).toBeCloseTo(wrapped.getBoundingClientRect().left, 0);
  },
};

export const ResponsiveLabelsTest: Story = {
  name: 'Tests / Responsive Labels',
  parameters: ResponsiveLabels.parameters,
  tags: ['!dev', '!autodocs', 'interactions-smoke'],
  render: ResponsiveLabels.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole('heading', { level: 2 });
    const controls = canvas.getByRole('group', { name: 'Example controls' });
    const headingBounds = heading.getBoundingClientRect();
    const controlsBounds = controls.getBoundingClientRect();
    const widthSlider = canvas.getByRole('slider', { name: 'Column width' });
    const resizeColumns = async (width: number): Promise<void> => {
      await fireEvent.input(widthSlider, { target: { value: String(width) } });
      await waitFor(() => expect(heading).toHaveTextContent(`${width}px columns`));
    };
    const choose = async (group: string, option: string): Promise<void> => {
      const choice = within(canvas.getByRole('radiogroup', { name: group })).getByRole('radio', { name: option });
      await userEvent.click(choice);
      await expect(choice).toHaveAttribute('aria-checked', 'true');
    };
    const required = within(canvas.getByRole('region', { name: 'Required fields' })).getAllByRole('textbox');
    const allControls = canvas.getAllByRole('textbox');
    const markerFor = (control: HTMLElement): HTMLElement =>
      control.closest('[data-component]')!.querySelector('[data-component="RequiredFieldIndicator"]')!;
    const fits = async (): Promise<void> => {
      for (const [element, initial] of [
        [heading, headingBounds],
        [controls, controlsBounds],
      ] as const) {
        const rect = element.getBoundingClientRect();
        await expect(rect.width).toBe(initial.width);
        await expect(rect.left).toBe(initial.left);
        await expect(rect.top).toBe(initial.top);
      }
      const example = canvasElement.firstElementChild!;
      const bounds = example.getBoundingClientRect();
      for (const child of Array.from(example.children)) {
        const rect = child.getBoundingClientRect();
        await expect((rect.left + rect.right) / 2).toBeCloseTo((bounds.left + bounds.right) / 2, 0);
      }
      for (const control of allControls) {
        const field = control.closest<HTMLElement>('[data-component]')!;
        await expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
      }
    };

    for (const control of required) {
      const label = control.closest('[data-component]')!.querySelector('label')!;
      const marker = markerFor(control);
      const labelText = label.firstChild!;
      const lastWord = labelText.textContent!.lastIndexOf(' ') + 1;
      const lastWordTop = textBounds(labelText, lastWord).top;
      await expect(Math.abs(textBounds(requiredText(label), 0, 1).top - lastWordTop)).toBeLessThan(2);
      const top = control.getBoundingClientRect().top;
      await userEvent.hover(control);
      await userEvent.click(control);
      await expect(marker).toBeVisible();
      await expect(control.getBoundingClientRect().top).toBe(top);
    }
    await fits();

    await expect(widthSlider).toHaveAttribute('min', '240');
    await expect(widthSlider).toHaveAttribute('max', '640');
    await expect(heading).toHaveTextContent('240px columns · Sentence · English');
    await resizeColumns(440);
    await expect(canvas.getByRole('region', { name: 'Required fields' }).getBoundingClientRect().width).toBe(440);
    await fits();
    await resizeColumns(640);
    await expect(heading).toHaveTextContent('640px columns · Sentence · English');
    await waitFor(() => expect(required[0]!.getBoundingClientRect().width).toBeGreaterThan(600));
    await fits();
    for (const control of required) {
      const label = control.closest('[data-component]')!.querySelector('label')!;
      await expect(
        Math.abs(textBounds(requiredText(label), 0, 1).top - textBounds(label.firstChild!).top),
      ).toBeLessThan(2);
    }

    await resizeColumns(240);
    await choose('Label type', 'Long word');
    await expect(heading).toHaveTextContent('240px columns · Long word · English');
    await fits();
    await choose('Required text', 'German');
    await expect(heading).toHaveTextContent('240px columns · Long word · German');
    await fits();
    for (const control of required) {
      await expect(markerFor(control)).toBeVisible();
      await expect(markerFor(control)).toHaveTextContent('(Dieses Eingabefeld muss vollständig ausgefüllt werden)');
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
      const field = control.closest<HTMLElement>('[data-component]')!;
      await expect(field.getBoundingClientRect().width).toBeGreaterThan(100);
      await expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
    }
  },
};
