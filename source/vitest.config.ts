import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.ts'],
    // Many of them drive a real browser. GitHub's computers have no graphics card, so one explosion there takes the
    // whole processor and nothing else gets to run next to it.
    testTimeout: 180_000,
    hookTimeout: 180_000,
    fileParallelism: !process.env.CI
  }
});
