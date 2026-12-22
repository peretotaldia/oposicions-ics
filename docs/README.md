# Documents font per generar preguntes

L'agent fa servir aquests documents seguint les regles de [`AGENT_QUIZ_RULES.md`](../AGENT_QUIZ_RULES.md).
Els textos web es desen en `.md`, amb la URL d'origen i la data de baixada a la primera línia.

## Què hi ha ara

| Carpeta | Temes | Documents |
|---|---|---|
| `bases/` | Convocatòria i bibliografia | `2095990.pdf` (DOGC, convocatòria 100-2025: bases, barem i temari) · `Bibliografia i webgrafia TTTSInformaticaGestió_de_Sistemes.pdf` · `Prova-catala-facultatius-1.pdf` (escanejat, sense text extraïble) |
| `transversal/` | T1–T8, T11 | Textos consolidats del BOE: `T1_Llei_15-1990` (LOSC) · `T2_Llei_8-2007` (ICS) · `T3_LO_3-2018` (LOPDGDD) · `T3_Reglament_UE_2016-679` (RGPD, DOUE) · `T4_Llei_55-2003` (Estatut marc) · `T5_RDL_5-2015` (TREBEP) · `T7_Llei_31-1995` (prevenció de riscos laborals) · `T7_RD_39-1997` (serveis de prevenció) · `T7_RD_488-1997` (pantalles) · `T3_Llei_41-2002` i `T3_Llei_21-2000` (autonomia del pacient i història clínica) · `T8_Llei_5-2008` (violència masclista, amb la reforma de la Llei 17/2020) · `T11_Llei_39-2015` (procediment administratiu). Acords de l'ICS: `T5_II_Acord_Mesa_Sectorial` (també per a la carrera i la DPO del T6) · `T5_III_Acord_Mesa_Sectorial_ICS_DOGC_9085_2024` (Resolució EMT/74/2024, versió castellana del DOGC) |
| `E4_desenvolupament/` | E4 | `fp_dam_m05_material_paper.pdf` (IOC) · `Entorns de desenvolupament.html` (IOC) · `UPC_Arinyo_Introduccio_a_la_programacio_de_computadors.pdf` (llibre de teoria del curs de la webgrafia) |
| `E5_distribuides_arquitectura/` | E5 | UOC Mòdul 2 i Mòdul 4 · `SOAP.pdf` (UC3M) · `IBM_arquitectura_de_tres_nivells.md` · `IOC_fp_a3d_m06_u2_a1_continguts_multimedia.md` |
| `E6_E7_siscat_arquitectura/` | E6, E7 | *La confecció del Pla director de SI del SISCAT* (UOC) · `Pol_Sessio-del-dia-8_02_2024-Castellano.pdf` · `principis_decisions_arquitectura_..._siscat_2023.pdf` · `TICSalutSocial_qui_som_i_interoperabilitat.md` |

## Documents que no s'han pogut baixar automàticament

Si els baixes manualment des del navegador i els poses a la carpeta indicada, se'n poden generar més preguntes:

| Carpeta | Document | Per què falta |
|---|---|---|
| `E6_E7_siscat_arquitectura/` | Pla director de SI del SISCAT 2017 i diagrames de l'arquitectura de referència de l'HES (`scientiasalut.gencat.cat/handle/11351/4239`) | El repositori té una verificació antibots |
| `E6_E7_siscat_arquitectura/` | *Sistema de salud de Catalunya* (presentació BSC 2019, `plantl.digital.gob.es`) | L'enllaç de la webgrafia ja no existeix (error 404) |
| `E4_desenvolupament/` | *Dotze algorismes fonamentals* (`pro1.cs.upc.edu`, `alg-fonamentals.pdf`) | L'enllaç ja no existeix (error 404) |
| `transversal/` | Protocol de la Generalitat per a la prevenció i l'abordatge de l'assetjament sexual i per raó de sexe a l'empresa (T7) | Les còpies trobades no són accessibles (404/403) |
| `transversal/` | LO 3/2007 i Llei 17/2015 (igualtat), i normativa de T9 i T10 | La bibliografia oficial no els cita; es poden afegir si vols reforçar aquests temes |

## D'on surten les preguntes

- **T1–T8 i T11**: les preguntes Q-Tx-401 i següents (i Q-T5-501 i següents) surten del text consolidat de les lleis i dels acords d'aquesta carpeta, amb l'article exacte a la referència. Les preguntes anteriors basades en aquestes mateixes lleis s'han contrastat amb els textos i s'han corregit quan calia. Les que citen altres normes (LO 3/2007, Llei 17/2015…) encara no tenen document a `/docs`.
- **T9 i T10** i **E1–E3**: de la bibliografia i la normativa que cita la convocatòria, sense document a `/docs`. Convé contrastar-les amb el text oficial vigent.
- **E4–E7**: dels documents de les carpetes E4, E5 i E6_E7, completats amb la bibliografia oficial.

Les preguntes noves s'afegeixen a `src/data/questions.json` (o s'importen des de **Dades i còpies**) sense esborrar l'historial d'errors.
