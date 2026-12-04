import { usePhrases } from '@/providers/i18n-provider';
import { cn } from '@/utils';

import type { ReactElement } from 'react';

import { requiredFieldIndicatorPhrases } from './required-field-indicator.phrases';

export type RequiredFieldIndicatorProps = { className?: string };

/**
 * Explains a required-field asterisk while its field has focus.
 * Place inside a `group/field` wrapper containing the control, and set `aria-required` on the control.
 */
export const RequiredFieldIndicator = ({ className }: RequiredFieldIndicatorProps): ReactElement => {
  const t = usePhrases(requiredFieldIndicatorPhrases);
  const classNames = cn('inline-flex items-baseline gap-1 px-0.5 font-semibold', className);

  return (
    <span data-component='RequiredFieldIndicator' aria-hidden='true' className={classNames}>
      <span>*</span>
      <span className='text-subtle invisible text-sm font-normal group-focus-within/field:visible'>
        {t('enonic.ui.requiredFieldIndicator.hint')}
      </span>
    </span>
  );
};
RequiredFieldIndicator.displayName = 'RequiredFieldIndicator';
