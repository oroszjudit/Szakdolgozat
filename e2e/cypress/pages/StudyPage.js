// the study page: modes, subject and the timer
class StudyPage {
  page() { return cy.get('[data-cy=study-page]'); }
  time() { return cy.get('[data-cy=timer-time]'); }
  startButton() { return cy.get('[data-cy=timer-start]'); }
  finishButton() { return cy.get('[data-cy=timer-finish]'); }
  resetButton() { return cy.get('[data-cy=timer-reset]'); }
  summary() { return cy.get('[data-cy=session-summary]'); }

  pickMode(key) { cy.get(`[data-cy=mode-${key}]`).click(); }
  pickSubject(name) { cy.contains('[data-cy=subject]', name).click(); }
  start() { this.startButton().click(); }
  finish() { this.finishButton().click(); }
  reset() { this.resetButton().click(); }
  closeSummary() { cy.get('[data-cy=summary-close]').click(); }
  skipBreak() { cy.get('[data-cy=timer-skip-break]').click(); }

  // run a whole focus block; the clock must be controlled with cy.clock()
  runFocus(minutes) {
    this.start();
    cy.tick(minutes * 60 * 1000);
    this.summary().should('be.visible');
    this.closeSummary();
  }

  openCustomTimer() { cy.get('[data-cy=mode-add-custom]').click(); }
  setCustom(focus, rest) {
    cy.get('#custom-focus').clear().type(String(focus));
    cy.get('#custom-break').clear().type(String(rest));
  }
}

export default new StudyPage();
