# Oposicions ICS · C1-158 Informàtica

SPA en català per preparar les oposicions de l'ICS, categoria C1-158 (Tècnic/a especialista de grau superior no sanitari en informàtica).

React 19 + TypeScript + Vite 7 + Tailwind CSS 4 + Lucide + Zustand. Sense backend: el progrés es desa a `localStorage` i, opcionalment, en un gist secret de GitHub per fer-lo servir des de qualsevol ordinador.

**Web publicada:** https://peretotaldia.github.io/oposicions-ics/ (es torna a publicar sola amb cada `git push` a `main`, via GitHub Actions).

### Sincronitzar el progrés entre ordinadors

A **Dades i còpies → Sincronització entre ordinadors**, enganxa un token de GitHub amb només el permís `gist` (l'enllaç de l'app l'obre ja configurat). Cal fer-ho una vegada a cada ordinador. Cada canvi es puja al cap d'uns segons; en obrir l'app es baixa el progrés més recent, i si dos ordinadors han canviat alhora es combinen les respostes. Codi: `src/lib/cloudSync.ts`.

Els PDF de `docs/` no es pugen al repositori (drets d'autor); només s'usen en local per generar preguntes.

## Posar-la en marxa

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check (tsc -b) + build de producció
```

## Estructura

```
src/
  data/            topics, studyPlan, questions (855), flashcards (184), cases (8 supòsits) en JSON
  types/           tipus del domini
  lib/             lògica pura: barem i puntuació, progrés, construcció de tests, validació d'imports, còpies
  store/           estat global (Zustand)
    useStudyStore  dades persistides (estadístiques, notes, pla, cursos, simulador, contingut importat)
    useTestStore   sessió de test en curs (no persistida)
    selectors      hooks derivats (banc complet, errors, hores, puntuació…)
  hooks/           routing per hash, tema, iniciar tests
  components/      UI reutilitzable (ui/), layout, gràfic de puntuació, barra d'hores
  views/           Tauler, Tests, Supòsits pràctics, Document d'errors, Flashcards, Pla, Simulador, Dades
docs/              documents font per generar preguntes (vegeu AGENT_QUIZ_RULES.md)
```

## Regles de l'examen que aplica l'app (DOGC, convocatòria 100-2025)

- **Exercici 1 (test)**: 4 opcions, una de correcta, 50 punts (mínim 25). Les preguntes en blanc o amb més d'una resposta no compten i **les errades no resten** (base 11.3): per això la penalització per defecte és 0 i hi ha un botó de *Simulacre d'examen* de 100 preguntes.
- **Exercici 2 (supòsits pràctics)**: temari específic, 50 punts (mínim 25). La vista *Supòsits pràctics* permet respondre per escrit amb cronòmetre, veure la solució model i autoavaluar-se amb punts clau.
- **Mèrits (base 11.5)**: experiència per mesos (ICS/SNS 0,358 pts/mes; SISCAT i altres 0,179 pts/mes, màx. 15; total màx. 30), formació 0,044 pts/h (màx. 300 h, 13 pts), català per sobre del requisit 1 pt, ACTIC (bàsic 0,5 · mitjà 0,8 · avançat 1) i superació sense plaça 5 pts.
- Les opcions de cada pregunta es barregen a cada test, excepte les que depenen de la posició (`totes les anteriors`, `A i B`…).

## Afegir preguntes

- Permanentment: afegeix-les a `src/data/questions.json` seguint `AGENT_QUIZ_RULES.md`.
- Des de l'app: **Dades i còpies → Importar fitxers JSON** (llista de preguntes, de flashcards, o `{ "questions": [], "flashcards": [] }`). S'actualitza per `id` i no s'esborra l'historial d'errors.
