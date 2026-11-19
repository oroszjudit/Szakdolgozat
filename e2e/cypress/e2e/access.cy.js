import nav from '../pages/NavBar';

describe('Access control', () => {
  it('sends a signed-out visitor from a protected page to the landing page', () => {
    cy.visitHu('/analytics');
    cy.location('pathname').should('eq', '/');
    nav.loginButton().should('be.visible');
  });

  it('does not show the admin page to a normal user', () => {
    cy.signedInUser();
    cy.visitHu('/admin');
    cy.get('[data-cy=admin-page]').should('not.exist');
    nav.profileMenu().click();
    cy.get('[data-cy=menu-admin]').should('not.exist');
  });

  it('opens the admin page for the admin', () => {
    cy.fixture('users').then(({ admin }) => cy.login(admin.email, admin.password));
    cy.request('PATCH', `${Cypress.env('apiUrl')}/me/settings`, { onboarded: true });
    cy.visitHu('/study');
    nav.openMenuItem('admin');
    cy.get('[data-cy=admin-page]').should('be.visible');
  });

  it('blocks the admin API for a normal user', () => {
    cy.signedInUser();
    cy.request({ url: `${Cypress.env('apiUrl')}/admin/users`, failOnStatusCode: false })
      .its('status').should('eq', 403);
  });
});
