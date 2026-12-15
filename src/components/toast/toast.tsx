import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { CircleAlert, CircleCheck, CircleX, Info, type LucideIcon, X } from 'lucide-react';
import {
  Children,
  type ComponentPropsWithoutRef,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

import { Button } from '@/components/button';
import { IconButton, type IconButtonProps } from '@/components/icon-button';
import { Link, type LinkProps } from '@/components/link';
import { useControlledState } from '@/hooks';
import { ToastProvider, usePhrases, useToast } from '@/providers';
import { cn } from '@/utils';

import { handleToastNavigation } from './toast-navigation';
import { type ToastCountdown, ToastProgress } from './toast-progress';
import { toastPhrases } from './toast.phrases';

export type { ToastCountdown } from './toast-progress';

export type ToastProps = {
  id?: string | number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  withClose?: boolean;
  /** Called for Up/Down on the body, or when no control remains in that direction. The caller owns stack navigation. */
  onNavigationBoundary?: (direction: 'up' | 'down') => void;
  /** Optional perimeter countdown. The caller owns the timer, pausing and dismissal. */
  countdown?: ToastCountdown;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<'div'>, 'id'>;

const toastTones = ['success', 'info', 'warning', 'error'] as const;
export type ToastTone = (typeof toastTones)[number];

const toneIcons: Record<ToastTone, LucideIcon> = {
  success: CircleCheck,
  info: Info,
  warning: CircleAlert,
  error: CircleX,
};

const toastIconVariants = cva('row-start-1 flex size-6 flex-none items-center justify-center', {
  variants: {
    variant: {
      success: '[&_svg]:fill-success',
      info: '[&_svg]:fill-info',
      warning: '[&_svg]:fill-warn',
      error: '[&_svg]:fill-error',
      custom: 'text-surface-tertiary',
    },
  },
  defaultVariants: {
    variant: 'info',
  },
});

const isToastTone = (value?: string): value is ToastTone =>
  typeof value === 'string' && toastTones.includes(value as ToastTone);

const ToastTitle = forwardRef<HTMLHeadingElement, { asChild?: boolean } & ComponentPropsWithoutRef<'h4'>>(
  ({ children, asChild, className, ...props }, ref): ReactElement => {
    const Comp = asChild ? Slot : 'h4';
    return (
      <Comp
        data-component='Toast.Title'
        ref={ref}
        className={cn('text-alt text-lg font-semibold', className)}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
ToastTitle.displayName = 'Toast.Title';

const ToastDescription = forwardRef<HTMLParagraphElement, { asChild?: boolean } & ComponentPropsWithoutRef<'p'>>(
  ({ className, asChild, children, ...props }, ref): ReactElement => {
    const Comp = asChild ? Slot : 'p';
    return (
      <Comp
        data-component='Toast.Description'
        ref={ref}
        className={cn('text-md overflow-hidden text-ellipsis', className)}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
ToastDescription.displayName = 'Toast.Description';

const ToastLink = forwardRef<HTMLAnchorElement, LinkProps>(({ className, tabIndex, ...props }, ref): ReactElement => {
  return (
    <Link
      data-component='Toast.Link'
      tabIndex={tabIndex ?? -1}
      ref={ref}
      external={false}
      data-tone='inverse'
      className={cn('text-md w-fit', className)}
      {...props}
    />
  );
});
ToastLink.displayName = 'Toast.Link';

const ToastButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Button>>(
  ({ className, children, tabIndex, ...props }, ref): ReactElement => {
    return (
      <Button
        data-component='Toast.Button'
        tabIndex={tabIndex ?? -1}
        ref={ref}
        variant='outline'
        size='md'
        className={cn('border-alt text-alt hover:bg-notification-secondary bg-transparent px-2', className)}
        {...props}
      >
        {children}
      </Button>
    );
  },
);
ToastButton.displayName = 'Toast.Button';

const ToastClose = forwardRef<
  HTMLButtonElement,
  { asChild?: boolean; 'aria-label'?: string } & Omit<IconButtonProps, 'icon' | 'aria-label'>
>(({ asChild, 'aria-label': ariaLabel, onClick, children, className, tabIndex, ...props }, ref): ReactElement => {
  const { setOpen } = useToast();
  const t = usePhrases(toastPhrases);

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    onClick?.(event);
    if (!event.defaultPrevented) {
      setOpen?.(false);
    }
  };

  if (asChild) {
    return (
      <Slot
        data-component='Toast.Close'
        ref={ref}
        tabIndex={tabIndex ?? -1}
        onClick={handleClick}
        aria-label={ariaLabel}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <IconButton
      data-component='Toast.Close'
      tabIndex={tabIndex ?? -1}
      ref={ref}
      icon={X}
      iconSize='lg'
      iconStrokeWidth={1}
      aria-label={ariaLabel ?? t('enonic.ui.toast.close')}
      title={t('enonic.ui.toast.close')}
      variant='text'
      size='sm'
      className={cn('text-alt hover:bg-btn-tertiary-hover hover:text-alt bg-transparent', className)}
      onClick={handleClick}
      {...props}
    />
  );
});
ToastClose.displayName = 'Toast.Close';

export type ToastIconProps = {
  /** Built-in icon tone. Ignored when children are provided. */
  tone?: ToastTone;
  /** Custom icon element. Overrides built-in icon. */
  children?: ReactNode;
  /** Additional CSS classes for the icon wrapper. */
  className?: string;
};

const ToastIcon = ({ tone, children, className }: ToastIconProps): null => {
  const { setIconSlot, setTone } = useToast();
  const resolvedTone = isToastTone(tone) ? tone : undefined;

  const iconElement = useMemo(() => {
    // Custom icon provided as children
    if (children) {
      return (
        <div data-component='Toast.Icon' className={toastIconVariants({ variant: 'custom', className })}>
          {children}
        </div>
      );
    }

    // Built-in icon based on tone
    const IconComponent = resolvedTone ? toneIcons[resolvedTone] : Info;

    return (
      <div data-component='Toast.Icon' className={toastIconVariants({ variant: resolvedTone, className })}>
        <IconComponent className='text-surface-tertiary scale-125' size={24} strokeWidth={2} aria-hidden='true' />
      </div>
    );
  }, [children, resolvedTone, className]);

  useLayoutEffect(() => {
    setIconSlot?.(iconElement);
    return () => setIconSlot?.(null);
  }, [iconElement, setIconSlot]);

  useLayoutEffect(() => {
    setTone?.(resolvedTone);
    return () => setTone?.(undefined);
  }, [resolvedTone, setTone]);

  return null;
};
ToastIcon.displayName = 'Toast.Icon';

const ToastRoot = forwardRef<HTMLDivElement, ToastProps>(
  (
    {
      id,
      open: controlledOpen,
      defaultOpen = true,
      onOpenChange,
      withClose,
      countdown,
      className,
      tabIndex,
      onKeyDown,
      onNavigationBoundary,
      role,
      'aria-live': ariaLive,
      children,
      ...rest
    },
    ref,
  ) => {
    const toastId = typeof id === 'number' ? `${id}` : id;
    const [open, setOpen] = useControlledState(controlledOpen, defaultOpen, onOpenChange);
    const [iconSlot, setIconSlot] = useState<ReactNode | null>(null);
    const [tone, setTone] = useState<ToastTone>();
    const defaultRole = tone === 'error' || tone === 'warning' ? 'alert' : 'status';
    const defaultAriaLive = defaultRole === 'alert' ? 'assertive' : 'polite';

    const childArray = Children.toArray(children);
    const actionButtons = childArray.filter(
      (child): child is ReactElement => isValidElement(child) && child.type === ToastButton,
    );
    const contentChildren = childArray.filter(child => !isValidElement(child) || child.type !== ToastButton);

    if (!open) {
      return null;
    }

    return (
      <ToastProvider value={{ setOpen, setIconSlot, tone, setTone }}>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Focusable toasts retain their live-region role while delegating keyboard access to their controls. */}
        <div
          data-component='Toast'
          data-toast-root
          ref={ref}
          id={toastId}
          data-toast-id={toastId}
          data-click-outside-ignore
          role={role ?? defaultRole}
          aria-live={ariaLive ?? defaultAriaLive}
          tabIndex={tabIndex ?? 0}
          className={cn(
            // Keep the controls' focus rings readable in either theme.
            '[--color-ring-offset:var(--color-surface-tertiary)] [--color-ring:var(--color-ring-alt)]',
            'relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center',
            'w-full max-w-130 gap-2.5 p-5',
            'border-bdr-soft bg-surface-tertiary text-alt rounded-lg border',
            'focus-visible:outline-none',
            'before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:mr-1 before:w-0.75',
            // A foreground border keeps the indicator visible in forced-colors mode.
            'before:border-subtle focus-visible:before:border-main before:rounded-none before:border-l-3 before:opacity-0 before:content-[""] focus-within:before:opacity-100',
            className,
          )}
          {...rest}
          onKeyDown={event => {
            onKeyDown?.(event);
            handleToastNavigation(event, onNavigationBoundary);
          }}
        >
          {countdown != null && <ToastProgress {...countdown} />}
          {iconSlot}
          <div className='row-start-1 flex w-full flex-col gap-1 text-left'>{contentChildren}</div>
          <div
            className={cn(
              'col-start-3 row-start-1 grid h-full items-center justify-items-end gap-2',
              actionButtons.length > 0 && 'content-between',
            )}
          >
            {withClose && <ToastClose />}
            {actionButtons}
          </div>
        </div>
      </ToastProvider>
    );
  },
);
ToastRoot.displayName = 'Toast';

export const Toast = Object.assign(ToastRoot, {
  Icon: ToastIcon,
  Title: ToastTitle,
  Description: ToastDescription,
  Link: ToastLink,
  Button: ToastButton,
  Close: ToastClose,
});
