import { Zap, Leaf, GitBranch, RotateCcw, Copy, Check } from 'lucide-react';
import estadoActual from '../data/estadoActual.json';

export default function Header({
  onOpenQuickUpdate,
  onCopyGithubJson,
  copiedGithubJson,
  onResetRepo,
}) {
  const shortVersion = String(estadoActual.version || '').slice(0, 10);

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
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300"
                title={`Sincronizado con src/data/estadoActual.json (${estadoActual.version})`}
              >
                <GitBranch className="h-3 w-3" />
                <span className="hidden sm:inline">{shortVersion || 'JSON'}</span>
              </span>
            </div>
            <p className="hidden text-xs text-zinc-400 sm:block">
              Bloc de notas sincronizado por GitHub
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onCopyGithubJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
            title="Copiar todo el estado listo para pegar en src/data/estadoActual.json"
          >
            {copiedGithubJson ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">¡JSON copiado!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden md:inline">📋 Copiar JSON para GitHub</span>
                <span className="md:hidden">📋 GitHub</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetRepo}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-200"
            title="Recargar datos originales desde estadoActual.json"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenQuickUpdate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98] sm:px-3.5 sm:py-2.5 sm:text-sm"
          >
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">⚡ Pegar Actualización Rápida</span>
            <span className="sm:hidden">⚡ Pegar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
