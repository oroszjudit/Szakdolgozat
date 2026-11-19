// the statistics page with the list of recent sessions
class StatsPage {
  page() { return cy.get('[data-cy=stats-page]'); }
  sessions() { return cy.get('[data-cy=recent-session]'); }

  deleteFirstSession() {
    this.sessions().first().find('[data-cy=session-delete]').click();
    cy.get('[data-cy=confirm-delete]').click();
  }

  editFirstSession(minutes) {
    this.sessions().first().find('[data-cy=session-edit]').click();
    cy.get('#session-minutes').clear().type(String(minutes));
    cy.get('[data-cy=modal-save]').click();
  }

  cancelDeleteFirstSession() {
    this.sessions().first().find('[data-cy=session-delete]').click();
    cy.get('[data-cy=cancel-delete]').click();
  }

  undo() { cy.get('[data-cy=toast-action]').click(); }
}

export default new StatsPage();
