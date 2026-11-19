// register the themes; each key in `vars` is a CSS custom property, written onto
// <html> by ThemeProvider
// - neon:     the original CATSLOCK palette (#140A15, #2C142E, #D4FF00)
// - the rest: colour palettes collected on the moodboard; the key colours are
//             the exact hex codes of the source palette, e.g. Olden Amber:
//             Kurobeni #241B1C, Poppy Pods #766058, Olden Amber #F0B569
// - sze:      the official Széchenyi István University colours
// - soft, light themes (pastel background, dark text) live in softThemes.js
//   and are added at the end of the list
//
// turn a source palette into a dark theme like this:
// - dark colour   -> background and cards (same hue, darkened for readability)
// - middle colour -> borders, secondary tone (--olive) and the liquid body (--fluid-mid)
// - light colour  -> accent (--lime) and the liquid glow (--fluid-hot)
// - fluidShare 1  -> the light colour covers about half of the liquid, like the
//                    two equal colour blocks of the source images
//                    (0 = small glowing cores, as in Neon Plum)
// every dark theme passes WCAG contrast: body text at least 10:1 and muted text at
// least 6.4:1 on the cards, button text at least 6:1 on the accent (AA: 4.5:1)
import { SOFT_THEMES } from './softThemes';

export const DEFAULT_THEME_ID = 'neon';

const DARK_THEMES = {
  neon: {
    id: 'neon',
    label: 'Neon Plum',
    description: 'Dark purple with glowing neon lime.',
    vars: {
      '--bg': '#140A15',
      '--card': '#2C142E',
      '--lime': '#D4FF00',
      '--line': '#45173e',
      '--cream': '#d6d1c0',
      '--olive': '#7d7a3e',
      '--muted': '#a5a06a',
      '--ink': '#1d1a0c',
      '--text': '#ece7d6',
      '--fluid-deep': '#140A15',
      '--fluid-mid': '#2C142E',
      '--fluid-hot': '#D4FF00',
    },
  },

  // ---------- First moodboard ----------

  bloom: {
    id: 'bloom',
    label: 'Winter Bloom',
    description: 'Butter yellow glowing on winter-bloom plum.',
    fluidShare: 1,
    vars: {
      '--bg': '#1c0a1a',
      '--card': '#33122e',
      '--lime': '#ffe066',
      '--line': '#5a2152',
      '--cream': '#ecdce4',
      '--olive': '#9a4a8a',
      '--muted': '#c7a3bd',
      '--ink': '#2a0f26',
      '--text': '#fff6e0',
      '--fluid-deep': '#1c0a1a',
      '--fluid-mid': '#7d2470',
      '--fluid-hot': '#ffe066',
    },
  },

  nightsky: {
    id: 'nightsky',
    label: 'Night Sky',
    description: 'Deep night-sky indigo with foxglove pink.',
    fluidShare: 1,
    vars: {
      '--bg': '#10122a',
      '--card': '#1d2044',
      '--lime': '#ff86ae',
      '--line': '#363b72',
      '--cream': '#e2e2ef',
      '--olive': '#b98391',
      '--muted': '#a9acd6',
      '--ink': '#1a0b14',
      '--text': '#f4f4fb',
      '--fluid-deep': '#10122a',
      '--fluid-mid': '#3a3fa0',
      '--fluid-hot': '#ff6f9f',
    },
  },

  fig: {
    id: 'fig',
    label: 'Fig',
    description: 'Calla green with coral apricot, like a ripe fig.',
    fluidShare: 1,
    vars: {
      '--bg': '#0b1003',
      '--card': '#172007',
      '--lime': '#ff8591',
      '--line': '#34470f',
      '--cream': '#e4ecd0',
      '--olive': '#6a8a20',
      '--muted': '#b3c28c',
      '--ink': '#2a0a0f',
      '--text': '#f6f9ea',
      '--fluid-deep': '#0b1003',
      '--fluid-mid': '#5c7f12',
      '--fluid-hot': '#ff6b7a',
    },
  },

  frost: {
    id: 'frost',
    label: 'Frost',
    description: 'Navy blue with an icy, lime-tinted frost glow.',
    fluidShare: 1,
    vars: {
      '--bg': '#0b1330',
      '--card': '#16224e',
      '--lime': '#eef782',
      '--line': '#2a3d86',
      '--cream': '#dde4f4',
      '--olive': '#4a6ad0',
      '--muted': '#a3b2e0',
      '--ink': '#0d1530',
      '--text': '#f7f9e8',
      '--fluid-deep': '#0b1330',
      '--fluid-mid': '#2448b8',
      '--fluid-hot': '#e9f56a',
    },
  },

  ilvaite: {
    id: 'ilvaite',
    label: 'Swiss Rose',
    description: 'Ilvaite black-red with soft, dusty Swiss rose.',
    fluidShare: 1,
    vars: {
      '--bg': '#140308',
      '--card': '#260710',
      '--lime': '#ecc4d1',
      '--line': '#4a1122',
      '--cream': '#efdde3',
      '--olive': '#8a2a48',
      '--muted': '#c49aa7',
      '--ink': '#260710',
      '--text': '#fbf3f6',
      '--fluid-deep': '#140308',
      '--fluid-mid': '#6a1630',
      '--fluid-hot': '#e3b3c3',
    },
  },

  cherry: {
    id: 'cherry',
    label: 'Cherry Ice',
    description: 'Barbados cherry red with icy blue.',
    fluidShare: 1,
    vars: {
      '--bg': '#1d0307',
      '--card': '#3a0610',
      '--lime': '#86ebf7',
      '--line': '#6e0c20',
      '--cream': '#f0dde0',
      '--olive': '#e01540',
      '--muted': '#d6a2ac',
      '--ink': '#1a0508',
      '--text': '#fff8f8',
      '--fluid-deep': '#1d0307',
      '--fluid-mid': '#d10a33',
      '--fluid-hot': '#6fe6f5',
    },
  },

  coconut: {
    id: 'coconut',
    label: 'Coconut',
    description: 'Demitasse brown with white sand and cool coconut milk.',
    fluidShare: 1,
    vars: {
      '--bg': '#15110e',
      '--card': '#2a221c',
      '--lime': '#f0ede5',
      '--line': '#4a3d33',
      '--cream': '#dbd5d1',
      '--olive': '#7a6656',
      '--muted': '#b3aaa2',
      '--ink': '#2a211b',
      '--text': '#f7f5f0',
      '--fluid-deep': '#15110e',
      '--fluid-mid': '#6b5a4c',
      '--fluid-hot': '#f0ede5',
    },
  },

  pistachio: {
    id: 'pistachio',
    label: 'Pistachio',
    description: 'Roasted pistachio green on warm nut shell.',
    fluidShare: 1,
    vars: {
      '--bg': '#0b0e03',
      '--card': '#161c07',
      '--lime': '#c8ee3a',
      '--line': '#323f12',
      '--cream': '#ece2c4',
      '--olive': '#a08a55',
      '--muted': '#c2bb92',
      '--ink': '#141a04',
      '--text': '#faf6e2',
      '--fluid-deep': '#0b0e03',
      '--fluid-mid': '#6a7a1e',
      '--fluid-hot': '#c8ee3a',
    },
  },

  // ---------- Added from the second moodboard ----------

  bunny: {
    id: 'bunny',
    label: 'Mint Blush',
    description: 'Soft mint and blush pink on dark cocoa.',
    fluidShare: 1,
    vars: {
      '--bg': '#23160e',
      '--card': '#3a2517',
      '--lime': '#e8b6b9',
      '--line': '#4b5248',
      '--cream': '#f9ebeb',
      '--olive': '#5f8a84',
      '--muted': '#c8adab',
      '--ink': '#1d120c',
      '--text': '#fcf6f7',
      '--fluid-deep': '#23160e',
      '--fluid-mid': '#5f8a84',
      '--fluid-hot': '#e8b6b9',
    },
  },

  guava: {
    id: 'guava',
    label: 'Guava',
    description: 'Copper and soft olive, like sliced guava.',
    fluidShare: 1,
    vars: {
      '--bg': '#2a160e',
      '--card': '#3d2015',
      '--lime': '#d6d27a',
      '--line': '#6e4330',
      '--cream': '#f4f2da',
      '--olive': '#aa6d51',
      '--muted': '#bab285',
      '--ink': '#1e100b',
      '--text': '#fafaef',
      '--fluid-deep': '#2a160e',
      '--fluid-mid': '#aa6d51',
      '--fluid-hot': '#d6d27a',
    },
  },

  dream: {
    id: 'dream',
    label: 'Just a Dream',
    description: 'Muted deep red with soft, dreamy sky blue.',
    fluidShare: 1,
    vars: {
      '--bg': '#1c0406',
      '--card': '#320a0e',
      '--lime': '#9ec2e4',
      '--line': '#561418',
      '--cream': '#e2e8f0',
      '--olive': '#7a1a1e',
      '--muted': '#b6a8b2',
      '--ink': '#1c0406',
      '--text': '#f4f7fb',
      '--fluid-deep': '#1c0406',
      '--fluid-mid': '#6e181c',
      '--fluid-hot': '#86b2d8',
    },
  },

  afterglow: {
    id: 'afterglow',
    label: 'Afterglow',
    description: 'Indigo and violet with a pale yellow glow.',
    fluidShare: 1,
    vars: {
      '--bg': '#211d18',
      '--card': '#2f2a22',
      '--lime': '#c8c793',
      '--line': '#322f59',
      '--cream': '#f0efe1',
      '--olive': '#35369c',
      '--muted': '#b8b69e',
      '--ink': '#181511',
      '--text': '#f8f8f2',
      '--fluid-deep': '#211d18',
      '--fluid-mid': '#35369c',
      '--fluid-hot': '#c8c793',
    },
  },

  amber: {
    id: 'amber',
    label: 'Olden Amber',
    description: 'Kurobeni dark with a falling amber leaf.',
    fluidShare: 1,
    vars: {
      '--bg': '#201819',
      '--card': '#2f2324',
      '--lime': '#f0b569',
      '--line': '#4f3e3b',
      '--cream': '#fbead5',
      '--olive': '#766058',
      '--muted': '#c9ac8d',
      '--ink': '#171112',
      '--text': '#fdf6ed',
      '--fluid-deep': '#201819',
      '--fluid-mid': '#766058',
      '--fluid-hot': '#f0b569',
    },
  },

  candle: {
    id: 'candle',
    label: 'Candlelight',
    description: 'Black stallion blue with candied-yam orange.',
    fluidShare: 1,
    vars: {
      '--bg': '#0d1824',
      '--card': '#16283c',
      '--lime': '#f7a366',
      '--line': '#5f4241',
      '--cream': '#fde5d4',
      '--olive': '#b96248',
      '--muted': '#c6a791',
      '--ink': '#0b141e',
      '--text': '#fef4ed',
      '--fluid-deep': '#0d1824',
      '--fluid-mid': '#b96248',
      '--fluid-hot': '#f7a366',
    },
  },

  koi: {
    id: 'koi',
    label: 'Koi',
    description: 'Underworld green with a flash of koi orange.',
    fluidShare: 1,
    vars: {
      '--bg': '#10130d',
      '--card': '#293021',
      '--lime': '#f29389',
      '--line': '#414c34',
      '--cream': '#f6c6bf',
      '--olive': '#3b442f',
      '--muted': '#dab0a7',
      '--ink': '#141811',
      '--text': '#fbe7e4',
      '--fluid-deep': '#10130d',
      '--fluid-mid': '#3b442f',
      '--fluid-hot': '#e0331c',
    },
  },

  orchid: {
    id: 'orchid',
    label: 'Black Orchid',
    description: 'Black cherry bark, smoked mauve and parchment.',
    fluidShare: 1,
    vars: {
      '--bg': '#271118',
      '--card': '#391923',
      '--lime': '#c4bfac',
      '--line': '#4e333d',
      '--cream': '#eeede8',
      '--olive': '#68525c',
      '--muted': '#b1a6a0',
      '--ink': '#1c0c11',
      '--text': '#f8f7f5',
      '--fluid-deep': '#271118',
      '--fluid-mid': '#68525c',
      '--fluid-hot': '#c4bfac',
    },
  },

  leopard: {
    id: 'leopard',
    label: 'Violet Petal',
    description: 'Muted violet with buttery sand-beige petals.',
    fluidShare: 1,
    vars: {
      '--bg': '#170c1b',
      '--card': '#2a172f',
      '--lime': '#ecdcb8',
      '--line': '#43284c',
      '--cream': '#efe6d8',
      '--olive': '#5c3a66',
      '--muted': '#bba9a6',
      '--ink': '#1a0e1e',
      '--text': '#fbf7ef',
      '--fluid-deep': '#170c1b',
      '--fluid-mid': '#4f2c5a',
      '--fluid-hot': '#ead6ad',
    },
  },

  navy: {
    id: 'navy',
    label: 'Neon Navy',
    description: 'Pantone neon navy with pale stone.',
    fluidShare: 1,
    vars: {
      '--bg': '#0f1329',
      '--card': '#151c3c',
      '--lime': '#e8e0cc',
      '--line': '#1e2a66',
      '--cream': '#f9f6f1',
      '--olive': '#2a3a9a',
      '--muted': '#a8a5a4',
      '--ink': '#0b0e1e',
      '--text': '#fcfbf9',
      '--fluid-deep': '#0f1329',
      '--fluid-mid': '#2a3a9a',
      '--fluid-hot': '#e8e0cc',
    },
  },

  blush: {
    id: 'blush',
    label: 'Charcoal & Blush',
    description: 'Warm charcoal with dusty blush pink.',
    fluidShare: 1,
    vars: {
      '--bg': '#1b1416',
      '--card': '#2c2024',
      '--lime': '#e0a0b0',
      '--line': '#4c3239',
      '--cream': '#f3e1e6',
      '--olive': '#7c4a5b',
      '--muted': '#c8a8b1',
      '--ink': '#1b1416',
      '--text': '#fbf2f5',
      '--fluid-deep': '#1b1416',
      '--fluid-mid': '#7c4a5b',
      '--fluid-hot': '#dc9cad',
    },
  },

  // ---------- University ----------

  sze: {
    id: 'sze',
    label: 'Széchenyi',
    description: 'Széchenyi István University colours: deep blue and cyan.',
    // use the official university colours (munkatars.sze.hu): Főszín 1 #242943, Főszín 2 #50ADC9,
    // kiegészítő #D9D9D9; the KGK blue #357ABE is the secondary tone
    fluidShare: 1,
    vars: {
      '--bg': '#14172a',
      '--card': '#242943',
      '--lime': '#5fbad5',
      '--line': '#3a4473',
      '--cream': '#d9d9d9',
      '--olive': '#357abe',
      '--muted': '#a6aec4',
      '--ink': '#14172a',
      '--text': '#f2f4f7',
      '--fluid-deep': '#14172a',
      '--fluid-mid': '#2e5f8f',
      '--fluid-hot': '#50adc9',
    },
  },
};

export const THEMES = { ...DARK_THEMES, ...SOFT_THEMES };

export const THEME_LIST = Object.values(THEMES);

export const PHASES = { FOCUS: 'focus', REST: 'rest' };