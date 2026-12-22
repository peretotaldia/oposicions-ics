import { useState, type FormEvent } from 'react';
import { Cloud, CloudOff, ExternalLink, KeyRound, LogOut, RefreshCw, TriangleAlert } from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { connect, disconnect, syncNow, TOKEN_URL, useSyncStore, type SyncStatus } from '../lib/cloudSync';
import { toast } from '../store/useToastStore';
import { cn } from '../lib/utils';

const STATUS_TEXT: Record<SyncStatus, string> = {
  off: 'No connectat',
  syncing: 'Sincronitzant…',
  pending: 'Canvis pendents de pujar',
  ok: 'Sincronitzat',
  error: 'Error de sincronització',
};

export function formatSyncTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString('ca-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function SyncCard() {
  const { status, login, gistId, lastSync, error } = useSyncStore();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const connected = !!login;

  const onConnect = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await connect(token);
      setToken('');
      toast('Connectat. El progrés es desarà a GitHub automàticament.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : "No s'ha pogut connectar.", 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      className="lg:col-span-2"
      title="Sincronització entre ordinadors"
      icon={connected ? Cloud : CloudOff}
      subtitle="Desa el progrés en un gist secret del teu compte de GitHub i el recupera a qualsevol ordinador"
    >
      {connected ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="text-slate-700 dark:text-slate-300">
              Connectat com a <span className="font-semibold">@{login}</span>
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
                status === 'error'
                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'
                  : status === 'ok'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {status === 'error' ? (
                <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <RefreshCw className={cn('h-3.5 w-3.5', status === 'syncing' && 'animate-spin')} aria-hidden />
              )}
              {STATUS_TEXT[status]}
              {status === 'ok' && lastSync && ` · ${formatSyncTime(lastSync)}`}
            </span>
          </div>
          {error && <p className="text-sm text-rose-700 dark:text-rose-400">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button icon={RefreshCw} onClick={() => void syncNow()} disabled={status === 'syncing'}>
              Sincronitza ara
            </Button>
            {gistId && (
              <a
                href={`https://gist.github.com/${login}/${gistId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ExternalLink className="h-4 w-4" aria-hidden /> Veure el gist
              </a>
            )}
            <Button
              variant="ghost"
              icon={LogOut}
              onClick={() => {
                if (window.confirm("Desconnectar aquest ordinador? El progrés es conserva aquí i a GitHub, però deixarà de sincronitzar-se.")) {
                  disconnect();
                  toast('Aquest ordinador ja no se sincronitza.', 'info');
                }
              }}
            >
              Desconnecta aquest ordinador
            </Button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cada canvi es puja al cap d'un parell de segons. En obrir l'app o tornar-hi, es baixa el progrés més recent. Si dos ordinadors han canviat alhora,
            es combinen les respostes sense perdre'n cap.
          </p>
        </div>
      ) : (
        <form onSubmit={onConnect} className="space-y-4">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            <li>
              Crea un token de GitHub amb només el permís <code>gist</code>:{' '}
              <a href={TOKEN_URL} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                obrir GitHub <ExternalLink className="inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
              </a>
              . Tria una caducitat llarga (per exemple, 1 any) i prem «Generate token».
            </li>
            <li>Copia el token i enganxa'l aquí. Cal fer-ho una vegada a cada ordinador.</li>
          </ol>
          <div className="flex flex-wrap gap-3">
            <label className="sr-only" htmlFor="sync-token">
              Token de GitHub
            </label>
            <input
              id="sync-token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_…"
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <Button type="submit" icon={KeyRound} disabled={busy || !token.trim()}>
              {busy ? 'Connectant…' : 'Connectar'}
            </Button>
          </div>
          {error && <p className="text-sm text-rose-700 dark:text-rose-400">{error}</p>}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            El token només es desa en aquest navegador i només dona accés als teus gists. Si a GitHub ja hi ha progrés desat, es combina amb el d'aquest
            ordinador.
          </p>
        </form>
      )}
    </Card>
  );
}
