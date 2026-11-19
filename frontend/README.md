# CATSLOCK – frontend

React + Vite + Tailwind CSS v4 frontend of CATSLOCK, a gamified study app with timers and a 3D cat companion.

## Running it

```
npm install
npm run dev
```

The app opens at http://localhost:5173. Every `/api` request is proxied to the backend at http://localhost:3000 (see `vite.config.js`), so the backend has to run too.

To try it on a phone in the same network: `npm run dev -- --host`, then open the Network address it prints.

## Folders

- `src/components` – pages and their parts (timer, sanctuary, 3D cat, modals, admin panel)
- `src/lib` – plain logic without React: API calls, statistics, feeding, mood, validation
- `src/i18n` – Hungarian and English texts (`hu.js`, `en.js`)
- `src/theme` – colour themes, applied as CSS variables
- `src/motion` – scroll and reveal animations
- `public/models/cat.glb` – the 3D cat model
