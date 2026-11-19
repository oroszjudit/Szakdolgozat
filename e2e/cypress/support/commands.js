// shared helpers that every spec can use

// give every test its own e-mail, so tests never depend on each other
Cypress.Commands.add('uniqueEmail', (prefix = 'user') => {
  return cy.wrap(`${prefix}.${Date.now()}.${Cypress._.random(1e6)}@catslock.test`);
});

// register a user through the API (fast setup, not the thing under test)
Cypress.Commands.add('register', (user) => {
  return cy.request('POST', `${Cypress.env('apiUrl')}/auth/register`, user).its('body.user');
});

// sign in through the API; the browser keeps the httpOnly cookie
Cypress.Commands.add('login', (email, password) => {
  return cy.request('POST', `${Cypress.env('apiUrl')}/auth/login`, { email, password }).its('body.user');
});

// mark onboarding as done, so the app opens the study page
Cypress.Commands.add('skipOnboarding', () => {
  return cy.request('PATCH', `${Cypress.env('apiUrl')}/me/settings`, { onboarded: true });
});

// create a fresh, signed-in user who is past onboarding
Cypress.Commands.add('signedInUser', () => {
  return cy.fixture('users').then(({ valid }) => {
    return cy.uniqueEmail().then((email) => {
      const user = { name: valid.name, email, password: valid.password };
      return cy.register(user).then(() => cy.skipOnboarding()).then(() => user);
    });
  });
});

// save a finished session through the API
Cypress.Commands.add('addSession', (session = {}) => {
  return cy.request('POST', `${Cypress.env('apiUrl')}/sessions`, { subject: 'Matek', seconds: 1500, mode: 'Pomodoro', ...session });
});

// open a page in Hungarian, so the texts are the same on every machine
Cypress.Commands.add('visitHu', (path = '/') => {
  return cy.visit(path, { onBeforeLoad: (win) => win.localStorage.setItem('catslock_lang', 'hu') });
});

// check that a toast appears (optionally with a text)
Cypress.Commands.add('checkToast', (text) => {
  const toast = cy.get('[data-cy=toast]').should('be.visible');
  return text ? toast.and('contain', text) : toast;
});

// check the error line under a form field (its id is the field id + "-e")
Cypress.Commands.add('checkFieldError', (fieldId, text) => {
  cy.get(`#${fieldId}`).should('have.attr', 'aria-invalid', 'true');
  const error = cy.get(`#${fieldId}-e`).should('be.visible');
  return text ? error.and('contain', text) : error;
});
