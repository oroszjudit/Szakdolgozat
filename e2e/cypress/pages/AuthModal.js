// the sign-in / sign-up dialog
class AuthModal {
  modal() { return cy.get('[data-cy=auth-modal]'); }
  submitButton() { return cy.get('[data-cy=auth-submit]'); }
  serverError() { return cy.get('[data-cy=auth-server-error]'); }

  switchTo(tab) { cy.get(`[data-cy=auth-tab-${tab}]`).click(); }

  fillSignup({ name, email, password, confirm = password, major }) {
    if (name) cy.get('#su-name').clear().type(name);
    if (email) cy.get('#su-email').clear().type(email);
    if (password) cy.get('#su-pw').clear().type(password);
    if (confirm) cy.get('#su-pw2').clear().type(confirm);
    if (major) cy.get('#su-major').clear().type(major);
  }

  fillSignin(email, password) {
    cy.get('#si-email').clear().type(email);
    cy.get('#si-pw').clear().type(password);
  }

  submit() { this.submitButton().click(); }
}

export default new AuthModal();
