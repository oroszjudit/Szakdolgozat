# Szakdolgozat - Frontend

## Technologies Used

- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/) – layout and styling
- [Three.js](https://threejs.org/) and [React Three Fiber](https://r3f.docs.pmnd.rs/) – the 3D cat
- [Blender](https://www.blender.org/) – the 3D cat model, rig and animations

---

## Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Run development server:**

   ```bash
   npm run dev
   ```

   The backend has to run too: every `/api` request goes to http://localhost:3000.

3. **Open in browser:**

   Visit: [http://localhost:5173](http://localhost:5173)

Other commands: `npm run build` (production build into `dist/`), `npm test` (unit tests), `npm run lint`.

---

## Project Structure

```
frontend/
├── src/
│   ├── components/   pages and their parts (timer, sanctuary, 3D cat, modals, admin)
│   ├── lib/          logic without React: API, statistics, feeding, validation
│   ├── i18n/         Hungarian and English texts
│   ├── theme/        colour themes
│   ├── motion/       animations
│   ├── App.jsx
│   └── main.jsx
├── public/
│   ├── models/       cat.glb
│   └── sounds/
├── test/
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Deployment

The live site runs on [Vercel](https://vercel.com/) from the `fe/new` branch (root directory: `frontend`).
`vercel.json` sends every `/api` request to the backend on Render, so the frontend and the backend share one address.

Live: [https://catslock.vercel.app](https://catslock.vercel.app)

---

## Requirements

- Node.js (v20+)
- Modern browser with WebGL (Chrome, Firefox, Edge)

---
