import { defineConfig } from 'cypress';

export default defineConfig({
  // A common laptop size; one spec switches to a phone viewport itself.
  viewportWidth: 1366,
  viewportHeight: 860,
  e2e: {
    // Specs run against a production preview build served from the root base path.
    baseUrl: 'http://127.0.0.1:4173',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    fixturesFolder: 'cypress/fixtures',
    video: false,
  },
});
