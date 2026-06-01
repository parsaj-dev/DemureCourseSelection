describe('App smoke', () => {
  it('loads and shows the two main tabs', () => {
    cy.visit('/');
    cy.contains('[role="tab"]', 'Config View').should('be.visible');
    cy.contains('[role="tab"]', 'Calendar View').should('be.visible');
  });

  it('switches to the calendar tab and prompts for data', () => {
    cy.visit('/');
    cy.contains('[role="tab"]', 'Calendar View').click();
    cy.contains('No Schedule Selected').should('be.visible');
  });
});
