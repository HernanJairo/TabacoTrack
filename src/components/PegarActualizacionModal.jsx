import { useMemo, useState } from 'react';
import { X, Zap, CheckCircle2, Copy, Check, FileCode2, Loader2 } from 'lucide-react';
import { EXAMPLE_JSON, parseQuickUpdateJson } from '../utils/quickUpdateParser';
import { formatCurrency, formatKg } from '../utils/calculations';

export default function PegarActualizacionModal({
  isOpen,
  onClose,
  estufas,
  precioKgActual,
  onApplyUpdate,
  onCopyState,
  copiedState,
}) {
  const [rawText, setRawText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const parsed = useMemo(
    () => parseQuickUpdateJson(rawText, estufas, precioKgActual),
    [rawText, estufas, precioKgActual]
  );

  if (!isOpen) return null;

  const handleClose = () => {
    setRawText('');
    setSaveError('');
    setSaving(false);
    onClose();
  };

  const handleConfirm = async () => {
    if (!parsed.ok) return;
    setSaving(true);
    setSaveError('');
    try {
      await onApplyUpdate({
        isFullState: parsed.isFullState,
        fullState: parsed.fullState,
        jornada: parsed.jornada,
        estufasDraft: parsed.estufasDraft,
        adelantosDraft: parsed.adelantosDraft,
        precioKgNuevo: parsed.precioKgNuevo,
      });
      handleClose();
    } catch (err) {
      setSaveError(err?.message || 'No se pudo guardar la actualización.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-amber-500/15 p-1.5 text-amber-400">
              <Zap className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-zinc-100">Pegar Actualización Rápida</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-400">
              Pegá el bloque JSON de tu asistente para actualizar estufas, kilos, viajes o adelantos.
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onCopyState}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
              >
                {copiedState ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-300">¡Estado copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copiar Estado</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setRawText(EXAMPLE_JSON)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-zinc-800"
              >
                <FileCode2 className="h-3 w-3" />
                Pegar ejemplo
              </button>
            </div>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder='{&#10;  "fecha": "2026-12-07",&#10;  "etiqueta_dia": "Lunes",&#10;  "transporte": "Colectivo",&#10;  "estufas": [{ "estufa_nro": "8", "corte": "Bajera", "cajas_hechas": 14 }]&#10;}'
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-3 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
          />

          {rawText.trim() && !parsed.ok && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {parsed.error}
            </div>
          )}

          {saveError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {saveError}
            </div>
          )}

          {/* Vista previa instantánea */}
          {parsed.ok && (
            <div className="space-y-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Vista previa de cambios
              </div>

              <ul className="space-y-1.5 text-xs text-zinc-100">
                {parsed.preview.isFullState ? (
                  <>
                    <li>
                      📦 <strong>Carga de estado completo</strong>:
                    </li>
                    <li>
                      • <strong>{parsed.preview.estufasCount}</strong> estufas
                    </li>
                    <li>
                      • <strong>{parsed.preview.jornadasCount}</strong> jornadas
                    </li>
                    {parsed.preview.adelantosCount > 0 && (
                      <li>
                        • <strong>{parsed.preview.adelantosCount}</strong> adelantos
                      </li>
                    )}
                    {parsed.preview.cargasCount > 0 && (
                      <li>
                        • <strong>{parsed.preview.cargasCount}</strong> cargas
                      </li>
                    )}
                    {parsed.preview.precioKgNuevo && (
                      <li className="text-amber-300">
                        💲 Precio por kg: {formatCurrency(parsed.preview.precioKgNuevo)}/kg
                      </li>
                    )}
                  </>
                ) : (
                  <>
                    {parsed.preview.estufas.map((st, idx) => (
                  <li key={idx} className="flex flex-wrap items-center justify-between gap-1">
                    <span>
                      <strong>+{st.cajasHechas} cajas</strong> en Estufa {st.estufa_nro}
                      {st.corte ? ` (${st.corte})` : ''}{' '}
                      {st.esNueva && <span className="text-amber-300">(Nueva)</span>}
                    </span>
                    <span className="font-medium">
                      → {st.status.emoji} {st.status.label} ({st.nextAcum}/{st.totalCajas})
                    </span>
                  </li>
                ))}

                {parsed.preview.jornada && (
                  <li className="border-t border-emerald-500/20 pt-1.5 text-zinc-200">
                    📅 <strong>{parsed.preview.jornada.etiqueta_dia}</strong> (
                    {parsed.preview.jornada.fecha}):{' '}
                    <strong className="text-emerald-300">
                      +{formatKg(parsed.preview.jornada.mis_kilos_dia)} kg tuyos
                    </strong>{' '}
                    · {parsed.preview.jornada.transporte} (
                    {formatCurrency(parsed.preview.jornada.gasto_viaje)})
                  </li>
                )}

                {parsed.preview.adelantos.map((ad, idx) => (
                  <li key={idx} className="text-rose-300">
                    💸 {ad.descripcion}: -{formatCurrency(ad.monto)}
                  </li>
                ))}

                {parsed.preview.precioKgNuevo && (
                  <li className="text-amber-300">
                    💲 Nuevo precio por kg: {formatCurrency(parsed.preview.precioKgNuevo)}/kg
                  </li>
                )}
                  </>
                )}
              </ul>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!parsed.ok || saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Actualizando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmar y Actualizar
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
