import { Zap, Leaf, Cloud, HardDrive, DatabaseZap, Copy, Check } from 'lucide-react';
import { isFirebaseConfigured } from '../firebase/config';

export default function Header({
  onOpenQuickUpdate,
  onCopyState,
  copiedState,
  onLoadSeed,
  seeding,
  hasData,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-bold tracking-tight text-zinc-100 sm:text-lg">
                TabacoTrack
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  isFirebaseConfigured
                    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                }`}
                title={
                  isFirebaseConfigured
                    ? 'Sincronizado en tiempo real con Firebase Firestore'
                    : 'Modo local (configurá .env para sincronizar entre celular y PC)'
                }
              >
                {isFirebaseConfigured ? (
                  <>
                    <Cloud className="h-3 w-3" />
                    <span className="hidden sm:inline">En vivo</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3" />
                    <span className="hidden sm:inline">Local</span>
                  </>
                )}
              </span>
            </div>
            <p className="hidden text-xs text-zinc-400 sm:block">
              Bloc de notas inteligente sincronizado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onCopyState}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800"
            title="Copiar Estado Actual en JSON"
          >
            {copiedState ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline text-emerald-300">¡Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Copiar Estado Actual</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLoadSeed}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:opacity-50"
            title="Cargar semana inicial (Miércoles y Jueves)"
          >
            <DatabaseZap className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden md:inline">
              {seeding ? 'Cargando...' : hasData ? 'Semana inicial' : 'Cargar inicial'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenQuickUpdate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98] sm:px-3.5 sm:py-2.5 sm:text-sm"
          >
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">⚡ Pegar Actualización Rápida</span>
            <span className="sm:hidden">⚡ Pegar JSON</span>
          </button>
        </div>
      </div>
    </header>
  );
}
