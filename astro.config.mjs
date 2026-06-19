import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import node from '@astrojs/node';
import clerk from '@clerk/astro';
import { clerkMiddleware } from '@clerk/astro/server';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [
    clerk(),
    react(),
    tailwind({ applyBaseStyles: false }),
  ],
});
