// the three-step welcome flow after sign-up
class OnboardingPage {
  page() { return cy.get('[data-cy=onboarding-page]'); }

  pickLearning(...ids) { ids.forEach((id) => cy.get(`[data-cy=ob-learn-${id}]`).click()); }
  continue() { cy.get('[data-cy=ob-continue]').click(); }
  skip() { cy.get('[data-cy=ob-skip]').click(); }
  pickStyle(id) { cy.get(`[data-cy=ob-style-${id}]`).click(); }
  nameCat(name) { cy.get('#cat-name').clear().type(name); }
  finish() { cy.get('[data-cy=ob-finish]').click(); }
  start() { cy.get('[data-cy=ob-start]').click(); }
}

export default new OnboardingPage();
