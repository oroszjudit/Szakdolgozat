import nav from '../pages/NavBar';
import authModal from '../pages/AuthModal';
import onboarding from '../pages/OnboardingPage';
import study from '../pages/StudyPage';

describe('Authentication', () => {
  beforeEach(() => cy.fixture('users').as('users'));

  it('registers a new user and opens the onboarding', function () {
    cy.uniqueEmail('signup').then((email) => {
      cy.visitHu('/');
      nav.openSignup();
      authModal.fillSignup({ name: this.users.valid.name, email, password: this.users.valid.password });
      authModal.submit();
      cy.location('pathname').should('eq', '/welcome');
      onboarding.page().should('be.visible');
    });
  });

  it('keeps the submit button disabled with a weak password', function () {
    cy.visitHu('/');
    nav.openSignup();
    authModal.fillSignup({ name: 'Gyenge Jelszo', email: 'weak@catslock.test', password: this.users.weakPassword });
    authModal.submitButton().should('be.disabled');
  });

  it('shows an error for a too weak password', function () {
    cy.visitHu('/');
    nav.openSignup();
    cy.get('#su-pw').type(this.users.weakPassword).blur();
    cy.checkFieldError('su-pw', 'Túl gyenge jelszó.');
  });

  it('shows an error when the two passwords differ', function () {
    cy.visitHu('/');
    nav.openSignup();
    authModal.fillSignup({ name: 'Elteres Teszt', email: 'mismatch@catslock.test', password: this.users.valid.password, confirm: 'masjelszo123' });
    cy.get('#su-pw2').blur();
    cy.checkFieldError('su-pw2', 'A két jelszó nem egyezik.');
    authModal.submitButton().should('be.disabled');
  });

  it('shows an error for an invalid e-mail', () => {
    cy.visitHu('/');
    nav.openSignup();
    cy.get('#su-email').type('nem-email').blur();
    cy.checkFieldError('su-email', 'Nem érvényes e-mail-cím.');
  });

  it('registers with every field, the optional major too', function () {
    cy.uniqueEmail('full').then((email) => {
      cy.visitHu('/');
      nav.openSignup();
      authModal.fillSignup({ name: this.users.valid.name, email, password: this.users.valid.password, major: 'Programtervező informatikus' });
      authModal.submit();
      cy.location('pathname').should('eq', '/welcome');
    });
  });

  it('shows an error for an invalid name', () => {
    cy.visitHu('/');
    nav.openSignup();
    cy.get('#su-name').type('X!').blur();
    cy.checkFieldError('su-name', 'Adj meg egy 2-30 karakter hosszú nevet');
    authModal.submitButton().should('be.disabled');
  });

  it('refuses a second account with the same e-mail', function () {
    cy.uniqueEmail('dup').then((email) => {
      cy.register({ name: 'Elso Fiok', email, password: this.users.valid.password });
      cy.clearCookies();
      cy.visitHu('/');
      nav.openSignup();
      authModal.fillSignup({ name: 'Masodik Fiok', email, password: this.users.valid.password });
      authModal.submit();
      authModal.serverError().should('be.visible');
    });
  });

  it('signs in with the right password and signs out', () => {
    cy.signedInUser().then((user) => {
      cy.clearCookies();
      cy.visitHu('/');
      nav.openLogin();
      authModal.fillSignin(user.email, user.password);
      authModal.submit();
      cy.location('pathname').should('eq', '/study');
      study.page().should('be.visible');

      nav.signOut();
      nav.loginButton().should('be.visible');
    });
  });

  it('shows an error for an e-mail that has no account', function () {
    cy.visitHu('/');
    nav.openLogin();
    authModal.fillSignin('nincs.ilyen@catslock.test', this.users.valid.password);
    authModal.submit();
    authModal.serverError().should('be.visible');
    cy.location('pathname').should('eq', '/');
  });

  it('shows an error for a wrong password', function () {
    cy.signedInUser().then((user) => {
      cy.clearCookies();
      cy.visitHu('/');
      nav.openLogin();
      authModal.fillSignin(user.email, this.users.wrongPassword);
      authModal.submit();
      authModal.serverError().should('be.visible');
      cy.location('pathname').should('eq', '/');
    });
  });
});
