import { describe, expect, it } from 'vite-plus/test';

import { Input } from '@/components/input';
import { TextArea } from '@/components/textarea';
import { I18nProvider } from '@/providers/i18n-provider';
import { byId, render } from '@/testing/render';

import { RequiredFieldIndicator } from './required-field-indicator';

const marker = (): HTMLElement | null => document.querySelector('[data-component="RequiredFieldIndicator"]');

describe('RequiredFieldIndicator', () => {
  it('keeps the required text decorative without an extra tab stop', async () => {
    await render(<RequiredFieldIndicator />);
    expect(marker()?.getAttribute('aria-hidden')).toBe('true');
    expect(marker()?.hasAttribute('tabindex')).toBe(false);
    expect(marker()?.hasAttribute('role')).toBe(false);
    expect(marker()?.textContent).toBe(' (Required)');
  });

  it('translates the required text', async () => {
    await render(
      <I18nProvider translate={(_key, { defaultValue }) => (defaultValue === 'Required' ? 'Påkrevd' : defaultValue)}>
        <RequiredFieldIndicator />
      </I18nProvider>,
    );
    expect(marker()?.textContent).toBe(' (Påkrevd)');
  });

  it.each(['input', 'textarea'] as const)('appends required text inside the %s label', async type => {
    await render(
      type === 'input' ? (
        <Input id='field' label='Title' aria-required />
      ) : (
        <TextArea id='field' label='Title' required />
      ),
    );
    expect(byId('field').getAttribute('aria-required')).toBe('true');
    expect(document.querySelector('label')?.textContent).toBe('Title (Required)');
    expect(marker()).not.toBeNull();
    expect(document.querySelector('label')?.contains(marker())).toBe(true);
  });

  it.each(['input', 'textarea'] as const)('keeps optional %s labels without required text', async type => {
    await render(
      type === 'input' ? (
        <Input id='field' label='Optional' aria-required='false' />
      ) : (
        <TextArea id='field' label='Optional' aria-required='false' />
      ),
    );
    expect(marker()).toBeNull();
    expect(byId('field').getAttribute('aria-required')).toBe('false');
  });

  it.each([true, false])('preserves error announcements with errorLive=%s', async errorLive => {
    await render(<Input id='field' label='Title' aria-required error='Enter a title' errorLive={errorLive} />);
    const errorId = byId('field').getAttribute('aria-describedby');
    if (!errorId) throw new Error('Missing error description');

    expect(byId(errorId).getAttribute('aria-live')).toBe(errorLive ? 'polite' : null);
    expect(byId(errorId).textContent).toBe('Enter a title');
    expect(marker()?.textContent).toBe(' (Required)');
    expect(byId('field').getAttribute('aria-required')).toBe('true');
  });
});
