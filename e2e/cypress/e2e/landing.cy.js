import landing from '../pages/LandingPage';
import nav from '../pages/NavBar';
import authModal from '../pages/AuthModal';

describe('Landing page', () => {
  it('shows the landing page to a signed-out visitor', () => {
    cy.visitHu('/');
    landing.ctaButton().should('contain', 'Kezdjük!');
    nav.loginButton().should('be.visible');
    nav.signupButton().should('be.visible');
  });

  it('opens the sign-up dialog from the call-to-action button', () => {
    cy.visitHu('/');
    landing.ctaButton().scrollIntoView().click();
    authModal.modal().should('be.visible');
    authModal.submitButton().should('contain', 'Fiók létrehozása');
  });

  it('explains each timer style when it is picked', () => {
    cy.visitHu('/');
    landing.pickStyle('focused');
    landing.styleInfo().should('contain', '45 perc fókusz, 10 perc pihenő');
    landing.pickStyle('flow');
    landing.styleInfo().should('contain', 'Nyitott végű, a saját tempódban');
    landing.pickStyle('custom');
    landing.styleInfo().should('contain', '5–180 perc fókusz, 1–60 perc pihenő');
  });

  it('switches the language from the top bar', () => {
    cy.visitHu('/');
    cy.get('[data-cy=nav-language]').should('contain', 'HU').click();
    cy.get('[data-cy=nav-language]').should('contain', 'EN');
    landing.ctaButton().should('contain', "Let's start!");
  });

  it('sends a signed-in user from "/" to the study page, but keeps /about open', () => {
    cy.signedInUser();
    cy.visitHu('/');
    cy.location('pathname').should('eq', '/study');

    cy.visitHu('/about');
    landing.ctaButton().should('contain', 'Catslock megnyitása').scrollIntoView().click();
    cy.location('pathname').should('eq', '/study');
  });
});
