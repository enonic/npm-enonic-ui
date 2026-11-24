import { describe, expect, it } from 'vite-plus/test';

import { Input } from '@/components/input';
import { TextArea } from '@/components/textarea';
import { I18nProvider } from '@/providers/i18n-provider';
import { byId, render } from '@/testing/render';

import { RequiredFieldIndicator } from './required-field-indicator';

const marker = (): HTMLElement | null => document.querySelector('[data-component="RequiredFieldIndicator"]');

describe('RequiredFieldIndicator', () => {
  it('keeps the marker and hint decorative without an extra tab stop', async () => {
    await render(<RequiredFieldIndicator />);
    expect(marker()?.getAttribute('aria-hidden')).toBe('true');
    expect(marker()?.hasAttribute('tabindex')).toBe(false);
    expect(marker()?.hasAttribute('role')).toBe(false);
    expect(marker()?.textContent).toBe('*Required');
  });

  it('translates the visible hint', async () => {
    await render(
      <I18nProvider translate={(_key, { defaultValue }) => (defaultValue === 'Required' ? 'Påkrevd' : defaultValue)}>
        <RequiredFieldIndicator />
      </I18nProvider>,
    );
    expect(marker()?.textContent).toBe('*Påkrevd');
  });

  it.each(['input', 'textarea'] as const)('keeps the %s label separate from its required marker', async type => {
    await render(
      type === 'input' ? (
        <Input id='field' label='Title' aria-required />
      ) : (
        <TextArea id='field' label='Title' required />
      ),
    );
    expect(byId('field').getAttribute('aria-required')).toBe('true');
    expect(document.querySelector('label')?.textContent).toBe('Title');
    expect(marker()).not.toBeNull();
    expect(document.querySelector('label')?.contains(marker())).toBe(false);
  });

  it('keeps optional input labels without a marker, including aria-required=false', async () => {
    await render(<Input id='field' label='Optional' aria-required='false' />);
    expect(marker()).toBeNull();
    expect(byId('field').getAttribute('aria-required')).toBe('false');
  });

  it.each([true, false])('keeps required-error priority independent of errorLive=%s', async errorLive => {
    await render(
      <Input id='field' label='Title' aria-required error='Enter a title' requiredError errorLive={errorLive} />,
    );
    const errorId = byId('field').getAttribute('aria-describedby');
    if (!errorId) throw new Error('Missing error description');

    expect(byId(errorId).getAttribute('aria-live')).toBe(errorLive ? 'polite' : null);
    expect(byId(errorId).textContent).toBe('Enter a title');
    expect(marker()?.getAttribute('data-required-error')).toBe('true');
    expect(byId('field').getAttribute('aria-required')).toBe('true');
  });

  describe.each(['input', 'textarea'] as const)('%s error priority', type => {
    it.each([
      { name: 'localized missing-value error', error: 'Skriv inn en tittel', requiredError: true, priority: true },
      { name: 'other error', error: 'Use a unique title', priority: false },
      { name: 'cleared error', requiredError: true, priority: false },
      {
        name: 'error hidden during processing',
        error: 'Enter a title',
        requiredError: true,
        processing: true,
        priority: false,
      },
    ])('uses the visible validation state for $name', async ({ error, requiredError, processing, priority }) => {
      const props = { id: 'field', label: 'Title', 'aria-required': true as const, error, requiredError, processing };
      const container = await render(type === 'input' ? <Input {...props} /> : <TextArea {...props} />);

      expect(marker()?.getAttribute('data-required-error')).toBe(String(priority));
      expect(byId('field').getAttribute('aria-required')).toBe('true');
      expect(byId('field').hasAttribute('requirederror')).toBe(false);
      if (error && !processing) {
        expect(container.textContent).toContain(error);
        expect(byId('field').getAttribute('aria-invalid')).toBe('true');
      } else {
        expect(byId('field').hasAttribute('aria-invalid')).toBe(false);
        if (error) expect(container.textContent).not.toContain(error);
      }
    });
  });
});
