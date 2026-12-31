import { type RefObject, useLayoutEffect } from 'react';

import { containsDeep, getActiveElement } from '@/utils/dom';
import { getPressTarget, isKeyboardInput, trackInput } from '@/utils/input-modality';

export type UseActiveItemFocusConfig = {
  /** Reference to the item element to focus */
  ref: RefObject<HTMLElement | null> | null;
  /** Whether this item is currently active */
  isActive: boolean;
  /** Whether this item is disabled */
  disabled: boolean;
  /**
   * Focus mode - determines when to auto-focus:
   * - 'roving-tabindex': Auto-focus when active (default)
   * - 'activedescendant': Don't auto-focus (container manages focus)
   */
  focusMode?: 'roving-tabindex' | 'activedescendant';
  /**
   * When true, only focus if focus is already within the container.
   * This prevents mouse hover from causing focus rings when navigating with keyboard.
   *
   * @example
   * In Listbox, we only want to auto-focus during keyboard navigation,
   * not when the user hovers with their mouse. We check if focus is
   * already within the listbox to determine if keyboard nav is active.
   */
  checkFocusWithin?: {
    /** Enable the focus-within check */
    enabled: boolean;
    /** ARIA role of the container to check (e.g., 'listbox', 'menu') */
    containerRole: string;
  };
  /**
   * Invoked synchronously right before the programmatic `.focus()` call, so a
   * consumer's `onFocus` handler can distinguish hook-driven focus from a user
   * gesture and skip redundant state updates.
   */
  onProgrammaticFocus?: () => void;
};

/**
 * Automatically focuses an element when it becomes active, typically used
 * in keyboard navigation patterns like roving tabindex.
 *
 * This hook handles the common pattern where an item should receive DOM focus
 * when it becomes the "active" item in a list, menu, or navigation structure.
 * It includes safeguards to:
 * - Only focus when not disabled
 * - Only focus when not already focused (prevents infinite loops)
 * - Optionally check if focus is within the container (prevents hover-induced focus)
 * - Respect focus mode (roving-tabindex vs activedescendant)
 * - Show the focus ring after a key press, and leave it to the browser after a pointer press
 *
 * @param config - Configuration object for auto-focus behavior
 *
 * @example
 * ```tsx
 * // Basic usage (Menu item)
 * function MenuItem() {
 *   const itemRef = useRef<HTMLDivElement>(null);
 *   const { active } = useMenu();
 *   const isActive = active === id;
 *
 *   useActiveItemFocus({
 *     ref: itemRef,
 *     isActive,
 *     disabled: false,
 *   });
 *
 *   return <div ref={itemRef}>Item</div>;
 * }
 *
 * // With focus-within check (Listbox item)
 * function ListboxItem() {
 *   const itemRef = useRef<HTMLDivElement>(null);
 *   const { active, focusMode } = useListbox();
 *   const isActive = active === id;
 *
 *   useActiveItemFocus({
 *     ref: itemRef,
 *     isActive,
 *     disabled: false,
 *     focusMode,
 *     checkFocusWithin: {
 *       enabled: true,
 *       containerRole: 'listbox',
 *     },
 *   });
 *
 *   return <div ref={itemRef}>Item</div>;
 * }
 * ```
 */
export function useActiveItemFocus({
  ref,
  isActive,
  disabled,
  focusMode = 'roving-tabindex',
  checkFocusWithin,
  onProgrammaticFocus,
}: UseActiveItemFocusConfig): void {
  // ! A layout effect, not a passive one. Preact flushes a component's pending passive effects
  //   before re-rendering it, so a passive focus effect could run with a stale `isActive` after
  //   another item became active, and two items could keep taking focus from each other.
  useLayoutEffect(() => {
    if (!ref?.current) {
      return;
    }

    // Every item tracks, not only the active one, so the press that activates it is already recorded.
    const element = ref.current;
    const doc = element.ownerDocument;
    trackInput(doc);

    // Don't focus in activedescendant mode (container manages focus)
    if (focusMode === 'activedescendant') {
      return;
    }

    // Don't focus if disabled or not active
    if (disabled || !isActive) {
      return;
    }

    // Don't focus if already focused
    if (getActiveElement() === element) {
      return;
    }

    const focusItem = (): void => {
      // Optional: Check if focus is within the container
      // This prevents hover from causing focus when only keyboard nav should focus
      if (checkFocusWithin?.enabled) {
        const container = element.closest(`[role="${checkFocusWithin.containerRole}"]`);
        const focusWithinContainer = containsDeep(container, getActiveElement());

        if (!focusWithinContainer) {
          return;
        }
      }

      // Ensure the element is focusable before calling focus()
      // When using Slot with asChild, the ref might point to a non-focusable element
      if (typeof element.focus === 'function') {
        onProgrammaticFocus?.();
        // ! Never pass `false`: Chromium then keeps the ring off through later key presses, until
        //   focus moves. `undefined` lets the browser decide.
        element.focus({ focusVisible: isKeyboardInput(doc) || undefined });
      }
    };

    // The browser is about to focus a pressed item itself, without a ring. Focusing it first would
    // show one. The click covers a press that moved no focus, such as a prevented `mousedown`.
    if (containsDeep(element, getPressTarget(doc))) {
      const focusedAtPress = getActiveElement();
      const handleClick = (e: MouseEvent): void => {
        // ! A press can end without a click, as a touch scroll does, so the next click may be for
        //   something else. Focus may also have moved on, to a popup the press opened.
        const isOwnClick = containsDeep(element, e.composedPath()[0] as Node | undefined);
        const focused = getActiveElement();
        if (isOwnClick && (focused === focusedAtPress || focused === doc.body)) focusItem();
      };
      doc.addEventListener('click', handleClick, { capture: true, once: true });
      return () => doc.removeEventListener('click', handleClick, true);
    }

    focusItem();
    // ! Depend on the primitive fields of `checkFocusWithin`, not the object
    //   itself. Callers pass an inline object literal — using its identity in
    //   deps re-runs the effect every render, which fires `.focus()` during
    //   intermediate renders where `isActive` is stale and yanks focus away.
  }, [
    isActive,
    disabled,
    focusMode,
    checkFocusWithin?.enabled,
    checkFocusWithin?.containerRole,
    ref,
    onProgrammaticFocus,
  ]);
}
