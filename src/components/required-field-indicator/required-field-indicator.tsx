import { usePhrases } from '@/providers/i18n-provider';
import { cn } from '@/utils';

import type { ReactElement } from 'react';

import { requiredFieldIndicatorPhrases } from './required-field-indicator.phrases';

export type RequiredFieldIndicatorProps = {
  className?: string;
};

/**
 * Appends a localized, always-visible `(Required)` in the label's inline flow.
 * The leading space adds a visible gap and collapses at line breaks, leaving wrapped text unindented.
 * Hidden from assistive technology; set `required` or `aria-required` on the associated control.
 */
export const RequiredFieldIndicator = ({ className }: RequiredFieldIndicatorProps): ReactElement => {
  const t = usePhrases(requiredFieldIndicatorPhrases);

  return (
    <span
      data-component='RequiredFieldIndicator'
      aria-hidden='true'
      className={cn('text-subtle font-normal [word-spacing:0.75rem]', className)}
    >
      {' '}
      <span className='[word-spacing:normal]'>{`(${t('enonic.ui.requiredFieldIndicator.hint')})`}</span>
    </span>
  );
};
RequiredFieldIndicator.displayName = 'RequiredFieldIndicator';
