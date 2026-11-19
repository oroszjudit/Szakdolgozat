import onboarding from '../pages/OnboardingPage';
import study from '../pages/StudyPage';

describe('Onboarding', () => {
  beforeEach(() => {
    cy.fixture('users').then(({ valid }) => {
      cy.uniqueEmail('onboarding').then((email) => cy.register({ name: valid.name, email, password: valid.password }));
    });
    cy.visitHu('/welcome');
  });

  it('walks through all steps and lands on the study page', () => {
    onboarding.pickLearning('deep', 'night');
    onboarding.continue();
    onboarding.pickStyle('focused');
    onboarding.continue();
    onboarding.nameCat('Cirmi');
    onboarding.finish();
    onboarding.start();
    cy.location('pathname').should('eq', '/study');
    study.page().should('be.visible');
  });

  it('cannot continue without picking anything, but can skip', () => {
    cy.get('[data-cy=ob-continue]').should('be.disabled');
    onboarding.skip();
    cy.get('[data-cy=ob-style-classic]').should('be.visible');
  });

  it('does not accept an empty cat name', () => {
    onboarding.skip();
    onboarding.continue();
    cy.get('#cat-name').clear();
    cy.get('[data-cy=ob-finish]').should('be.disabled');
  });
});
