import { defineConfig } from 'cypress';

export default defineConfig({
  // The production layout is wide, so give specs room to keep elements in view.
  viewportWidth: 1920,
  viewportHeight: 1080,
  e2e: {
    // Specs run against a production preview build served under the base path.
    baseUrl: 'http://localhost:4173/DemureCourseSelection',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    fixturesFolder: 'cypress/fixtures',
    video: false,
  },
});
