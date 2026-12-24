# FlexFlow

Personlig mobilitets- og udstrækningsapp med login, historik, udstyr og egne links til øvelser.

## Mapper
- `src/` – appens kode, delt i små filer
  - `data/` – øvelser (`exercises.js`), test (`tests.js`), beskrivelser (`descriptions.js`), tips (`tips.js`)
  - `lib/` – logik: session, timer, udstyr, lyd, statistik, forbindelse til serveren
  - `components/` – genbrugelige dele (billeder, links, udstyrsvælger, radardiagram)
  - `views/` – skærme (øvelse, bibliotek, login, test, profil, statistik)
  - `App.jsx` – forside, session og samling af det hele
- `netlify/functions/api.mjs` – serveren (login, gem og hent data i Netlify Blobs)
- `build.mjs` – samler `src/` til `public/app.js`
- `public/index.html` – den eneste side; indlæser `app.js`

## Netlify
Netlify kører `npm run build` ved hver udgivelse (står i `netlify.toml`). Hvis bygget fejler, bliver den forrige
udgave liggende, og fejlen står i deploy-loggen med filnavn og linjenummer.

## Ændringer
- Ret tekst i en beskrivelse: `src/data/descriptions.js` (id på øvelsen -> tekst)
- Ret tips: `src/data/tips.js`
- Lydstyrke for klokke og sideskift: øverst i `src/lib/feedback.js`
- Luk for nye brugere: Netlify, Environment variables, `ALLOW_REGISTRATION` = `false`
