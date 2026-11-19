// add the soft themes: warm, friendlier and lighter in mood than the dark themes,
// with the same variables as themes.js; a theme marked `light: true` has a
// light page with dark text, switches the browser's own controls
// (scrollbars, inputs) to light (see ThemeProvider) and sets its
// own --slot and --surface-off (tracks, empty slots, switches), which would
// otherwise be mixed darker from the page and turn grey
//
// Melon Sorbet contrast: body text about 10:1 on the cards and 13:1 on the
// page, muted text above 8:1, button text 8:1 on the pink, and the pink
// itself about 6:1 on the cards

export const SOFT_THEMES = {
  // Melon Sorbet – from a summer palette:
  // Melon #E9B17F · Faded Coral #D87870 · Pool Foam #D7E1D4
  // roles: peach and brown are the main colours, pink the contrasting
  // extra, the whitish mint (pool foam) the text
  // - page and cards: deep cocoa brown (warm, not black);
  //   as in the dark themes, the cards are one step lighter than the page
  // - peach: secondary tone, borders and the body of the liquid
  // - pink: accent (buttons, active tab, highlights) and the liquid glow
  // - mint-white: text; a light text needs a mid-tone page, which is why the
  //   page is brown and not peach
  // - the liquid has a light peach-pink core, so it glows from the middle
  melon: {
    id: 'melon',
    label: 'Melon Sorbet',
    description: 'Deep cocoa, peach and pink, with mint-white text.',
    fluidShare: 0.5, // between Neon Plum's small glowing cores (0) and the half-and-half themes (1)
    vars: {
      '--bg': '#40231b', // deep cocoa page
      '--card': '#552f25', // cards: one step lighter
      '--lime': '#f4a3ab', // pink: buttons, active tab, highlights
      '--line': '#74463a', // borders: cocoa towards peach
      '--cream': '#e2ebe4', // body text: pool-foam mint, whitened
      '--olive': '#eba882', // peach: secondary tone, start of the bars
      '--muted': '#e0c2b4',
      '--ink': '#3a1810', // dark cocoa text on the pink buttons
      '--text': '#f1f6f1', // headings: mint white
      '--fluid-deep': '#40231b', // the liquid: cocoa calm, peach body,
      '--fluid-mid': '#d98a68',
      '--fluid-hot': '#ffd3c6', // and a light peach-pink core that glows in the middle
    },
  },
};
