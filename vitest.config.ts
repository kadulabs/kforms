import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['packages/*/test/**/*.test.ts', 'tests/*.test.ts'],
          globalSetup: ['packages/server/test/start-services.ts'],
        },
      },
      // It builds the image and installs it. It needs Docker, and takes about four minutes.
      {
        test: {
          name: 'install',
          include: ['tests/install/*.test.ts'],
          // One after another: a browser drops what it is asking for when Docker adds or removes a network.
          fileParallelism: false,
          testTimeout: 120_000,
          hookTimeout: 300_000,
          // Each test starts from what the previous one has left.
          bail: 1,
          sequence: { concurrent: false },
        },
      },
    ],
  },
})
