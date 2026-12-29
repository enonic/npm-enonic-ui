import { withThemeByClassName } from '@storybook/addon-themes';
import { render } from 'preact';
import { themes } from 'storybook/theming';

import type { Preview } from '@storybook/preact-vite';

import '../src/styles/style.css';
import './story.css';

const isDark = 'matchMedia' in globalThis && globalThis.matchMedia('(prefers-color-scheme: dark)').matches;

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    docs: {
      theme: isDark ? themes.dark : themes.light,
    },
    a11y: {
      // Surface axe-core findings in the panel without failing anything. 'error' would
      // fail `pnpm test:storybook`; 'todo' documents the intent to fix without blocking it.
      test: 'todo',
    },
  },
  // ! @storybook/preact returns no teardown from `renderToCanvas`. The Vitest addon runs all stories
  // ! of a file in one document, so without this a story stays mounted under the next one and an
  // ! open dialog keeps its focus trap.
  beforeEach: ({ canvasElement }) => {
    return () => render(null, canvasElement);
  },
  initialGlobals: {
    // Run the accessibility checks automatically on every story.
    a11y: { manual: false },
  },
  decorators: [
    withThemeByClassName({
      themes: {
        light: 'light',
        dark: 'dark',
      },
      defaultTheme: isDark ? 'dark' : 'light',
    }),
  ],
};

export default preview;
