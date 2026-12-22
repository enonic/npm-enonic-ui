import { Bell } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';

import { Button } from '@/components/button';
import { cn } from '@/utils';

import type { Meta, StoryObj } from '@storybook/preact-vite';
import type { CSSProperties, ReactElement, ReactNode } from 'react';

import { Toast } from './toast';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  parameters: { layout: 'padded' },
  tags: ['!autodocs'],
} satisfies Meta<typeof Toast>;

export default meta;

type Story = StoryObj<typeof meta>;

const colorTokens = [
  '--color-surface-primary',
  '--color-btn-secondary-hover',
  '--color-muted',
  '--color-surface-neutral',
  '--color-bdr-soft',
  '--color-bdr-subtle',
  '--color-bdr-strong',
  '--color-warn',
] as const;
type ColorToken = (typeof colorTokens)[number];
type ThemeColors = Record<ColorToken, string>;
type Surface = { name: string; token: ColorToken };

const currentSurface: Surface = { name: 'Current surface', token: '--color-surface-primary' };
const toastSurfaces: Surface[] = [
  currentSurface,
  { name: 'Hover surface', token: '--color-btn-secondary-hover' },
  { name: 'Muted surface', token: '--color-muted' },
  { name: 'Dialog surface', token: '--color-surface-neutral' },
];
const pageSurfaces = [
  { name: 'Content Studio workspace', token: '--color-surface-primary', className: 'bg-surface-primary' },
  { name: 'Panel surface', token: '--color-surface-neutral', className: 'bg-surface-neutral' },
] as const;

const shadowColorClass = 'shadow-main/10';

const separationOptions = [
  {
    name: 'Current',
    className: '',
    borderToken: '--color-bdr-soft',
    usage: 'Notifications use the soft border. Browse toolbars and the sidebar use the same border token.',
  },
  {
    name: 'Subtle border',
    className: 'border-bdr-subtle',
    borderToken: '--color-bdr-subtle',
    usage: 'Version comparison cards and selection controls use this border token.',
  },
  {
    name: 'Strong border',
    className: 'border-bdr-strong',
    borderToken: '--color-bdr-strong',
    usage: 'Outline buttons use this token; editable text uses it when focused.',
  },
  {
    name: 'Medium shadow',
    className: 'shadow-md',
    borderToken: '--color-bdr-soft',
    usage:
      'Preview toolbar tooltips use this shadow size. The soft-border pairing and theme-aware tint are experimental.',
  },
  {
    name: 'Large shadow',
    className: 'shadow-lg',
    borderToken: '--color-bdr-soft',
    usage:
      'Content-tree context menus use this shadow size. The soft-border pairing and theme-aware tint are experimental.',
  },
  {
    name: 'Extra large shadow',
    className: 'shadow-xl',
    borderToken: '--color-bdr-soft',
    usage:
      'Project dialogs and the floating context panel use this shadow size. The soft-border pairing and tint are experimental.',
  },
  {
    name: 'Menu border and shadow',
    className: 'border-bdr-subtle shadow-lg',
    borderToken: '--color-bdr-subtle',
    usage:
      'Border token and shadow size used by rich-text search popups, the table picker and detached page components. This preview adds a theme-aware tint.',
  },
  {
    name: 'Dialog border and shadow',
    className: 'border-bdr-subtle shadow-xl',
    borderToken: '--color-bdr-subtle',
    usage:
      'Border token and shadow size inherited by project configuration dialogs from Dialog.Content. This preview adds a theme-aware tint.',
  },
] as const;

const warningColors = [
  { name: 'Light-theme amber', color: '#cb9126', value: 'var(--color-fbk-warn)', origin: 'Existing warning token' },
  {
    name: 'Dark-theme amber',
    color: '#e9af44',
    value: 'var(--color-fbk-warn-subtle)',
    origin: 'Existing dark-theme warning token',
  },
  { name: 'Slightly darker amber', color: '#c18823', value: '#c18823', origin: 'Experimental shade' },
  { name: 'Darker amber', color: '#b78122', value: '#b78122', origin: 'Experimental shade' },
  {
    name: 'Previous yellow-700',
    color: '#a65f00',
    value: '#a65f00',
    origin: 'sRGB preview of the previous yellow-700',
  },
] as const;

const luminance = (hex: string): number =>
  [0.2126, 0.7152, 0.0722].reduce((total, weight, index) => {
    const channel = Number.parseInt(hex.slice(index * 2 + 1, index * 2 + 3), 16) / 255;
    return total + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);

const contrast = (first: string, second: string): number => {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

function ThemeFrame({ children }: { children: (colors: ThemeColors) => ReactNode }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const [colors, setColors] = useState<ThemeColors>();

  useLayoutEffect(() => {
    const element = ref.current;
    const view = element?.ownerDocument.defaultView;
    if (!element || !view) return;
    const update = (): void => {
      const style = view.getComputedStyle(element);
      const next = Object.fromEntries(
        colorTokens.map(token => [token, style.getPropertyValue(token).trim()]),
      ) as ThemeColors;
      if (colorTokens.every(token => next[token])) {
        setColors(current => (current && colorTokens.every(token => current[token] === next[token]) ? current : next));
      }
    };
    update();
    // Storybook applies theme classes outside this story, after its first render.
    const observer = new MutationObserver(update);
    observer.observe(element.ownerDocument.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className='text-main mx-auto grid max-w-6xl gap-6'>
      {colors && children(colors)}
    </div>
  );
}

function colorOptions<T extends Surface>(options: readonly T[], colors: ThemeColors): (T & { color: string })[] {
  return options.map(option => ({ ...option, color: colors[option.token] }));
}

function OptionPicker({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: number;
  onChange: (index: number) => void;
  options: readonly { name: string; color?: string }[];
}): ReactElement {
  const id = useId();
  return (
    <div className='grid w-fit gap-1 text-sm'>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={event => onChange(Number(event.currentTarget.value))}
        className='border-bdr-subtle bg-surface-neutral text-main rounded-sm border px-2 py-1'
      >
        {options.map((option, index) => (
          <option key={option.name} value={index}>
            {option.name}
            {option.color && ` (${option.color})`}
          </option>
        ))}
      </select>
    </div>
  );
}

function PagePreviews({ colors, render }: { colors: ThemeColors; render: (page: Surface) => ReactNode }): ReactElement {
  return (
    <div className='grid min-w-0 gap-4 lg:grid-cols-2'>
      {pageSurfaces.map(page => (
        <div
          key={page.name}
          role='group'
          aria-label={page.name}
          className={cn('grid min-w-0 content-start gap-3 rounded-lg p-5', page.className)}
        >
          <h4 className='text-subtle text-sm'>
            {page.name} · {colors[page.token]}
          </h4>
          {render(page)}
        </div>
      ))}
    </div>
  );
}

export const BorderAndShadowComparison: Story = {
  name: 'Features / Border and shadow (temporary)',
  render: () => {
    const [surfaceIndex, setSurfaceIndex] = useState(0);
    const surface = toastSurfaces[surfaceIndex] ?? currentSurface;
    return (
      <ThemeFrame>
        {colors => {
          const background = colors[surface.token];
          const styles = { '--color-surface-primary': background } as CSSProperties;
          return (
            <>
              <div className='grid max-w-3xl gap-2'>
                <h2 className='text-lg font-semibold'>Toast border and shadow comparison</h2>
                <p>
                  Each option is shown on the workspace and panel backgrounds from the selected Storybook theme. Custom
                  Bell icons inherit the message text color. Usage notes distinguish existing combinations from
                  experiments with shared tokens. Shadows use the theme main color at 10% opacity.
                </p>
                <OptionPicker
                  label='Toast background'
                  value={surfaceIndex}
                  onChange={setSurfaceIndex}
                  options={colorOptions(toastSurfaces, colors)}
                />
              </div>
              {separationOptions.map(option => (
                <section key={option.name} aria-label={option.name} className='grid min-w-0 gap-3'>
                  <div>
                    <h3 className='font-semibold'>{option.name}</h3>
                    <p className='text-subtle text-sm'>{option.className || 'border-bdr-soft'}</p>
                    <p className='text-sm'>Content Studio: {option.usage}</p>
                  </div>
                  <PagePreviews
                    colors={colors}
                    render={page => (
                      <>
                        <p className='text-subtle text-sm'>
                          Toast / page: {contrast(background, colors[page.token]).toFixed(2)}:1 · Border / page:{' '}
                          {contrast(colors[option.borderToken], colors[page.token]).toFixed(2)}:1
                        </p>
                        <Toast
                          key={surface.token}
                          withClose
                          className={cn(option.className, shadowColorClass)}
                          style={styles}
                        >
                          <Toast.Icon>
                            <Bell strokeWidth={2} aria-hidden='true' />
                          </Toast.Icon>
                          <Toast.Description>Your changes have been saved.</Toast.Description>
                        </Toast>
                      </>
                    )}
                  />
                </section>
              ))}
            </>
          );
        }}
      </ThemeFrame>
    );
  },
};

export const WarningColorComparison: Story = {
  name: 'Features / Warning colors (temporary)',
  render: () => {
    const [surfaceIndex, setSurfaceIndex] = useState(0);
    const surface = toastSurfaces[surfaceIndex] ?? currentSurface;
    return (
      <ThemeFrame>
        {colors => {
          const background = colors[surface.token];
          return (
            <>
              <div className='grid max-w-3xl gap-2'>
                <h2 className='text-lg font-semibold'>Toast warning color comparison</h2>
                <p>
                  Compare fixed warning candidates against surfaces from the selected Storybook theme. Each candidate
                  shows its hex code and measured icon contrast. The visible Warning label also communicates severity,
                  so its icon is supplementary.
                </p>
                <OptionPicker
                  label='Toast background'
                  value={surfaceIndex}
                  onChange={setSurfaceIndex}
                  options={colorOptions(toastSurfaces, colors)}
                />
              </div>
              {warningColors.map(warning => {
                const styles = {
                  '--color-surface-primary': background,
                  '--color-warn': warning.value,
                } as CSSProperties;
                const ratio = contrast(warning.color, background);
                return (
                  <section key={warning.color} aria-label={warning.name} className='grid min-w-0 gap-3'>
                    <div>
                      <h3 className='font-semibold'>
                        {warning.name} · <code>{warning.color}</code>
                      </h3>
                      <p className='text-subtle text-sm'>{warning.origin}</p>
                      <p className='text-subtle text-sm'>
                        Icon / toast: {ratio.toFixed(2)}:1 ·{' '}
                        {ratio >= 3 ? 'Meets the 3:1 reference' : 'Below the 3:1 reference'}
                      </p>
                    </div>
                    <PagePreviews
                      colors={colors}
                      render={() => (
                        <Toast key={surface.token} withClose style={styles}>
                          <Toast.Icon tone='warning' />
                          <Toast.Description>Warning: Please review your changes before continuing.</Toast.Description>
                        </Toast>
                      )}
                    />
                  </section>
                );
              })}
            </>
          );
        }}
      </ThemeFrame>
    );
  },
};

const borderOptions = [
  { name: 'Soft (current)', token: '--color-bdr-soft', className: 'border-bdr-soft' },
  { name: 'Subtle', token: '--color-bdr-subtle', className: 'border-bdr-subtle' },
  { name: 'Strong', token: '--color-bdr-strong', className: 'border-bdr-strong' },
  { name: 'None', className: 'border-transparent' },
] as const;

const shadowOptions = [
  { name: 'None', className: 'shadow-none' },
  { name: 'Medium', className: 'shadow-md' },
  { name: 'Large', className: 'shadow-lg' },
  { name: 'Extra large', className: 'shadow-xl' },
] as const;

const initialAppearance = { border: 0, shadow: 0, warning: 0, toast: 0, page: 0 };

export const InteractiveAppearance: Story = {
  name: 'Features / Interactive appearance (temporary)',
  render: () => {
    const [appearance, setAppearance] = useState(initialAppearance);
    const [open, setOpen] = useState(true);
    const surface = toastSurfaces[appearance.toast] ?? currentSurface;
    const page = pageSurfaces[appearance.page] ?? pageSurfaces[0];
    const border = borderOptions[appearance.border] ?? borderOptions[0];
    const shadow = shadowOptions[appearance.shadow] ?? shadowOptions[0];
    const update = (setting: keyof typeof initialAppearance, value: number): void => {
      setAppearance(current => ({ ...current, [setting]: value }));
      setOpen(true);
    };

    return (
      <ThemeFrame>
        {colors => {
          const warnings = [
            { name: 'Theme warning', color: colors['--color-warn'], value: colors['--color-warn'] },
            ...warningColors,
          ];
          const warning = warnings[appearance.warning] ?? warnings[0]!;
          const background = colors[surface.token];
          const mainBackground = colors[page.token];
          const styles = { '--color-surface-primary': background, '--color-warn': warning.value } as CSSProperties;
          const borders = borderOptions.map(option => ({
            ...option,
            ...('token' in option && { color: colors[option.token] }),
          }));
          return (
            <>
              <div className='grid max-w-3xl gap-2'>
                <h2 className='text-lg font-semibold'>Interactive toast appearance</h2>
                <p>
                  This example follows the Storybook theme. Backgrounds and borders use theme tokens; warning candidates
                  can be fixed colors. Ratios compare solid fills, so borders and shadows affect separation without
                  changing these ratios. Shadows use the theme main color at 10% opacity.
                </p>
              </div>
              <fieldset className='grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                <legend className='mb-3 font-semibold'>Appearance</legend>
                <OptionPicker
                  label='Border'
                  value={appearance.border}
                  onChange={value => update('border', value)}
                  options={borders}
                />
                <OptionPicker
                  label='Shadow'
                  value={appearance.shadow}
                  onChange={value => update('shadow', value)}
                  options={shadowOptions}
                />
                <OptionPicker
                  label='Warning color'
                  value={appearance.warning}
                  onChange={value => update('warning', value)}
                  options={warnings}
                />
                <OptionPicker
                  label='Toast background'
                  value={appearance.toast}
                  onChange={value => update('toast', value)}
                  options={colorOptions(toastSurfaces, colors)}
                />
                <OptionPicker
                  label='Main background'
                  value={appearance.page}
                  onChange={value => update('page', value)}
                  options={colorOptions(pageSurfaces, colors)}
                />
                <Button
                  className='w-fit self-end'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    setAppearance(initialAppearance);
                    setOpen(true);
                  }}
                >
                  Reset example
                </Button>
              </fieldset>
              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='grid gap-1'>
                  <span className='font-semibold'>Warning / toast background</span>
                  <output aria-label='Warning to toast contrast' className='text-lg font-semibold'>
                    {contrast(warning.color, background).toFixed(2)}:1
                  </output>
                  <span className='text-subtle text-sm'>
                    {warning.color} against {background}
                  </span>
                </div>
                <div className='grid gap-1'>
                  <span className='font-semibold'>Toast / main background</span>
                  <output aria-label='Toast to main background contrast' className='text-lg font-semibold'>
                    {contrast(background, mainBackground).toFixed(2)}:1
                  </output>
                  <span className='text-subtle text-sm'>
                    {background} against {mainBackground}
                  </span>
                </div>
              </div>
              <div
                role='group'
                aria-label='Toast preview'
                className={cn('grid min-h-64 min-w-0 place-items-center rounded-lg p-8', page.className)}
              >
                <Toast
                  open={open}
                  onOpenChange={setOpen}
                  withClose
                  className={cn(border.className, shadow.className, shadowColorClass)}
                  style={styles}
                >
                  <Toast.Icon tone='warning' />
                  <Toast.Description>Warning: Please review your changes before continuing.</Toast.Description>
                </Toast>
                {!open && (
                  <p className='text-subtle text-sm'>
                    Toast dismissed. Change a setting or reset the example to show it again.
                  </p>
                )}
              </div>
            </>
          );
        }}
      </ThemeFrame>
    );
  },
};
