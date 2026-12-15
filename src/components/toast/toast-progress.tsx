import { type ReactElement, useLayoutEffect, useRef } from 'react';

/** A timer snapshot supplied by the owner of the toast's lifetime. */
export type ToastCountdown = {
  /** The full lifetime, in milliseconds. */
  durationMs: number;
  /** Time left at `startedAt`, or time left when paused. */
  remainingMs: number;
  /** `Date.now()` at the last start/resume. Omit while paused. */
  startedAt?: number;
};

type CornerRadius = [number, number];

const cornerRadius = (value: string, width: number, height: number): CornerRadius => {
  const [horizontal = '0', vertical = horizontal] = value.trim().split(/\s+/);
  const resolve = (length: string, size: number): number => {
    const number = Number.parseFloat(length);
    return Number.isFinite(number) ? Math.max(0, number * (length.endsWith('%') ? size / 100 : 1)) : 0;
  };
  const x = resolve(horizontal, width);
  const y = resolve(vertical, height);
  return x > 0 && y > 0 ? [x, y] : [0, 0];
};

const outlinePath = (width: number, height: number, style: CSSStyleDeclaration): string => {
  // The SVG is mirrored horizontally: swap corners so asymmetric toast radii still line up.
  const corners: [CornerRadius, CornerRadius, CornerRadius, CornerRadius] = [
    cornerRadius(style.borderTopRightRadius, width, height),
    cornerRadius(style.borderTopLeftRadius, width, height),
    cornerRadius(style.borderBottomLeftRadius, width, height),
    cornerRadius(style.borderBottomRightRadius, width, height),
  ];
  const [tl, tr, br, bl] = corners;
  // CSS scales all radii together when adjacent corners would overlap.
  const fit = (size: number, sum: number): number => (sum > 0 ? size / sum : 1);
  const scale = Math.min(
    1,
    fit(width, tl[0] + tr[0]),
    fit(width, bl[0] + br[0]),
    fit(height, tl[1] + bl[1]),
    fit(height, tr[1] + br[1]),
  );
  for (const corner of corners) {
    corner[0] *= scale;
    corner[1] *= scale;
  }
  const arc = ([x, y]: CornerRadius, endX: number, endY: number): string =>
    x > 0 && y > 0 ? `A ${x} ${y} 0 0 1 ${endX} ${endY}` : `L ${endX} ${endY}`;

  return [
    `M ${tl[0]} 0`,
    `L ${width - tr[0]} 0`,
    arc(tr, width, tr[1]),
    `L ${width} ${height - br[1]}`,
    arc(br, width - br[0], height),
    `L ${bl[0]} ${height}`,
    arc(bl, 0, height - bl[1]),
    `L 0 ${tl[1]}`,
    arc(tl, tl[0], 0),
    'Z',
  ].join(' ');
};

export const ToastProgress = ({ durationMs, remainingMs, startedAt }: ToastCountdown): ReactElement | null => {
  const strokeRef = useRef<SVGPathElement>(null);
  const valid =
    Number.isFinite(durationMs) &&
    durationMs > 0 &&
    Number.isFinite(remainingMs) &&
    (startedAt == null || Number.isFinite(startedAt));
  const remaining = valid ? Math.min(durationMs, Math.max(0, remainingMs)) : 0;

  useLayoutEffect(() => {
    const stroke = strokeRef.current;
    const svg = stroke?.ownerSVGElement;
    const toast = svg?.parentElement;
    if (!valid || stroke == null || svg == null || toast == null) return;

    const sync = (): void => {
      const width = svg.clientWidth;
      const height = svg.clientHeight;
      if (width <= 0 || height <= 0) return;
      stroke.setAttribute('d', outlinePath(width, height, getComputedStyle(toast)));
    };
    sync();

    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : undefined;
    resize?.observe(svg);
    const view = toast.ownerDocument.defaultView;
    if (!resize) view?.addEventListener('resize', sync);
    const attributes = new MutationObserver(sync);
    attributes.observe(toast, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => {
      resize?.disconnect();
      if (!resize) view?.removeEventListener('resize', sync);
      attributes.disconnect();
    };
  }, [valid]);

  useLayoutEffect(() => {
    const stroke = strokeRef.current;
    if (!valid || stroke == null) return;

    const motion = stroke.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
    let animation: Animation | undefined;
    const sync = (): void => {
      animation?.cancel();
      animation = undefined;
      const elapsed = startedAt == null ? 0 : Math.max(0, Date.now() - startedAt);
      const timeLeft = Math.max(0, remaining - elapsed);
      // Negative offsets erase forward from the path's start; mirroring makes this counterclockwise.
      const offset = (timeLeft - durationMs) / durationMs;
      stroke.style.strokeDashoffset = String(offset);

      // ! The caller owns dismissal. Reduced motion keeps the latest snapshot visible without animation.
      if (motion?.matches || startedAt == null || timeLeft === 0 || typeof stroke.animate !== 'function') return;
      animation = stroke.animate([{ strokeDashoffset: offset }, { strokeDashoffset: -1 }], {
        duration: timeLeft,
        easing: 'linear',
        fill: 'forwards',
      });
    };
    sync();
    motion?.addEventListener('change', sync);
    return () => {
      animation?.cancel();
      motion?.removeEventListener('change', sync);
    };
  }, [durationMs, remaining, startedAt, valid]);

  if (!valid) return null;

  return (
    <svg
      data-component='Toast.Progress'
      data-paused={startedAt == null}
      aria-hidden='true'
      focusable='false'
      className='text-main pointer-events-none absolute inset-0 size-full -scale-x-100 overflow-visible'
    >
      <path
        ref={strokeRef}
        fill='none'
        stroke='currentColor'
        strokeWidth={2}
        pathLength={1}
        strokeDasharray={1}
        style={{ strokeDashoffset: (remaining - durationMs) / durationMs }}
      />
    </svg>
  );
};
ToastProgress.displayName = 'Toast.Progress';
