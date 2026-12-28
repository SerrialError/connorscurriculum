/// <reference types="vitest/config" />
// Astro's Vite config, so tests can render .astro components (components/reference/components.test.ts).
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
