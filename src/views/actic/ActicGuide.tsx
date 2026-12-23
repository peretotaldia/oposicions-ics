import type { ReactNode } from 'react';
import { CalendarClock, ClipboardCheck, ExternalLink, ListTodo, Scale, TriangleAlert } from 'lucide-react';
import type { ActicExamLevel } from '../../types/actic';
import { LEVELS } from '../../lib/actic';
import { useStudyStore } from '../../store/useStudyStore';
import { cn } from '../../lib/utils';
import { Card } from '../../components/ui/Card';

const FEES: Record<ActicExamLevel, string> = { mitja: '28,15 €', avancat: '35,15 €' };

const STEPS: { id: string; label: string; detail: (level: ActicExamLevel) => string }[] = [
  { id: 'inscripcio', label: "Donar-te d'alta a la zona privada", detail: () => "S'hi entra amb idCAT Mòbil o Cl@ve. Confirma la inscripció en 24 hores." },
  { id: 'sollicitud', label: 'Fer la sol·licitud', detail: () => 'Tria bé el nivell: un cop presentada, no es pot canviar.' },
  { id: 'pagament', label: 'Pagar la taxa', detail: (l) => `${FEES[l]}, en el termini d'un mes. Gratuïta si estàs a l'atur, jubilat o amb discapacitat del 33 % o més. Hi ha bonificacions per família nombrosa o monoparental.` },
  { id: 'reserva', label: 'Reservar centre, dia i hora', detail: () => 'Amb set dies d’antelació com a mínim. Tens tres mesos des del pagament per fer la prova.' },
  { id: 'video', label: 'Mirar el vídeo «Guia de la prova»', detail: () => "És al portal de l'ACTIC. Ensenya com funciona l'aplicació de l'examen." },
  { id: 'prova', label: 'Fer la prova', detail: () => "El resultat surt a l'acte. Si és «no apte», has d'esperar dos mesos per tornar-hi." },
  { id: 'certificat', label: 'Baixar el certificat', detail: (l) => (l === 'mitja' ? 'És el requisit per presentar-te al nivell avançat.' : 'Des de la zona privada.') },
];

const LINKS = [
  ['La prova: funcionament i puntuació', 'https://actic.gencat.cat/ca/la-prova/'],
  ['Continguts 2026', 'https://actic.gencat.cat/ca/la-prova/continguts26/'],
  ['Currículum formatiu 2026 (PDF)', 'https://actic.gencat.cat/web/.content/01_informacio/documents/arxius/Curr_formatiu_ACTIC_2026_CA_def.pdf'],
  ['Portal ACTIC: inscripció i zona privada', 'https://actic.gencat.cat/'],
];

const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800">
    <dt className="text-slate-600 dark:text-slate-400">{k}</dt>
    <dd className="text-right font-medium text-slate-900 dark:text-white">{v}</dd>
  </div>
);

export function MeritNotice() {
  return (
    <div className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p>
        <strong>Aquest certificat no et sumarà punts a la convocatòria 100-2025.</strong> La base 11.5.2 només valora els mèrits obtinguts fins al 26/06/2025. Et
        pot servir per a convocatòries posteriors: amb el barem actual, el mitjà val 0,8 punts i l'avançat, 1. Només compta el nivell més alt.
      </p>
    </div>
  );
}

export function ActicGuide({ level }: { level: ActicExamLevel }) {
  const steps = useStudyStore((s) => s.actic.steps);
  const toggle = useStudyStore((s) => s.toggleActicStep);
  return (
    <div className="space-y-6">
      <MeritNotice />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Tràmits del nivell ${LEVELS[level].label.toLowerCase()}`} icon={ListTodo} subtitle="Marca'ls a mesura que els facis.">
          <ul className="space-y-1">
            {STEPS.map((s) => {
              const key = `${level}:${s.id}`;
              const done = !!steps[key];
              return (
                <li key={key}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <input type="checkbox" checked={done} onChange={() => toggle(key)} className="mt-1 h-4 w-4 accent-indigo-600" />
                    <span>
                      <span className={cn('block text-sm font-medium', done ? 'text-slate-400 line-through dark:text-slate-500' : 'text-slate-900 dark:text-white')}>
                        {s.label}
                      </span>
                      <span className="block text-sm text-slate-500 dark:text-slate-400">{s.detail(level)}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card title="Com es puntua" icon={Scale}>
            <dl className="text-sm">
              <Row k="Activitats i temps" v="60 en 100 minuts" />
              <Row k="Per aprovar" v="70 % de la puntuació màxima" />
              <Row k="Cert/fals i selecció simple o múltiple" v={'pes\u00a00,8'} />
              <Row k="Agrupar, aparellar, relacionar i omplir buits" v={'pes\u00a01'} />
              <Row k="Simulacions i ordenar accions" v={'pes\u00a01,2'} />
              <Row k="Cada pas d'una simulació" v="1r intent 100 %, 2n 50 %, 3r 25 %" />
              <Row k="Exercicis a mitges" v="puntuen en proporció" />
            </dl>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              La documentació oficial no preveu cap descompte per error: no deixis res en blanc.
            </p>
          </Card>
          <Card title="El simulacre d'aquesta app" icon={CalendarClock}>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Fa servir els pesos i els intents oficials. Les preguntes són pròpies, fetes a partir dels indicadors de 2026, i no són preguntes reals de l'examen. El
              repartiment igual entre àrees i la manera de comptar els encerts parcials són una aproximació, perquè el detall no és públic.
            </p>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="El dia de la prova" icon={ClipboardCheck}>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700 marker:text-slate-400 dark:text-slate-300">
            <li>Porta el document d'identitat i el mòbil per identificar-te amb idCAT Mòbil o Cl@ve.</li>
            <li>La persona supervisora et dona un codi que caduca al cap de 30 minuts.</li>
            <li>No s'hi permeten apunts, mòbil ni internet durant la prova.</li>
            <li>
              <strong>Si s'acaba el temps, la resposta que tens en pantalla es perd</strong> si no has clicat cap botó de validar o de navegar. Als últims minuts, valida cada
              resposta de seguida.
            </li>
            <li>Si falla l'ordinador o hi ha soroll, avisa a l'acte perquè en quedi constància.</li>
            <li>Pots canviar la reserva fins al setè dia abans de la prova.</li>
          </ul>
        </Card>
        <Card title="Fonts oficials" icon={ExternalLink}>
          <ul className="space-y-2 text-sm">
            {LINKS.map(([label, href]) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noreferrer" className="text-indigo-700 underline underline-offset-2 hover:text-indigo-500 dark:text-indigo-300">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Indicadors basats en els «Continguts competencials i formatius del model ACTIC 2026» de la Generalitat de Catalunya (Ordre EMT/47/2026). Consultat el
            23/12/2026.
          </p>
        </Card>
      </div>
    </div>
  );
}
