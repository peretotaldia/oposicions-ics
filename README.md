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
  data/            topics, studyPlan, questions (1059), flashcards (184), cases (8 supòsits amb 80 preguntes) en JSON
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

## Regles de l'examen que aplica l'app

La convocatòria per a la qual es prepara encara no ha sortit. Les regles són les de la darrera publicada (100-2025, DOGC) i s'han de revisar quan surti la nova.

- **Exercici 1 (test)**: 4 opcions, una de correcta, 50 punts (mínim 25). Les preguntes en blanc o amb més d'una resposta no compten (base 11.3). Les bases no diuen si els errors resten: ho fixa cada tribunal. En les tres categories tècniques C1 de la 100-2025 amb criteris publicats (22/12/2026), cada error del test resta ¼. La penalització es tria en configurar el test (per defecte, ¼).
- **Exercici 2 (supòsits pràctics)**: temari específic, 50 punts (mínim 25). En les categories amb criteris publicats, els supòsits es responen amb preguntes tipus test, i aquí també: 8 casos propis de 10 preguntes, amb la solució desenvolupada de cada un.
- **Prova completa**: 60 preguntes de test i 4 supòsits (40 preguntes) en 2 hores, amb un sol temps per als dos exercicis. És una aproximació a les categories 146, 147 i 148 de la 100-2025; es canvia a `FULL_EXAM` (`src/lib/testBuilder.ts`).
- **Mèrits (base 11.5)**: experiència per mesos (ICS/SNS 0,358 pts/mes; SISCAT i altres 0,179 pts/mes, màx. 15; total màx. 30), formació 0,044 pts/h (màx. 300 h, 13 pts), català per sobre del requisit 1 pt, ACTIC (bàsic 0,5 · mitjà 0,8 · avançat 1; surt dels certificats marcats al pla o a l'apartat de l'ACTIC) i superació sense plaça 5 pts.
- Les opcions de cada pregunta es barregen a cada test, excepte les que depenen de la posició (`totes les anteriors`, `A i B`…).

## Preparar l'ACTIC

Apartat independent (`#/actic`) per als nivells mitjà i avançat, amb els continguts vigents des del 15/9/2026: 364 activitats pròpies dels vuit tipus de la prova, simulacre de 60 activitats en 100 minuts, temari i tràmits. Les dades són a `src/data/actic.json`, el codi a `src/views/actic/` i `src/lib/actic.ts`. El progrés es guarda i se sincronitza amb la resta, però no es barreja amb les estadístiques de les oposicions.

Indicadors basats en els «Continguts competencials i formatius del model ACTIC 2026» de la Generalitat de Catalunya (Ordre EMT/47/2026), consultats el 23/12/2026.

## Afegir preguntes

- Permanentment: afegeix-les a `src/data/questions.json` seguint `AGENT_QUIZ_RULES.md`.
- Des de l'app: **Dades i còpies → Importar fitxers JSON** (llista de preguntes, de flashcards, o `{ "questions": [], "flashcards": [] }`). S'actualitza per `id` i no s'esborra l'historial d'errors.
