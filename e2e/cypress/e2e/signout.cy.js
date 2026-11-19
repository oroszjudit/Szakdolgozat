import nav from '../pages/NavBar';
import settings from '../pages/SettingsPage';

describe('Sign out', () => {
  beforeEach(() => cy.signedInUser().as('user'));

  it('signs out from the profile menu', () => {
    cy.visitHu('/study');
    nav.signOut();
    cy.location('pathname').should('eq', '/');
    nav.loginButton().should('be.visible');
  });

  it('signs out from the settings page', () => {
    cy.visitHu('/settings');
    settings.signOut();
    cy.location('pathname').should('eq', '/');
    nav.loginButton().should('be.visible');
  });

  it('does not open protected pages after signing out', () => {
    cy.visitHu('/study');
    nav.signOut();
    nav.loginButton().should('be.visible');

    // the cookie is gone: neither the page nor the API lets the user in
    cy.visitHu('/analytics');
    cy.location('pathname').should('eq', '/');
    cy.request({ url: `${Cypress.env('apiUrl')}/auth/me`, failOnStatusCode: false }).its('status').should('eq', 401);
  });

  it('stays signed out after a reload', () => {
    cy.visitHu('/study');
    nav.signOut();
    nav.loginButton().should('be.visible');
    cy.reload();
    nav.loginButton().should('be.visible');
    cy.get('[data-cy=profile-menu]').should('not.exist');
  });
});
