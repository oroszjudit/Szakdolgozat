# SZAKDOLGOZAT

## CATSLOCK – Tanulástámogató webalkalmazás

A szakdolgozat célja egy időzítő alapú webalkalmazás megtervezése és fejlesztése, amely segíti a felhasználók hatékony tanulását és időmenedzsmentjét. Az alkalmazás többféle időzítő-módot kínál (Pomodoro-alapú ritmusok, egyéni időzítő, flow mód), a munkameneteket tantárgyanként menti, és statisztikát készít róluk.
A rendszer további motivációs eszközöket is kínál: egy saját készítésű, animált 3D cicát, amelyet a tanulással szerzett halakkal lehet etetni, valamint feloldható kitüntetéseket, színtémákat, bundákat és kiegészítőket. Ranglista nincs, az alkalmazás a gondoskodással és a látható fejlődéssel motivál.

## Ágak

| Ág | Tartalom |
| --- | --- |
| `fe/new` | a jelenlegi frontend (`frontend/`) és az E2E tesztek (`e2e/`) |
| `be/new` | a jelenlegi backend (`backend/`) |
| `frontend`, `backend` | az alkalmazás első változata |

## Technológiák

- Frontend: React 19, Vite, Tailwind CSS v4, Three.js, React Three Fiber
- Backend: Node.js, Fastify, Knex, PostgreSQL
- Tesztek: node:test (unit és API), Cypress (E2E)
- 3D modell: Blender

## Indítás

1. Backend: lásd a `be/new` ág `backend/README.md` fájlját.
2. Frontend: lásd a `fe/new` ág `frontend/README.md` fájlját.
3. Böngészőben: http://localhost:5173

Demó fiók (a backendben `npm run seed:demo` után): `demo@catslock.local` / `Demo12345`

## Élő változat

https://catslock.vercel.app

- Demó fiók: `demo@catslock.local` / `Demo12345`
- Az első betöltés akár egy percig is tarthat, mert az ingyenes szerver 15 perc tétlenség után elalszik.
- Frontend: Vercel (`fe/new` ág), backend: Render (`be/new` ág), adatbázis: Neon (PostgreSQL).

## Drive link a .blend fileokhoz, videókhoz a modellről:
https://drive.google.com/drive/folders/1MFhg5hdYVZfWWdU6HthpmYIBILmvD0lI?usp=sharing
