// @ts-check
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';
import remarkDirective from 'remark-directive';
import { remarkCallouts } from './src/lib/remark-callouts.ts';

// https://astro.build/config
export default defineConfig({
  adapter: cloudflare(),
  markdown: {
    // mermaid fences are rendered client-side (see MermaidInit.astro) — excluding them from Shiki
    // keeps them as plain <code class="language-mermaid"> instead of syntax-highlighted markup.
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid'] },
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark'
      },
      defaultColor: false
    },
    remarkPlugins: [remarkDirective, remarkCallouts]
  }
});