// the top bar: sign-in buttons, tabs and the profile menu
class NavBar {
  loginButton() { return cy.get('[data-cy=nav-login]'); }
  signupButton() { return cy.get('[data-cy=nav-signup]'); }
  tab(id) { return cy.get(`[data-cy=nav-tab-${id}]`).filter(':visible').first(); }
  profileMenu() { return cy.get('[data-cy=profile-menu]'); }

  openLogin() { this.loginButton().click(); }
  openSignup() { this.signupButton().click(); }
  goTo(id) { this.tab(id).click(); }

  openMenuItem(name) {
    this.profileMenu().click();
    cy.get(`[data-cy=menu-${name}]`).click();
  }

  signOut() { this.openMenuItem('signout'); }
}

export default new NavBar();
