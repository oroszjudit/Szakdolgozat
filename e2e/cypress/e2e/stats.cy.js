import stats from '../pages/StatsPage';

describe('Statistics', () => {
  it('shows an empty state for a new user', () => {
    cy.signedInUser();
    cy.visitHu('/analytics');
    stats.page().should('contain', 'Itt még üres');
  });

  it('lists the saved sessions', () => {
    cy.signedInUser();
    cy.addSession({ subject: 'Matek' });
    cy.addSession({ subject: 'Fizika' });
    cy.visitHu('/analytics');
    stats.sessions().should('have.length', 2);
  });

  it('deletes a session and brings it back with undo', () => {
    cy.signedInUser();
    cy.addSession({ subject: 'Matek' });
    cy.addSession({ subject: 'Fizika' });
    cy.visitHu('/analytics');

    stats.deleteFirstSession();
    stats.sessions().should('have.length', 1);
    cy.checkToast();

    stats.undo();
    stats.sessions().should('have.length', 2);
  });

  it('edits the length of a session', () => {
    cy.signedInUser();
    cy.addSession({ seconds: 1500 });
    cy.visitHu('/analytics');
    stats.editFirstSession(40);
    stats.sessions().first().should('contain', '40 p');
  });

  it('keeps the session when the deletion is cancelled', () => {
    cy.signedInUser();
    cy.addSession();
    cy.visitHu('/analytics');
    stats.cancelDeleteFirstSession();
    stats.sessions().should('have.length', 1);
  });
});
