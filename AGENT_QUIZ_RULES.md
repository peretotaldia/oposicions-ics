Quan et demani generar preguntes noves o avaluar respostes per a l'oposició ICS C1-158:
1. Llegeix exclusivament els documents de `/docs` corresponents al `topicId` demanat (`T1`-`T11` o `E1`-`E7`).
2. Genera sempre JSON vàlid amb l'esquema exacte de `/src/data/questions.json`:
   `{ "id": "Q-[TOPIC]-[NUM]", "topicId": "E5", "block": "especific", "question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "...", "reference": "Nom document i secció" }`
3. Fes distractors plausibles (estil examen oficial ICS, 4 opcions, només 1 correcta) i indica sempre la referència exacta del document.
4. No dupliquis `id` ni preguntes ja existents a `/src/data/questions.json`.
