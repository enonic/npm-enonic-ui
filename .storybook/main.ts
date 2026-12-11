import preactPreset from '@preact/preset-vite';

import type { StorybookConfig } from '@storybook/preact-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  storySorts: [{ order: ['Getting Started', ['Introduction', 'Installation', 'Theming'], 'Components', 'Design'] }],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes', '@storybook/addon-vitest'],
  framework: {
    name: '@storybook/preact-vite',
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
  viteFinal: config => {
    // Drop library-only plugins (dts, visualizer) the root vite.config.ts merges in.
    config.plugins = (config.plugins ?? []).filter(plugin => {
      const name = plugin != null && typeof plugin === 'object' && 'name' in plugin ? plugin.name : undefined;
      return name !== 'unplugin-dts' && name !== 'visualizer';
    });
    // The library builds against React; Storybook runs it on Preact through the preset's
    // `react` → `preact/compat` aliases, the same way Preact consumers do.
    config.plugins.push(...preactPreset({ devToolsEnabled: false }));
    return config;
  },
};

export default config;
