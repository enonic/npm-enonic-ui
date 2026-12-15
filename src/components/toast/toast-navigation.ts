import { isPortaledEvent } from '@/utils/dom';
import { isElementVisible } from '@/utils/is';

import type { KeyboardEvent } from 'react';

export const isToastTargetAvailable = (element: HTMLElement): boolean =>
  element.isConnected &&
  !element.matches(':disabled, [aria-disabled="true"]') &&
  element.closest('[inert]') == null &&
  isElementVisible(element);

export const getToastControls = (toast: HTMLElement): HTMLElement[] =>
  Array.from(toast.querySelectorAll<HTMLElement>('button, a[href], [role="button"], [role="link"]')).filter(
    element => element.closest('[data-toast-root]') === toast && isToastTargetAvailable(element),
  );

// Targets can belong to an iframe or an adopted document, so global constructors are unreliable.
const isElementTarget = (target: EventTarget | null): target is HTMLElement =>
  target != null && 'nodeType' in target && target.nodeType === 1 && 'focus' in target;

type ArrowKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

/** Prefer the same row/column; otherwise accept only candidates mainly in the requested direction. */
const getDirectionalControl = (
  current: HTMLElement,
  controls: HTMLElement[],
  key: ArrowKey,
): HTMLElement | undefined => {
  const from = current.getBoundingClientRect();
  const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
  const forward = key === 'ArrowRight' || key === 'ArrowDown';
  const candidates = controls
    .filter(element => element !== current)
    .map(element => {
      const to = element.getBoundingClientRect();
      const delta = horizontal
        ? to.left + to.width / 2 - from.left - from.width / 2
        : to.top + to.height / 2 - from.top - from.height / 2;
      const primary = Math.max(
        0,
        horizontal
          ? forward
            ? to.left - from.right
            : from.left - to.right
          : forward
            ? to.top - from.bottom
            : from.top - to.bottom,
      );
      const perpendicular = horizontal
        ? Math.max(0, to.top - from.bottom, from.top - to.bottom)
        : Math.max(0, to.left - from.right, from.left - to.right);
      return { element, ahead: forward ? delta > 0 : delta < 0, primary, perpendicular };
    })
    .filter(candidate => candidate.ahead && candidate.perpendicular <= candidate.primary);

  candidates.sort(
    (a, b) =>
      Number(a.perpendicular > 0) - Number(b.perpendicular > 0) ||
      Math.hypot(a.primary, a.perpendicular) - Math.hypot(b.primary, b.perpendicular),
  );
  return candidates[0]?.element;
};

/** Each toast owns its controls and reports vertical boundaries to its caller. */
export const handleToastNavigation = (
  event: KeyboardEvent<HTMLDivElement>,
  onBoundary?: (direction: 'up' | 'down') => void,
): void => {
  if (event.defaultPrevented || isPortaledEvent(event) || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  const toast = event.currentTarget;
  if (!isElementTarget(target) || target.closest('[data-toast-root]') !== toast) return;

  const editable = target.closest('input, textarea, select, [contenteditable]');
  const isEditable =
    editable != null &&
    (editable.matches('input, textarea, select') ||
      editable.getAttribute('contenteditable')?.toLowerCase() !== 'false');
  if (event.key === 'Tab') {
    // Default controls leave from the body. Honor native Tab stops and editable regions:
    // resetting those to the body would trap forward Tab on the first native descendant.
    if (target !== toast && target.tabIndex < 0 && !isEditable) toast.focus({ preventScroll: true });
    return;
  }
  if (isEditable) return;

  const controls = getToastControls(toast);
  if (target === toast) {
    if (event.key === 'ArrowRight' || event.key === 'Enter') {
      event.preventDefault();
      const first = controls.find(element => element.dataset.component !== 'Toast.Close') ?? controls[0];
      if (!event.repeat) first?.focus({ preventScroll: true });
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (event.key !== 'ArrowLeft') onBoundary?.(event.key === 'ArrowUp' ? 'up' : 'down');
    }
    return;
  }
  if (!controls.includes(target)) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown')
    return;

  event.preventDefault();
  const next = getDirectionalControl(target, controls, event.key);
  if (next != null) next.focus({ preventScroll: true });
  else if (event.key === 'ArrowLeft') toast.focus({ preventScroll: true });
  else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    onBoundary?.(event.key === 'ArrowUp' ? 'up' : 'down');
  }
};
