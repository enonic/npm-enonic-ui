import { cva } from 'class-variance-authority';
import { LockKeyhole } from 'lucide-react';
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
} from 'react';

import { RequiredFieldIndicator } from '@/components/required-field-indicator';
import { FilledOctagonAlert } from '@/icons';
import { usePrefixedId } from '@/providers/id-provider';
import { cn, unwrap, useComposedRefs } from '@/utils';
import { SUPPORTS_FIELD_SIZING } from '@/utils/feature-support';

const LABEL_ROW_CLASS_NAME = cn('relative flex items-baseline gap-x-1', '@max-sm/field:block');
const LABEL_CLASS_NAME = cn(
  'text-main block min-w-0 text-base font-semibold [overflow-wrap:anywhere]',
  'after:absolute after:inset-0 @max-sm/field:inline',
);

const adjustTextareaHeight = (el: HTMLTextAreaElement): void => {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
};

const textareaContainerVariants = cva(
  [
    'relative flex overflow-hidden rounded-sm',
    'focus-within:border-bdr-solid border',
    'focus-within:ring-ring focus-within:ring-offset-ring-offset focus-within:ring-3 focus-within:ring-offset-3 focus-within:outline-none',
    'transition-highlight',
  ],
  {
    variants: {
      state: {
        default: 'border-bdr-subtle hover:outline-bdr-subtle hover:outline-2 hover:-outline-offset-1',
        error:
          'border-error focus-within:border-error focus-within:ring-error hover:outline-error hover:outline-2 hover:-outline-offset-1',
        processing:
          'input-animated-border border-transparent [--shimmer-band-size:240px] focus-within:border-transparent hover:outline-none',
      },
      disabled: {
        true: 'select-none focus-within:outline-none hover:outline-none',
      },
      readOnly: {
        true: 'hover:outline-offset-0 hover:outline-none',
      },
    },
    defaultVariants: {
      state: 'default',
      disabled: false,
      readOnly: false,
    },
  },
);

export type TextAreaProps = {
  label?: string;
  description?: ReactNode;
  endAddon?: ReactNode;
  error?: string;
  /** Identifies `error` as a missing-value error, which replaces the required focus hint while displayed. */
  requiredError?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /**
   * Indicates an in-flight async operation on the field. Forces read-only behavior,
   * shows a progress cursor and an animated shimmer overlay, and suppresses the error display.
   * Takes priority over `error`.
   */
  processing?: boolean;
  /**
   * Applies a one-shot attention-blink ring around the field (not the label/error). Pair with
   * `useBlinkAttention` for the trigger logic.
   */
  highlight?: boolean;
  /**
   * Ref to the field's container element — the one that wears the blink ring. Pass the same ref
   * to `useBlinkAttention` so the hook can restart the CSS animation directly via the DOM. When
   * provided, `highlight` becomes optional; the hook drives the class on its own.
   */
  highlightRef?: Ref<HTMLDivElement>;
  resizable?: boolean;
  /**
   * Enables automatic content-based sizing.
   * Uses CSS `field-sizing: content` when supported, with a JS fallback for browsers that lack it (e.g. Firefox).
   * In the JS fallback, manual resizing is disabled even if `resizable` is true.
   * @see https://caniuse.com/mdn-css_properties_field-sizing
   */
  autoSize?: boolean;
  className?: string;
} & ComponentPropsWithoutRef<'textarea'>;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      className,
      label,
      required,
      'aria-required': ariaRequired,
      description,
      endAddon,
      error,
      requiredError,
      id,
      disabled,
      readOnly,
      processing,
      highlight,
      highlightRef,
      resizable = false,
      autoSize = false,
      rows = 2,
      ...props
    }: TextAreaProps,
    ref: ForwardedRef<HTMLTextAreaElement>,
  ) => {
    const textareaId = usePrefixedId(unwrap(id));
    const hasError = !processing && !!error;
    const isRequired = !!unwrap(required) || unwrap(ariaRequired) === true || unwrap(ariaRequired) === 'true';
    const effectiveReadOnly = readOnly || processing;
    const state = processing ? 'processing' : error ? 'error' : 'default';

    const internalRef = useRef<HTMLTextAreaElement | null>(null);
    const composedRef = useComposedRefs(internalRef, ref);

    const useJsAutoSize = autoSize && !SUPPORTS_FIELD_SIZING;

    useLayoutEffect(() => {
      if (!useJsAutoSize) return;
      const el = internalRef.current;
      if (!el) return;

      el.style.resize = 'none';

      let lastWidth = el.clientWidth;

      const handleInput = (): void => adjustTextareaHeight(el);
      const observer = new ResizeObserver(entries => {
        const entry = entries[0];
        if (!entry) return;
        const newWidth = entry.contentRect.width;
        if (newWidth === lastWidth) return;
        lastWidth = newWidth;
        adjustTextareaHeight(el);
      });

      adjustTextareaHeight(el);
      el.addEventListener('input', handleInput);
      observer.observe(el);

      return () => {
        observer.disconnect();
        el.removeEventListener('input', handleInput);
        el.style.height = '';
        el.style.resize = '';
      };
    }, [useJsAutoSize]);

    useLayoutEffect(() => {
      if (!useJsAutoSize) return;
      const el = internalRef.current;
      if (!el) return;
      adjustTextareaHeight(el);
    }, [useJsAutoSize, props.value]);

    return (
      <div data-component='TextArea' className={cn('group/field w-full', disabled && 'opacity-30', className)}>
        {(!!label || !!description) && (
          <div className='@container/field mb-2'>
            {label && (
              <div className={LABEL_ROW_CLASS_NAME}>
                <label htmlFor={textareaId} className={LABEL_CLASS_NAME}>
                  <div className='flex items-center gap-2 @max-sm/field:contents'>
                    {readOnly && !processing && (
                      <LockKeyhole
                        size={16}
                        strokeWidth={2.5}
                        className='@max-sm/field:me-2 @max-sm/field:inline-block @max-sm/field:align-text-bottom'
                      />
                    )}
                    {label}
                  </div>
                </label>
                {isRequired && <RequiredFieldIndicator requiredError={hasError && requiredError} />}
              </div>
            )}

            {description && <div className='text-subtle text-sm'>{description}</div>}
          </div>
        )}
        <div
          ref={highlightRef}
          className={cn(
            textareaContainerVariants({ state, disabled, readOnly: effectiveReadOnly }),
            highlight && 'input-blink-attention',
          )}
        >
          <textarea
            ref={composedRef}
            id={textareaId}
            required={required}
            aria-required={unwrap(required) ? true : ariaRequired}
            aria-invalid={hasError || undefined}
            aria-busy={processing || undefined}
            className={cn(
              'w-full flex-1 px-4.5 py-3 text-base',
              resizable ? 'resize-y' : 'resize-none',
              'min-h-[calc(2lh+(--spacing(6)))]',
              'bg-surface-neutral text-main placeholder:text-subtle',
              'border-0 focus:outline-none',
              'enabled:read-only:bg-surface-primary disabled:select-none',
              processing ? 'cursor-progress select-none' : readOnly && 'read-only:cursor-default',
            )}
            style={autoSize ? { fieldSizing: 'content' } : undefined}
            disabled={disabled}
            readOnly={effectiveReadOnly}
            rows={rows}
            {...props}
          />

          {endAddon}

          {processing && (
            <div
              aria-hidden='true'
              className={cn(
                'pointer-events-none absolute inset-0 opacity-60',
                'bg-[length:var(--shimmer-band-size)_100%] bg-no-repeat',
                'bg-[linear-gradient(105deg,transparent_0%,var(--color-surface-shimmer)_50%,transparent_100%)]',
                'animate-[skeleton-shimmer_1.6s_ease-in-out_infinite]',
              )}
            />
          )}
        </div>

        {hasError && (
          <div className='text-error mt-2 flex items-center gap-2 leading-5'>
            <FilledOctagonAlert size={16} className='shrink-0' />
            {error}
          </div>
        )}
      </div>
    );
  },
);

TextArea.displayName = 'TextArea';
