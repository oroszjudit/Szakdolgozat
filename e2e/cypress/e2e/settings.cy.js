import settings from '../pages/SettingsPage';
import nav from '../pages/NavBar';

describe('Settings', () => {
  beforeEach(() => {
    cy.signedInUser().as('user');
    cy.visitHu('/settings');
  });

  it('switches the language to English', () => {
    settings.pickLanguage('en');
    cy.checkToast('Language set to English.');
    nav.tab('focus').should('contain', 'Study');
  });

  it('saves the name and the major', () => {
    settings.editProfile({ name: 'Uj Nev', major: 'Mérnökinformatikus' });
    settings.saveProfile();
    cy.checkToast('Elmentettük a profilodat.');

    // the change survives a reload, so it is saved on the server
    cy.reload();
    settings.profileField('name').should('have.value', 'Uj Nev');
    settings.profileField('major').should('have.value', 'Mérnökinformatikus');
  });

  it('changes the password, and the new one works', function () {
    settings.changePassword(this.user.password, 'ujjelszo456');
    cy.checkToast('Módosítottuk a jelszavad.');
    cy.clearCookies();
    cy.login(this.user.email, 'ujjelszo456');
  });

  it('refuses the password change with a wrong current password', () => {
    settings.changePassword('rosszjelszo1', 'ujjelszo456');
    cy.get('#pw-current').should('have.attr', 'aria-invalid', 'true');
  });

  it('keeps the account when the deletion is cancelled', function () {
    settings.openDeleteAccount();
    settings.cancelDeleteAccount();
    cy.get('#pw-delete').should('not.exist');
    cy.clearCookies();
    cy.login(this.user.email, this.user.password);
  });

  it('deletes the account for good', function () {
    settings.openDeleteAccount();
    settings.confirmDeleteAccount(this.user.password);
    cy.location('pathname').should('eq', '/');
    nav.loginButton().should('be.visible');

    // the old credentials no longer work
    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/login`,
      body: { email: this.user.email, password: this.user.password },
      failOnStatusCode: false,
    }).its('status').should('eq', 401);
  });
});
