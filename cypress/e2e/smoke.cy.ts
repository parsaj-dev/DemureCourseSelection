describe('App smoke', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad: (win) => win.localStorage.clear(),
    });
  });

  it('loads and shows the two main tabs', () => {
    cy.contains('[role="tab"]', 'Config View').should('be.visible');
    cy.contains('[role="tab"]', 'Calendar View').should('be.visible');
  });

  it('prompts for data on the calendar tab before anything is generated', () => {
    cy.contains('[role="tab"]', 'Calendar View').click();
    cy.contains('No Schedule Selected').should('be.visible');
  });

  it('loads sample data, generates schedules, and ranks them best-first', () => {
    cy.contains('Sample').click();
    cy.contains('button', 'Load sample data').click();

    // Sample courses appear as selectable checkboxes.
    cy.contains('Intro to Programming').should('be.visible');

    cy.contains('button', 'Generate Possible Schedules').click();

    cy.contains('[role="tab"]', 'Calendar View').click();
    cy.contains('Best match').should('be.visible');
    cy.contains(/Schedule 1 of/).should('be.visible');
  });
});
