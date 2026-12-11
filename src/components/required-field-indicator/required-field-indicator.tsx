import { usePhrases } from '@/providers/i18n-provider';
import { cn } from '@/utils';

import type { ReactElement } from 'react';

import { requiredFieldIndicatorPhrases } from './required-field-indicator.phrases';

const ASTERISK_CLASS_NAME = cn(
  'col-start-1 row-start-1',
  '@max-sm/field:ms-1 @max-sm/field:px-0.5',
  'group-focus-within/field:group-data-[required-error=false]/indicator:invisible',
);
const HINT_CLASS_NAME = cn(
  'text-subtle invisible col-start-1 row-start-1 min-w-0 text-sm font-normal [overflow-wrap:anywhere]',
  '@max-sm/field:mt-1 @max-sm/field:block @max-sm/field:px-0.5',
  'group-focus-within/field:group-data-[required-error=false]/indicator:visible',
);

export type RequiredFieldIndicatorProps = {
  /** A visible missing-value error already explains that this field is required. */
  requiredError?: boolean;
  className?: string;
};

/**
 * Replaces a required-field asterisk with a localized hint while its field has focus.
 * A visible missing-value error keeps the asterisk so the error supplies the explanation.
 * Place inside a `group/field` wrapper containing the control, and set `aria-required` on the control.
 * Use one field per `group/field`: focus within any matching ancestor can reveal descendant hints.
 * Input and TextArea place the hint on a reserved second line below 24rem of field width.
 */
export const RequiredFieldIndicator = ({
  requiredError = false,
  className,
}: RequiredFieldIndicatorProps): ReactElement => {
  const t = usePhrases(requiredFieldIndicatorPhrases);
  const classNames = cn(
    'group/indicator inline-grid min-w-0 items-baseline px-0.5 font-semibold @max-sm/field:contents',
    className,
  );

  return (
    <span
      data-component='RequiredFieldIndicator'
      data-required-error={requiredError}
      aria-hidden='true'
      className={classNames}
    >
      <span className={ASTERISK_CLASS_NAME}>*</span>
      <span className={HINT_CLASS_NAME}>{t('enonic.ui.requiredFieldIndicator.hint')}</span>
    </span>
  );
};
RequiredFieldIndicator.displayName = 'RequiredFieldIndicator';
