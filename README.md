# FlexFlow

Personlig mobilitets- og udstrækningsapp med login og historik.

- `public/index.html` – selve appen
- `netlify/functions/api.mjs` – serveren (login, gem og hent data)
- `netlify/database/migrations/` – opretter tabellerne i Netlify Database automatisk ved udgivelse

## Sæt i luften
1. Læg hele mappen i et nyt GitHub-repository.
2. Netlify → *Add new project* → *Import from GitHub* → vælg repositoryet → *Deploy*.
3. Netlify opretter databasen og tabellerne under første udgivelse.
4. Åbn din adresse, tryk "Ny her? Opret en bruger".

## Luk for nye brugere (valgfrit)
Når du har oprettet din egen bruger: Netlify → Project configuration → Environment variables →
tilføj `ALLOW_REGISTRATION` med værdien `false` og udgiv igen.
