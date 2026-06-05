describe('App smoke', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad: (win) => win.localStorage.clear(),
    });
  });

  it('loads and shows the main tabs', () => {
    cy.contains('[role="tab"]', '1. Set up').should('be.visible');
    cy.contains('[role="tab"]', '2. Schedules').should('be.visible');
  });

  it('prompts for data on the schedules tab before anything is generated', () => {
    cy.contains('[role="tab"]', '2. Schedules').click();
    cy.contains('No schedules yet').should('be.visible');
  });

  it('loads sample data, generates schedules, and ranks them best-first', () => {
    cy.contains('Sample').click();
    cy.contains('button', 'Load sample data').click();

    // Sample courses appear as selectable checkboxes.
    cy.contains('Object-Oriented Programming 2').should('be.visible');

    // Generating auto-advances to the Schedules tab where results are shown.
    cy.contains('button', /Generate schedules/).click();

    cy.contains('Best match').should('be.visible');
    cy.contains(/Schedule 1 of/).should('be.visible');
  });

  it('saves a schedule and lists it under the Saved tab', () => {
    cy.contains('Sample').click();
    cy.contains('button', 'Load sample data').click();
    cy.contains('button', /Generate schedules/).click();

    // Match the star button exactly so it is not confused with the "Saved" tab.
    cy.contains('button', /^Save$/).click();
    cy.contains('[role="tab"]', 'Saved (1)').click();

    cy.contains('button', 'Remove').should('be.visible');
    cy.contains('1 saved schedule').should('be.visible');
  });

  it('browses all ranked schedules from the drawer', () => {
    cy.contains('Sample').click();
    cy.contains('button', 'Load sample data').click();
    cy.contains('button', /Generate schedules/).click();

    cy.contains('button', 'Browse all').click();
    cy.contains('All schedules').should('be.visible');
    cy.contains('button', 'Viewing').should('be.visible');
  });
});
