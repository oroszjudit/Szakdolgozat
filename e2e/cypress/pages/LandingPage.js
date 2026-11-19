// the public landing page (also at /about for signed-in users)
class LandingPage {
  ctaButton() { return cy.get('[data-cy=landing-cta]'); }
  styleInfo() { return cy.get('[data-cy=landing-style-info]'); }

  pickStyle(key) { cy.get(`[data-cy=landing-style-${key}]`).click(); }
  showMood(key) { cy.get(`[data-cy=landing-mood-${key}]`).click(); }
  petCat() { cy.get('[data-cy=landing-cat]').click(); }
}

export default new LandingPage();
