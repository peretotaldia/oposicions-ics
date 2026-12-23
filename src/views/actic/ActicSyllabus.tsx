import { ChevronDown, Play } from 'lucide-react';
import type { ActicExamLevel } from '../../types/actic';
import { ACTIC_INDICATORS, ACTIC_NOTES, AREAS, AREA_IDS, COMPETENCES, competenceOf, itemsOfLevel, progressOf } from '../../lib/actic';
import { useStudyStore } from '../../store/useStudyStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function ActicSyllabus({ level, onPractice }: { level: ActicExamLevel; onPractice: (competence: string) => void }) {
  const stats = useStudyStore((s) => s.actic.stats);
  const items = itemsOfLevel(level);
  return (
    <div className="space-y-6">
      {AREA_IDS.map((a) => (
        <Card key={a} title={`${a}. ${AREAS[a]}`} bodyClassName="pt-3">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {Object.entries(COMPETENCES)
              .filter(([code]) => code[0] === a)
              .map(([code, title]) => {
                const p = progressOf(items.filter((x) => competenceOf(x) === code), stats);
                return (
                  <details key={code} className="group py-1">
                    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg py-2.5 focus-visible:outline-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
                      <span className="flex-1 font-medium text-slate-900 dark:text-white">
                        {code} {title}
                      </span>
                      <span className="shrink-0 text-sm tabular-nums text-slate-500 dark:text-slate-400" title="Activitats resoltes bé l'última vegada">
                        {p.mastered}/{p.total}
                      </span>
                    </summary>
                    <div className="grid gap-6 pt-1 pb-5 pl-7 lg:grid-cols-2">
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Què has de saber</h3>
                        <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-slate-700 marker:text-slate-400 dark:text-slate-300">
                          {(ACTIC_NOTES[level][code] ?? []).map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Indicadors oficials, resumits</h3>
                        <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
                          {ACTIC_INDICATORS[level]
                            .filter((x) => x.code.startsWith(code))
                            .map((x) => (
                              <li key={x.code}>
                                <span className="mr-1.5 tabular-nums text-slate-500">{x.code}</span>
                                {x.text}
                              </li>
                            ))}
                        </ul>
                      </div>
                      <Button className="justify-self-start" size="sm" variant="secondary" icon={Play} onClick={() => onPractice(code)}>
                        Practicar {p.total} activitats
                      </Button>
                    </div>
                  </details>
                );
              })}
          </div>
        </Card>
      ))}
    </div>
  );
}
