// the settings page: language, profile and account
class SettingsPage {
  page() { return cy.get('[data-cy=settings-page]'); }

  signOut() { cy.get('[data-cy=settings-signout]').click(); }

  pickLanguage(key) { cy.get(`[data-cy=lang-${key}]`).click(); }

  profileField(key) { return cy.get(`[data-cy=profile-${key}]`); }
  editProfile(values) {
    Object.entries(values).forEach(([key, value]) => this.profileField(key).clear().type(value));
  }
  saveProfile() { cy.get('[data-cy=profile-save]').click(); }

  changePassword(current, next, again = next) {
    cy.get('#pw-current').clear().type(current);
    cy.get('#pw-new').clear().type(next);
    cy.get('#pw-again').clear().type(again);
    cy.get('[data-cy=password-save]').click();
  }

  openDeleteAccount() { cy.get('[data-cy=account-delete]').click(); }
  confirmDeleteAccount(password) {
    cy.get('#pw-delete').type(password);
    cy.get('[data-cy=delete-account-confirm]').click();
  }
  cancelDeleteAccount() { cy.get('[data-cy=modal-cancel]').click(); }
}

export default new SettingsPage();
