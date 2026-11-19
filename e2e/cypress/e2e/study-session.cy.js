import study from '../pages/StudyPage';
import nav from '../pages/NavBar';
import stats from '../pages/StatsPage';

describe('Study session', () => {
  beforeEach(() => {
    // control the clock, so a 25-minute timer takes no real time
    cy.clock(Date.now(), ['Date', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout']);
    cy.signedInUser();
    cy.visitHu('/study');
  });

  it('starts with the full pomodoro time', () => {
    study.pickMode('classic');
    study.time().should('contain', '25:00');
  });

  it('counts down after start', () => {
    study.pickMode('classic');
    study.start();
    cy.tick(60 * 1000);
    study.time().should('contain', '24:00');
  });

  it('saves a finished session and shows it in the statistics', () => {
    // only the open-ended flow mode has a finish button; the others end on their own
    study.pickMode('flow');
    study.start();
    cy.tick(5 * 60 * 1000);
    study.finish();
    study.summary().should('be.visible');
    study.closeSummary();

    nav.goTo('stats');
    stats.sessions().should('have.length', 1);
  });

  it('resets the timer to the full time', () => {
    study.pickMode('classic');
    study.start();
    cy.tick(3 * 60 * 1000);
    study.start(); // pause
    study.reset();
    cy.get('body').then(($body) => {
      // confirm the reset if the app asks
      if ($body.find('[data-cy=discard-leave]').length) cy.get('[data-cy=discard-leave]').click();
    });
    study.time().should('contain', '25:00');
  });

  it('pauses and resumes the timer', () => {
    study.pickMode('classic');
    study.start();
    cy.tick(60 * 1000);
    study.start(); // pause
    study.startButton().should('contain', 'Folytatás');
    cy.tick(60 * 1000);
    study.time().should('contain', '24:00');
    study.start(); // resume
    cy.tick(60 * 1000);
    study.time().should('contain', '23:00');
  });

  it('starts the 5-minute break after a pomodoro and lets the user skip it', () => {
    study.pickMode('classic');
    study.runFocus(25);
    study.time().should('contain', '05:00');
    study.skipBreak();
    study.time().should('contain', '25:00');
  });

  it('gives a 15-minute long break after the fourth pomodoro', () => {
    study.pickMode('classic');
    for (let round = 1; round <= 3; round += 1) {
      study.runFocus(25);
      study.time().should('contain', '05:00');
      study.skipBreak();
    }
    study.runFocus(25);
    study.time().should('contain', '15:00');
  });

  it('creates a custom timer', () => {
    study.openCustomTimer();
    study.setCustom(50, 10);
    cy.get('[data-cy=modal-save]').click();
    cy.get('[data-cy=mode-custom]').should('be.visible');
    study.time().should('contain', '50:00');
  });

  it('does not save a custom timer outside the limits', () => {
    study.openCustomTimer();
    study.setCustom(2, 10); // focus must be 5-180 minutes
    cy.get('[data-cy=modal-save]').should('be.disabled');
  });

  it('asks before closing a dialog with unsaved changes', () => {
    study.openCustomTimer();
    study.setCustom(50, 10);

    // stay: the dialog and the typed value remain
    cy.get('[data-cy=modal-close]').click();
    cy.get('[data-cy=discard-stay]').click();
    cy.get('#custom-focus').should('have.value', '50');

    // leave: the dialog closes without saving
    cy.get('[data-cy=modal-close]').click();
    cy.get('[data-cy=discard-leave]').click();
    cy.get('#custom-focus').should('not.exist');
    cy.get('[data-cy=mode-custom]').should('not.exist');
  });
});
