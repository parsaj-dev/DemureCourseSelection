// Drives the built app through the flows a student actually uses.

const loadSample = () => cy.contains('button', 'Try the sample term').click();

describe('DemureCS', () => {
  beforeEach(() => {
    cy.visit('/', { onBeforeLoad: (win) => win.localStorage.clear() });
  });

  it('opens on the landing page with a live sample timetable', () => {
    cy.contains('h1', 'Every timetable that fits').should('be.visible');
    cy.get('[aria-label="The top-ranked timetable for the sample term"]').should('be.visible');
  });

  it('ranks the sample term immediately and pages through it', () => {
    loadSample();
    cy.contains('6 of 6 picked').should('be.visible');
    cy.contains('Why it ranks #1').should('be.visible');
    cy.get('[aria-label="Next timetable"]').click();
    cy.contains('Why it ranks #2').should('be.visible');
    cy.get('body').type('{leftarrow}');
    cy.contains('Why it ranks #1').should('be.visible');
  });

  it('applies a limit live and explains a course it rules out', () => {
    loadSample();
    cy.get('[aria-label="Saturday"]').check({ force: true });
    cy.get('[aria-label^="Timetable 1 of"]').should('not.contain', 'Sat');

    cy.contains('label', 'No class after').parent().find('input').type('12:00');
    cy.get('[role="status"]').should('contain', 'after 12:00 PM');
  });

  it('pins a section so every ranked timetable keeps it', () => {
    loadSample();
    cy.get('[aria-label^="Pin CPRG 216"]').click();
    cy.get('[aria-label^="Pin CPRG 216"]').should('have.attr', 'aria-pressed', 'true');
    cy.contains('Unpin all (1)').should('be.visible');
  });

  it('saves a timetable and keeps it across a reload', () => {
    loadSample();
    cy.contains('button', /^Save$/).click();
    cy.contains('a', 'Saved (1)').click();
    cy.contains('1 saved timetable').should('be.visible');
    cy.reload();
    cy.contains('1 saved timetable').should('be.visible');
    cy.contains('button', 'Remove').click();
    cy.contains('Nothing saved yet').should('be.visible');
  });

  it('opens a shared timetable from its link alone', () => {
    loadSample();
    cy.window().then((win) => {
      const store = JSON.parse(win.localStorage.getItem('demure-course-selection') ?? '{}');
      expect(store.state.courses).to.have.length(6);
    });
    // The share link is built from the schedule on screen; grab it through the copy button.
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, 'writeText').as('copy').resolves();
    });
    cy.contains('button', 'Share').click();
    cy.get('@copy').should('have.been.calledOnce');
    cy.get('@copy').then((stub) => {
      const url = (stub as unknown as sinon.SinonStub).firstCall.args[0] as string;
      expect(url).to.include('#/t/1.');
      cy.clearLocalStorage();
      cy.visit(url);
      cy.reload();
    });
    cy.contains('Shared timetable').should('be.visible');
    cy.contains('h1', 'CPRG 216').should('be.visible');
  });

  it('imports pasted CSV rows', () => {
    cy.contains('button', 'Add my own courses').click();
    cy.contains('[role="tab"]', 'Paste').click();
    cy.get('textarea[placeholder^="Paste rows"]').type(
      'Course,Code,Section,Day,Start,End,Delivery\nIntro to Testing,QA 101,A01,Monday,09:00,10:00,In-person',
      { delay: 0 },
    );
    cy.contains('button', 'Import pasted rows').click();
    cy.contains('1 of 1 picked').should('be.visible');
    cy.contains('QA 101').should('be.visible');
  });

  it('shows the phone layout: one pane at a time, agenda under the grid', () => {
    cy.viewport(390, 844);
    loadSample();
    cy.contains('h3', 'Monday').should('be.visible');
    cy.contains('label', 'Courses and limits').click();
    cy.contains('h2', 'Limits').should('be.visible');
    cy.contains('h3', 'Monday').should('not.be.visible');
  });

  it('explains itself on the How it works page with figures measured live', () => {
    cy.contains('a', 'How it works').click();
    cy.contains('h2', 'Measured on your device').should('be.visible');
    cy.contains('td', 'With branch and bound').should('be.visible');
  });
});
