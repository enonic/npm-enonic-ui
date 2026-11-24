import { act } from 'react';
import { describe, expect, it } from 'vite-plus/test';

import { Input } from '@/components/input';
import { TextArea } from '@/components/textarea';
import { I18nProvider } from '@/providers/i18n-provider';
import { byId, keyDown, render } from '@/testing/render';

import { RequiredFieldIndicator } from './required-field-indicator';

const marker = (): HTMLElement | null => document.querySelector('[data-component="RequiredFieldIndicator"]');
const tooltip = (): HTMLElement | null => document.querySelector('[data-component="Tooltip.Content"]');

describe('RequiredFieldIndicator', () => {
  it('keeps the marker and hint decorative without an extra tab stop', async () => {
    await render(<RequiredFieldIndicator />);
    expect(marker()?.getAttribute('aria-hidden')).toBe('true');
    expect(marker()?.hasAttribute('tabindex')).toBe(false);
    expect(marker()?.hasAttribute('role')).toBe(false);
    expect(marker()?.textContent).toBe('*Required');
    expect(tooltip()).toBeNull();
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
    await act(async () => byId('field').focus());
    expect(document.activeElement).toBe(byId('field'));
    expect(tooltip()).toBeNull();
    expect(await keyDown(byId('field'), 'Escape')).toBe(false);
  });

  it('keeps optional input labels without a marker, including aria-required=false', async () => {
    await render(<Input id='field' label='Optional' aria-required='false' />);
    expect(marker()).toBeNull();
    expect(byId('field').getAttribute('aria-required')).toBe('false');
  });
});
